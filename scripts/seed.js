require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');

async function seedDatabase() {
  if (process.env.NODE_ENV === 'production') {
    console.error('[Safety Alert] Seed script cannot run in production environment!');
    process.exit(1);
  }

  try {
    await connectDB();
    console.log('[Seed] Starting database seed process...');

    // 1. Clean existing collections
    await User.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});
    await Order.deleteMany({});
    console.log('[Seed] Cleared existing users, categories, products, and orders.');

    // 2. Create Employees
    const usersData = [
      {
        fullname: 'Shop Owner Admin',
        username: 'owner',
        password: 'Owner123!',
        userRole: 'OWNER',
        isActive: true
      },
      {
        fullname: 'Sarah Jenkins (Item Mgr)',
        username: 'item_mgr1',
        password: 'Item123!',
        userRole: 'ITEM_MANAGER',
        isActive: true
      },
      {
        fullname: 'David Miller (Item Mgr)',
        username: 'item_mgr2',
        password: 'Item123!',
        userRole: 'ITEM_MANAGER',
        isActive: true
      },
      {
        fullname: 'Emma Watson (Order Mgr)',
        username: 'order_mgr1',
        password: 'Order123!',
        userRole: 'ORDER_MANAGER',
        isActive: true
      },
      {
        fullname: 'James Wilson (Order Mgr)',
        username: 'order_mgr2',
        password: 'Order123!',
        userRole: 'ORDER_MANAGER',
        isActive: true
      },
      {
        fullname: 'Inactive Former Staff',
        username: 'old_staff',
        password: 'Old123!',
        userRole: 'ORDER_MANAGER',
        isActive: false
      }
    ];

    const createdUsers = [];
    for (const u of usersData) {
      const user = new User(u);
      await user.save();
      createdUsers.push(user);
    }
    console.log(`[Seed] Created ${createdUsers.length} employee accounts.`);

    const ownerUser = createdUsers.find((u) => u.userRole === 'OWNER');
    const orderManagers = createdUsers.filter((u) => u.userRole === 'ORDER_MANAGER' && u.isActive);

    // 3. Create 5 Categories
    const categoryNames = [
      'Electronics & Gadgets',
      'Apparel & Fashion',
      'Home & Kitchen',
      'Books & Stationery',
      'Sports & Outdoors'
    ];

    const createdCategories = [];
    for (const name of categoryNames) {
      const cat = new Category({ categoryName: name });
      await cat.save();
      createdCategories.push(cat);
    }
    console.log(`[Seed] Created ${createdCategories.length} categories.`);

    // 4. Create 50 Products (10 per category)
    const productCatalogRaw = [
      // Electronics
      { name: 'Wireless Bluetooth Headphones', price: 79.99, cat: 0 },
      { name: '4K Ultra HD Action Camera', price: 149.5, cat: 0 },
      { name: 'Mechanical Gaming Keyboard', price: 95.0, cat: 0 },
      { name: 'Ergonomic Wireless Mouse', price: 34.99, cat: 0 },
      { name: 'Smart Fitness Tracker Watch', price: 65.0, cat: 0 },
      { name: 'Fast Portable Power Bank 20000mAh', price: 42.0, cat: 0 },
      { name: 'USB-C Multi-port Hub Adapter', price: 28.5, cat: 0 },
      { name: 'Noise-Isolating Studio Microphone', price: 110.0, cat: 0 },
      { name: 'Adjustable LED Desk Lamp with Qi Charger', price: 39.99, cat: 0 },
      { name: 'Compact Bluetooth Portable Speaker', price: 49.0, cat: 0 },

      // Apparel & Fashion
      { name: 'Classic Oxford Button-Down Shirt', price: 45.0, cat: 1 },
      { name: 'Slim-Fit Stretch Denim Jeans', price: 59.99, cat: 1 },
      { name: 'Cotton Crewneck Casual T-Shirt (3-Pack)', price: 29.5, cat: 1 },
      { name: 'Water-Resistant Winter Windbreaker', price: 89.0, cat: 1 },
      { name: 'Merino Wool Knit Sweater', price: 75.0, cat: 1 },
      { name: 'Genuine Leather Minimalist Wallet', price: 35.0, cat: 1 },
      { name: 'Polarized Aviator Sunglasses', price: 24.99, cat: 1 },
      { name: 'Canvas Everyday Backpack 25L', price: 54.0, cat: 1 },
      { name: 'Athletic Cushioned Ankle Socks (6-Pack)', price: 18.0, cat: 1 },
      { name: 'Breathable Running Cap', price: 19.99, cat: 1 },

      // Home & Kitchen
      { name: 'Stainless Steel French Press Coffee Maker', price: 32.5, cat: 1 + 1 },
      { name: 'Cast Iron Pre-Seasoned Skillet 10-inch', price: 38.0, cat: 2 },
      { name: 'Non-Stick Ceramic Chef Knife 8-inch', price: 29.99, cat: 2 },
      { name: 'Electric Glass Water Kettle 1.7L', price: 34.0, cat: 2 },
      { name: 'Aroma Essential Oil Ultrasonic Diffuser', price: 25.5, cat: 2 },
      { name: 'Bamboo Cutting Board Set of 3', price: 27.0, cat: 2 },
      { name: 'Double-Wall Vacuum Insulated Tumbler', price: 21.0, cat: 2 },
      { name: 'Compact Digital Kitchen Food Scale', price: 16.5, cat: 2 },
      { name: 'Silicone Heat-Resistant Cooking Utensils', price: 23.0, cat: 2 },
      { name: 'Plush Microfiber Bath Towel Set', price: 36.0, cat: 2 },

      // Books & Stationery
      { name: 'Hardcover Dot-Grid Bullet Journal', price: 19.99, cat: 3 },
      { name: 'Fine Tip Gel Ink Pens (Pack of 12)', price: 14.5, cat: 3 },
      { name: 'The Clean Code Architecture Handbook', price: 44.95, cat: 3 },
      { name: 'Practical JavaScript & Node Masterclass', price: 39.5, cat: 3 },
      { name: 'Modern Minimalist Fountain Pen with Ink', price: 28.0, cat: 3 },
      { name: 'Desktop Wooden Organizer & Pen Holder', price: 22.0, cat: 3 },
      { name: 'Pastel Sticky Notes Assorted Pack', price: 9.99, cat: 3 },
      { name: 'Heavy-Duty Metal 2-Hole Punch', price: 15.0, cat: 3 },
      { name: 'Premium Sketchbook 120gsm Spiral Bound', price: 18.5, cat: 3 },
      { name: 'Wireless Laser Page Turner & Presenter', price: 26.0, cat: 3 },

      // Sports & Outdoors
      { name: 'Non-Slip Thick Yoga Mat with Strap', price: 32.0, cat: 4 },
      { name: 'Adjustable Speed Jump Rope', price: 12.99, cat: 4 },
      { name: 'Resistance Exercise Bands Set of 5', price: 19.5, cat: 4 },
      { name: 'Stainless Steel Insulated Sports Bottle 1L', price: 24.0, cat: 4 },
      { name: 'Lightweight Camping Hammock with Straps', price: 37.0, cat: 4 },
      { name: 'LED Rechargeable Headlamp 1000lm', price: 21.99, cat: 4 },
      { name: 'Deep Tissue Muscle Foam Roller', price: 26.5, cat: 4 },
      { name: 'Waterproof Dry Bag 20L for Kayaking', price: 25.0, cat: 4 },
      { name: 'Anti-Fog UV Protection Swimming Goggles', price: 17.5, cat: 4 },
      { name: 'Trekking Walking Poles Pair', price: 42.0, cat: 4 }
    ];

    const createdProducts = [];
    for (let i = 0; i < productCatalogRaw.length; i++) {
      const item = productCatalogRaw[i];
      const category = createdCategories[item.cat];
      const prod = new Product({
        productName: item.name,
        price: item.price,
        category: {
          categoryID: category._id,
          categoryName: category.categoryName
        },
        photos: [], // Uploads can be added via UI
        isActive: i !== 49 // 49 active, 1 inactive for demonstration
      });
      await prod.save();
      createdProducts.push(prod);
    }
    console.log(`[Seed] Created ${createdProducts.length} products.`);

    // 5. Create 150 Orders over past 60 days
    const customerPool = [
      { name: 'Emma Thompson', phone: '+1 (555) 234-5678', addr: '742 Evergreen Terrace, Springfield' },
      { name: 'Liam Neill', phone: '+1 (555) 345-6789', addr: '221B Baker Street, Boston, MA' },
      { name: 'Olivia Garcia', phone: '+1 (555) 456-7890', addr: '100 Main St, Austin, TX' },
      { name: 'Noah Miller', phone: '+1 (555) 567-8901', addr: '456 Oak Avenue, Denver, CO' },
      { name: 'Sophia Chen', phone: '+1 (555) 678-9012', addr: '88 River Road, Seattle, WA' },
      { name: 'Lucas Scott', phone: '+1 (555) 789-0123', addr: '12 Harbor Blvd, San Diego, CA' },
      { name: 'Mia Martinez', phone: '+1 (555) 890-1234', addr: '900 Sunset Lane, Miami, FL' },
      { name: 'Ethan Brown', phone: '+1 (555) 901-2345', addr: '34 Pine Ridge, Portland, OR' },
      { name: 'Ava Wilson', phone: '+1 (555) 012-3456', addr: '67 Maple Drive, Chicago, IL' },
      { name: 'Mason Taylor', phone: '+1 (555) 123-4567', addr: '55 Lake View, Minneapolis, MN' }
    ];

    const now = new Date();
    const activeProductsOnly = createdProducts.filter((p) => p.isActive);

    console.log('[Seed] Generating 150 historical customer orders...');

    for (let i = 0; i < 150; i++) {
      // Pick random customer
      const cust = customerPool[i % customerPool.length];
      const customer = {
        customerName: cust.name,
        customerPhone: cust.phone,
        customerAddress: cust.addr
      };

      // Order date spread over the last 60 days
      const daysAgo = Math.floor(Math.random() * 60);
      const hoursAgo = Math.floor(Math.random() * 24);
      const minutesAgo = Math.floor(Math.random() * 60);
      const orderDate = new Date(now.getTime() - (daysAgo * 86400000 + hoursAgo * 3600000 + minutesAgo * 60000));

      // 1 to 4 items per order
      const itemCount = 1 + Math.floor(Math.random() * 4);
      const selectedProducts = [];
      let grandTotal = 0;

      for (let j = 0; j < itemCount; j++) {
        const prod = activeProductsOnly[Math.floor(Math.random() * activeProductsOnly.length)];
        const qty = 1 + Math.floor(Math.random() * 3);
        const subtotal = Math.round(prod.price * qty * 100) / 100;
        grandTotal += subtotal;

        selectedProducts.push({
          productID: prod._id,
          productName: prod.productName,
          quantity: qty,
          piecePrice: prod.price,
          subtotal: subtotal
        });
      }

      grandTotal = Math.round(grandTotal * 100) / 100;

      // Status distribution: ~65% Completed, ~20% In Progress, ~15% Pending
      let currentStatus = 'Completed';
      const rand = Math.random();
      if (rand < 0.15) {
        currentStatus = 'Pending';
      } else if (rand < 0.35) {
        currentStatus = 'In Progress';
      }

      const assignedEmployee = orderManagers[i % orderManagers.length];

      // Status History entries
      const statusHistory = [
        {
          statusName: 'Pending',
          statusDateTime: orderDate,
          changedBy: assignedEmployee._id
        }
      ];

      if (currentStatus === 'In Progress' || currentStatus === 'Completed') {
        const progressDate = new Date(orderDate.getTime() + 1800000 + Math.random() * 7200000); // 30min - 2.5h later
        statusHistory.push({
          statusName: 'In Progress',
          statusDateTime: progressDate,
          changedBy: assignedEmployee._id
        });
      }

      if (currentStatus === 'Completed') {
        const completedDate = new Date(orderDate.getTime() + 14400000 + Math.random() * 14400000); // 4h - 8h later
        statusHistory.push({
          statusName: 'Completed',
          statusDateTime: completedDate,
          changedBy: assignedEmployee._id
        });
      }

      const order = new Order({
        customer,
        products: selectedProducts,
        total: grandTotal,
        currentStatus,
        statusHistory,
        orderDateTime: orderDate,
        createdBy: assignedEmployee._id,
        assignedTo: assignedEmployee._id
      });

      await order.save();
    }

    console.log('[Seed] Created 150 customer orders.');
    console.log('=======================================================');
    console.log(' SEED COMPLETED SUCCESSFULLY!');
    console.log(' Logins:');
    console.log('   Owner         : username = "owner"     password = "Owner123!"');
    console.log('   Item Manager  : username = "item_mgr1" password = "Item123!"');
    console.log('   Order Manager : username = "order_mgr1" password = "Order123!"');
    console.log('=======================================================');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]:', err);
    process.exit(1);
  }
}

seedDatabase();
