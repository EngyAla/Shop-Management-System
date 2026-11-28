require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

async function createInitialOwner() {
  try {
    await connectDB();

    const username = (process.env.INITIAL_OWNER_USERNAME || 'owner').trim().toLowerCase();
    const password = process.env.INITIAL_OWNER_PASSWORD || 'Owner123!';
    const fullname = (process.env.INITIAL_OWNER_NAME || 'Shop Owner').trim();

    // Check if an OWNER account already exists
    const existingOwner = await User.findOne({ userRole: 'OWNER' });
    if (existingOwner) {
      console.log(`[Info] An Owner account already exists: "${existingOwner.username}" (${existingOwner.fullname}).`);
      console.log(`[Info] Skipping creation of initial owner.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    // Check if the username is taken by any role
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      console.log(`[Info] User "${username}" already exists with role "${existingUser.userRole}".`);
      await mongoose.disconnect();
      process.exit(0);
    }

    // Create Owner
    const newOwner = new User({
      fullname,
      username,
      password, // Pre-save hook will hash this with bcrypt
      userRole: 'OWNER',
      isActive: true
    });

    await newOwner.save();

    console.log(`=======================================================`);
    console.log(` Initial Owner account successfully created!`);
    console.log(` Username : ${username}`);
    console.log(` Password : ${password}`);
    console.log(` Role     : OWNER`);
    console.log(` Please change your password upon your first sign-in.`);
    console.log(`=======================================================`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('[Error] Failed to create initial owner:', error.message);
    process.exit(1);
  }
}

createInitialOwner();
