const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Product = require('../models/Product');

const seedDatabase = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB for seeding...');

        // Check if admin user already exists
        const adminExists = await User.findOne({ email: 'admin@freshmart.com' });
        if (adminExists) {
            console.log('Database already seeded. Skipping...');
            await mongoose.connection.close();
            return;
        }

        // Create admin user
        const admin = await User.create({
            name: 'Admin',
            email: 'admin@freshmart.com',
            password: 'admin123',
            role: 'admin',
        });
        console.log('Admin user created:', admin.email);

        // Create delivery user
        const delivery = await User.create({
            name: 'Delivery Boy',
            email: 'delivery@freshmart.com',
            password: 'delivery123',
            role: 'delivery',
        });
        console.log('Delivery user created:', delivery.email);

        // Sample products
        const sampleProducts = [
            { name: "Fresh Oranges", category: "fruits", emoji: "🍊", price: 4.99, comparePrice: 6.99, unit: "1 kg", stock: 50, featured: true },
            { name: "Organic Bananas", category: "fruits", emoji: "🍌", price: 2.99, comparePrice: null, unit: "1 bunch", stock: 100, featured: true },
            { name: "Red Apples", category: "fruits", emoji: "🍎", price: 5.99, comparePrice: 7.99, unit: "1 kg", stock: 75, featured: true },
            { name: "Fresh Strawberries", category: "fruits", emoji: "🍓", price: 6.99, comparePrice: 8.99, unit: "500g", stock: 40, featured: true },
            { name: "Ripe Mangoes", category: "fruits", emoji: "🥭", price: 7.99, comparePrice: null, unit: "1 kg", stock: 30, featured: false },
            { name: "Fresh Grapes", category: "fruits", emoji: "🍇", price: 5.49, comparePrice: null, unit: "500g", stock: 45, featured: false },
            { name: "Fresh Carrots", category: "vegetables", emoji: "🥕", price: 3.49, comparePrice: null, unit: "500g", stock: 60, featured: true },
            { name: "Broccoli", category: "vegetables", emoji: "🥦", price: 4.49, comparePrice: null, unit: "1 head", stock: 40, featured: true },
            { name: "Fresh Tomatoes", category: "vegetables", emoji: "🍅", price: 3.99, comparePrice: 5.49, unit: "1 kg", stock: 80, featured: true },
            { name: "Green Peppers", category: "vegetables", emoji: "🫑", price: 2.99, comparePrice: null, unit: "500g", stock: 55, featured: false },
            { name: "Fresh Spinach", category: "vegetables", emoji: "🥬", price: 3.29, comparePrice: null, unit: "250g", stock: 35, featured: false },
            { name: "Cucumber", category: "vegetables", emoji: "🥒", price: 1.99, comparePrice: null, unit: "each", stock: 70, featured: false },
            { name: "Fresh Milk", category: "dairy", emoji: "🥛", price: 3.99, comparePrice: null, unit: "1 liter", stock: 80, featured: true },
            { name: "Cheese", category: "dairy", emoji: "🧀", price: 6.99, comparePrice: null, unit: "250g", stock: 35, featured: true },
            { name: "Greek Yogurt", category: "dairy", emoji: "🥛", price: 4.49, comparePrice: 5.99, unit: "500g", stock: 50, featured: false },
            { name: "Butter", category: "dairy", emoji: "🧈", price: 4.99, comparePrice: null, unit: "250g", stock: 45, featured: false },
            { name: "Fresh Bread", category: "bakery", emoji: "🍞", price: 2.49, comparePrice: null, unit: "1 loaf", stock: 90, featured: true },
            { name: "Croissants", category: "bakery", emoji: "🥐", price: 3.99, comparePrice: null, unit: "4 pack", stock: 30, featured: true },
            { name: "Bagels", category: "bakery", emoji: "🥯", price: 4.49, comparePrice: null, unit: "6 pack", stock: 40, featured: false },
            { name: "Muffins", category: "bakery", emoji: "🧁", price: 5.99, comparePrice: null, unit: "4 pack", stock: 25, featured: false },
            { name: "Fresh Chicken", category: "meat", emoji: "🍗", price: 9.99, comparePrice: 12.99, unit: "1 kg", stock: 40, featured: true },
            { name: "Ground Beef", category: "meat", emoji: "🥩", price: 11.99, comparePrice: null, unit: "500g", stock: 35, featured: false },
            { name: "Salmon Fillet", category: "meat", emoji: "🐟", price: 14.99, comparePrice: 18.99, unit: "500g", stock: 20, featured: true },
            { name: "Orange Juice", category: "beverages", emoji: "🧃", price: 4.99, comparePrice: null, unit: "1 liter", stock: 60, featured: true },
            { name: "Sparkling Water", category: "beverages", emoji: "💧", price: 2.49, comparePrice: null, unit: "6 pack", stock: 80, featured: false },
            { name: "Green Tea", category: "beverages", emoji: "🍵", price: 5.99, comparePrice: null, unit: "20 bags", stock: 50, featured: false },
        ];

        await Product.insertMany(sampleProducts);
        console.log(`${sampleProducts.length} products created`);

        console.log('Database seeded successfully!');
        await mongoose.connection.close();
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

// Run if called directly
if (require.main === module) {
    seedDatabase();
}

module.exports = seedDatabase;
