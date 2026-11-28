const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const handleUpload = require('../middleware/uploadMiddleware');
const { productValidator } = require('../validators/productValidator');
const asyncHandler = require('../utils/asyncHandler');

// Require authentication for all product routes
router.use(requireAuth);

// Read-only accessible to all roles
router.get('/', asyncHandler(productController.index.bind(productController)));

// Create product (Item Manager & Owner only)
router.get('/new', requireRole('OWNER', 'ITEM_MANAGER'), asyncHandler(productController.showCreate.bind(productController)));
router.post(
  '/',
  requireRole('OWNER', 'ITEM_MANAGER'),
  handleUpload('photos', 5),
  productValidator,
  asyncHandler(productController.handleCreate.bind(productController))
);

// Product details (read-only for all)
router.get('/:id', asyncHandler(productController.showDetails.bind(productController)));

// Edit product (Item Manager & Owner only)
router.get(
  '/:id/edit',
  requireRole('OWNER', 'ITEM_MANAGER'),
  asyncHandler(productController.showEdit.bind(productController))
);
router.post(
  '/:id',
  requireRole('OWNER', 'ITEM_MANAGER'),
  handleUpload('photos', 5),
  productValidator,
  asyncHandler(productController.handleUpdate.bind(productController))
);

// Toggle active (Soft delete)
router.post(
  '/:id/deactivate',
  requireRole('OWNER', 'ITEM_MANAGER'),
  asyncHandler(productController.handleDeactivate.bind(productController))
);

module.exports = router;
