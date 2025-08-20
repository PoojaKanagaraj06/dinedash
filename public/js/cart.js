// Cart functionality

let deliveryFee = 2.99;
let taxRate = 0.08; // 8% tax

document.addEventListener('DOMContentLoaded', function() {
    if (window.location.pathname.includes('cart.html')) {
        initializeCartPage();
    }
});

function initializeCartPage() {
    if (!app.isAuthenticated()) {
        window.location.href = 'login.html?return=cart.html';
        return;
    }
    
    loadCartItems();
    setupCheckoutModal();
}

function loadCartItems() {
    const container = document.getElementById('cartItemsContainer');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                <h4>Your cart is empty</h4>
                <p class="text-muted mb-3">Add some delicious items to get started!</p>
                <a href="menu.html" class="btn btn-warning">
                    <i class="fas fa-utensils me-2"></i>Browse Menu
                </a>
            </div>
        `;
        updateOrderSummary();
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="border rounded p-3 mb-3" id="cartItem-${item.id}">
            <div class="row align-items-center">
                <div class="col-md-6">
                    <h6 class="mb-1">${item.name}</h6>
                    <p class="text-muted small mb-1">
                        <i class="fas fa-store me-1"></i>${item.restaurantName}
                        ${item.isVegetarian ? '<i class="fas fa-leaf text-success ms-2" title="Vegetarian"></i>' : ''}
                    </p>
                    <p class="text-muted small mb-1">${app.formatCurrency(item.price)} each</p>
                    ${item.specialInstructions ? `
                        <p class="text-info small mb-0">
                            <i class="fas fa-sticky-note me-1"></i>${item.specialInstructions}
                        </p>
                    ` : ''}
                </div>
                <div class="col-md-3">
                    <div class="input-group">
                        <button class="btn btn-outline-secondary" type="button" onclick="updateQuantity('${item.id}', ${item.quantity - 1})">
                            <i class="fas fa-minus"></i>
                        </button>
                        <input type="number" class="form-control text-center" value="${item.quantity}" min="1" max="10" 
                               onchange="updateQuantity('${item.id}', this.value)">
                        <button class="btn btn-outline-secondary" type="button" onclick="updateQuantity('${item.id}', ${item.quantity + 1})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
                <div class="col-md-2 text-center">
                    <strong class="text-warning">${app.formatCurrency(item.price * item.quantity)}</strong>
                </div>
                <div class="col-md-1 text-end">
                    <button class="btn btn-outline-danger btn-sm" onclick="removeItemFromCart('${item.id}')" title="Remove item">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    updateOrderSummary();
}

function updateQuantity(itemId, newQuantity) {
    const quantity = parseInt(newQuantity);
    
    if (quantity <= 0) {
        removeItemFromCart(itemId);
        return;
    }

    if (quantity > 10) {
        app.showAlert('Maximum quantity per item is 10', 'warning');
        return;
    }

    app.updateCartItemQuantity(itemId, quantity);
    loadCartItems();
}

function removeItemFromCart(itemId) {
    app.removeFromCart(itemId);
    loadCartItems();
    app.showAlert('Item removed from cart', 'success');
}

function updateOrderSummary() {
    const subtotal = app.getCartTotal();
    const tax = subtotal * taxRate;
    const total = subtotal + deliveryFee + tax;
    
    document.getElementById('subtotal').textContent = app.formatCurrency(subtotal);
    document.getElementById('deliveryFee').textContent = app.formatCurrency(deliveryFee);
    document.getElementById('tax').textContent = app.formatCurrency(tax);
    document.getElementById('total').textContent = app.formatCurrency(total);
    
    const checkoutBtn = document.getElementById('proceedToCheckout');
    if (checkoutBtn) {
        checkoutBtn.disabled = cart.length === 0;
    }
}

function setupCheckoutModal() {
    const checkoutBtn = document.getElementById('proceedToCheckout');
    const paymentMethodSelect = document.getElementById('paymentMethod');
    const placeOrderBtn = document.getElementById('placeOrder');
    
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', openCheckoutModal);
    }

    if (paymentMethodSelect) {
        paymentMethodSelect.addEventListener('change', handlePaymentMethodChange);
    }

    if (placeOrderBtn) {
        placeOrderBtn.addEventListener('click', handlePlaceOrder);
    }

    // Setup card number formatting
    const cardNumberInput = document.getElementById('cardNumber');
    if (cardNumberInput) {
        cardNumberInput.addEventListener('input', formatCardNumber);
    }

    // Setup expiry date formatting
    const expiryDateInput = document.getElementById('expiryDate');
    if (expiryDateInput) {
        expiryDateInput.addEventListener('input', formatExpiryDate);
    }
}

async function openCheckoutModal() {
    if (cart.length === 0) return;

    // Check if all items are from the same restaurant
    const restaurants = [...new Set(cart.map(item => item.restaurantId))];
    if (restaurants.length > 1) {
        app.showAlert('Please order from one restaurant at a time', 'warning');
        return;
    }

    // Load user profile for address
    try {
        const response = await fetch(`${app.API_BASE_URL}/auth/profile`, {
            headers: app.getAuthHeaders()
        });

        if (response.ok) {
            const profile = await response.json();
            const deliveryAddressInput = document.getElementById('deliveryAddress');
            if (deliveryAddressInput && profile.profile?.address) {
                deliveryAddressInput.value = profile.profile.address;
            }
        }
    } catch (error) {
        console.error('Error loading profile:', error);
    }

    // Update checkout summary
    updateCheckoutSummary();

    const modal = new bootstrap.Modal(document.getElementById('checkoutModal'));
    modal.show();
}

function updateCheckoutSummary() {
    const summaryContainer = document.getElementById('checkoutSummary');
    const subtotal = app.getCartTotal();
    const tax = subtotal * taxRate;
    const total = subtotal + deliveryFee + tax;
    
    summaryContainer.innerHTML = `
        <div class="d-flex justify-content-between mb-1">
            <span>Subtotal (${cart.length} items):</span>
            <span>${app.formatCurrency(subtotal)}</span>
        </div>
        <div class="d-flex justify-content-between mb-1">
            <span>Delivery Fee:</span>
            <span>${app.formatCurrency(deliveryFee)}</span>
        </div>
        <div class="d-flex justify-content-between mb-1">
            <span>Tax:</span>
            <span>${app.formatCurrency(tax)}</span>
        </div>
        <hr>
        <div class="d-flex justify-content-between">
            <strong>Total:</strong>
            <strong class="text-warning">${app.formatCurrency(total)}</strong>
        </div>
    `;
}

function handlePaymentMethodChange() {
    const paymentMethod = document.getElementById('paymentMethod').value;
    const cardDetailsSection = document.getElementById('cardDetailsSection');
    const paymentDetailsSection = document.getElementById('paymentDetailsSection');
    const cardNumberInput = document.getElementById('cardNumber');
    const expiryDateInput = document.getElementById('expiryDate');
    const cvvInput = document.getElementById('cvv');

    if (paymentMethod === 'online') {
        cardDetailsSection.style.display = 'block';
        paymentDetailsSection.style.display = 'block';
        cardNumberInput.required = true;
        expiryDateInput.required = true;
        cvvInput.required = true;
    } else {
        cardDetailsSection.style.display = 'none';
        paymentDetailsSection.style.display = 'none';
        cardNumberInput.required = false;
        expiryDateInput.required = false;
        cvvInput.required = false;
    }
}

async function handlePlaceOrder() {
    const form = document.getElementById('checkoutForm');
    const alertDiv = document.getElementById('checkoutAlert');
    const placeOrderBtn = document.getElementById('placeOrder');

    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const deliveryAddress = document.getElementById('deliveryAddress').value.trim();
    const paymentMethod = document.getElementById('paymentMethod').value;
    const orderNotes = document.getElementById('orderNotes').value.trim();

    if (!deliveryAddress) {
        showCheckoutAlert('Please enter a delivery address', 'danger');
        return;
    }

    if (!paymentMethod) {
        showCheckoutAlert('Please select a payment method', 'danger');
        return;
    }

    // Validate payment details for online payment
    if (paymentMethod === 'online') {
        const cardNumber = document.getElementById('cardNumber').value.replace(/\s/g, '');
        const expiryDate = document.getElementById('expiryDate').value;
        const cvv = document.getElementById('cvv').value;

        if (!cardNumber || cardNumber.length < 13 || cardNumber.length > 19) {
            showCheckoutAlert('Please enter a valid card number', 'danger');
            return;
        }

        if (!expiryDate || !expiryDate.match(/^\d{2}\/\d{2}$/)) {
            showCheckoutAlert('Please enter expiry date in MM/YY format', 'danger');
            return;
        }

        if (!cvv || cvv.length < 3 || cvv.length > 4) {
            showCheckoutAlert('Please enter a valid CVV', 'danger');
            return;
        }
    }

    // Disable button and show loading
    const originalBtnText = placeOrderBtn.innerHTML;
    placeOrderBtn.disabled = true;
    placeOrderBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Placing Order...';

    try {
        const orderData = {
            items: cart.map(item => ({
                menuItemId: item.menuItemId,
                quantity: item.quantity,
                specialInstructions: item.specialInstructions
            })),
            restaurantId: cart[0].restaurantId,
            deliveryAddress: deliveryAddress,
            paymentMethod: paymentMethod,
            totalAmount: app.getCartTotal() + deliveryFee + (app.getCartTotal() * taxRate),
            orderNotes: orderNotes
        };

        const response = await fetch(`${app.API_BASE_URL}/orders`, {
            method: 'POST',
            headers: app.getAuthHeaders(),
            body: JSON.stringify(orderData)
        });

        const result = await response.json();

        if (response.ok) {
            // Clear cart
            app.clearCart();
            
            // Show success message
            showCheckoutAlert('Order placed successfully!', 'success');
            
            // Redirect to orders page
            setTimeout(() => {
                window.location.href = 'orders.html';
            }, 2000);
        } else {
            showCheckoutAlert(result.error, 'danger');
        }
    } catch (error) {
        console.error('Order placement error:', error);
        showCheckoutAlert('Failed to place order. Please try again.', 'danger');
    } finally {
        placeOrderBtn.disabled = false;
        placeOrderBtn.innerHTML = originalBtnText;
    }
}

function showCheckoutAlert(message, type) {
    const alertDiv = document.getElementById('checkoutAlert');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.classList.remove('d-none');

    if (type === 'success') {
        setTimeout(() => {
            alertDiv.classList.add('d-none');
        }, 3000);
    }
}

function formatCardNumber(e) {
    let value = e.target.value.replace(/\s/g, '').replace(/[^0-9]/gi, '');
    let formattedValue = value.match(/.{1,4}/g)?.join(' ') ?? value;
    
    if (formattedValue !== e.target.value) {
        e.target.value = formattedValue;
    }
}

function formatExpiryDate(e) {
    let value = e.target.value.replace(/\D/g, '');
    
    if (value.length >= 2) {
        value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    
    e.target.value = value;
}

// Make functions available globally
window.updateQuantity = updateQuantity;
window.removeItemFromCart = removeItemFromCart;
