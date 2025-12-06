const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['fruits', 'vegetables', 'dairy', 'bakery', 'meat', 'beverages'],
    },
    emoji: {
        type: String,
        default: '📦',
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: 0,
    },
    comparePrice: {
        type: Number,
        default: null,
    },
    unit: {
        type: String,
        required: [true, 'Unit is required'],
    },
    stock: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
    featured: {
        type: Boolean,
        default: false,
    },
}, {
    timestamps: true,
});

// Index for faster queries
productSchema.index({ category: 1 });
productSchema.index({ featured: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
