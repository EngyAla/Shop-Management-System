const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { requireAuth, redirectIfAuth } = require('../middleware/authMiddleware');
const { signinValidator, changePasswordValidator } = require('../validators/authValidator');
const asyncHandler = require('../utils/asyncHandler');

// Sign In
router.get('/signin', redirectIfAuth, authController.showSignin);
router.post('/signin', redirectIfAuth, signinValidator, asyncHandler(authController.handleSignin.bind(authController)));

// Sign Out
router.post('/signout', requireAuth, authController.handleSignout);

// Password Change (own password)
router.get('/users/change-password', requireAuth, authController.showChangePassword);
router.post(
  '/users/change-password',
  requireAuth,
  changePasswordValidator,
  asyncHandler(authController.handleChangePassword.bind(authController))
);

module.exports = router;
