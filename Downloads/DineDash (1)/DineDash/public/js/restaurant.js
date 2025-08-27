// Restaurant profile functionality

let currentRestaurant = null;
let restaurantMenuItems = [];
let restaurantReviews = [];

document.addEventListener('DOMContentLoaded', function() {
    initializeRestaurantProfile();
});

async function initializeRestaurantProfile() {
    const urlParams = new URLSearchParams(window.location.search);
    const restaurantId = urlParams.get('id');

    if (!restaurantId) {
        window.location.href = 'menu.html';
        return;
    }

    await loadRestaurantData(restaurantId);
    setupFilters();
    setupAddToCartModal();
}

async function loadRestaurantData(restaurantId) {
    try {
        // Load restaurant info, menu items, and reviews in parallel
        const [restaurantResponse, menuResponse, reviewsResponse] = await Promise.all([
            fetch(`${app.API_BASE_URL}/restaurants/${restaurantId}`),
            fetch(`${app.API_BASE_URL}/menu?restaurantId=${restaurantId}`),
            fetch(`${app.API_BASE_URL}/reviews?restaurantId=${restaurantId}`)
        ]);

        if (!restaurantResponse.ok) {
            throw new Error('Restaurant not found');
        }

        currentRestaurant = await restaurantResponse.json();
        restaurantMenuItems = await menuResponse.json();
        restaurantReviews = await reviewsResponse.json();

        displayRestaurantHeader();
        displayRestaurantInfo();
        displayRestaurantReviews();
        displayMenuItems();
        setupCategoryFilter();

    } catch (error) {
        console.error('Error loading restaurant data:', error);
        document.getElementById('restaurantHeader').innerHTML = `
            <div class="card-body text-center">
                <div class="alert alert-danger">
                    <h5>Restaurant Not Found</h5>
                    <p>The restaurant you're looking for doesn't exist or has been removed.</p>
                    <a href="menu.html" class="btn btn-warning">Browse All Restaurants</a>
                </div>
            </div>
        `;
    }
}

function displayRestaurantHeader() {
    const headerContainer = document.getElementById('restaurantHeader');
    
    headerContainer.innerHTML = `
        <div class="card-body text-center py-5" style="background: linear-gradient(135deg, var(--bs-dark) 0%, var(--bs-secondary) 100%);">
            <div class="container">
                <h1 class="display-4 fw-bold text-white mb-3">${currentRestaurant.name}</h1>
                <p class="lead text-white-50 mb-3">
                    <i class="fas fa-map-marker-alt me-2"></i>${currentRestaurant.location}
                </p>
                <div class="d-flex justify-content-center align-items-center gap-4 mb-4">
                    <div class="rating">
                        <i class="fas fa-star text-warning"></i>
                        <span class="text-white">${currentRestaurant.rating || 'New'}</span>
                        ${currentRestaurant.totalReviews ? `<small class="text-white-50">(${currentRestaurant.totalReviews} reviews)</small>` : ''}
                    </div>
                    <div class="text-white-50">
                        <i class="fas fa-clock me-2"></i>${currentRestaurant.timings}
                    </div>
                    ${currentRestaurant.phone ? `
                        <div class="text-white-50">
                            <i class="fas fa-phone me-2"></i>${currentRestaurant.phone}
                        </div>
                    ` : ''}
                </div>
                ${currentRestaurant.description ? `
                    <p class="text-white-50 mb-0">${currentRestaurant.description}</p>
                ` : ''}
            </div>
        </div>
    `;
}

function displayRestaurantInfo() {
    const infoContainer = document.getElementById('restaurantInfo');
    
    infoContainer.innerHTML = `
        <div class="mb-4">
            <h6 class="mb-3"><i class="fas fa-info-circle me-2 text-primary"></i>Contact Information</h6>
            <p class="mb-2">
                <i class="fas fa-map-marker-alt me-2 text-muted"></i>
                <strong>Address:</strong><br>
                <span class="ms-3">${currentRestaurant.location}</span>
            </p>
            ${currentRestaurant.phone ? `
                <p class="mb-2">
                    <i class="fas fa-phone me-2 text-muted"></i>
                    <strong>Phone:</strong><br>
                    <span class="ms-3">${currentRestaurant.phone}</span>
                </p>
            ` : ''}
            ${currentRestaurant.email ? `
                <p class="mb-2">
                    <i class="fas fa-envelope me-2 text-muted"></i>
                    <strong>Email:</strong><br>
                    <span class="ms-3">${currentRestaurant.email}</span>
                </p>
            ` : ''}
            <p class="mb-0">
                <i class="fas fa-clock me-2 text-muted"></i>
                <strong>Hours:</strong><br>
                <span class="ms-3">${currentRestaurant.timings}</span>
            </p>
        </div>

        <div class="mb-4">
            <h6 class="mb-3"><i class="fas fa-chart-bar me-2 text-success"></i>Restaurant Stats</h6>
            <div class="row text-center">
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-warning">${currentRestaurant.rating || 'N/A'}</strong>
                        <br><small class="text-muted">Rating</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-info">${currentRestaurant.totalReviews || 0}</strong>
                        <br><small class="text-muted">Reviews</small>
                    </div>
                </div>
                <div class="col-4">
                    <div class="border rounded p-2">
                        <strong class="text-success">${restaurantMenuItems.length}</strong>
                        <br><small class="text-muted">Menu Items</small>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function displayRestaurantReviews() {
    const reviewsContainer = document.getElementById('restaurantReviews');
    
    if (restaurantReviews.length === 0) {
        reviewsContainer.innerHTML = `
            <p class="text-muted text-center">
                <i class="fas fa-star-o fa-2x mb-2 d-block"></i>
                No reviews yet
            </p>
        `;
        return;
    }

    // Show latest 5 reviews
    const recentReviews = restaurantReviews.slice(0, 5);
    
    reviewsContainer.innerHTML = recentReviews.map(review => `
        <div class="border-bottom pb-3 mb-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                    <strong>${review.userName}</strong>
                    <div class="rating">
                        ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                        <span class="text-muted ms-1">${review.rating}/5</span>
                    </div>
                </div>
                <small class="text-muted">${app.formatDate(review.createdAt)}</small>
            </div>
            ${review.comment ? `<p class="text-muted small mb-0">${review.comment}</p>` : ''}
        </div>
    `).join('');

    if (restaurantReviews.length > 5) {
        reviewsContainer.innerHTML += `
            <div class="text-center">
                <button class="btn btn-outline-secondary btn-sm" onclick="showAllReviews()">
                    View All ${restaurantReviews.length} Reviews
                </button>
            </div>
        `;
    }
}

function setupCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    if (!categoryFilter) return;

    // Get unique categories from menu items
    const categories = [...new Set(restaurantMenuItems.map(item => item.category))];
    
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    categories.forEach(category => {
        categoryFilter.innerHTML += `<option value="${category}">${category}</option>`;
    });
}

function displayMenuItems(filteredItems = null) {
    const container = document.getElementById('menuItemsContainer');
    if (!container) return;

    const itemsToShow = filteredItems || restaurantMenuItems;

    if (itemsToShow.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-utensils fa-3x text-muted mb-3"></i>
                <h5>No menu items found</h5>
                <p class="text-muted">Try adjusting your filters.</p>
            </div>
        `;
        return;
    }

    // Group items by category
    const itemsByCategory = itemsToShow.reduce((groups, item) => {
        const category = item.category;
        if (!groups[category]) {
            groups[category] = [];
        }
        groups[category].push(item);
        return groups;
    }, {});

    container.innerHTML = Object.entries(itemsByCategory).map(([category, items]) => `
        <div class="category-section mb-5">
            <h4 class="category-title mb-3 pb-2 border-bottom">
                <i class="fas fa-utensils me-2 text-warning"></i>${category}
            </h4>
            <div class="row g-4">
                ${items.map(item => `
                    <div class="col-12">
                        <div class="card h-100 ${!item.isAvailable ? 'bg-secondary bg-opacity-25' : ''}">
                            <div class="card-body">
                                <div class="row align-items-center">
                                    <div class="col-md-8">
                                        <div class="d-flex align-items-start justify-content-between">
                                            <div class="flex-grow-1">
                                                <h6 class="card-title mb-1">
                                                    ${item.name}
                                                    ${item.isVegetarian ? '<i class="fas fa-leaf text-success ms-2" title="Vegetarian"></i>' : ''}
                                                </h6>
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
                                        <h5 class="text-warning mb-2">${app.formatCurrency(item.price)}</h5>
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
                `).join('')}
            </div>
        </div>
    `).join('');
}

function setupFilters() {
    const categoryFilter = document.getElementById('categoryFilter');
    const vegetarianOnly = document.getElementById('vegetarianOnly');

    [categoryFilter, vegetarianOnly].forEach(element => {
        if (element) {
            element.addEventListener('change', applyFilters);
        }
    });
}

function applyFilters() {
    const category = document.getElementById('categoryFilter')?.value || '';
    const vegetarianOnly = document.getElementById('vegetarianOnly')?.checked || false;

    let filteredItems = restaurantMenuItems;

    // Category filter
    if (category) {
        filteredItems = filteredItems.filter(item => item.category === category);
    }

    // Vegetarian filter
    if (vegetarianOnly) {
        filteredItems = filteredItems.filter(item => item.isVegetarian);
    }

    displayMenuItems(filteredItems);
}

let selectedMenuItem = null;

function openAddToCartModal(itemId) {
    if (!app.isAuthenticated()) {
        app.showAlert('Please login to add items to cart', 'warning');
        setTimeout(() => {
            window.location.href = `login.html?return=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }, 2000);
        return;
    }

    selectedMenuItem = restaurantMenuItems.find(item => item.id === itemId);
    if (!selectedMenuItem) return;

    const modal = document.getElementById('addToCartModal');
    const itemInfo = document.getElementById('selectedItemInfo');
    
    itemInfo.innerHTML = `
        <div class="border rounded p-3 mb-3">
            <h6 class="mb-1">${selectedMenuItem.name}</h6>
            <p class="text-muted small mb-1">${currentRestaurant.name}</p>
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

    const cartItem = {
        id: selectedMenuItem.id,
        menuItemId: selectedMenuItem.id,
        name: selectedMenuItem.name,
        price: selectedMenuItem.price,
        quantity: quantity,
        restaurantId: selectedMenuItem.restaurantId,
        restaurantName: currentRestaurant.name,
        specialInstructions: specialInstructions,
        isVegetarian: selectedMenuItem.isVegetarian,
        category: selectedMenuItem.category
    };

    app.addToCart(cartItem);

    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('addToCartModal'));
    modal.hide();
}

function showAllReviews() {
    alert(`All Reviews for ${currentRestaurant.name}:\n\n` + 
          restaurantReviews.map(review => 
              `${review.userName} - ${review.rating}/5 stars\n${review.comment || 'No comment'}\n${new Date(review.createdAt).toLocaleDateString()}`
          ).join('\n\n'));
}

// Make functions available globally
window.openAddToCartModal = openAddToCartModal;
window.showAllReviews = showAllReviews;
