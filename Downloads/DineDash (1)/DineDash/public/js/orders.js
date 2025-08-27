
// Orders functionality

let allOrders = [];
let selectedOrder = null;

document.addEventListener('DOMContentLoaded', function() {
    if (!app.checkAuth()) return;
    
    initializeOrdersPage();
});

function initializeOrdersPage() {
    loadOrders();
    setupFilters();
    setupOrderModals();
}

async function loadOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;

    app.showLoading('ordersContainer');

    try {
        const response = await fetch(`${app.API_BASE_URL}/orders`, {
            headers: app.getAuthHeaders()
        });

        if (response.ok) {
            allOrders = await response.json();
            displayOrders(allOrders);
        } else {
            throw new Error('Failed to load orders');
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        container.innerHTML = '<div class="alert alert-danger">Error loading orders. Please try again later.</div>';
    }
}

function displayOrders(orders) {
    const container = document.getElementById('ordersContainer');
    if (!container) return;

    if (orders.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-shopping-bag fa-3x text-muted mb-3"></i>
                <h4>No orders found</h4>
                <p class="text-muted mb-3">You haven't placed any orders yet.</p>
                <a href="menu.html" class="btn btn-warning">
                    <i class="fas fa-utensils me-2"></i>Order Now
                </a>
            </div>
        `;
        return;
    }

    // Sort orders by creation date (newest first)
    const sortedOrders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = sortedOrders.map(order => `
        <div class="card mb-3">
            <div class="card-body">
                <div class="row align-items-center">
                    <div class="col-md-8">
                        <div class="d-flex align-items-center mb-2">
                            <h6 class="mb-0 me-3">Order #${order.id}</h6>
                            <span class="badge ${app.getStatusBadgeClass(order.deliveryStatus)} me-2">
                                ${order.deliveryStatus.replace('_', ' ').toUpperCase()}
                            </span>
                            <small class="text-muted">${app.formatDate(order.createdAt)}</small>
                        </div>
                        <p class="text-muted mb-1">
                            <i class="fas fa-store me-2"></i>${order.restaurantName}
                        </p>
                        <p class="text-muted mb-1">
                            <i class="fas fa-box me-2"></i>${order.items.length} item(s) • ${app.formatCurrency(order.totalAmount)}
                        </p>
                        <p class="text-muted small mb-0">
                            <i class="fas fa-map-marker-alt me-2"></i>${order.deliveryAddress}
                        </p>
                    </div>
                    <div class="col-md-4 text-md-end">
                        <div class="btn-group-vertical gap-2">
                            <button class="btn btn-outline-primary btn-sm" onclick="viewOrderDetails('${order.id}')">
                                <i class="fas fa-eye me-2"></i>View Details
                            </button>
                            ${canCancelOrder(order) ? `
                                <button class="btn btn-outline-danger btn-sm" onclick="showCancelConfirm('${order.id}')">
                                    <i class="fas fa-times me-2"></i>Cancel Order
                                </button>
                            ` : ''}
                            ${canReviewOrder(order) ? `
                                <button class="btn btn-outline-warning btn-sm" onclick="openReviewModal('${order.id}')">
                                    <i class="fas fa-star me-2"></i>Write Review
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
                
                ${order.deliveryStatus === 'out_for_delivery' || order.deliveryStatus === 'preparing' ? `
                    <div class="mt-3">
                        <div class="progress">
                            <div class="progress-bar bg-warning progress-bar-striped progress-bar-animated" 
                                 role="progressbar" style="width: ${getOrderProgress(order.deliveryStatus)}%">
                            </div>
                        </div>
                        <small class="text-muted">
                            ${order.estimatedDeliveryTime ? `Estimated delivery: ${new Date(order.estimatedDeliveryTime).toLocaleTimeString()}` : ''}
                        </small>
                    </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function setupFilters() {
    const statusFilter = document.getElementById('statusFilter');
    const dateFilter = document.getElementById('dateFilter');
    const refreshBtn = document.getElementById('refreshOrders');

    if (statusFilter) {
        statusFilter.addEventListener('change', applyFilters);
    }

    if (dateFilter) {
        dateFilter.addEventListener('change', applyFilters);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadOrders);
    }
}

function applyFilters() {
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    const dateFilter = document.getElementById('dateFilter')?.value || '';

    let filteredOrders = allOrders;

    // Status filter
    if (statusFilter) {
        filteredOrders = filteredOrders.filter(order => 
            order.orderStatus === statusFilter || order.deliveryStatus === statusFilter
        );
    }

    // Date filter
    if (dateFilter) {
        const now = new Date();
        let startDate = new Date();

        switch (dateFilter) {
            case 'today':
                startDate.setHours(0, 0, 0, 0);
                break;
            case 'week':
                startDate.setDate(now.getDate() - 7);
                break;
            case 'month':
                startDate.setMonth(now.getMonth() - 1);
                break;
        }

        filteredOrders = filteredOrders.filter(order => 
            new Date(order.createdAt) >= startDate
        );
    }

    displayOrders(filteredOrders);
}

function viewOrderDetails(orderId) {
    selectedOrder = allOrders.find(order => order.id === orderId);
    if (!selectedOrder) return;

    const modalContent = document.getElementById('orderDetailsContent');
    modalContent.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6><i class="fas fa-info-circle me-2"></i>Order Information</h6>
                <table class="table table-sm">
                    <tr><td><strong>Order ID:</strong></td><td>#${selectedOrder.id}</td></tr>
                    <tr><td><strong>Restaurant:</strong></td><td>${selectedOrder.restaurantName}</td></tr>
                    <tr><td><strong>Status:</strong></td><td>
                        <span class="badge ${app.getStatusBadgeClass(selectedOrder.deliveryStatus)}">
                            ${selectedOrder.deliveryStatus.replace('_', ' ').toUpperCase()}
                        </span>
                    </td></tr>
                    <tr><td><strong>Payment:</strong></td><td>
                        ${selectedOrder.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Online Payment'}
                        <span class="badge ${selectedOrder.paymentStatus === 'completed' ? 'bg-success' : 'bg-warning'}">
                            ${selectedOrder.paymentStatus}
                        </span>
                    </td></tr>
                    <tr><td><strong>Order Date:</strong></td><td>${app.formatDate(selectedOrder.createdAt)}</td></tr>
                    ${selectedOrder.estimatedDeliveryTime ? `
                        <tr><td><strong>Est. Delivery:</strong></td><td>${new Date(selectedOrder.estimatedDeliveryTime).toLocaleString()}</td></tr>
                    ` : ''}
                </table>
            </div>
            <div class="col-md-6">
                <h6><i class="fas fa-map-marker-alt me-2"></i>Delivery Address</h6>
                <p class="border rounded p-2 bg-light bg-opacity-10">${selectedOrder.deliveryAddress}</p>
            </div>
        </div>

        <hr>

        <h6><i class="fas fa-utensils me-2"></i>Order Items</h6>
        <div class="table-responsive">
            <table class="table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    ${selectedOrder.items.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td>${item.quantity}</td>
                            <td>${app.formatCurrency(item.price)}</td>
                            <td>${app.formatCurrency(item.subtotal)}</td>
                        </tr>
                    `).join('')}
                </tbody>
                <tfoot>
                    <tr>
                        <th colspan="3">Total Amount</th>
                        <th>${app.formatCurrency(selectedOrder.totalAmount)}</th>
                    </tr>
                </tfoot>
            </table>
        </div>
    `;

    // Setup modal buttons
    const cancelBtn = document.getElementById('cancelOrderBtn');
    const reviewBtn = document.getElementById('reviewOrderBtn');

    if (canCancelOrder(selectedOrder)) {
        cancelBtn.classList.remove('d-none');
        cancelBtn.onclick = () => cancelOrder(selectedOrder.id);
    } else {
        cancelBtn.classList.add('d-none');
    }

    if (canReviewOrder(selectedOrder)) {
        reviewBtn.classList.remove('d-none');
        reviewBtn.onclick = () => {
            const orderModal = bootstrap.Modal.getInstance(document.getElementById('orderDetailsModal'));
            orderModal.hide();
            openReviewModal(selectedOrder.id);
        };
    } else {
        reviewBtn.classList.add('d-none');
    }

    const modal = new bootstrap.Modal(document.getElementById('orderDetailsModal'));
    modal.show();
}

function setupOrderModals() {
    // Setup review modal
    const submitReviewBtn = document.getElementById('submitReview');
    if (submitReviewBtn) {
        submitReviewBtn.addEventListener('click', submitReview);
    }

    // Setup rating stars
    const ratingStars = document.querySelectorAll('#ratingStars i');
    ratingStars.forEach(star => {
        star.addEventListener('click', function() {
            const rating = parseInt(this.dataset.rating);
            setRating(rating);
        });

        star.addEventListener('mouseenter', function() {
            const rating = parseInt(this.dataset.rating);
            highlightStars(rating);
        });
    });

    const ratingContainer = document.getElementById('ratingStars');
    if (ratingContainer) {
        ratingContainer.addEventListener('mouseleave', function() {
            const currentRating = document.getElementById('rating').value;
            highlightStars(parseInt(currentRating) || 0);
        });
    }
}

function openReviewModal(orderId) {
    selectedOrder = allOrders.find(order => order.id === orderId);
    if (!selectedOrder) return;

    document.getElementById('reviewRestaurantId').value = selectedOrder.restaurantId;
    document.getElementById('reviewOrderId').value = selectedOrder.id;
    document.getElementById('reviewComment').value = '';
    document.getElementById('rating').value = '0';
    
    // Reset stars
    highlightStars(0);

    const modal = new bootstrap.Modal(document.getElementById('reviewModal'));
    modal.show();
}

function setRating(rating) {
    document.getElementById('rating').value = rating;
    highlightStars(rating);
}

function highlightStars(rating) {
    const stars = document.querySelectorAll('#ratingStars i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.remove('far');
            star.classList.add('fas', 'text-warning');
        } else {
            star.classList.remove('fas', 'text-warning');
            star.classList.add('far');
        }
    });
}

async function submitReview() {
    const restaurantId = document.getElementById('reviewRestaurantId').value;
    const orderId = document.getElementById('reviewOrderId').value;
    const rating = document.getElementById('rating').value;
    const comment = document.getElementById('reviewComment').value.trim();
    const alertDiv = document.getElementById('reviewAlert');

    if (!rating || rating === '0') {
        showReviewAlert('Please select a rating', 'danger');
        return;
    }

    const submitBtn = document.getElementById('submitReview');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Submitting...';

    try {
        const response = await fetch(`${app.API_BASE_URL}/reviews`, {
            method: 'POST',
            headers: app.getAuthHeaders(),
            body: JSON.stringify({
                restaurantId,
                orderId,
                rating: parseInt(rating),
                comment
            })
        });

        const result = await response.json();

        if (response.ok) {
            showReviewAlert('Review submitted successfully!', 'success');
            setTimeout(() => {
                const modal = bootstrap.Modal.getInstance(document.getElementById('reviewModal'));
                modal.hide();
                loadOrders(); // Reload orders to update review status
            }, 1500);
        } else {
            showReviewAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Submit review error:', error);
        showReviewAlert('Failed to submit review. Please try again.', 'danger');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    }
}

function showReviewAlert(message, type) {
    const alertDiv = document.getElementById('reviewAlert');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.classList.remove('d-none');

    if (type === 'success') {
        setTimeout(() => alertDiv.classList.add('d-none'), 3000);
    }
}

async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order?')) return;

    try {
        const response = await fetch(`${app.API_BASE_URL}/orders/${orderId}/cancel`, {
            method: 'PUT',
            headers: app.getAuthHeaders()
        });

        const result = await response.json();

        if (response.ok) {
            app.showAlert('Order cancelled successfully', 'success');
            loadOrders();
            
            // Close order details modal if open
            const modal = bootstrap.Modal.getInstance(document.getElementById('orderDetailsModal'));
            if (modal) modal.hide();
        } else {
            app.showAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Cancel order error:', error);
        app.showAlert('Failed to cancel order. Please try again.', 'danger');
    }
}

// Utility functions
function canCancelOrder(order) {
    return order.deliveryStatus === 'preparing' || order.deliveryStatus === 'confirmed';
}

function canReviewOrder(order) {
    return order.deliveryStatus === 'delivered';
}

function getOrderProgress(status) {
    const progressMap = {
        'confirmed': 25,
        'preparing': 50,
        'out_for_delivery': 75,
        'delivered': 100
    };
    return progressMap[status] || 0;
}

function showCancelConfirm(orderId) {
    if (confirm('Are you sure you want to cancel this order?')) {
        cancelOrder(orderId);
    }
}

// Make functions available globally
window.viewOrderDetails = viewOrderDetails;
window.openReviewModal = openReviewModal;
window.showCancelConfirm = showCancelConfirm;
