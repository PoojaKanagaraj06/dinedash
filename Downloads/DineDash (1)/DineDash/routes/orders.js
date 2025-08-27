const express = require('express');
const { readData, writeData } = require('../models/data');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user orders
router.get('/', auth, async (req, res) => {
    try {
        let orders = await readData('orders');
        
        if (req.user.role !== 'admin') {
            orders = orders.filter(order => order.userId === req.user.userId);
        }

        res.json(orders);
    } catch (error) {
        console.error('Fetch orders error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// Get order by ID
router.get('/:id', auth, async (req, res) => {
    try {
        const orders = await readData('orders');
        const order = orders.find(o => o.id === req.params.id);

        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Check if user can access this order
        if (req.user.role !== 'admin' && order.userId !== req.user.userId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        res.json(order);
    } catch (error) {
        console.error('Fetch order error:', error);
        res.status(500).json({ error: 'Failed to fetch order' });
    }
});

// Create order
router.post('/', auth, async (req, res) => {
    try {
        const { items, restaurantId, deliveryAddress, paymentMethod, totalAmount } = req.body;

        if (!items || !items.length || !restaurantId || !deliveryAddress || !paymentMethod) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        // Verify restaurant exists
        const restaurants = await readData('restaurants');
        const restaurant = restaurants.find(r => r.id === restaurantId);
        if (!restaurant) {
            return res.status(400).json({ error: 'Restaurant not found' });
        }

        // Verify menu items exist
        const menuItems = await readData('menu');
        const orderItems = [];
        let calculatedTotal = 0;

        for (const item of items) {
            const menuItem = menuItems.find(m => m.id === item.menuItemId);
            if (!menuItem) {
                return res.status(400).json({ error: `Menu item ${item.menuItemId} not found` });
            }

            if (!menuItem.isAvailable) {
                return res.status(400).json({ error: `Menu item ${menuItem.name} is not available` });
            }

            const orderItem = {
                menuItemId: menuItem.id,
                name: menuItem.name,
                price: menuItem.price,
                quantity: item.quantity,
                subtotal: menuItem.price * item.quantity
            };

            orderItems.push(orderItem);
            calculatedTotal += orderItem.subtotal;
        }

        const orders = await readData('orders');

        const newOrder = {
            id: Date.now().toString(),
            userId: req.user.userId,
            restaurantId,
            restaurantName: restaurant.name,
            items: orderItems,
            totalAmount: calculatedTotal,
            deliveryAddress,
            paymentMethod,
            paymentStatus: paymentMethod === 'COD' ? 'pending' : 'completed',
            orderStatus: 'confirmed',
            deliveryStatus: 'preparing',
            estimatedDeliveryTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
            createdAt: new Date().toISOString()
        };

        orders.push(newOrder);
        await writeData('orders', orders);

        res.status(201).json({
            message: 'Order placed successfully',
            order: newOrder
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// Update order status (admin only)
router.put('/:id/status', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { orderStatus, deliveryStatus, deliveryPartnerId } = req.body;

        const orders = await readData('orders');
        const orderIndex = orders.findIndex(o => o.id === req.params.id);

        if (orderIndex === -1) {
            return res.status(404).json({ error: 'Order not found' });
        }

        orders[orderIndex] = {
            ...orders[orderIndex],
            orderStatus: orderStatus || orders[orderIndex].orderStatus,
            deliveryStatus: deliveryStatus || orders[orderIndex].deliveryStatus,
            deliveryPartnerId: deliveryPartnerId || orders[orderIndex].deliveryPartnerId,
            updatedAt: new Date().toISOString()
        };

        if (deliveryStatus === 'delivered') {
            orders[orderIndex].deliveredAt = new Date().toISOString();
        }

        await writeData('orders', orders);

        res.json({
            message: 'Order status updated successfully',
            order: orders[orderIndex]
        });
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ error: 'Failed to update order status' });
    }
});

// Cancel order
router.put('/:id/cancel', auth, async (req, res) => {
    try {
        const orders = await readData('orders');
        const orderIndex = orders.findIndex(o => o.id === req.params.id);

        if (orderIndex === -1) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Check if user can cancel this order
        if (req.user.role !== 'admin' && orders[orderIndex].userId !== req.user.userId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Check if order can be cancelled
        if (orders[orderIndex].deliveryStatus === 'delivered' || orders[orderIndex].deliveryStatus === 'out_for_delivery') {
            return res.status(400).json({ error: 'Order cannot be cancelled at this stage' });
        }

        orders[orderIndex].orderStatus = 'cancelled';
        orders[orderIndex].deliveryStatus = 'cancelled';
        orders[orderIndex].cancelledAt = new Date().toISOString();

        await writeData('orders', orders);

        res.json({
            message: 'Order cancelled successfully',
            order: orders[orderIndex]
        });
    } catch (error) {
        console.error('Cancel order error:', error);
        res.status(500).json({ error: 'Failed to cancel order' });
    }
});

module.exports = router;
