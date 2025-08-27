const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    restaurant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant'
    },
    menuItem: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'MenuItem'
    },
    order: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order'
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    title: {
        type: String,
        trim: true
    },
    comment: {
        type: String,
        trim: true
    },
    photos: [String],
    helpfulVotes: {
        type: Number,
        default: 0
    },
    verified: {
        type: Boolean,
        default: false
    },
    response: {
        text: String,
        respondedAt: Date,
        respondedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    }
}, {
    timestamps: true
});

// Ensure one review per user per order
reviewSchema.index({ user: 1, order: 1 }, { unique: true });

// Index for efficient queries
reviewSchema.index({ restaurant: 1, rating: -1 });
reviewSchema.index({ menuItem: 1, rating: -1 });

module.exports = mongoose.model('Review', reviewSchema);