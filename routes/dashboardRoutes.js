const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/authMiddleware');
const asyncHandler = require('../utils/asyncHandler');

// Dashboard accessible to all authenticated employees
router.get('/', requireAuth, asyncHandler(dashboardController.index.bind(dashboardController)));
router.get('/dashboard', requireAuth, asyncHandler(dashboardController.index.bind(dashboardController)));

module.exports = router;
