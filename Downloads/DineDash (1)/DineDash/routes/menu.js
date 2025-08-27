const express = require('express');
const { readData, writeData } = require('../models/data');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all menu items
router.get('/', async (req, res) => {
    try {
        const { restaurantId, category, isVegetarian, isAvailable, search, sortBy, priceRange } = req.query;
        let menuItems = await readData('menu');

        // Apply filters
        if (restaurantId) {
            menuItems = menuItems.filter(item => item.restaurantId === restaurantId);
        }

        if (category) {
            menuItems = menuItems.filter(item => item.category.toLowerCase() === category.toLowerCase());
        }

        if (isVegetarian === 'true') {
            menuItems = menuItems.filter(item => item.isVegetarian === true);
        }

        if (isAvailable === 'true') {
            menuItems = menuItems.filter(item => item.isAvailable === true);
        }

        if (search) {
            const searchLower = search.toLowerCase();
            menuItems = menuItems.filter(item => 
                item.name.toLowerCase().includes(searchLower) ||
                item.description?.toLowerCase().includes(searchLower) ||
                item.category.toLowerCase().includes(searchLower)
            );
        }

        if (priceRange) {
            const [min, max] = priceRange.split('-').map(p => p === '+' ? Infinity : parseFloat(p));
            menuItems = menuItems.filter(item => {
                const price = parseFloat(item.price);
                return max ? (price >= min && price <= max) : price >= min;
            });
        }

        // Apply sorting
        if (sortBy) {
            switch (sortBy) {
                case 'price-low':
                    menuItems.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
                    break;
                case 'price-high':
                    menuItems.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
                    break;
                case 'rating':
                    menuItems.sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0));
                    break;
                case 'popularity':
                    menuItems.sort((a, b) => (b.totalReviews || 0) - (a.totalReviews || 0));
                    break;
                case 'newest':
                    menuItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
                    break;
                case 'name':
                    menuItems.sort((a, b) => a.name.localeCompare(b.name));
                    break;
                default:
                    // Default sort by popularity
                    menuItems.sort((a, b) => (b.totalReviews || 0) - (a.totalReviews || 0));
            }
        }

        res.json(menuItems);
    } catch (error) {
        console.error('Fetch menu items error:', error);
        res.status(500).json({ error: 'Failed to fetch menu items' });
    }
});

// Get menu item by ID
router.get('/:id', async (req, res) => {
    try {
        const menuItems = await readData('menu');
        const menuItem = menuItems.find(item => item.id === req.params.id);

        if (!menuItem) {
            return res.status(404).json({ error: 'Menu item not found' });
        }

        res.json(menuItem);
    } catch (error) {
        console.error('Fetch menu item error:', error);
        res.status(500).json({ error: 'Failed to fetch menu item' });
    }
});

// Add menu item (admin only)
router.post('/', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const { name, description, price, category, restaurantId, isVegetarian, isAvailable } = req.body;

        if (!name || !price || !category || !restaurantId) {
            return res.status(400).json({ error: 'Name, price, category, and restaurant ID are required' });
        }

        // Verify restaurant exists
        const restaurants = await readData('restaurants');
        const restaurant = restaurants.find(r => r.id === restaurantId);
        if (!restaurant) {
            return res.status(400).json({ error: 'Restaurant not found' });
        }

        const menuItems = await readData('menu');

        const newMenuItem = {
            id: Date.now().toString(),
            name,
            description: description || '',
            price: parseFloat(price),
            category,
            restaurantId,
            isVegetarian: isVegetarian || false,
            isAvailable: isAvailable !== undefined ? isAvailable : true,
            rating: 0,
            totalReviews: 0,
            createdAt: new Date().toISOString()
        };

        menuItems.push(newMenuItem);
        await writeData('menu', menuItems);

        res.status(201).json({
            message: 'Menu item added successfully',
            menuItem: newMenuItem
        });
    } catch (error) {
        console.error('Add menu item error:', error);
        res.status(500).json({ error: 'Failed to add menu item' });
    }
});

// Update menu item (admin only)
router.put('/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const menuItems = await readData('menu');
        const menuItemIndex = menuItems.findIndex(item => item.id === req.params.id);

        if (menuItemIndex === -1) {
            return res.status(404).json({ error: 'Menu item not found' });
        }

        const { name, description, price, category, isVegetarian, isAvailable } = req.body;

        menuItems[menuItemIndex] = {
            ...menuItems[menuItemIndex],
            name: name || menuItems[menuItemIndex].name,
            description: description || menuItems[menuItemIndex].description,
            price: price ? parseFloat(price) : menuItems[menuItemIndex].price,
            category: category || menuItems[menuItemIndex].category,
            isVegetarian: isVegetarian !== undefined ? isVegetarian : menuItems[menuItemIndex].isVegetarian,
            isAvailable: isAvailable !== undefined ? isAvailable : menuItems[menuItemIndex].isAvailable,
            updatedAt: new Date().toISOString()
        };

        await writeData('menu', menuItems);

        res.json({
            message: 'Menu item updated successfully',
            menuItem: menuItems[menuItemIndex]
        });
    } catch (error) {
        console.error('Update menu item error:', error);
        res.status(500).json({ error: 'Failed to update menu item' });
    }
});

// Delete menu item (admin only)
router.delete('/:id', auth, async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const menuItems = await readData('menu');
        const menuItemIndex = menuItems.findIndex(item => item.id === req.params.id);

        if (menuItemIndex === -1) {
            return res.status(404).json({ error: 'Menu item not found' });
        }

        menuItems.splice(menuItemIndex, 1);
        await writeData('menu', menuItems);

        res.json({ message: 'Menu item deleted successfully' });
    } catch (error) {
        console.error('Delete menu item error:', error);
        res.status(500).json({ error: 'Failed to delete menu item' });
    }
});

// Get categories
router.get('/categories/list', async (req, res) => {
    try {
        const menuItems = await readData('menu');
        const categories = [...new Set(menuItems.map(item => item.category))];
        res.json(categories);
    } catch (error) {
        console.error('Fetch categories error:', error);
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
});

module.exports = router;
