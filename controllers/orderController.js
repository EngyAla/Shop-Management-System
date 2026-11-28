const orderService = require('../services/orderService');
const productService = require('../services/productService');
const userService = require('../services/userService');
const { validate } = require('../middleware/validationMiddleware');

class OrderController {
  /**
   * List all orders with filters and pagination
   */
  async index(req, res, next) {
    try {
      const { page = 1, search = '', status = '', dateFrom = '', dateTo = '' } = req.query;

      const data = await orderService.getAllOrders({
        page,
        limit: 10,
        search,
        status,
        dateFrom,
        dateTo
      });

      res.render('orders/index', {
        title: 'All Orders',
        orders: data.orders,
        total: data.total,
        totalPages: data.totalPages,
        currentPage: data.currentPage,
        search,
        status,
        dateFrom,
        dateTo,
        isOpenedOnly: false
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List opened orders (Pending and In Progress only)
   */
  async openedOrders(req, res, next) {
    try {
      const { page = 1, search = '', status = '' } = req.query;

      const data = await orderService.getOpenedOrders({
        page,
        limit: 10,
        search,
        status
      });

      res.render('orders/index', {
        title: 'Opened Orders (Pending & In Progress)',
        orders: data.orders,
        total: data.total,
        totalPages: data.totalPages,
        currentPage: data.currentPage,
        search,
        status,
        dateFrom: '',
        dateTo: '',
        isOpenedOnly: true
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Create Order form
   */
  async showCreate(req, res, next) {
    try {
      const activeProducts = await productService.getActiveProducts();
      res.render('orders/create', {
        title: 'Create Customer Order',
        products: activeProducts,
        errors: {},
        oldInput: { customer: {}, items: [] }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process Create Order
   */
  async handleCreate(req, res, next) {
    try {
      const validation = validate(req);
      const activeProducts = await productService.getActiveProducts();

      // Normalize items from form data
      // Form could send items as:
      // items: [ { productID, quantity }, ... ]
      // or productID[] and quantity[]
      let rawItems = [];

      if (Array.isArray(req.body.items)) {
        rawItems = req.body.items;
      } else if (req.body.productID) {
        const productIds = Array.isArray(req.body.productID) ? req.body.productID : [req.body.productID];
        const quantities = Array.isArray(req.body.quantity) ? req.body.quantity : [req.body.quantity];

        for (let i = 0; i < productIds.length; i++) {
          if (productIds[i] && quantities[i]) {
            rawItems.push({
              productID: productIds[i],
              quantity: quantities[i]
            });
          }
        }
      }

      const customer = {
        customerName: req.body.customerName,
        customerPhone: req.body.customerPhone,
        customerAddress: req.body.customerAddress
      };

      if (!validation.isValid) {
        return res.render('orders/create', {
          title: 'Create Customer Order',
          products: activeProducts,
          errors: validation.errorMap,
          oldInput: { customer, items: rawItems }
        });
      }

      if (rawItems.length === 0) {
        return res.render('orders/create', {
          title: 'Create Customer Order',
          products: activeProducts,
          errors: { items: 'Please add at least one product to the order.' },
          oldInput: { customer, items: rawItems }
        });
      }

      const order = await orderService.createOrder({
        customer,
        items: rawItems,
        createdBy: req.user._id
      });

      req.flash('success', `Order #${order._id.toString().slice(-8).toUpperCase()} created successfully.`);
      res.redirect(`/orders/${order._id}`);
    } catch (error) {
      try {
        const activeProducts = await productService.getActiveProducts();
        res.render('orders/create', {
          title: 'Create Customer Order',
          products: activeProducts,
          errors: { general: error.message },
          oldInput: {
            customer: {
              customerName: req.body.customerName,
              customerPhone: req.body.customerPhone,
              customerAddress: req.body.customerAddress
            },
            items: []
          }
        });
      } catch (err2) {
        next(err2);
      }
    }
  }

  /**
   * Show Order Details
   */
  async showDetails(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.params.id);
      if (!order) {
        req.flash('error', 'Order not found.');
        return res.redirect('/orders');
      }

      // If user is OWNER, also load eligible employees for assignment
      let eligibleEmployees = [];
      if (req.user.userRole === 'OWNER') {
        eligibleEmployees = await userService.getActiveOrderManagers();
      }

      res.render('orders/details', {
        title: `Order Details - #${order._id.toString().slice(-8).toUpperCase()}`,
        order,
        eligibleEmployees
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Edit Order Status form
   */
  async showEditStatus(req, res, next) {
    try {
      const order = await orderService.getOrderById(req.params.id);
      if (!order) {
        req.flash('error', 'Order not found.');
        return res.redirect('/orders');
      }

      // Allowed transitions from current status
      const transitions = {
        Pending: ['In Progress', 'Completed'],
        'In Progress': ['Completed'],
        Completed: []
      };

      const availableStatuses = transitions[order.currentStatus] || [];

      res.render('orders/edit-status', {
        title: `Update Status - Order #${order._id.toString().slice(-8).toUpperCase()}`,
        order,
        availableStatuses,
        errors: {}
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process Order Status Update
   */
  async handleUpdateStatus(req, res, next) {
    const { id } = req.params;
    try {
      const { status } = req.body;
      if (!status) {
        req.flash('error', 'Please select a status.');
        return res.redirect(`/orders/${id}/edit-status`);
      }

      await orderService.updateOrderStatus(id, status, req.user._id);

      req.flash('success', `Order status updated to "${status}".`);
      res.redirect(`/orders/${id}`);
    } catch (error) {
      req.flash('error', error.message);
      res.redirect(`/orders/${id}/edit-status`);
    }
  }

  /**
   * Assign order to an employee (Owner only)
   */
  async handleAssign(req, res, next) {
    const { id } = req.params;
    try {
      const { employeeId } = req.body;
      await orderService.assignOrder(id, employeeId || null);

      req.flash('success', 'Order assignment updated successfully.');
      res.redirect(`/orders/${id}`);
    } catch (error) {
      req.flash('error', error.message);
      res.redirect(`/orders/${id}`);
    }
  }
}

module.exports = new OrderController();
