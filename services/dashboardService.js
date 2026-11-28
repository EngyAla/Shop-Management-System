const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');

class DashboardService {
  /**
   * Get all aggregated metrics and recent activity for the dashboard
   */
  async getDashboardData() {
    const [
      totalProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      inProgressOrders,
      completedOrders,
      recentOrders,
      recentProducts
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ currentStatus: 'Pending' }),
      Order.countDocuments({ currentStatus: 'In Progress' }),
      Order.countDocuments({ currentStatus: 'Completed' }),
      Order.find()
        .populate('createdBy', 'fullname')
        .sort({ orderDateTime: -1 })
        .limit(6)
        .lean(),
      Product.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .lean({ virtuals: true })
    ]);

    return {
      metrics: {
        totalProducts,
        totalCategories,
        totalOrders,
        pendingOrders,
        inProgressOrders,
        completedOrders
      },
      recentOrders,
      recentProducts
    };
  }
}

module.exports = new DashboardService();
