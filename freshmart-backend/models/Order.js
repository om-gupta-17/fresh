const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
    },
    name: {
        type: String,
        required: true,
    },
    price: {
        type: Number,
        required: true,
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
    },
    emoji: String,
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    orderNumber: {
        type: String,
        required: true,
        unique: true,
    },
    items: [orderItemSchema],
    total: {
        type: Number,
        required: true,
        min: 0,
    },
    deliveryName: {
        type: String,
        required: true,
    },
    deliveryPhone: {
        type: String,
        required: true,
    },
    deliveryAddress: {
        type: String,
        required: true,
    },
    deliveryCity: {
        type: String,
        required: true,
    },
    deliveryZip: {
        type: String,
        required: true,
    },
    deliveryNotes: {
        type: String,
        default: '',
    },
    deliveryLat: {
        type: Number,
        default: null,
    },
    deliveryLng: {
        type: Number,
        default: null,
    },
    paymentMethod: {
        type: String,
        enum: ['cod', 'paypal', 'razorpay'],
        default: 'cod',
    },
    isPaid: {
        type: Boolean,
        default: false,
    },
    paidAt: {
        type: Date,
        default: null,
    },
    paymentResult: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'out_for_delivery', 'delivered', 'cancelled'],
        default: 'pending',
    },
    deliveryBoy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
    estimatedDelivery: {
        type: Date,
        required: true,
    },
    otpCode: {
        type: String,
        default: null,
    },
    otpExpires: {
        type: Date,
        default: null,
    },
    otpVerified: {
        type: Boolean,
        default: false,
    },
    currentDeliveryLat: {
        type: Number,
        default: null,
    },
    currentDeliveryLng: {
        type: Number,
        default: null,
    },
}, {
    timestamps: true,
});

// Indexes for faster queries
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ deliveryBoy: 1, status: 1 });
orderSchema.index({ status: 1 });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
