const mongoose = require('mongoose');
const connectDB = require('../config/database');
const { readData, writeData } = require('../models/data');

// Sample data
const sampleRestaurants = [
    {
        name: "Mario's Pizzeria",
        description: "Authentic Italian pizzas with fresh ingredients and traditional recipes made by our experienced chefs",
        cuisine: "Italian",
        address: {
            street: "123 Main Street",
            city: "New York",
            state: "NY",
            zipCode: "10001",
            country: "US"
        },
        contact: {
            phone: "(555) 123-4567",
            email: "contact@mariospizzeria.com"
        },
        rating: 4.5,
        totalReviews: 128,
        imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
        isActive: true,
        deliveryFee: 3.99,
        minimumOrder: 15,
        estimatedDeliveryTime: 25
    },
    {
        name: "Burger Kingdom",
        description: "Gourmet burgers and crispy fries made with premium ingredients and served hot",
        cuisine: "American",
        address: {
            street: "456 Oak Avenue",
            city: "New York",
            state: "NY",
            zipCode: "10002",
            country: "US"
        },
        contact: {
            phone: "(555) 987-6543",
            email: "info@burgerkingdom.com"
        },
        rating: 4.2,
        totalReviews: 89,
        imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
        isActive: true,
        deliveryFee: 2.99,
        minimumOrder: 12,
        estimatedDeliveryTime: 20
    },
    {
        name: "Sushi Zen",
        description: "Fresh sushi and Japanese cuisine prepared by master chefs with the finest ingredients",
        cuisine: "Japanese",
        address: {
            street: "789 Cherry Lane",
            city: "New York",
            state: "NY",
            zipCode: "10003",
            country: "US"
        },
        contact: {
            phone: "(555) 456-7890",
            email: "hello@sushizen.com"
        },
        rating: 4.8,
        totalReviews: 215,
        imageUrl: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
        isActive: true,
        deliveryFee: 4.99,
        minimumOrder: 20,
        estimatedDeliveryTime: 35
    }
];

const sampleUsers = [
    {
        email: "admin@dinedash.com",
        password: "$2b$10$XOPbrlUPQdwdJUpSrIF6X.LbE14qsMmKGhM1A8W9iqaG4vUV82T1W", // password: admin123
        name: "Admin User",
        phone: "(555) 000-0001",
        role: "admin",
        isVerified: true,
        address: {
            street: "1 Admin St",
            city: "New York",
            state: "NY",
            zipCode: "10001",
            country: "US"
        }
    },
    {
        email: "customer@example.com",
        password: "$2b$10$XOPbrlUPQdwdJUpSrIF6X.LbE14qsMmKGhM1A8W9iqaG4vUV82T1W", // password: admin123
        name: "John Customer",
        phone: "(555) 000-0002",
        role: "customer",
        isVerified: true,
        address: {
            street: "123 Customer Ave",
            city: "New York",
            state: "NY",
            zipCode: "10002",
            country: "US"
        }
    }
];

async function setupSampleData() {
    try {
        console.log('🚀 Setting up sample data for DineDash...');
        
        // Connect to MongoDB
        const connection = await connectDB();
        
        if (!mongoose.connection.readyState) {
            console.log('❌ Could not connect to MongoDB. Please check your MONGODB_URI environment variable.');
            console.log('💡 Set up MongoDB Atlas (free) or local MongoDB instance.');
            return;
        }
        
        console.log('✅ Connected to MongoDB');
        
        // Clear existing data
        console.log('🧹 Clearing existing data...');
        const User = require('../models/User');
        const Restaurant = require('../models/Restaurant');
        const MenuItem = require('../models/MenuItem');
        
        await Promise.all([
            User.deleteMany({}),
            Restaurant.deleteMany({}),
            MenuItem.deleteMany({})
        ]);
        
        // Insert sample restaurants
        console.log('📍 Creating sample restaurants...');
        const restaurants = await Restaurant.insertMany(sampleRestaurants);
        console.log(`✅ Created ${restaurants.length} restaurants`);
        
        // Insert sample users
        console.log('👥 Creating sample users...');
        const users = await User.insertMany(sampleUsers);
        console.log(`✅ Created ${users.length} users`);
        
        // Create sample menu items for each restaurant
        console.log('🍽️ Creating sample menu items...');
        const menuItemsData = [];
        
        // Menu items for Mario's Pizzeria
        const mariosId = restaurants[0]._id;
        menuItemsData.push(
            {
                name: "Margherita Pizza",
                description: "Classic pizza with fresh mozzarella, tomato sauce, and basil",
                price: 14.99,
                category: "Pizza",
                restaurant: mariosId,
                restaurantId: mariosId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                isVegetarian: true,
                rating: 4.8,
                totalReviews: 124,
                isAvailable: true
            },
            {
                name: "Pepperoni Pizza",
                description: "Classic pepperoni pizza with mozzarella cheese",
                price: 16.99,
                category: "Pizza",
                restaurant: mariosId,
                restaurantId: mariosId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                rating: 4.7,
                totalReviews: 98,
                isAvailable: true
            },
            {
                name: "Caesar Salad",
                description: "Fresh romaine lettuce with caesar dressing and croutons",
                price: 9.99,
                category: "Salads",
                restaurant: mariosId,
                restaurantId: mariosId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1546793665-c74683f339c1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                isVegetarian: true,
                rating: 4.5,
                totalReviews: 67,
                isAvailable: true
            }
        );
        
        // Menu items for Burger Kingdom
        const burgerKingdomId = restaurants[1]._id;
        menuItemsData.push(
            {
                name: "Classic Burger",
                description: "Beef patty with lettuce, tomato, onion, and pickles",
                price: 12.99,
                category: "Burgers",
                restaurant: burgerKingdomId,
                restaurantId: burgerKingdomId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                rating: 4.6,
                totalReviews: 89,
                isAvailable: true
            },
            {
                name: "Veggie Burger",
                description: "Plant-based patty with fresh vegetables",
                price: 11.99,
                category: "Burgers",
                restaurant: burgerKingdomId,
                restaurantId: burgerKingdomId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1525059696034-4967a729002e?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                isVegetarian: true,
                rating: 4.7,
                totalReviews: 93,
                isAvailable: true
            },
            {
                name: "Crispy Fries",
                description: "Golden crispy french fries with seasoning",
                price: 4.99,
                category: "Sides",
                restaurant: burgerKingdomId,
                restaurantId: burgerKingdomId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1576107232684-1279f390859f?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                isVegetarian: true,
                rating: 4.4,
                totalReviews: 201,
                isAvailable: true
            }
        );
        
        // Menu items for Sushi Zen
        const sushiZenId = restaurants[2]._id;
        menuItemsData.push(
            {
                name: "Salmon Roll",
                description: "Fresh salmon sashimi with rice and nori",
                price: 8.99,
                category: "Sushi",
                restaurant: sushiZenId,
                restaurantId: sushiZenId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                rating: 4.9,
                totalReviews: 156,
                isAvailable: true
            },
            {
                name: "California Roll",
                description: "Crab, avocado, and cucumber roll",
                price: 7.99,
                category: "Sushi",
                restaurant: sushiZenId,
                restaurantId: sushiZenId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                rating: 4.6,
                totalReviews: 78,
                isAvailable: true
            },
            {
                name: "Miso Soup",
                description: "Traditional Japanese soup with tofu and seaweed",
                price: 3.99,
                category: "Soups",
                restaurant: sushiZenId,
                restaurantId: sushiZenId.toString(),
                imageUrl: "https://images.unsplash.com/photo-1591814468924-caf88d1232e1?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=600",
                isVegetarian: true,
                rating: 4.3,
                totalReviews: 45,
                isAvailable: true
            }
        );
        
        const menuItems = await MenuItem.insertMany(menuItemsData);
        console.log(`✅ Created ${menuItems.length} menu items`);
        
        console.log('🎉 Sample data setup completed successfully!');
        
        // Print summary
        const counts = await Promise.all([
            User.countDocuments(),
            Restaurant.countDocuments(),
            MenuItem.countDocuments()
        ]);
        
        console.log('\n📊 Setup Summary:');
        console.log(`   Users: ${counts[0]}`);
        console.log(`   Restaurants: ${counts[1]}`);
        console.log(`   Menu Items: ${counts[2]}`);
        console.log('\n🔐 Login Credentials:');
        console.log('   Admin: admin@dinedash.com / admin123');
        console.log('   Customer: customer@example.com / admin123');
        
    } catch (error) {
        console.error('❌ Setup failed:', error);
    } finally {
        await mongoose.connection.close();
        console.log('🔌 Database connection closed');
        process.exit(0);
    }
}

// Run setup if this file is executed directly
if (require.main === module) {
    setupSampleData();
}

module.exports = setupSampleData;