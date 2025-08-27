// Menu functionality

let allMenuItems = [];
let allRestaurants = [];
let selectedMenuItem = null;

document.addEventListener('DOMContentLoaded', function() {
    initializeMenuPage();
});

async function initializeMenuPage() {
    await loadRestaurants();
    await loadMenuItems();
    setupFilters();
    setupAddToCartModal();
}

async function loadRestaurants() {
    try {
        const response = await fetch(`${app.API_BASE_URL}/restaurants`);
        allRestaurants = await response.json();
        
        const restaurantFilter = document.getElementById('restaurantFilter');
        if (restaurantFilter) {
            restaurantFilter.innerHTML = '<option value="">All Restaurants</option>';
            allRestaurants.forEach(restaurant => {
                restaurantFilter.innerHTML += `<option value="${restaurant.id}">${restaurant.name}</option>`;
            });
        }
    } catch (error) {
        console.error('Error loading restaurants:', error);
        app.showAlert('Error loading restaurants', 'danger');
    }
}

async function loadMenuItems() {
    const container = document.getElementById('menuContainer');
    if (!container) return;

    try {
        // Get restaurant filter from URL parameter
        const urlParams = new URLSearchParams(window.location.search);
        const restaurantId = urlParams.get('restaurant');
        
        let url = `${app.API_BASE_URL}/menu`;
        if (restaurantId) {
            url += `?restaurantId=${restaurantId}`;
            // Set the filter dropdown
            const restaurantFilter = document.getElementById('restaurantFilter');
            if (restaurantFilter) {
                restaurantFilter.value = restaurantId;
            }
        }

        const response = await fetch(url);
        allMenuItems = await response.json();
        
        await loadCategories();
        displayMenuItems(allMenuItems);
    } catch (error) {
        console.error('Error loading menu items:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading menu items. Please try again later.</div>';
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${app.API_BASE_URL}/menu/categories/list`);
        const categories = await response.json();
        
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.innerHTML = '<option value="">All Categories</option>';
            categories.forEach(category => {
                categoryFilter.innerHTML += `<option value="${category}">${category}</option>`;
            });
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

function displayMenuItems(items) {
    const container = document.getElementById('menuContainer');
    const resultCount = document.getElementById('resultCount');
    if (!container) return;

    // Update result count
    if (resultCount) {
        resultCount.textContent = items.length;
    }

    // Hide loading state
    const loadingState = document.getElementById('loadingState');
    if (loadingState) {
        loadingState.style.display = 'none';
    }

    if (items.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-utensils fa-4x text-muted mb-4" style="opacity: 0.3;"></i>
                <h4 class="text-muted">No menu items found</h4>
                <p class="text-muted">Try adjusting your filters or check back later for new dishes.</p>
                <button class="btn btn-outline-warning" onclick="clearAllFilters()">
                    <i class="fas fa-refresh me-2"></i>Reset Filters
                </button>
            </div>
        `;
        return;
    }

    // Check view mode
    const isGridView = document.getElementById('gridView')?.checked !== false;
    
    if (isGridView) {
        displayGridView(items);
    } else {
        displayListView(items);
    }
}

function displayGridView(items) {
    const container = document.getElementById('menuContainer');
    
    container.innerHTML = `
        <div class="row g-4">
            ${items.map(item => {
                const restaurant = allRestaurants.find(r => r.id === item.restaurantId);
                const restaurantName = restaurant ? restaurant.name : 'Unknown Restaurant';
                
                return `
                    <div class="col-sm-6 col-lg-4 col-xl-3">
                        <div class="card menu-item-card h-100 border-0 shadow-sm">
                            <!-- Food Image -->
                            <div class="position-relative overflow-hidden">
                                <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop'}" 
                                     class="card-img-top menu-item-image" 
                                     alt="${item.name}"
                                     style="height: 200px; object-fit: cover; cursor: pointer;"
                                     onclick="openItemDetails('${item.id}')">
                                
                                <!-- Badges -->
                                <div class="position-absolute top-0 start-0 p-2">
                                    ${item.isVegetarian ? '<span class="badge bg-success"><i class="fas fa-leaf me-1"></i>Veg</span>' : ''}
                                </div>
                                
                                <!-- Rating -->
                                ${parseFloat(item.rating) > 0 ? `
                                    <div class="position-absolute top-0 end-0 p-2">
                                        <span class="badge bg-dark bg-opacity-75">
                                            <i class="fas fa-star text-warning me-1"></i>${item.rating}
                                        </span>
                                    </div>
                                ` : ''}
                                
                                <!-- Availability Overlay -->
                                ${!item.isAvailable ? `
                                    <div class="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-50">
                                        <span class="badge bg-danger fs-6">Currently Unavailable</span>
                                    </div>
                                ` : ''}
                            </div>
                            
                            <!-- Card Body -->
                            <div class="card-body d-flex flex-column">
                                <div class="mb-2">
                                    <h6 class="card-title mb-1 fw-bold">${item.name}</h6>
                                    <small class="text-muted">
                                        <i class="fas fa-store me-1"></i>${restaurantName}
                                    </small>
                                </div>
                                
                                <p class="card-text text-muted small flex-grow-1" style="line-height: 1.4;">
                                    ${item.description || 'Delicious dish from our kitchen'}
                                </p>
                                
                                <!-- Price and Category -->
                                <div class="d-flex justify-content-between align-items-center mb-3">
                                    <div class="fw-bold text-warning fs-5">${app.formatCurrency(item.price)}</div>
                                    <span class="badge bg-light text-dark">${item.category}</span>
                                </div>
                                
                                <!-- Action Buttons -->
                                <div class="d-grid gap-2">
                                    ${item.isAvailable ? `
                                        <button class="btn btn-warning btn-sm fw-medium" onclick="openAddToCartModal('${item.id}')">
                                            <i class="fas fa-cart-plus me-2"></i>Add to Cart
                                        </button>
                                    ` : `
                                        <button class="btn btn-outline-secondary btn-sm" disabled>
                                            <i class="fas fa-clock me-2"></i>Unavailable
                                        </button>
                                    `}
                                    <button class="btn btn-outline-primary btn-sm" onclick="openItemDetails('${item.id}')">
                                        <i class="fas fa-info-circle me-2"></i>View Details
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function displayListView(items) {
    const container = document.getElementById('menuContainer');
    
    container.innerHTML = items.map(item => {
        const restaurant = allRestaurants.find(r => r.id === item.restaurantId);
        const restaurantName = restaurant ? restaurant.name : 'Unknown Restaurant';
        
        return `
            <div class="card mb-3 menu-item-card border-0 shadow-sm">
                <div class="card-body">
                    <div class="row align-items-center">
                        <!-- Image -->
                        <div class="col-md-3 col-lg-2">
                            <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&h=150&fit=crop'}" 
                                 class="img-fluid rounded menu-item-image" 
                                 alt="${item.name}"
                                 style="height: 120px; width: 100%; object-fit: cover; cursor: pointer;"
                                 onclick="openItemDetails('${item.id}')">
                        </div>
                        
                        <!-- Content -->
                        <div class="col-md-6 col-lg-7">
                            <div class="d-flex align-items-start justify-content-between">
                                <div class="flex-grow-1">
                                    <h5 class="card-title mb-1 fw-bold">
                                        ${item.name}
                                        ${item.isVegetarian ? '<i class="fas fa-leaf text-success ms-2" title="Vegetarian"></i>' : ''}
                                    </h5>
                                    <p class="text-muted small mb-1">
                                        <i class="fas fa-store me-1"></i>${restaurantName}
                                        <span class="badge bg-light text-dark ms-2">${item.category}</span>
                                    </p>
                                    <p class="card-text text-muted mb-2" style="line-height: 1.4;">
                                        ${item.description || 'Delicious dish from our kitchen'}
                                    </p>
                                    <div class="d-flex align-items-center">
                                        ${parseFloat(item.rating) > 0 ? `
                                            <div class="me-3">
                                                <i class="fas fa-star text-warning"></i>
                                                <span class="fw-medium">${item.rating}</span>
                                                <small class="text-muted">(${item.totalReviews})</small>
                                            </div>
                                        ` : ''}
                                        <span class="badge ${item.isAvailable ? 'bg-success' : 'bg-danger'}">
                                            ${item.isAvailable ? 'Available' : 'Unavailable'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- Price and Actions -->
                        <div class="col-md-3 text-md-end">
                            <div class="d-flex flex-column align-items-md-end">
                                <div class="fw-bold text-warning fs-4 mb-3">${app.formatCurrency(item.price)}</div>
                                <div class="d-grid gap-2 d-md-block">
                                    ${item.isAvailable ? `
                                        <button class="btn btn-warning me-md-2 mb-2 mb-md-0" onclick="openAddToCartModal('${item.id}')">
                                            <i class="fas fa-cart-plus me-2"></i>Add to Cart
                                        </button>
                                    ` : `
                                        <button class="btn btn-outline-secondary me-md-2 mb-2 mb-md-0" disabled>
                                            <i class="fas fa-clock me-2"></i>Unavailable
                                        </button>
                                    `}
                                    <button class="btn btn-outline-primary" onclick="openItemDetails('${item.id}')">
                                        <i class="fas fa-info-circle"></i>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function setupFilters() {
    const restaurantFilter = document.getElementById('restaurantFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const priceFilter = document.getElementById('priceFilter');
    const sortSelect = document.getElementById('sortSelect');
    const searchInput = document.getElementById('searchInput');
    const vegetarianOnly = document.getElementById('vegetarianOnly');
    const availableOnly = document.getElementById('availableOnly');
    const topRatedBtn = document.getElementById('topRatedBtn');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const gridView = document.getElementById('gridView');
    const listView = document.getElementById('listView');

    // Filter event listeners
    [restaurantFilter, categoryFilter, priceFilter, sortSelect, vegetarianOnly, availableOnly].forEach(element => {
        if (element) {
            element.addEventListener('change', applyFilters);
        }
    });

    // Search with debounce
    if (searchInput) {
        searchInput.addEventListener('input', debounce(applyFilters, 300));
    }

    // Top rated filter
    if (topRatedBtn) {
        topRatedBtn.addEventListener('click', () => {
            if (sortSelect) {
                sortSelect.value = 'rating';
                applyFilters();
            }
        });
    }

    // Clear filters
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearAllFilters);
    }

    // View mode toggles
    if (gridView && listView) {
        gridView.addEventListener('change', () => {
            if (gridView.checked) {
                displayMenuItems(getFilteredItems());
            }
        });
        
        listView.addEventListener('change', () => {
            if (listView.checked) {
                displayMenuItems(getFilteredItems());
            }
        });
    }
}

function applyFilters() {
    const filteredItems = getFilteredItems();
    displayMenuItems(filteredItems);
}

function getFilteredItems() {
    const restaurantId = document.getElementById('restaurantFilter')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
    const priceRange = document.getElementById('priceFilter')?.value || '';
    const sortBy = document.getElementById('sortSelect')?.value || 'popularity';
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const vegetarianOnly = document.getElementById('vegetarianOnly')?.checked || false;
    const availableOnly = document.getElementById('availableOnly')?.checked || false;

    let filteredItems = allMenuItems.filter(item => {
        // Restaurant filter
        if (restaurantId && item.restaurantId !== restaurantId) return false;
        
        // Category filter
        if (category && item.category.toLowerCase() !== category.toLowerCase()) return false;
        
        // Search filter
        if (searchTerm && !item.name.toLowerCase().includes(searchTerm) && 
            !item.description?.toLowerCase().includes(searchTerm) &&
            !item.category.toLowerCase().includes(searchTerm)) return false;
        
        // Vegetarian filter
        if (vegetarianOnly && !item.isVegetarian) return false;
        
        // Available filter
        if (availableOnly && !item.isAvailable) return false;
        
        // Price range filter
        if (priceRange) {
            const price = parseFloat(item.price);
            const [min, max] = priceRange.includes('+') 
                ? [parseFloat(priceRange.replace('+', '')), Infinity]
                : priceRange.split('-').map(p => parseFloat(p));
            
            if (max !== undefined) {
                if (price < min || price > max) return false;
            } else {
                if (price < min) return false;
            }
        }
        
        return true;
    });

    // Apply sorting
    switch (sortBy) {
        case 'price-low':
            filteredItems.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
            break;
        case 'price-high':
            filteredItems.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
            break;
        case 'rating':
            filteredItems.sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0));
            break;
        case 'popularity':
            filteredItems.sort((a, b) => (b.totalReviews || 0) - (a.totalReviews || 0));
            break;
        case 'newest':
            filteredItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'name':
            filteredItems.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }

    return filteredItems;
}

function clearAllFilters() {
    // Reset all filter controls
    const restaurantFilter = document.getElementById('restaurantFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const priceFilter = document.getElementById('priceFilter');
    const sortSelect = document.getElementById('sortSelect');
    const searchInput = document.getElementById('searchInput');
    const vegetarianOnly = document.getElementById('vegetarianOnly');
    const availableOnly = document.getElementById('availableOnly');

    if (restaurantFilter) restaurantFilter.value = '';
    if (categoryFilter) categoryFilter.value = '';
    if (priceFilter) priceFilter.value = '';
    if (sortSelect) sortSelect.value = 'popularity';
    if (searchInput) searchInput.value = '';
    if (vegetarianOnly) vegetarianOnly.checked = false;
    if (availableOnly) availableOnly.checked = true;

    applyFilters();
}

function openAddToCartModal(itemId) {
    if (!app.isAuthenticated()) {
        app.showAlert('Please login to add items to cart', 'warning');
        setTimeout(() => {
            window.location.href = `login.html?return=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }, 2000);
        return;
    }

    selectedMenuItem = allMenuItems.find(item => item.id === itemId);
    if (!selectedMenuItem) return;

    const restaurant = allRestaurants.find(r => r.id === selectedMenuItem.restaurantId);
    const modal = document.getElementById('addToCartModal');
    const itemInfo = document.getElementById('selectedItemInfo');
    
    itemInfo.innerHTML = `
        <div class="card border-0 bg-light mb-3">
            <div class="row g-0">
                <div class="col-4">
                    <img src="${selectedMenuItem.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&h=150&fit=crop'}" 
                         class="img-fluid rounded-start h-100" 
                         alt="${selectedMenuItem.name}"
                         style="object-fit: cover;">
                </div>
                <div class="col-8">
                    <div class="card-body">
                        <h6 class="card-title mb-1 fw-bold">${selectedMenuItem.name}</h6>
                        <p class="text-muted small mb-1">
                            <i class="fas fa-store me-1"></i>${restaurant?.name || 'Unknown Restaurant'}
                        </p>
                        <div class="d-flex align-items-center mb-2">
                            <span class="text-warning fw-bold me-3">${app.formatCurrency(selectedMenuItem.price)}</span>
                            ${parseFloat(selectedMenuItem.rating) > 0 ? `
                                <span class="small">
                                    <i class="fas fa-star text-warning me-1"></i>${selectedMenuItem.rating}
                                </span>
                            ` : ''}
                        </div>
                        ${selectedMenuItem.description ? `<p class="text-muted small mb-0">${selectedMenuItem.description}</p>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;

    // Populate add-ons
    populateAddOns(selectedMenuItem.category);

    // Reset form
    document.getElementById('quantity').value = 1;
    document.getElementById('specialInstructions').value = '';
    updateModalPricing();

    const modalInstance = new bootstrap.Modal(modal);
    modalInstance.show();
}

function populateAddOns(category) {
    const addOnsContainer = document.getElementById('addOnsContainer');
    if (!addOnsContainer) return;

    let addOns = [];
    
    // Category-specific add-ons
    switch (category) {
        case 'Pizza':
            addOns = [
                { name: 'Extra Cheese', price: 2.50 },
                { name: 'Mushrooms', price: 1.50 },
                { name: 'Pepperoni', price: 3.00 },
                { name: 'Bell Peppers', price: 1.50 }
            ];
            break;
        case 'Burgers':
            addOns = [
                { name: 'Extra Patty', price: 4.00 },
                { name: 'Bacon', price: 2.50 },
                { name: 'Avocado', price: 2.00 },
                { name: 'Cheese', price: 1.50 }
            ];
            break;
        case 'Sushi':
            addOns = [
                { name: 'Extra Wasabi', price: 0.50 },
                { name: 'Ginger', price: 0.50 },
                { name: 'Soy Sauce', price: 0.25 },
                { name: 'Spicy Mayo', price: 1.00 }
            ];
            break;
        default:
            addOns = [
                { name: 'Extra Sauce', price: 1.00 },
                { name: 'Side Salad', price: 3.50 }
            ];
    }

    addOnsContainer.innerHTML = addOns.map(addon => `
        <div class="form-check">
            <input class="form-check-input addon-checkbox" type="checkbox" value="${addon.price}" 
                   id="addon-${addon.name.replace(/\s+/g, '-').toLowerCase()}" data-name="${addon.name}">
            <label class="form-check-label d-flex justify-content-between" 
                   for="addon-${addon.name.replace(/\s+/g, '-').toLowerCase()}">
                <span>${addon.name}</span>
                <span class="text-muted">+${app.formatCurrency(addon.price)}</span>
            </label>
        </div>
    `).join('');

    // Add event listeners to update pricing
    document.querySelectorAll('.addon-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', updateModalPricing);
    });
}

function updateModalPricing() {
    if (!selectedMenuItem) return;

    const quantity = parseInt(document.getElementById('quantity').value) || 1;
    const basePrice = parseFloat(selectedMenuItem.price);
    
    // Calculate add-ons total
    let addOnsTotal = 0;
    document.querySelectorAll('.addon-checkbox:checked').forEach(checkbox => {
        addOnsTotal += parseFloat(checkbox.value);
    });

    const itemTotal = (basePrice + addOnsTotal) * quantity;
    
    document.getElementById('totalPrice').textContent = app.formatCurrency(itemTotal);
    document.getElementById('finalPrice').textContent = app.formatCurrency(itemTotal);
}

function openItemDetails(itemId) {
    const item = allMenuItems.find(item => item.id === itemId);
    if (!item) return;

    const restaurant = allRestaurants.find(r => r.id === item.restaurantId);
    const modal = document.getElementById('itemDetailsModal');
    const content = document.getElementById('itemDetailsContent');
    
    content.innerHTML = `
        <div class="position-relative">
            <img src="${item.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&h=400&fit=crop'}" 
                 class="w-100" 
                 alt="${item.name}"
                 style="height: 300px; object-fit: cover;">
            
            <div class="position-absolute bottom-0 start-0 end-0 bg-gradient" 
                 style="background: linear-gradient(transparent, rgba(0,0,0,0.7)); padding: 2rem;">
                <h2 class="text-white mb-2">${item.name}</h2>
                <p class="text-white-50 mb-0">
                    <i class="fas fa-store me-2"></i>${restaurant?.name || 'Unknown Restaurant'}
                </p>
            </div>
        </div>
        
        <div class="p-4">
            <div class="row">
                <div class="col-md-8">
                    <div class="mb-4">
                        <h5 class="fw-bold mb-3">Description</h5>
                        <p class="text-muted">${item.description || 'A delicious dish prepared with the finest ingredients.'}</p>
                    </div>
                    
                    <div class="mb-4">
                        <h5 class="fw-bold mb-3">Details</h5>
                        <div class="row g-3">
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-tag me-2 text-muted"></i>
                                    <span>${item.category}</span>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    ${item.isVegetarian ? 
                                        '<i class="fas fa-leaf me-2 text-success"></i><span>Vegetarian</span>' :
                                        '<i class="fas fa-drumstick-bite me-2 text-muted"></i><span>Non-Vegetarian</span>'
                                    }
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-clock me-2 text-muted"></i>
                                    <span>15-25 mins</span>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center">
                                    <i class="fas fa-fire me-2 text-warning"></i>
                                    <span>Fresh & Hot</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-4">
                    <div class="card border-warning">
                        <div class="card-body text-center">
                            <div class="mb-3">
                                <div class="h3 text-warning mb-1">${app.formatCurrency(item.price)}</div>
                                ${parseFloat(item.rating) > 0 ? `
                                    <div class="d-flex align-items-center justify-content-center">
                                        <i class="fas fa-star text-warning me-1"></i>
                                        <span class="fw-medium">${item.rating}</span>
                                        <span class="text-muted ms-1">(${item.totalReviews} reviews)</span>
                                    </div>
                                ` : ''}
                            </div>
                            
                            <div class="d-grid gap-2">
                                ${item.isAvailable ? `
                                    <button class="btn btn-warning btn-lg" onclick="openAddToCartModal('${item.id}'); bootstrap.Modal.getInstance(document.getElementById('itemDetailsModal')).hide();">
                                        <i class="fas fa-cart-plus me-2"></i>Add to Cart
                                    </button>
                                ` : `
                                    <button class="btn btn-outline-secondary btn-lg" disabled>
                                        <i class="fas fa-clock me-2"></i>Currently Unavailable
                                    </button>
                                `}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const modalInstance = new bootstrap.Modal(modal);
    modalInstance.show();
}

function setupAddToCartModal() {
    const decreaseBtn = document.getElementById('decreaseBtn');
    const increaseBtn = document.getElementById('increaseBtn');
    const quantityInput = document.getElementById('quantity');
    const confirmBtn = document.getElementById('confirmAddToCart');

    if (decreaseBtn) {
        decreaseBtn.addEventListener('click', () => {
            const current = parseInt(quantityInput.value);
            if (current > 1) {
                quantityInput.value = current - 1;
                updateModalPricing();
            }
        });
    }

    if (increaseBtn) {
        increaseBtn.addEventListener('click', () => {
            const current = parseInt(quantityInput.value);
            if (current < 10) {
                quantityInput.value = current + 1;
                updateModalPricing();
            }
        });
    }

    if (quantityInput) {
        quantityInput.addEventListener('change', updateModalPricing);
    }

    if (confirmBtn) {
        confirmBtn.addEventListener('click', addSelectedItemToCart);
    }
}

function addSelectedItemToCart() {
    if (!selectedMenuItem) return;

    const quantity = parseInt(document.getElementById('quantity').value);
    const specialInstructions = document.getElementById('specialInstructions').value.trim();
    const restaurant = allRestaurants.find(r => r.id === selectedMenuItem.restaurantId);

    // Collect selected add-ons
    const selectedAddOns = [];
    document.querySelectorAll('.addon-checkbox:checked').forEach(checkbox => {
        selectedAddOns.push({
            name: checkbox.dataset.name,
            price: parseFloat(checkbox.value)
        });
    });

    // Calculate total price including add-ons
    let totalPrice = parseFloat(selectedMenuItem.price);
    selectedAddOns.forEach(addon => {
        totalPrice += addon.price;
    });

    const cartItem = {
        id: selectedMenuItem.id,
        menuItemId: selectedMenuItem.id,
        name: selectedMenuItem.name,
        price: totalPrice, // Updated to include add-ons
        basePrice: selectedMenuItem.price,
        quantity: quantity,
        restaurantId: selectedMenuItem.restaurantId,
        restaurantName: restaurant?.name || 'Unknown Restaurant',
        specialInstructions: specialInstructions,
        addOns: selectedAddOns,
        isVegetarian: selectedMenuItem.isVegetarian,
        category: selectedMenuItem.category,
        imageUrl: selectedMenuItem.imageUrl
    };

    app.addToCart(cartItem);

    // Show success message
    app.showAlert(`${selectedMenuItem.name} added to cart!`, 'success');

    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('addToCartModal'));
    modal.hide();
}

// Utility function for debouncing
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Make functions available globally
window.openAddToCartModal = openAddToCartModal;
window.openItemDetails = openItemDetails;
window.clearAllFilters = clearAllFilters;
window.handleSearch = applyFilters;
