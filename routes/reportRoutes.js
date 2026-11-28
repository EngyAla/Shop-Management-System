const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { requireAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const asyncHandler = require('../utils/asyncHandler');

// Reports are accessible only to the OWNER
router.use(requireAuth, requireRole('OWNER'));

router.get('/products-by-category', asyncHandler(reportController.productsByCategory.bind(reportController)));
router.get('/orders', asyncHandler(reportController.ordersReport.bind(reportController)));

module.exports = router;
