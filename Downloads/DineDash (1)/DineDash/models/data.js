const User = require('./User');
const Restaurant = require('./Restaurant');
const MenuItem = require('./MenuItem');
const Order = require('./Order');
const Review = require('./Review');

// Map collection names to models
const models = {
    users: User,
    restaurants: Restaurant,
    menu: MenuItem,
    orders: Order,
    reviews: Review
};

// Read data from MongoDB (replaces JSON file reading)
async function readData(collectionName) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            console.error(`Unknown collection: ${collectionName}`);
            return [];
        }

        let data;
        switch (collectionName) {
            case 'menu':
                data = await Model.find().populate('restaurant').lean();
                // Convert ObjectId to string for compatibility
                data = data.map(item => ({
                    ...item,
                    id: item._id.toString(),
                    restaurantId: item.restaurant ? item.restaurant._id.toString() : item.restaurantId
                }));
                break;
            case 'orders':
                data = await Model.find()
                    .populate('user')
                    .populate('restaurant')
                    .populate('items.menuItem')
                    .lean();
                data = data.map(item => ({
                    ...item,
                    id: item._id.toString(),
                    userId: item.user ? item.user._id.toString() : item.userId,
                    restaurantId: item.restaurant ? item.restaurant._id.toString() : item.restaurantId
                }));
                break;
            case 'reviews':
                data = await Model.find()
                    .populate('user')
                    .populate('restaurant')
                    .populate('menuItem')
                    .lean();
                data = data.map(item => ({
                    ...item,
                    id: item._id.toString(),
                    userId: item.user ? item.user._id.toString() : item.userId,
                    restaurantId: item.restaurant ? item.restaurant._id.toString() : item.restaurantId,
                    menuItemId: item.menuItem ? item.menuItem._id.toString() : item.menuItemId
                }));
                break;
            default:
                data = await Model.find().lean();
                data = data.map(item => ({
                    ...item,
                    id: item._id.toString()
                }));
        }
        
        return data;
    } catch (error) {
        console.error(`Error reading ${collectionName}:`, error);
        return [];
    }
}

// Write data to MongoDB (replaces JSON file writing)
async function writeData(collectionName, data) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            console.error(`Unknown collection: ${collectionName}`);
            throw new Error(`Unknown collection: ${collectionName}`);
        }

        // Clear existing data and insert new data
        await Model.deleteMany({});
        
        // Convert data for MongoDB insertion
        const insertData = data.map(item => {
            const { id, _id, ...itemData } = item;
            return itemData;
        });

        await Model.insertMany(insertData);
        return true;
    } catch (error) {
        console.error(`Error writing ${collectionName}:`, error);
        throw error;
    }
}

// Additional helper functions for MongoDB operations
async function findById(collectionName, id) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            throw new Error(`Unknown collection: ${collectionName}`);
        }

        const item = await Model.findById(id).lean();
        if (item) {
            return {
                ...item,
                id: item._id.toString()
            };
        }
        return null;
    } catch (error) {
        console.error(`Error finding by ID in ${collectionName}:`, error);
        return null;
    }
}

async function create(collectionName, data) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            throw new Error(`Unknown collection: ${collectionName}`);
        }

        const item = new Model(data);
        const saved = await item.save();
        return {
            ...saved.toObject(),
            id: saved._id.toString()
        };
    } catch (error) {
        console.error(`Error creating in ${collectionName}:`, error);
        throw error;
    }
}

async function updateById(collectionName, id, data) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            throw new Error(`Unknown collection: ${collectionName}`);
        }

        const updated = await Model.findByIdAndUpdate(id, data, { new: true }).lean();
        if (updated) {
            return {
                ...updated,
                id: updated._id.toString()
            };
        }
        return null;
    } catch (error) {
        console.error(`Error updating in ${collectionName}:`, error);
        throw error;
    }
}

async function deleteById(collectionName, id) {
    try {
        const Model = models[collectionName];
        if (!Model) {
            throw new Error(`Unknown collection: ${collectionName}`);
        }

        const deleted = await Model.findByIdAndDelete(id);
        return deleted ? true : false;
    } catch (error) {
        console.error(`Error deleting from ${collectionName}:`, error);
        return false;
    }
}

module.exports = {
    readData,
    writeData,
    findById,
    create,
    updateById,
    deleteById,
    models
};
