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
    if (!container) return;

    if (items.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-utensils fa-3x text-muted mb-3"></i>
                <h4>No menu items found</h4>
                <p class="text-muted">Try adjusting your filters or check back later.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = items.map(item => {
        const restaurant = allRestaurants.find(r => r.id === item.restaurantId);
        const restaurantName = restaurant ? restaurant.name : 'Unknown Restaurant';
        
        return `
            <div class="card mb-3">
                <div class="card-body">
                    <div class="row align-items-center">
                        <div class="col-md-8">
                            <div class="d-flex align-items-start justify-content-between">
                                <div class="flex-grow-1">
                                    <h5 class="card-title mb-1">
                                        ${item.name}
                                        ${item.isVegetarian ? '<i class="fas fa-leaf text-success ms-2" title="Vegetarian"></i>' : ''}
                                    </h5>
                                    <p class="text-muted small mb-1">
                                        <i class="fas fa-store me-1"></i>${restaurantName}
                                        <span class="badge bg-secondary ms-2">${item.category}</span>
                                    </p>
                                    ${item.description ? `<p class="card-text text-muted small mb-2">${item.description}</p>` : ''}
                                    <div class="d-flex align-items-center">
                                        ${item.rating > 0 ? `
                                            <div class="rating me-3">
                                                <i class="fas fa-star text-warning"></i>
                                                <span>${item.rating}</span>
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
                        <div class="col-md-4 text-md-end">
                            <div class="price-section">
                                <h4 class="text-warning mb-2">${app.formatCurrency(item.price)}</h4>
                                ${item.isAvailable ? `
                                    <button class="btn btn-warning" onclick="openAddToCartModal('${item.id}')">
                                        <i class="fas fa-cart-plus me-2"></i>Add to Cart
                                    </button>
                                ` : `
                                    <button class="btn btn-secondary" disabled>
                                        <i class="fas fa-ban me-2"></i>Unavailable
                                    </button>
                                `}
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
    const searchInput = document.getElementById('searchInput');
    const vegetarianOnly = document.getElementById('vegetarianOnly');
    const availableOnly = document.getElementById('availableOnly');

    [restaurantFilter, categoryFilter, searchInput, vegetarianOnly, availableOnly].forEach(element => {
        if (element) {
            element.addEventListener('change', applyFilters);
            if (element.type === 'text') {
                element.addEventListener('input', debounce(applyFilters, 300));
            }
        }
    });
}

function applyFilters() {
    const restaurantId = document.getElementById('restaurantFilter')?.value || '';
    const category = document.getElementById('categoryFilter')?.value || '';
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
            !item.description.toLowerCase().includes(searchTerm)) return false;
        
        // Vegetarian filter
        if (vegetarianOnly && !item.isVegetarian) return false;
        
        // Available filter
        if (availableOnly && !item.isAvailable) return false;
        
        return true;
    });

    displayMenuItems(filteredItems);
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
        <div class="border rounded p-3 mb-3">
            <h6 class="mb-1">${selectedMenuItem.name}</h6>
            <p class="text-muted small mb-1">${restaurant?.name || 'Unknown Restaurant'}</p>
            <p class="text-warning fw-bold mb-1">${app.formatCurrency(selectedMenuItem.price)}</p>
            ${selectedMenuItem.description ? `<p class="text-muted small mb-0">${selectedMenuItem.description}</p>` : ''}
        </div>
    `;

    // Reset form
    document.getElementById('quantity').value = 1;
    document.getElementById('specialInstructions').value = '';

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
            }
        });
    }

    if (increaseBtn) {
        increaseBtn.addEventListener('click', () => {
            const current = parseInt(quantityInput.value);
            if (current < 10) {
                quantityInput.value = current + 1;
            }
        });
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

    const cartItem = {
        id: selectedMenuItem.id,
        menuItemId: selectedMenuItem.id,
        name: selectedMenuItem.name,
        price: selectedMenuItem.price,
        quantity: quantity,
        restaurantId: selectedMenuItem.restaurantId,
        restaurantName: restaurant?.name || 'Unknown Restaurant',
        specialInstructions: specialInstructions,
        isVegetarian: selectedMenuItem.isVegetarian,
        category: selectedMenuItem.category
    };

    app.addToCart(cartItem);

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
window.handleSearch = applyFilters;
