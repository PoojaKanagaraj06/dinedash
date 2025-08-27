const mongoose = require('mongoose');
const fs = require('fs').promises;
const path = require('path');
const connectDB = require('../config/database');

// Import models
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const Review = require('../models/Review');

const DATA_DIR = path.join(__dirname, '..', 'data');

async function readJSONFile(filename) {
    try {
        const filePath = path.join(DATA_DIR, `${filename}.json`);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.log(`No ${filename}.json file found or empty, skipping...`);
        return [];
    }
}

async function migrateData() {
    try {
        console.log('🚀 Starting data migration to MongoDB...');
        
        // Connect to MongoDB
        const connection = await connectDB();
        
        if (!connection) {
            console.log('❌ Could not connect to MongoDB. Please check your connection.');
            return;
        }
        
        // Clear existing data
        console.log('🧹 Clearing existing data...');
        await Promise.all([
            User.deleteMany({}),
            Restaurant.deleteMany({}),
            MenuItem.deleteMany({}),
            Order.deleteMany({}),
            Review.deleteMany({})
        ]);
        
        // Read JSON data
        console.log('📖 Reading JSON data files...');
        const [usersData, restaurantsData, menuData, ordersData, reviewsData] = await Promise.all([
            readJSONFile('users'),
            readJSONFile('restaurants'),
            readJSONFile('menu'),
            readJSONFile('orders'),
            readJSONFile('reviews')
        ]);
        
        // Migrate Restaurants first (as menu items reference them)
        if (restaurantsData.length > 0) {
            console.log(`📍 Migrating ${restaurantsData.length} restaurants...`);
            const restaurantMap = new Map();
            
            for (const restaurant of restaurantsData) {
                const { id, ...restaurantData } = restaurant;
                
                // Convert data structure for MongoDB
                const mongoRestaurant = {
                    name: restaurantData.name,
                    description: restaurantData.description,
                    cuisine: restaurantData.cuisine,
                    address: {
                        street: restaurantData.address || '123 Main St',
                        city: restaurantData.city || 'New York',
                        state: restaurantData.state || 'NY',
                        zipCode: restaurantData.zipCode || '10001',
                        country: 'US'
                    },
                    contact: {
                        phone: restaurantData.phone,
                        email: restaurantData.email
                    },
                    rating: restaurantData.rating || 0,
                    totalReviews: restaurantData.totalReviews || 0,
                    imageUrl: restaurantData.imageUrl,
                    isActive: restaurantData.isActive !== false,
                    deliveryFee: restaurantData.deliveryFee || 3.99,
                    minimumOrder: restaurantData.minimumOrder || 15,
                    estimatedDeliveryTime: restaurantData.estimatedDeliveryTime || 30
                };
                
                const saved = await Restaurant.create(mongoRestaurant);
                restaurantMap.set(id, saved._id);
            }
            console.log(`✅ Migrated ${restaurantsData.length} restaurants`);
        }
        
        // Migrate Users
        if (usersData.length > 0) {
            console.log(`👥 Migrating ${usersData.length} users...`);
            const userMap = new Map();
            
            for (const user of usersData) {
                const { id, ...userData } = user;
                
                const mongoUser = {
                    email: userData.email,
                    password: userData.password,
                    name: userData.name,
                    phone: userData.phone,
                    address: userData.address || {},
                    role: userData.role || 'customer',
                    isVerified: userData.isVerified || false
                };
                
                const saved = await User.create(mongoUser);
                userMap.set(id, saved._id);
            }
            console.log(`✅ Migrated ${usersData.length} users`);
        }
        
        // Migrate Menu Items
        if (menuData.length > 0) {
            console.log(`🍽️ Migrating ${menuData.length} menu items...`);
            const menuItemMap = new Map();
            
            // Get all restaurants to map IDs
            const restaurants = await Restaurant.find({});
            const restaurantMap = new Map();
            restaurants.forEach(r => {
                // Try to find matching restaurant by name if ID mapping fails
                const matchingRestaurant = restaurantsData.find(rd => 
                    rd.name === r.name || rd.id === r._id.toString()
                );
                if (matchingRestaurant) {
                    restaurantMap.set(matchingRestaurant.id, r._id);
                }
            });
            
            for (const menuItem of menuData) {
                const { id, ...itemData } = menuItem;
                
                const restaurantObjectId = restaurantMap.get(itemData.restaurantId) || 
                                         (restaurants.length > 0 ? restaurants[0]._id : null);
                
                if (!restaurantObjectId) {
                    console.warn(`⚠️ No restaurant found for menu item: ${itemData.name}`);
                    continue;
                }
                
                const mongoMenuItem = {
                    name: itemData.name,
                    description: itemData.description,
                    price: itemData.price,
                    category: itemData.category,
                    restaurant: restaurantObjectId,
                    restaurantId: itemData.restaurantId, // Keep for compatibility
                    imageUrl: itemData.imageUrl,
                    isVegetarian: itemData.isVegetarian || false,
                    isVegan: itemData.isVegan || false,
                    isGlutenFree: itemData.isGlutenFree || false,
                    rating: itemData.rating || 0,
                    totalReviews: itemData.totalReviews || 0,
                    isAvailable: itemData.isAvailable !== false,
                    preparationTime: itemData.preparationTime || 15
                };
                
                const saved = await MenuItem.create(mongoMenuItem);
                menuItemMap.set(id, saved._id);
            }
            console.log(`✅ Migrated ${menuData.length} menu items`);
        }
        
        // Migrate Orders
        if (ordersData.length > 0) {
            console.log(`📋 Migrating ${ordersData.length} orders...`);
            
            // Get mappings
            const users = await User.find({});
            const restaurants = await Restaurant.find({});
            const menuItems = await MenuItem.find({});
            
            for (const order of ordersData) {
                const { id, ...orderData } = order;
                
                // Try to find user and restaurant
                const user = users[0]; // Use first user if no mapping available
                const restaurant = restaurants[0]; // Use first restaurant if no mapping available
                
                if (!user || !restaurant) {
                    console.warn(`⚠️ No user or restaurant found for order: ${order.id}`);
                    continue;
                }
                
                const mongoOrder = {
                    user: user._id,
                    restaurant: restaurant._id,
                    items: orderData.items?.map(item => ({
                        menuItem: menuItems.find(mi => mi.name === item.name)?._id || menuItems[0]?._id,
                        name: item.name,
                        price: item.price,
                        quantity: item.quantity || 1,
                        specialInstructions: item.specialInstructions,
                        addOns: item.addOns || []
                    })) || [],
                    subtotal: orderData.subtotal || orderData.total || 0,
                    tax: orderData.tax || 0,
                    deliveryFee: orderData.deliveryFee || 3.99,
                    tip: orderData.tip || 0,
                    total: orderData.total || 0,
                    status: orderData.status || 'pending',
                    paymentStatus: orderData.paymentStatus || 'pending',
                    deliveryAddress: orderData.deliveryAddress || {
                        street: '123 Main St',
                        city: 'New York',
                        state: 'NY',
                        zipCode: '10001',
                        country: 'US'
                    },
                    customerInfo: orderData.customerInfo || {
                        name: user.name,
                        phone: user.phone,
                        email: user.email
                    }
                };
                
                await Order.create(mongoOrder);
            }
            console.log(`✅ Migrated ${ordersData.length} orders`);
        }
        
        // Migrate Reviews
        if (reviewsData.length > 0) {
            console.log(`⭐ Migrating ${reviewsData.length} reviews...`);
            
            const users = await User.find({});
            const restaurants = await Restaurant.find({});
            const menuItems = await MenuItem.find({});
            
            for (const review of reviewsData) {
                const { id, ...reviewData } = review;
                
                const user = users[0]; // Use first user if no mapping available
                const restaurant = restaurants[0]; // Use first restaurant if no mapping available
                
                if (!user || !restaurant) {
                    console.warn(`⚠️ No user or restaurant found for review: ${review.id}`);
                    continue;
                }
                
                const mongoReview = {
                    user: user._id,
                    restaurant: restaurant._id,
                    menuItem: menuItems[0]?._id,
                    rating: reviewData.rating || 5,
                    title: reviewData.title,
                    comment: reviewData.comment,
                    verified: reviewData.verified || false
                };
                
                await Review.create(mongoReview);
            }
            console.log(`✅ Migrated ${reviewsData.length} reviews`);
        }
        
        console.log('🎉 Data migration completed successfully!');
        
        // Print summary
        const counts = await Promise.all([
            User.countDocuments(),
            Restaurant.countDocuments(),
            MenuItem.countDocuments(),
            Order.countDocuments(),
            Review.countDocuments()
        ]);
        
        console.log('\n📊 Migration Summary:');
        console.log(`   Users: ${counts[0]}`);
        console.log(`   Restaurants: ${counts[1]}`);
        console.log(`   Menu Items: ${counts[2]}`);
        console.log(`   Orders: ${counts[3]}`);
        console.log(`   Reviews: ${counts[4]}`);
        
    } catch (error) {
        console.error('❌ Migration failed:', error);
    } finally {
        await mongoose.connection.close();
        console.log('🔌 Database connection closed');
        process.exit(0);
    }
}

// Run migration if this file is executed directly
if (require.main === module) {
    migrateData();
}

module.exports = migrateData;