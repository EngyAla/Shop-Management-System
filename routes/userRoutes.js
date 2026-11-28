const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const { createUserValidator, resetPasswordValidator } = require('../validators/userValidator');
const asyncHandler = require('../utils/asyncHandler');

// All user management routes require OWNER role
router.use(requireAuth, requireRole('OWNER'));

// List users
router.get('/', asyncHandler(userController.index.bind(userController)));

// Create user
router.get('/new', userController.showCreate.bind(userController));
router.post('/', createUserValidator, asyncHandler(userController.handleCreate.bind(userController)));

// Toggle user active status
router.post('/:id/toggle-active', asyncHandler(userController.handleToggleActive.bind(userController)));

// Reset employee password
router.post(
  '/:id/reset-password',
  resetPasswordValidator,
  asyncHandler(userController.handleResetPassword.bind(userController))
);

module.exports = router;
