// Admin functionality

let dashboardData = null;
let allUsers = [];
let allRestaurants = [];
let allMenuItems = [];
let allOrders = [];
let allReviews = [];

document.addEventListener('DOMContentLoaded', function() {
    if (!app.checkAdminAuth()) return;
    
    initializeAdminPanel();
});

function initializeAdminPanel() {
    setupTabs();
    loadDashboardData();
    setupModals();
}

function setupTabs() {
    const tabs = document.querySelectorAll('#adminTabs button[data-bs-toggle="tab"]');
    tabs.forEach(tab => {
        tab.addEventListener('shown.bs.tab', function(event) {
            const targetId = event.target.getAttribute('data-bs-target').substring(1);
            loadTabContent(targetId);
        });
    });
}

async function loadTabContent(tabId) {
    switch (tabId) {
        case 'dashboard':
            await loadDashboardData();
            break;
        case 'restaurants':
            await loadRestaurants();
            break;
        case 'menu':
            await loadMenuItems();
            break;
        case 'orders':
            await loadOrders();
            break;
        case 'users':
            await loadUsers();
            break;
        case 'reviews':
            await loadReviews();
            break;
    }
}

async function loadDashboardData() {
    const container = document.getElementById('recentOrdersContainer');
    if (!container) return;

    app.showLoading('recentOrdersContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/dashboard`, {
            headers: app.getAuthHeaders()
        });

        if (response.ok) {
            dashboardData = await response.json();
            updateDashboardStats(dashboardData.stats);
            displayRecentOrders(dashboardData.recentOrders);
        } else {
            throw new Error('Failed to load dashboard data');
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading dashboard data.</div>';
    }
}

function updateDashboardStats(stats) {
    document.getElementById('totalUsers').textContent = stats.totalUsers || 0;
    document.getElementById('totalRestaurants').textContent = stats.totalRestaurants || 0;
    document.getElementById('totalOrders').textContent = stats.totalOrders || 0;
    document.getElementById('totalRevenue').textContent = app.formatCurrency(stats.totalRevenue || 0);
}

function displayRecentOrders(orders) {
    const container = document.getElementById('recentOrdersContainer');
    
    if (!orders || orders.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No recent orders</p>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Restaurant</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>#${order.id}</td>
                            <td>${order.restaurantName}</td>
                            <td>${app.formatCurrency(order.totalAmount)}</td>
                            <td>
                                <span class="badge ${app.getStatusBadgeClass(order.deliveryStatus)}">
                                    ${order.deliveryStatus.replace('_', ' ')}
                                </span>
                            </td>
                            <td>${app.formatDate(order.createdAt)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function loadRestaurants() {
    const container = document.getElementById('restaurantsContainer');
    if (!container) return;

    app.showLoading('restaurantsContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/restaurants`);
        allRestaurants = await response.json();
        displayRestaurants();
    } catch (error) {
        console.error('Error loading restaurants:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading restaurants.</div>';
    }
}

function displayRestaurants() {
    const container = document.getElementById('restaurantsContainer');
    
    if (allRestaurants.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No restaurants found</p>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Location</th>
                        <th>Phone</th>
                        <th>Rating</th>
                        <th>Timings</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${allRestaurants.map(restaurant => `
                        <tr>
                            <td>${restaurant.name}</td>
                            <td>${restaurant.location}</td>
                            <td>${restaurant.phone}</td>
                            <td>
                                <i class="fas fa-star text-warning"></i> 
                                ${restaurant.rating || 'N/A'}
                                ${restaurant.totalReviews ? `(${restaurant.totalReviews})` : ''}
                            </td>
                            <td>${restaurant.timings}</td>
                            <td>
                                <button class="btn btn-sm btn-outline-primary me-1" onclick="editRestaurant('${restaurant.id}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-danger" onclick="deleteRestaurant('${restaurant.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function loadMenuItems() {
    const container = document.getElementById('menuItemsContainer');
    if (!container) return;

    app.showLoading('menuItemsContainer');

    try {
        const [menuResponse, restaurantsResponse] = await Promise.all([
            fetch(`${app.API_BASE_URL}/menu`),
            fetch(`${app.API_BASE_URL}/restaurants`)
        ]);

        allMenuItems = await menuResponse.json();
        allRestaurants = await restaurantsResponse.json();
        
        // Populate restaurant dropdown in modal
        populateRestaurantDropdown();
        displayMenuItems();
    } catch (error) {
        console.error('Error loading menu items:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading menu items.</div>';
    }
}

function displayMenuItems() {
    const container = document.getElementById('menuItemsContainer');
    
    if (allMenuItems.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No menu items found</p>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Restaurant</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Rating</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${allMenuItems.map(item => {
                        const restaurant = allRestaurants.find(r => r.id === item.restaurantId);
                        return `
                            <tr>
                                <td>
                                    ${item.name}
                                    ${item.isVegetarian ? '<i class="fas fa-leaf text-success ms-1" title="Vegetarian"></i>' : ''}
                                </td>
                                <td>${restaurant?.name || 'Unknown'}</td>
                                <td><span class="badge bg-secondary">${item.category}</span></td>
                                <td>${app.formatCurrency(item.price)}</td>
                                <td>
                                    <span class="badge ${item.isAvailable ? 'bg-success' : 'bg-danger'}">
                                        ${item.isAvailable ? 'Available' : 'Unavailable'}
                                    </span>
                                </td>
                                <td>
                                    <i class="fas fa-star text-warning"></i> 
                                    ${item.rating || 'N/A'}
                                    ${item.totalReviews ? `(${item.totalReviews})` : ''}
                                </td>
                                <td>
                                    <button class="btn btn-sm btn-outline-primary me-1" onclick="editMenuItem('${item.id}')">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn btn-sm btn-outline-danger" onclick="deleteMenuItem('${item.id}')">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function loadOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;

    app.showLoading('ordersContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/orders`, {
            headers: app.getAuthHeaders()
        });

        allOrders = await response.json();
        displayOrders();
    } catch (error) {
        console.error('Error loading orders:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading orders.</div>';
    }
}

function displayOrders() {
    const container = document.getElementById('ordersContainer');
    
    if (allOrders.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No orders found</p>';
        return;
    }

    // Sort orders by creation date (newest first)
    const sortedOrders = allOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Order ID</th>
                        <th>Restaurant</th>
                        <th>Customer</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Payment</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedOrders.slice(0, 50).map(order => `
                        <tr>
                            <td>#${order.id}</td>
                            <td>${order.restaurantName}</td>
                            <td>User ${order.userId}</td>
                            <td>${app.formatCurrency(order.totalAmount)}</td>
                            <td>
                                <select class="form-select form-select-sm" onchange="updateOrderStatus('${order.id}', this.value)">
                                    <option value="confirmed" ${order.deliveryStatus === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                                    <option value="preparing" ${order.deliveryStatus === 'preparing' ? 'selected' : ''}>Preparing</option>
                                    <option value="out_for_delivery" ${order.deliveryStatus === 'out_for_delivery' ? 'selected' : ''}>Out for Delivery</option>
                                    <option value="delivered" ${order.deliveryStatus === 'delivered' ? 'selected' : ''}>Delivered</option>
                                    <option value="cancelled" ${order.deliveryStatus === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                                </select>
                            </td>
                            <td>
                                <span class="badge ${order.paymentStatus === 'completed' ? 'bg-success' : 'bg-warning'}">
                                    ${order.paymentMethod === 'COD' ? 'COD' : 'Online'}
                                </span>
                            </td>
                            <td>${app.formatDate(order.createdAt)}</td>
                            <td>
                                <button class="btn btn-sm btn-outline-info" onclick="viewOrderDetails('${order.id}')">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function loadUsers() {
    const container = document.getElementById('usersContainer');
    if (!container) return;

    app.showLoading('usersContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/users`, {
            headers: app.getAuthHeaders()
        });

        allUsers = await response.json();
        displayUsers();
    } catch (error) {
        console.error('Error loading users:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading users.</div>';
    }
}

function displayUsers() {
    const container = document.getElementById('usersContainer');
    
    if (allUsers.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No users found</p>';
        return;
    }

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>Username</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Joined</th>
                        <th>Profile</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${allUsers.map(user => `
                        <tr>
                            <td>${user.username}</td>
                            <td>${user.email}</td>
                            <td>
                                <select class="form-select form-select-sm" onchange="updateUserRole('${user.id}', this.value)">
                                    <option value="customer" ${user.role === 'customer' ? 'selected' : ''}>Customer</option>
                                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
                                </select>
                            </td>
                            <td>${app.formatDate(user.createdAt)}</td>
                            <td>
                                ${user.profile?.phone ? `<i class="fas fa-phone me-1"></i>${user.profile.phone}<br>` : ''}
                                ${user.profile?.address ? `<i class="fas fa-map-marker-alt me-1"></i>${user.profile.address.substring(0, 30)}...` : 'No profile info'}
                            </td>
                            <td>
                                <button class="btn btn-sm btn-outline-danger" onclick="deleteUser('${user.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function loadReviews() {
    const container = document.getElementById('reviewsContainer');
    if (!container) return;

    app.showLoading('reviewsContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/reviews`, {
            headers: app.getAuthHeaders()
        });

        allReviews = await response.json();
        displayReviews();
    } catch (error) {
        console.error('Error loading reviews:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading reviews.</div>';
    }
}

function displayReviews() {
    const container = document.getElementById('reviewsContainer');
    
    if (allReviews.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">No reviews found</p>';
        return;
    }

    // Sort reviews by creation date (newest first)
    const sortedReviews = allReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Restaurant/Item</th>
                        <th>Rating</th>
                        <th>Comment</th>
                        <th>Date</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedReviews.slice(0, 50).map(review => {
                        const restaurant = allRestaurants.find(r => r.id === review.restaurantId);
                        const menuItem = allMenuItems.find(m => m.id === review.menuItemId);
                        const target = restaurant ? restaurant.name : (menuItem ? menuItem.name : 'Unknown');
                        
                        return `
                            <tr>
                                <td>${review.userName}</td>
                                <td>${target}</td>
                                <td>
                                    ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                                    <span class="text-muted">(${review.rating}/5)</span>
                                </td>
                                <td>${review.comment ? review.comment.substring(0, 100) + '...' : 'No comment'}</td>
                                <td>${app.formatDate(review.createdAt)}</td>
                                <td>
                                    <button class="btn btn-sm btn-outline-danger" onclick="deleteReview('${review.id}')">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        </div>
    `;
}

function setupModals() {
    // Restaurant modal
    const saveRestaurantBtn = document.getElementById('saveRestaurant');
    if (saveRestaurantBtn) {
        saveRestaurantBtn.addEventListener('click', saveRestaurant);
    }

    // Menu item modal
    const saveMenuItemBtn = document.getElementById('saveMenuItem');
    if (saveMenuItemBtn) {
        saveMenuItemBtn.addEventListener('click', saveMenuItem);
    }
}

// Restaurant Management
function editRestaurant(restaurantId) {
    const restaurant = allRestaurants.find(r => r.id === restaurantId);
    if (!restaurant) return;

    document.getElementById('restaurantId').value = restaurant.id;
    document.getElementById('restaurantName').value = restaurant.name;
    document.getElementById('restaurantLocation').value = restaurant.location;
    document.getElementById('restaurantPhone').value = restaurant.phone;
    document.getElementById('restaurantEmail').value = restaurant.email || '';
    document.getElementById('restaurantTimings').value = restaurant.timings || '';
    document.getElementById('restaurantDescription').value = restaurant.description || '';

    document.getElementById('restaurantModalTitle').textContent = 'Edit Restaurant';

    const modal = new bootstrap.Modal(document.getElementById('restaurantModal'));
    modal.show();
}

async function saveRestaurant() {
    const form = document.getElementById('restaurantForm');
    const alertDiv = document.getElementById('restaurantAlert');

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const restaurantId = document.getElementById('restaurantId').value;
    const restaurantData = {
        name: document.getElementById('restaurantName').value,
        location: document.getElementById('restaurantLocation').value,
        phone: document.getElementById('restaurantPhone').value,
        email: document.getElementById('restaurantEmail').value,
        timings: document.getElementById('restaurantTimings').value,
        description: document.getElementById('restaurantDescription').value
    };

    const isEdit = restaurantId !== '';
    const url = isEdit ? `${app.API_BASE_URL}/restaurants/${restaurantId}` : `${app.API_BASE_URL}/restaurants`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: app.getAuthHeaders(),
            body: JSON.stringify(restaurantData)
        });

        const result = await response.json();

        if (response.ok) {
            showModalAlert('restaurantAlert', result.message, 'success');
            setTimeout(() => {
                const modal = bootstrap.Modal.getInstance(document.getElementById('restaurantModal'));
                modal.hide();
                loadRestaurants();
            }, 1500);
        } else {
            showModalAlert('restaurantAlert', result.error, 'danger');
        }
    } catch (error) {
        console.error('Save restaurant error:', error);
        showModalAlert('restaurantAlert', 'Failed to save restaurant', 'danger');
    }
}

async function deleteRestaurant(restaurantId) {
    if (!confirm('Are you sure you want to delete this restaurant? This action cannot be undone.')) return;

    try {
        const response = await fetch(`${app.API_BASE_URL}/restaurants/${restaurantId}`, {
            method: 'DELETE',
            headers: app.getAuthHeaders()
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert(result.message, 'success');
            loadRestaurants();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Delete restaurant error:', error);
        app.showAlert('Failed to delete restaurant', 'danger');
    }
}

// Menu Item Management
function populateRestaurantDropdown() {
    const select = document.getElementById('menuItemRestaurant');
    if (!select) return;

    select.innerHTML = '<option value="">Select Restaurant</option>';
    allRestaurants.forEach(restaurant => {
        select.innerHTML += `<option value="${restaurant.id}">${restaurant.name}</option>`;
    });
}

function editMenuItem(itemId) {
    const item = allMenuItems.find(m => m.id === itemId);
    if (!item) return;

    document.getElementById('menuItemId').value = item.id;
    document.getElementById('menuItemName').value = item.name;
    document.getElementById('menuItemDescription').value = item.description || '';
    document.getElementById('menuItemPrice').value = item.price;
    document.getElementById('menuItemCategory').value = item.category;
    document.getElementById('menuItemRestaurant').value = item.restaurantId;
    document.getElementById('menuItemVegetarian').checked = item.isVegetarian;
    document.getElementById('menuItemAvailable').checked = item.isAvailable;

    document.getElementById('menuItemModalTitle').textContent = 'Edit Menu Item';

    const modal = new bootstrap.Modal(document.getElementById('menuItemModal'));
    modal.show();
}

async function saveMenuItem() {
    const form = document.getElementById('menuItemForm');
    const alertDiv = document.getElementById('menuItemAlert');

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const itemId = document.getElementById('menuItemId').value;
    const itemData = {
        name: document.getElementById('menuItemName').value,
        description: document.getElementById('menuItemDescription').value,
        price: parseFloat(document.getElementById('menuItemPrice').value),
        category: document.getElementById('menuItemCategory').value,
        restaurantId: document.getElementById('menuItemRestaurant').value,
        isVegetarian: document.getElementById('menuItemVegetarian').checked,
        isAvailable: document.getElementById('menuItemAvailable').checked
    };

    const isEdit = itemId !== '';
    const url = isEdit ? `${app.API_BASE_URL}/menu/${itemId}` : `${app.API_BASE_URL}/menu`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
        const response = await fetch(url, {
            method,
            headers: app.getAuthHeaders(),
            body: JSON.stringify(itemData)
        });

        const result = await response.json();

        if (response.ok) {
            showModalAlert('menuItemAlert', result.message, 'success');
            setTimeout(() => {
                const modal = bootstrap.Modal.getInstance(document.getElementById('menuItemModal'));
                modal.hide();
                loadMenuItems();
            }, 1500);
        } else {
            showModalAlert('menuItemAlert', result.error, 'danger');
        }
    } catch (error) {
        console.error('Save menu item error:', error);
        showModalAlert('menuItemAlert', 'Failed to save menu item', 'danger');
    }
}

async function deleteMenuItem(itemId) {
    if (!confirm('Are you sure you want to delete this menu item?')) return;

    try {
        const response = await fetch(`${app.API_BASE_URL}/menu/${itemId}`, {
            method: 'DELETE',
            headers: app.getAuthHeaders()
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert(result.message, 'success');
            loadMenuItems();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Delete menu item error:', error);
        app.showAlert('Failed to delete menu item', 'danger');
    }
}

// Order Management
async function updateOrderStatus(orderId, status) {
    try {
        const response = await fetch(`${app.API_BASE_URL}/orders/${orderId}/status`, {
            method: 'PUT',
            headers: app.getAuthHeaders(),
            body: JSON.stringify({ deliveryStatus: status })
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert('Order status updated successfully', 'success');
            loadOrders();
        } else {
            app.showAlert(result.error, 'danger');
            loadOrders(); // Reload to reset the dropdown
        }
    } catch (error) {
        console.error('Update order status error:', error);
        app.showAlert('Failed to update order status', 'danger');
        loadOrders(); // Reload to reset the dropdown
    }
}

function viewOrderDetails(orderId) {
    const order = allOrders.find(o => o.id === orderId);
    if (!order) return;

    alert(`Order Details:\n\nOrder ID: #${order.id}\nRestaurant: ${order.restaurantName}\nItems: ${order.items.length}\nTotal: ${app.formatCurrency(order.totalAmount)}\nStatus: ${order.deliveryStatus}\nAddress: ${order.deliveryAddress}`);
}

// User Management
async function updateUserRole(userId, role) {
    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/users/${userId}/role`, {
            method: 'PUT',
            headers: app.getAuthHeaders(),
            body: JSON.stringify({ role })
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert('User role updated successfully', 'success');
        } else {
            app.showAlert(result.error, 'danger');
            loadUsers(); // Reload to reset the dropdown
        }
    } catch (error) {
        console.error('Update user role error:', error);
        app.showAlert('Failed to update user role', 'danger');
        loadUsers(); // Reload to reset the dropdown
    }
}

async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/users/${userId}`, {
            method: 'DELETE',
            headers: app.getAuthHeaders()
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert(result.message, 'success');
            loadUsers();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Delete user error:', error);
        app.showAlert('Failed to delete user', 'danger');
    }
}

// Review Management
async function deleteReview(reviewId) {
    if (!confirm('Are you sure you want to delete this review?')) return;

    try {
        const response = await fetch(`${app.API_BASE_URL}/admin/reviews/${reviewId}`, {
            method: 'DELETE',
            headers: app.getAuthHeaders()
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert(result.message, 'success');
            loadReviews();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Delete review error:', error);
        app.showAlert('Failed to delete review', 'danger');
    }
}

// Utility functions
function showModalAlert(alertId, message, type) {
    const alertDiv = document.getElementById(alertId);
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.classList.remove('d-none');

    if (type === 'success') {
        setTimeout(() => alertDiv.classList.add('d-none'), 3000);
    }
}

// Reset modals when they're closed
document.addEventListener('hidden.bs.modal', function(e) {
    const forms = e.target.querySelectorAll('form');
    forms.forEach(form => {
        form.reset();
        form.classList.remove('was-validated');
    });

    const alerts = e.target.querySelectorAll('.alert');
    alerts.forEach(alert => alert.classList.add('d-none'));

    // Reset modal titles
    const restaurantModalTitle = document.getElementById('restaurantModalTitle');
    const menuItemModalTitle = document.getElementById('menuItemModalTitle');
    
    if (restaurantModalTitle) restaurantModalTitle.textContent = 'Add Restaurant';
    if (menuItemModalTitle) menuItemModalTitle.textContent = 'Add Menu Item';
});

// Make functions available globally
window.editRestaurant = editRestaurant;
window.deleteRestaurant = deleteRestaurant;
window.editMenuItem = editMenuItem;
window.deleteMenuItem = deleteMenuItem;
window.updateOrderStatus = updateOrderStatus;
window.viewOrderDetails = viewOrderDetails;
window.updateUserRole = updateUserRole;
window.deleteUser = deleteUser;
window.deleteReview = deleteReview;
