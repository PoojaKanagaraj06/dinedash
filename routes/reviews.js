const express = require('express');
const { readData, writeData } = require('../models/data');
const auth = require('../middleware/auth');

const router = express.Router();

// Get reviews for restaurant or menu item
router.get('/', async (req, res) => {
    try {
        const { restaurantId, menuItemId } = req.query;
        let reviews = await readData('reviews');

        if (restaurantId) {
            reviews = reviews.filter(review => review.restaurantId === restaurantId);
        }

        if (menuItemId) {
            reviews = reviews.filter(review => review.menuItemId === menuItemId);
        }

        // Sort by creation date (newest first)
        reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.json(reviews);
    } catch (error) {
        console.error('Fetch reviews error:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// Add review
router.post('/', auth, async (req, res) => {
    try {
        const { restaurantId, menuItemId, rating, comment, orderId } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        if (!restaurantId && !menuItemId) {
            return res.status(400).json({ error: 'Either restaurant ID or menu item ID is required' });
        }

        // Verify order belongs to user if orderId is provided
        if (orderId) {
            const orders = await readData('orders');
            const order = orders.find(o => o.id === orderId && o.userId === req.user.userId);
            if (!order) {
                return res.status(400).json({ error: 'Invalid order ID' });
            }
        }

        const reviews = await readData('reviews');
        const users = await readData('users');
        const user = users.find(u => u.id === req.user.userId);

        // Check if user already reviewed this restaurant/item
        const existingReview = reviews.find(review => 
            review.userId === req.user.userId &&
            (restaurantId ? review.restaurantId === restaurantId : review.menuItemId === menuItemId)
        );

        if (existingReview) {
            return res.status(400).json({ error: 'You have already reviewed this item' });
        }

        const newReview = {
            id: Date.now().toString(),
            userId: req.user.userId,
            userName: user.username,
            restaurantId: restaurantId || null,
            menuItemId: menuItemId || null,
            orderId: orderId || null,
            rating: parseInt(rating),
            comment: comment || '',
            createdAt: new Date().toISOString()
        };

        reviews.push(newReview);
        await writeData('reviews', reviews);

        // Update restaurant/menu item rating
        if (restaurantId) {
            await updateRestaurantRating(restaurantId);
        }

        if (menuItemId) {
            await updateMenuItemRating(menuItemId);
        }

        res.status(201).json({
            message: 'Review added successfully',
            review: newReview
        });
    } catch (error) {
        console.error('Add review error:', error);
        res.status(500).json({ error: 'Failed to add review' });
    }
});

// Update review
router.put('/:id', auth, async (req, res) => {
    try {
        const { rating, comment } = req.body;

        if (rating && (rating < 1 || rating > 5)) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        const reviews = await readData('reviews');
        const reviewIndex = reviews.findIndex(r => r.id === req.params.id);

        if (reviewIndex === -1) {
            return res.status(404).json({ error: 'Review not found' });
        }

        // Check if user owns this review
        if (reviews[reviewIndex].userId !== req.user.userId) {
            return res.status(403).json({ error: 'Access denied' });
        }

        reviews[reviewIndex] = {
            ...reviews[reviewIndex],
            rating: rating ? parseInt(rating) : reviews[reviewIndex].rating,
            comment: comment !== undefined ? comment : reviews[reviewIndex].comment,
            updatedAt: new Date().toISOString()
        };

        await writeData('reviews', reviews);

        // Update restaurant/menu item rating
        if (reviews[reviewIndex].restaurantId) {
            await updateRestaurantRating(reviews[reviewIndex].restaurantId);
        }

        if (reviews[reviewIndex].menuItemId) {
            await updateMenuItemRating(reviews[reviewIndex].menuItemId);
        }

        res.json({
            message: 'Review updated successfully',
            review: reviews[reviewIndex]
        });
    } catch (error) {
        console.error('Update review error:', error);
        res.status(500).json({ error: 'Failed to update review' });
    }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
    try {
        const reviews = await readData('reviews');
        const reviewIndex = reviews.findIndex(r => r.id === req.params.id);

        if (reviewIndex === -1) {
            return res.status(404).json({ error: 'Review not found' });
        }

        // Check if user owns this review or is admin
        if (reviews[reviewIndex].userId !== req.user.userId && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const deletedReview = reviews[reviewIndex];
        reviews.splice(reviewIndex, 1);
        await writeData('reviews', reviews);

        // Update restaurant/menu item rating
        if (deletedReview.restaurantId) {
            await updateRestaurantRating(deletedReview.restaurantId);
        }

        if (deletedReview.menuItemId) {
            await updateMenuItemRating(deletedReview.menuItemId);
        }

        res.json({ message: 'Review deleted successfully' });
    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({ error: 'Failed to delete review' });
    }
});

// Helper function to update restaurant rating
async function updateRestaurantRating(restaurantId) {
    try {
        const reviews = await readData('reviews');
        const restaurants = await readData('restaurants');
        
        const restaurantReviews = reviews.filter(r => r.restaurantId === restaurantId);
        const restaurantIndex = restaurants.findIndex(r => r.id === restaurantId);
        
        if (restaurantIndex !== -1) {
            if (restaurantReviews.length > 0) {
                const avgRating = restaurantReviews.reduce((sum, review) => sum + review.rating, 0) / restaurantReviews.length;
                restaurants[restaurantIndex].rating = Math.round(avgRating * 10) / 10;
                restaurants[restaurantIndex].totalReviews = restaurantReviews.length;
            } else {
                restaurants[restaurantIndex].rating = 0;
                restaurants[restaurantIndex].totalReviews = 0;
            }
            
            await writeData('restaurants', restaurants);
        }
    } catch (error) {
        console.error('Update restaurant rating error:', error);
    }
}

// Helper function to update menu item rating
async function updateMenuItemRating(menuItemId) {
    try {
        const reviews = await readData('reviews');
        const menuItems = await readData('menu');
        
        const menuItemReviews = reviews.filter(r => r.menuItemId === menuItemId);
        const menuItemIndex = menuItems.findIndex(m => m.id === menuItemId);
        
        if (menuItemIndex !== -1) {
            if (menuItemReviews.length > 0) {
                const avgRating = menuItemReviews.reduce((sum, review) => sum + review.rating, 0) / menuItemReviews.length;
                menuItems[menuItemIndex].rating = Math.round(avgRating * 10) / 10;
                menuItems[menuItemIndex].totalReviews = menuItemReviews.length;
            } else {
                menuItems[menuItemIndex].rating = 0;
                menuItems[menuItemIndex].totalReviews = 0;
            }
            
            await writeData('menu', menuItems);
        }
    } catch (error) {
        console.error('Update menu item rating error:', error);
    }
}

module.exports = router;
