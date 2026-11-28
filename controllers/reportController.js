const reportService = require('../services/reportService');
const categoryService = require('../services/categoryService');

class ReportController {
  /**
   * Products by Category Report (Owner only)
   */
  async productsByCategory(req, res, next) {
    try {
      const { categoryId = '' } = req.query;

      const [categories, products] = await Promise.all([
        categoryService.getAllCategories(),
        categoryId ? reportService.getProductsByCategory(categoryId) : []
      ]);

      let selectedCategory = null;
      if (categoryId) {
        selectedCategory = categories.find((c) => c._id.toString() === categoryId.toString());
      }

      res.render('reports/products-by-category', {
        title: 'Report: Products by Category',
        categories,
        products,
        categoryId,
        selectedCategory
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Orders Report by Date and Status (Owner only)
   */
  async ordersReport(req, res, next) {
    try {
      const { date = '', dateFrom = '', dateTo = '', status = 'All' } = req.query;

      const reportData = await reportService.getOrdersReport({
        date,
        dateFrom,
        dateTo,
        status
      });

      res.render('reports/orders', {
        title: 'Report: Customer Orders',
        orders: reportData.orders,
        totalOrdersCount: reportData.totalOrdersCount,
        totalRevenue: reportData.totalRevenue,
        statusCounts: reportData.statusCounts,
        date,
        dateFrom,
        dateTo,
        status
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ReportController();
