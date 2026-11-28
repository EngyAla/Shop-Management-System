const User = require('../models/User');

class UserService {
  /**
   * Get all users sorted by creation date
   */
  async getAllUsers() {
    return User.find().select('-password').sort({ createdAt: -1 }).lean();
  }

  /**
   * Get user by ID without password
   */
  async getUserById(id) {
    return User.findById(id).select('-password').lean();
  }

  /**
   * Create a new employee
   */
  async createUser({ fullname, username, password, userRole }) {
    const normalizedUsername = username.trim().toLowerCase();

    // Check if username already exists
    const existingUser = await User.findOne({ username: normalizedUsername });
    if (existingUser) {
      throw new Error(`Username "${normalizedUsername}" is already taken.`);
    }

    const newUser = new User({
      fullname: fullname.trim(),
      username: normalizedUsername,
      password,
      userRole,
      isActive: true
    });

    await newUser.save();
    return newUser.toJSON();
  }

  /**
   * Toggle user active status
   * Ensures Owner cannot deactivate themselves if they are the only active Owner.
   */
  async toggleUserActive(userId, requestingUserId) {
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      throw new Error('User not found.');
    }

    // Check if trying to deactivate an OWNER
    if (targetUser.isActive && targetUser.userRole === 'OWNER') {
      const activeOwnersCount = await User.countDocuments({
        userRole: 'OWNER',
        isActive: true
      });

      if (activeOwnersCount <= 1) {
        throw new Error('Cannot deactivate the only active Owner account in the system.');
      }
    }

    targetUser.isActive = !targetUser.isActive;
    await targetUser.save();

    return targetUser.toJSON();
  }

  /**
   * Owner resets an employee's password directly
   */
  async resetUserPassword(userId, newPassword) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found.');
    }

    user.password = newPassword;
    await user.save();
    return true;
  }

  /**
   * Get all active order managers for assignment dropdown
   */
  async getActiveOrderManagers() {
    return User.find({
      userRole: { $in: ['ORDER_MANAGER', 'OWNER'] },
      isActive: true
    }).select('fullname username userRole').sort({ fullname: 1 }).lean();
  }
}

module.exports = new UserService();
