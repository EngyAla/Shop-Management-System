const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { requireAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const { categoryValidator } = require('../validators/categoryValidator');
const asyncHandler = require('../utils/asyncHandler');

// Require authentication for all category routes
router.use(requireAuth);

// Read-only accessible to all roles
router.get('/', asyncHandler(categoryController.index.bind(categoryController)));

// Mutations restricted to OWNER and ITEM_MANAGER
router.get('/new', requireRole('OWNER', 'ITEM_MANAGER'), categoryController.showCreate.bind(categoryController));
router.post(
  '/',
  requireRole('OWNER', 'ITEM_MANAGER'),
  categoryValidator,
  asyncHandler(categoryController.handleCreate.bind(categoryController))
);

router.get('/:id', asyncHandler(categoryController.showDetails.bind(categoryController)));

router.get(
  '/:id/edit',
  requireRole('OWNER', 'ITEM_MANAGER'),
  asyncHandler(categoryController.showEdit.bind(categoryController))
);

router.post(
  '/:id',
  requireRole('OWNER', 'ITEM_MANAGER'),
  categoryValidator,
  asyncHandler(categoryController.handleUpdate.bind(categoryController))
);

module.exports = router;
