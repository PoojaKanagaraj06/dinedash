const express = require('express');
const { readData, writeData } = require('../models/data');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all restaurants
router.get('/', async (req, res) => {
    try {
        const restaurants = await readData('restaurants');
        res.json(restaurants);
    } catch (error) {
        console.error('Fetch restaurants error:', error);
        res.status(500).json({ error: 'Failed to fetch restaurants' });
    }
});

// Get restaurant by ID
router.get('/:id', async (req, res) => {
    try {
        const restaurants = await readData('restaurants');
        const restaurant = restaurants.find(r => r.id === req.params.id);
        
        if (!restaurant) {
            return res.status(404).json({ error: 'Restaurant not found' });
        }

        res.json(restaurant);
    } catch (error) {
        console.error('Fetch restaurant error:', error);
        res.status(500).json({ error: 'Failed to fetch restaurant' });
    }
});

// Create restaurant (admin only)
router.post('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { name, location, phone, email, timings, description } = req.body;

        if (!name || !location || !phone) {
            return res.status(400).json({ error: 'Name, location, and phone are required' });
        }

        const restaurants = await readData('restaurants');

        const newRestaurant = {
            id: Date.now().toString(),
            name,
            location,
            phone,
            email: email || '',
            timings: timings || '9:00 AM - 10:00 PM',
            description: description || '',
            rating: 0,
            totalReviews: 0,
            createdAt: new Date().toISOString()
        };

        restaurants.push(newRestaurant);
        await writeData('restaurants', restaurants);

        res.status(201).json({
            message: 'Restaurant created successfully',
            restaurant: newRestaurant
        });
    } catch (error) {
        console.error('Create restaurant error:', error);
        res.status(500).json({ error: 'Failed to create restaurant' });
    }
});

// Update restaurant (admin only)
router.put('/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const restaurants = await readData('restaurants');
        const restaurantIndex = restaurants.findIndex(r => r.id === req.params.id);

        if (restaurantIndex === -1) {
            return res.status(404).json({ error: 'Restaurant not found' });
        }

        const { name, location, phone, email, timings, description } = req.body;

        restaurants[restaurantIndex] = {
            ...restaurants[restaurantIndex],
            name: name || restaurants[restaurantIndex].name,
            location: location || restaurants[restaurantIndex].location,
            phone: phone || restaurants[restaurantIndex].phone,
            email: email || restaurants[restaurantIndex].email,
            timings: timings || restaurants[restaurantIndex].timings,
            description: description || restaurants[restaurantIndex].description,
            updatedAt: new Date().toISOString()
        };

        await writeData('restaurants', restaurants);

        res.json({
            message: 'Restaurant updated successfully',
            restaurant: restaurants[restaurantIndex]
        });
    } catch (error) {
        console.error('Update restaurant error:', error);
        res.status(500).json({ error: 'Failed to update restaurant' });
    }
});

// Delete restaurant (admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const restaurants = await readData('restaurants');
        const restaurantIndex = restaurants.findIndex(r => r.id === req.params.id);

        if (restaurantIndex === -1) {
            return res.status(404).json({ error: 'Restaurant not found' });
        }

        restaurants.splice(restaurantIndex, 1);
        await writeData('restaurants', restaurants);

        res.json({ message: 'Restaurant deleted successfully' });
    } catch (error) {
        console.error('Delete restaurant error:', error);
        res.status(500).json({ error: 'Failed to delete restaurant' });
    }
});

module.exports = router;
