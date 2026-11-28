const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');

class ReportService {
  /**
   * Get products by category
   */
  async getProductsByCategory(categoryId) {
    const query = {};
    if (categoryId && categoryId.trim()) {
      query['category.categoryID'] = categoryId.trim();
    }

    const products = await Product.find(query)
      .sort({ productName: 1 })
      .lean({ virtuals: true });

    return products;
  }

  /**
   * Filter orders by date (single day or range) and status
   */
  async getOrdersReport({ date, dateFrom, dateTo, status }) {
    const query = {};

    // Filter by status if specified and not 'All'
    if (status && status !== 'All') {
      query.currentStatus = status;
    }

    // Filter by specific day if provided
    if (date && date.trim()) {
      const parts = date.trim().split('-');
      if (parts.length === 3) {
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);

        const startOfDay = new Date(year, month, day, 0, 0, 0, 0);
        const endOfDay = new Date(year, month, day, 23, 59, 59, 999);

        query.orderDateTime = {
          $gte: startOfDay,
          $lte: endOfDay
        };
      }
    } else if (dateFrom || dateTo) {
      query.orderDateTime = {};
      if (dateFrom && dateFrom.trim()) {
        const fromParts = dateFrom.trim().split('-');
        if (fromParts.length === 3) {
          const start = new Date(
            parseInt(fromParts[0], 10),
            parseInt(fromParts[1], 10) - 1,
            parseInt(fromParts[2], 10),
            0,
            0,
            0,
            0
          );
          query.orderDateTime.$gte = start;
        }
      }
      if (dateTo && dateTo.trim()) {
        const toParts = dateTo.trim().split('-');
        if (toParts.length === 3) {
          const end = new Date(
            parseInt(toParts[0], 10),
            parseInt(toParts[1], 10) - 1,
            parseInt(toParts[2], 10),
            23,
            59,
            59,
            999
          );
          query.orderDateTime.$lte = end;
        }
      }
    }

    const orders = await Order.find(query)
      .populate('createdBy', 'fullname username')
      .populate('assignedTo', 'fullname username')
      .sort({ orderDateTime: -1 })
      .lean();

    // Calculate report statistics
    const totalOrdersCount = orders.length;
    const totalRevenue = orders.reduce((sum, ord) => sum + (ord.total || 0), 0);

    const statusCounts = {
      Pending: 0,
      'In Progress': 0,
      Completed: 0
    };

    orders.forEach((ord) => {
      if (statusCounts[ord.currentStatus] !== undefined) {
        statusCounts[ord.currentStatus]++;
      }
    });

    return {
      orders,
      totalOrdersCount,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      statusCounts
    };
  }
}

module.exports = new ReportService();
