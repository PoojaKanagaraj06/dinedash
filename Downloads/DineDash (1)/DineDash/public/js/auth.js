// Authentication functionality

document.addEventListener('DOMContentLoaded', function() {
    setupAuthForms();
});

function setupAuthForms() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
        setupPasswordValidation();
    }
}

async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const loginBtn = document.getElementById('loginBtn');
    const alertDiv = document.getElementById('loginAlert');

    // Basic validation
    if (!email || !password) {
        showAuthAlert('Please fill in all fields', 'danger', alertDiv);
        return;
    }

    if (!app.validateEmail(email)) {
        showAuthAlert('Please enter a valid email address', 'danger', alertDiv);
        return;
    }

    // Disable button and show loading
    const originalBtnText = loginBtn.innerHTML;
    loginBtn.disabled = true;
    loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Signing In...';

    try {
        const response = await fetch(`${app.API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (response.ok) {
            // Store token and user info
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            
            showAuthAlert('Login successful! Redirecting...', 'success', alertDiv);
            
            // Redirect based on user role
            setTimeout(() => {
                if (result.user.role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    const returnUrl = new URLSearchParams(window.location.search).get('return');
                    window.location.href = returnUrl || 'dashboard.html';
                }
            }, 1000);
        } else {
            showAuthAlert(result.error, 'danger', alertDiv);
        }
    } catch (error) {
        console.error('Login error:', error);
        showAuthAlert('Login failed. Please check your connection and try again.', 'danger', alertDiv);
    } finally {
        loginBtn.disabled = false;
        loginBtn.innerHTML = originalBtnText;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const role = document.getElementById('role').value;
    const registerBtn = document.getElementById('registerBtn');
    const alertDiv = document.getElementById('registerAlert');

    // Validation
    if (!username || !email || !password || !confirmPassword) {
        showAuthAlert('Please fill in all fields', 'danger', alertDiv);
        return;
    }

    if (!app.validateEmail(email)) {
        showAuthAlert('Please enter a valid email address', 'danger', alertDiv);
        return;
    }

    if (password.length < 6) {
        showAuthAlert('Password must be at least 6 characters long', 'danger', alertDiv);
        return;
    }

    if (password !== confirmPassword) {
        showAuthAlert('Passwords do not match', 'danger', alertDiv);
        return;
    }

    if (username.length < 3) {
        showAuthAlert('Username must be at least 3 characters long', 'danger', alertDiv);
        return;
    }

    // Disable button and show loading
    const originalBtnText = registerBtn.innerHTML;
    registerBtn.disabled = true;
    registerBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Creating Account...';

    try {
        const response = await fetch(`${app.API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, email, password, role })
        });

        const result = await response.json();

        if (response.ok) {
            // Store token and user info
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            
            showAuthAlert('Account created successfully! Redirecting...', 'success', alertDiv);
            
            // Redirect based on user role
            setTimeout(() => {
                if (result.user.role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'dashboard.html';
                }
            }, 1000);
        } else {
            showAuthAlert(result.error, 'danger', alertDiv);
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAuthAlert('Registration failed. Please check your connection and try again.', 'danger', alertDiv);
    } finally {
        registerBtn.disabled = false;
        registerBtn.innerHTML = originalBtnText;
    }
}

function setupPasswordValidation() {
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');

    if (!password || !confirmPassword) return;

    function validatePasswords() {
        if (confirmPassword.value && password.value !== confirmPassword.value) {
            confirmPassword.setCustomValidity('Passwords do not match');
            confirmPassword.classList.add('is-invalid');
        } else {
            confirmPassword.setCustomValidity('');
            confirmPassword.classList.remove('is-invalid');
        }
    }

    password.addEventListener('input', validatePasswords);
    confirmPassword.addEventListener('input', validatePasswords);
}

function showAuthAlert(message, type, alertDiv) {
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.classList.remove('d-none');
    
    // Auto-hide success messages
    if (type === 'success') {
        setTimeout(() => {
            alertDiv.classList.add('d-none');
        }, 3000);
    }
}

// Check if user is already logged in and redirect
function checkExistingAuth() {
    if (app.isAuthenticated() && (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html'))) {
        const user = app.getCurrentUser();
        if (user) {
            if (user.role === 'admin') {
                window.location.href = 'admin.html';
            } else {
                window.location.href = 'dashboard.html';
            }
        }
    }
}

// Run auth check when page loads
document.addEventListener('DOMContentLoaded', function() {
    checkExistingAuth();
});
