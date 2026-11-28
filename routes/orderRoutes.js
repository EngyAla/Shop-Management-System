const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { requireAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const { createOrderValidator, updateOrderStatusValidator } = require('../validators/orderValidator');
const asyncHandler = require('../utils/asyncHandler');

// Require authentication for all order routes
router.use(requireAuth);

// Order Manager and Owner can access orders
router.use(requireRole('OWNER', 'ORDER_MANAGER'));

// List all orders with filters
router.get('/', asyncHandler(orderController.index.bind(orderController)));

// List opened orders (Pending & In Progress) - Placed BEFORE /:id
router.get('/opened', asyncHandler(orderController.openedOrders.bind(orderController)));

// Create order form - Placed BEFORE /:id
router.get('/new', asyncHandler(orderController.showCreate.bind(orderController)));
router.post(
  '/',
  createOrderValidator,
  asyncHandler(orderController.handleCreate.bind(orderController))
);

// Order details
router.get('/:id', asyncHandler(orderController.showDetails.bind(orderController)));

// Order status update form and submission
router.get('/:id/edit-status', asyncHandler(orderController.showEditStatus.bind(orderController)));
router.post(
  '/:id/status',
  updateOrderStatusValidator,
  asyncHandler(orderController.handleUpdateStatus.bind(orderController))
);

// Assign order (Owner only)
router.post(
  '/:id/assign',
  requireRole('OWNER'),
  asyncHandler(orderController.handleAssign.bind(orderController))
);

module.exports = router;
