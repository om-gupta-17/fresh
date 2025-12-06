const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const User = require("../models/User");
const { protect, admin, delivery } = require("../middleware/authMiddleware");

// Helper: generate 6-digit OTP
const generate6DigitOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP via Twilio if configured, otherwise log to console
const sendOtpToCustomer = async (order, otp) => {
    const TW_SID = process.env.TWILIO_ACCOUNT_SID;
    const TW_TOKEN = process.env.TWILIO_AUTH_TOKEN;
    const TW_FROM = process.env.TWILIO_FROM;

    if (TW_SID && TW_TOKEN && TW_FROM) {
        try {
            const Twilio = require('twilio');
            const client = Twilio(TW_SID, TW_TOKEN);
            await client.messages.create({
                body: `Your FreshMart delivery verification code is ${otp}. It expires in 10 minutes.`,
                from: TW_FROM,
                to: order.deliveryPhone,
            });
            console.log('OTP sent via Twilio to', order.deliveryPhone);
            return true;
        } catch (e) {
            console.error('Twilio send error:', e.message);
            return false;
        }
    }

    // Fallback for development / missing Twilio keys
    console.log(`(DEV) OTP ${otp} for order ${order._id} would be sent to ${order.deliveryPhone}`);
    return false;
};

// Get all orders (Admin)
router.get("/", protect, admin, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('user', 'name email')
            .populate('deliveryBoy', 'name email')
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        console.error("Get all orders error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Get user orders
router.get("/my-orders", protect, async (req, res) => {
    try {
        const orders = await Order.find({ user: req.user._id })
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        console.error("Get my orders error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Get delivery assigned orders
router.get("/delivery/assigned", protect, delivery, async (req, res) => {
    try {
        const orders = await Order.find({ deliveryBoy: req.user._id })
            .sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        console.error("Get assigned orders error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Create Order
router.post("/", protect, async (req, res) => {
    try {
        const {
            items,
            total,
            deliveryName,
            deliveryPhone,
            deliveryAddress,
            deliveryCity,
            deliveryZip,
            deliveryNotes,
            deliveryLat,
            deliveryLng,
            paymentMethod,
            paymentResult,
        } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ message: "No order items" });
        }

        const orderNumber = "ORD" + Date.now() + Math.floor(Math.random() * 1000);

        // Generate OTP for the order
        const otp = generate6DigitOtp();

        const order = await Order.create({
            user: req.user._id,
            orderNumber,
            items,
            total: typeof total === 'number' ? total : Number(total) || 0,
            deliveryName: deliveryName || req.user.name || 'Guest',
            deliveryPhone: deliveryPhone || '0000000000',
            deliveryAddress: deliveryAddress || 'Address not provided',
            deliveryCity: deliveryCity || 'Unknown',
            deliveryZip: deliveryZip || '000000',
            deliveryNotes: deliveryNotes || '',
            deliveryLat: deliveryLat || null,
            deliveryLng: deliveryLng || null,
            paymentMethod: paymentMethod || 'cod',
            isPaid: paymentMethod === 'paypal' || paymentMethod === 'razorpay',
            paidAt: (paymentMethod === 'paypal' || paymentMethod === 'razorpay') ? new Date() : null,
            paymentResult: paymentResult || null,
            status: 'pending',
            deliveryBoy: null,
            estimatedDelivery: new Date(Date.now() + 45 * 60 * 1000),
            otpCode: otp,
            otpExpires: new Date(Date.now() + 10 * 60 * 1000),
            otpVerified: false,
            currentDeliveryLat: null,
            currentDeliveryLng: null,
        });

        // Attempt to send OTP via Twilio
        let otpSent = false;
        try {
            otpSent = await sendOtpToCustomer(order, otp);
        } catch (e) {
            console.error('OTP send error:', e.message);
        }

        // Emit socket event for new order
        try {
            const io = req.app.get('io');
            if (io) {
                io.emit('newOrder', order);
            }
        } catch (e) {
            console.error('Socket emit error:', e.message);
        }

        res.status(201).json({ ...order.toObject(), otpSent });
    } catch (error) {
        console.error("Create order error:", error.message, error.stack);
        res.status(500).json({ message: "Server error creating order", error: error.message });
    }
});

// Update order status (Admin)
router.put("/:id/status", protect, admin, async (req, res) => {
    try {
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ message: "Status is required" });
        }

        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        ).populate('user', 'name email').populate('deliveryBoy', 'name email');

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        // Emit socket event for order update
        try {
            const io = req.app.get('io');
            if (io && order.user) {
                io.to(order.user._id.toString()).emit('orderUpdated', order);
            }
        } catch (e) {
            console.error('Socket emit error:', e.message);
        }

        res.json(order);
    } catch (error) {
        console.error("Update order status error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Assign delivery user to order (Admin)
router.put("/:id/assign", protect, admin, async (req, res) => {
    try {
        const { deliveryBoyId } = req.body;
        
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (deliveryBoyId) {
            const deliveryUser = await User.findById(deliveryBoyId);
            if (!deliveryUser) {
                return res.status(404).json({ message: "Delivery user not found" });
            }
            if (deliveryUser.role !== 'delivery') {
                return res.status(400).json({ message: "User is not a delivery user" });
            }
            order.deliveryBoy = deliveryBoyId;
        } else {
            order.deliveryBoy = null;
        }

        await order.save();

        const populatedOrder = await Order.findById(order._id)
            .populate('user', 'name email')
            .populate('deliveryBoy', 'name email');

        res.json(populatedOrder);
    } catch (error) {
        console.error("Assign delivery error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Delivery: update status (non-delivered statuses)
router.put("/delivery/:id/status", protect, delivery, async (req, res) => {
    try {
        const { status } = req.body;
        
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!order.deliveryBoy || order.deliveryBoy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized for this order" });
        }

        // Prevent directly marking as delivered via this endpoint
        if (status === 'delivered') {
            return res.status(400).json({ message: "Use OTP flow to mark as delivered" });
        }

        order.status = status;
        await order.save();

        // Emit socket event for order update
        try {
            const io = req.app.get('io');
            if (io && order.user) {
                io.to(order.user.toString()).emit('orderUpdated', order);
            }
        } catch (e) {
            console.error('Socket emit error:', e.message);
        }

        res.json(order);
    } catch (error) {
        console.error("Delivery update status error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Delivery: Generate OTP for a specific order
router.post("/delivery/:id/generate-otp", protect, delivery, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!order.deliveryBoy || order.deliveryBoy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized for this order" });
        }

        const otp = generate6DigitOtp();
        const expires = new Date(Date.now() + 10 * 60 * 1000);

        order.otpCode = otp;
        order.otpExpires = expires;
        order.otpVerified = false;
        await order.save();

        const otpSent = await sendOtpToCustomer(order, otp);

        res.json({ message: 'OTP generated', expiresAt: expires, otpSent, otp: otpSent ? undefined : otp });
    } catch (error) {
        console.error("Generate OTP error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Delivery: Verify OTP and mark delivered
router.post("/delivery/:id/verify-otp", protect, delivery, async (req, res) => {
    try {
        const { otp } = req.body;

        if (!otp) {
            return res.status(400).json({ message: "OTP is required" });
        }

        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!order.deliveryBoy || order.deliveryBoy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized for this order" });
        }

        if (!order.otpCode || !order.otpExpires) {
            return res.status(400).json({ message: "No OTP generated for this order" });
        }

        if (new Date() > new Date(order.otpExpires)) {
            return res.status(400).json({ message: "OTP expired" });
        }

        if (order.otpCode !== otp.toString()) {
            return res.status(400).json({ message: "Invalid OTP" });
        }

        order.otpVerified = true;
        order.status = 'delivered';
        order.otpCode = null;
        order.otpExpires = null;
        await order.save();

        try {
            const io = req.app.get('io');
            if (io && order.user) {
                io.to(order.user.toString()).emit('orderUpdated', order);
            }
        } catch (e) {
            console.error('Socket emit error:', e.message);
        }

        res.json({ message: 'OTP verified, order marked delivered', order });
    } catch (error) {
        console.error("Verify OTP error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Delivery: Update current location
router.put("/delivery/:id/location", protect, delivery, async (req, res) => {
    try {
        const { lat, lng } = req.body;
        
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        if (!order.deliveryBoy || order.deliveryBoy.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized for this order" });
        }

        order.currentDeliveryLat = lat;
        order.currentDeliveryLng = lng;
        await order.save();

        try {
            const io = req.app.get('io');
            if (io && order.user) {
                io.to(order.user.toString()).emit('deliveryLocationUpdated', {
                    orderId: order._id,
                    lat,
                    lng,
                });
            }
        } catch (e) {
            console.error('Socket emit error:', e.message);
        }

        res.json({ message: 'Location updated', lat, lng });
    } catch (error) {
        console.error("Update location error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

// Get single order by ID
router.get("/:id", protect, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('user', 'name email')
            .populate('deliveryBoy', 'name email');
        
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        const userId = order.user ? order.user._id.toString() : null;
        const deliveryBoyId = order.deliveryBoy ? order.deliveryBoy._id.toString() : null;

        if (userId !== req.user._id.toString() && req.user.role !== 'admin' && deliveryBoyId !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized to view this order" });
        }

        res.json(order);
    } catch (error) {
        console.error("Get order error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
});

module.exports = router;
