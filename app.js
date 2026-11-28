require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const flash = require('connect-flash');

const connectDB = require('./config/db');
const createSessionConfig = require('./config/session');
const formatters = require('./utils/formatters');

// Route imports
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const userRoutes = require('./routes/userRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reportRoutes = require('./routes/reportRoutes');

// Error middlewares
const notFoundMiddleware = require('./middleware/notFoundMiddleware');
const errorMiddleware = require('./middleware/errorMiddleware');

const app = express();

// Security HTTP headers (allowing Bootstrap 5 and Bootstrap Icons from CDN)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        fontSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        objectSrc: ["'none'"]
      }
    }
  })
);

// Body parsing
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View Engine
const expressLayouts = require('express-ejs-layouts');
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Sessions and Flash messages
app.use(createSessionConfig());
app.use(flash());

// Global template locals (currentUser, flash messages, view helpers)
app.use((req, res, next) => {
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  res.locals.currentUser = null;
  res.locals.currentPath = req.path;

  // Make formatters accessible in all EJS templates
  res.locals.formatCurrency = formatters.formatCurrency;
  res.locals.formatDate = formatters.formatDate;
  res.locals.formatDateInput = formatters.formatDateInput;
  res.locals.formatShortId = formatters.formatShortId;
  res.locals.getStatusBadgeClass = formatters.getStatusBadgeClass;
  res.locals.getRoleBadgeClass = formatters.getRoleBadgeClass;

  next();
});

// Mount Routes
app.use('/', authRoutes);
app.use('/', dashboardRoutes);
app.use('/users', userRoutes);
app.use('/categories', categoryRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/reports', reportRoutes);

// 404 Handler
app.use(notFoundMiddleware);

// Centralized Error Handler
app.use(errorMiddleware);

// Server startup if executed directly
if (require.main === module) {
  const PORT = process.env.PORT || 3000;

  connectDB()
    .then(() => {
      const server = app.listen(PORT, () => {
        console.log(`=======================================================`);
        console.log(` Shop Management System is running!`);
        console.log(` Server URL : http://localhost:${PORT}`);
        console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`=======================================================`);
      });

      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.error(`\n[Error] Port ${PORT} is already in use by another process.`);
          console.error(`[Tip] You can change PORT in your .env file (e.g., PORT=3005) or stop the process currently using port ${PORT}.\n`);
          process.exit(1);
        } else {
          console.error('Server error:', err.message);
          process.exit(1);
        }
      });
    })
    .catch((err) => {
      console.error('Failed to start server due to database connection error:', err.message);
      process.exit(1);
    });
}

module.exports = app;
