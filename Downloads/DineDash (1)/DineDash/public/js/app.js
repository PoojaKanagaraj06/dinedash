// Global configuration
const API_BASE_URL = 'http://localhost:8000/api';

// Global state
let currentUser = null;
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    loadUserInfo();
    updateCartCount();
    setupGlobalEventListeners();
}

// Authentication helpers
function isAuthenticated() {
    const token = localStorage.getItem('token');
    return token !== null;
}

function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// Load user info and update navbar
async function loadUserInfo() {
    const navbarUserInfo = document.getElementById('navbarUserInfo');
    if (!navbarUserInfo) {
        // Element not found, do nothing
        return;
    }
    if (!isAuthenticated()) {
        navbarUserInfo.innerHTML = `
            <li class="nav-item">
                <a class="nav-link" href="login.html">Login</a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="register.html">Register</a>
            </li>
        `;
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: getAuthHeaders()
        });

        if (response.ok) {
            const user = await response.json();
            currentUser = user;
            localStorage.setItem('user', JSON.stringify(user));
            
            navbarUserInfo.innerHTML = `
                <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" id="navbarDropdown" role="button" data-bs-toggle="dropdown">
                        <i class="fas fa-user-circle me-1"></i>${user.username}
                    </a>
                    <ul class="dropdown-menu">
                        <li><a class="dropdown-item" href="dashboard.html">
                            <i class="fas fa-tachometer-alt me-2"></i>Dashboard
                        </a></li>
                        <li><a class="dropdown-item" href="orders.html">
                            <i class="fas fa-shopping-bag me-2"></i>My Orders
                        </a></li>
                        ${user.role === 'admin' ? '<li><a class="dropdown-item" href="admin.html"><i class="fas fa-cog me-2"></i>Admin Panel</a></li>' : ''}
                        <li><hr class="dropdown-divider"></li>
                        <li><a class="dropdown-item" href="#" onclick="logout()">
                            <i class="fas fa-sign-out-alt me-2"></i>Logout
                        </a></li>
                    </ul>
                </li>
            `;
        } else {
            // Token might be invalid, clear it
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.reload();
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// Logout function
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('cart');
    window.location.href = 'index.html';
}

// Auth check for protected pages
function checkAuth() {
    if (!isAuthenticated()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

// Admin check for admin pages
function checkAdminAuth() {
    if (!checkAuth()) return false;
    
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
        showAlert('Access denied. Admin privileges required.', 'danger');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        return false;
    }
    return true;
}

// Cart functions
function updateCartCount() {
    const cartCountElements = document.querySelectorAll('#cartCount');
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    cartCountElements.forEach(element => {
        element.textContent = totalItems;
        element.style.display = totalItems > 0 ? 'inline' : 'none';
    });
}

function addToCart(item) {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
        existingItem.quantity += item.quantity;
        existingItem.specialInstructions = item.specialInstructions || existingItem.specialInstructions;
    } else {
        cart.push(item);
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    
    showAlert(`${item.name} added to cart!`, 'success');
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function updateCartItemQuantity(itemId, quantity) {
    const item = cart.find(cartItem => cartItem.id === itemId);
    if (item) {
        if (quantity <= 0) {
            removeFromCart(itemId);
        } else {
            item.quantity = quantity;
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartCount();
        }
    }
}

function clearCart() {
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function getCartTotal() {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

// Utility functions
function showAlert(message, type = 'info', containerId = 'alertContainer') {
    const container = document.getElementById(containerId);
    if (!container) {
        // Create temporary alert if no container found
        const tempAlert = document.createElement('div');
        tempAlert.className = `alert alert-${type} position-fixed top-0 start-50 translate-middle-x mt-3`;
        tempAlert.style.zIndex = '9999';
        tempAlert.textContent = message;
        document.body.appendChild(tempAlert);
        
        setTimeout(() => {
            document.body.removeChild(tempAlert);
        }, 3000);
        return;
    }

    const alertElement = document.createElement('div');
    alertElement.className = `alert alert-${type} alert-dismissible fade show`;
    alertElement.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    container.appendChild(alertElement);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (alertElement.parentNode) {
            alertElement.parentNode.removeChild(alertElement);
        }
    }, 5000);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getStatusBadgeClass(status) {
    const statusClasses = {
        'pending': 'bg-warning text-dark',
        'confirmed': 'bg-info',
        'preparing': 'bg-primary',
        'out_for_delivery': 'bg-warning text-dark',
        'delivered': 'bg-success',
        'cancelled': 'bg-danger'
    };
    return statusClasses[status] || 'bg-secondary';
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Setup global event listeners
function setupGlobalEventListeners() {
    // Handle quantity input changes
    document.addEventListener('change', function(e) {
        if (e.target.type === 'number' && e.target.min) {
            const min = parseInt(e.target.min);
            const max = parseInt(e.target.max) || 999;
            let value = parseInt(e.target.value);
            
            if (value < min) e.target.value = min;
            if (value > max) e.target.value = max;
        }
    });

    // Handle search inputs with debouncing
    let searchTimeout;
    document.addEventListener('input', function(e) {
        if (e.target.id && e.target.id.includes('search')) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                // Trigger search function if available
                if (typeof window.handleSearch === 'function') {
                    window.handleSearch(e.target.value);
                }
            }, 300);
        }
    });

    // Handle form submissions
    document.addEventListener('submit', function(e) {
        const submitBtn = e.target.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Processing...';
            
            // Re-enable after 3 seconds (fallback)
            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }, 3000);
        }
    });
}

// API helper functions
async function makeAPIRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error('API Request Error:', error);
        throw error;
    }
}

// Loading state helpers
function showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = `
            <div class="text-center py-4">
                <div class="spinner-border text-warning" role="status">
                    <span class="visually-hidden">Loading...</span>
                </div>
            </div>
        `;
    }
}

function hideLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        const spinner = container.querySelector('.spinner-border');
        if (spinner) {
            spinner.remove();
        }
    }
}

// Form validation helpers
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[\d\s\-\+\(\)]+$/;
    return re.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

// Export functions for use in other files
window.app = {
    API_BASE_URL,
    isAuthenticated,
    getCurrentUser,
    getAuthHeaders,
    checkAuth,
    checkAdminAuth,
    addToCart,
    removeFromCart,
    updateCartItemQuantity,
    clearCart,
    getCartTotal,
    updateCartCount,
    showAlert,
    formatCurrency,
    formatDate,
    getStatusBadgeClass,
    capitalizeFirst,
    makeAPIRequest,
    showLoading,
    hideLoading,
    validateEmail,
    validatePhone
};

// Address form HTML
const addressFormHTML = `
    <div class="mb-2">
      <input id="addressStreet" class="form-control" placeholder="Street" required>
    </div>
    <div class="mb-2">
      <input id="addressCity" class="form-control" placeholder="City" required>
    </div>
    <div class="mb-2">
      <input id="addressState" class="form-control" placeholder="State" required>
    </div>
    <div class="mb-2">
      <input id="addressZipCode" class="form-control" placeholder="Zip Code" required>
    </div>
    <div class="mb-2">
      <input id="addressCountry" class="form-control" placeholder="Country" value="US" required>
    </div>
`;
