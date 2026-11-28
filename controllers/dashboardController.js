const dashboardService = require('../services/dashboardService');

class DashboardController {
  /**
   * Display main dashboard
   */
  async index(req, res, next) {
    try {
      const data = await dashboardService.getDashboardData();

      res.render('dashboard/index', {
        title: 'Shop Overview & Dashboard',
        metrics: data.metrics,
        recentOrders: data.recentOrders,
        recentProducts: data.recentProducts
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new DashboardController();
