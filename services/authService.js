const User = require('../models/User');

class AuthService {
  /**
   * Authenticate employee by username and password
   */
  async authenticateUser(username, password) {
    if (!username || !password) {
      throw new Error('Username and password are required.');
    }

    const normalizedUsername = username.trim().toLowerCase();
    const user = await User.findOne({ username: normalizedUsername });

    if (!user) {
      throw new Error('Invalid username or password.');
    }

    if (!user.isActive) {
      throw new Error('Your account is deactivated. Please contact the administrator.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new Error('Invalid username or password.');
    }

    return user;
  }

  /**
   * Change current user's password
   */
  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found.');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      throw new Error('Current password is incorrect.');
    }

    user.password = newPassword; // Will be hashed by pre('save')
    await user.save();
    return true;
  }
}

module.exports = new AuthService();
