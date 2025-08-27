const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Use environment variables or default to local MongoDB
        const mongoURI = process.env.MONGODB_URI || 
                         process.env.DATABASE_URL || 
                         process.env.MONGO_URL ||
                         'mongodb://localhost:27017/dinedash';
        
        const conn = await mongoose.connect(mongoURI);

        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error('MongoDB connection error:', error);
        
        // For development, create a fallback in-memory store
        if (process.env.NODE_ENV === 'development') {
            console.log('⚠️ MongoDB not available. Please set MONGODB_URI environment variable.');
            console.log('💡 You can use MongoDB Atlas (free tier) or local MongoDB instance.');
            console.log('📝 Set environment variable: MONGODB_URI=mongodb+srv://your-connection-string');
        }
        
        // Don't exit process in development, let the app handle it gracefully
        if (process.env.NODE_ENV !== 'development') {
            process.exit(1);
        }
    }
};

module.exports = connectDB;