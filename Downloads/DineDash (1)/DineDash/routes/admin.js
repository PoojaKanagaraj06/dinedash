const express = require('express');
const { readData, writeData } = require('../models/data');
const auth = require('../middleware/auth');

const router = express.Router();

// Admin middleware
const adminOnly = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
};

// Get dashboard statistics
router.get('/dashboard', auth, adminOnly, async (req, res) => {
    try {
        const users = await readData('users');
        const restaurants = await readData('restaurants');
        const orders = await readData('orders');
        const menuItems = await readData('menu');
        const reviews = await readData('reviews');

        const stats = {
            totalUsers: users.filter(u => u.role === 'customer').length,
            totalRestaurants: restaurants.length,
            totalOrders: orders.length,
            totalMenuItems: menuItems.length,
            totalRevenue: orders
                .filter(order => order.orderStatus !== 'cancelled')
                .reduce((sum, order) => sum + order.totalAmount, 0),
            pendingOrders: orders.filter(order => order.deliveryStatus === 'preparing').length,
            deliveredOrders: orders.filter(order => order.deliveryStatus === 'delivered').length,
            averageRating: reviews.length > 0 
                ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
                : 0
        };

        // Recent orders (last 10)
        const recentOrders = orders
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, 10)
            .map(order => ({
                id: order.id,
                restaurantName: order.restaurantName,
                totalAmount: order.totalAmount,
                orderStatus: order.orderStatus,
                deliveryStatus: order.deliveryStatus,
                createdAt: order.createdAt
            }));

        res.json({
            stats,
            recentOrders
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard data' });
    }
});

// Get all users
router.get('/users', auth, adminOnly, async (req, res) => {
    try {
        const users = await readData('users');
        const sanitizedUsers = users.map(user => ({
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            profile: user.profile
        }));

        res.json(sanitizedUsers);
    } catch (error) {
        console.error('Fetch users error:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Update user role
router.put('/users/:id/role', auth, adminOnly, async (req, res) => {
    try {
        const { role } = req.body;

        if (!['customer', 'admin'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const users = await readData('users');
        const userIndex = users.findIndex(u => u.id === req.params.id);

        if (userIndex === -1) {
            return res.status(404).json({ error: 'User not found' });
        }

        users[userIndex].role = role;
        users[userIndex].updatedAt = new Date().toISOString();

        await writeData('users', users);

        res.json({ message: 'User role updated successfully' });
    } catch (error) {
        console.error('Update user role error:', error);
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// Delete user
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
    try {
        const users = await readData('users');
        const userIndex = users.findIndex(u => u.id === req.params.id);

        if (userIndex === -1) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Don't allow deleting the current admin
        if (users[userIndex].id === req.user.userId) {
            return res.status(400).json({ error: 'Cannot delete your own account' });
        }

        users.splice(userIndex, 1);
        await writeData('users', users);

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

// Get all orders
router.get('/orders', auth, adminOnly, async (req, res) => {
    try {
        const orders = await readData('orders');
        res.json(orders);
    } catch (error) {
        console.error('Fetch orders error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// Get all reviews
router.get('/reviews', auth, adminOnly, async (req, res) => {
    try {
        const reviews = await readData('reviews');
        res.json(reviews);
    } catch (error) {
        console.error('Fetch reviews error:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// Delete review
router.delete('/reviews/:id', auth, adminOnly, async (req, res) => {
    try {
        const reviews = await readData('reviews');
        const reviewIndex = reviews.findIndex(r => r.id === req.params.id);

        if (reviewIndex === -1) {
            return res.status(404).json({ error: 'Review not found' });
        }

        reviews.splice(reviewIndex, 1);
        await writeData('reviews', reviews);

        res.json({ message: 'Review deleted successfully' });
    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({ error: 'Failed to delete review' });
    }
});

module.exports = router;
