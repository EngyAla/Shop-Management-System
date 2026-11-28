const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

class OrderService {
  /**
   * Create a new order with server-calculated prices and snapshots
   */
  async createOrder({ customer, items, createdBy }) {
    if (!customer || !customer.customerName || !customer.customerPhone) {
      throw new Error('Customer name and phone number are required.');
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('An order must contain at least one product item.');
    }

    // Filter and sanitize items
    const sanitizedItems = items.filter(
      (item) => item && item.productID && item.quantity && parseInt(item.quantity, 10) > 0
    );

    if (sanitizedItems.length === 0) {
      throw new Error('Please select at least one valid product with a positive quantity.');
    }

    // Collect product IDs
    const productIds = sanitizedItems.map((item) => item.productID);

    // Fetch active products from MongoDB
    const productsInDb = await Product.find({
      _id: { $in: productIds }
    });

    const productMap = new Map();
    productsInDb.forEach((prod) => {
      productMap.set(prod._id.toString(), prod);
    });

    // Build embedded order items and calculate totals
    const orderItems = [];
    let grandTotal = 0;

    for (const item of sanitizedItems) {
      const prod = productMap.get(item.productID.toString());
      if (!prod) {
        throw new Error(`Product with ID ${item.productID} not found.`);
      }
      if (!prod.isActive) {
        throw new Error(`Product "${prod.productName}" is inactive and cannot be ordered.`);
      }

      const quantity = parseInt(item.quantity, 10);
      if (isNaN(quantity) || quantity <= 0) {
        throw new Error(`Invalid quantity for product "${prod.productName}".`);
      }

      const piecePrice = Number(prod.price);
      const subtotal = Math.round(piecePrice * quantity * 100) / 100;
      grandTotal += subtotal;

      orderItems.push({
        productID: prod._id,
        productName: prod.productName,
        quantity: quantity,
        piecePrice: piecePrice,
        subtotal: subtotal
      });
    }

    grandTotal = Math.round(grandTotal * 100) / 100;

    const initialStatusHistory = [
      {
        statusName: 'Pending',
        statusDateTime: new Date(),
        changedBy: createdBy || null
      }
    ];

    const order = new Order({
      customer: {
        customerName: customer.customerName.trim(),
        customerPhone: customer.customerPhone.trim(),
        customerAddress: (customer.customerAddress || '').trim()
      },
      products: orderItems,
      total: grandTotal,
      currentStatus: 'Pending',
      statusHistory: initialStatusHistory,
      orderDateTime: new Date(),
      createdBy: createdBy || null,
      assignedTo: null
    });

    await order.save();
    return order;
  }

  /**
   * Get all orders with pagination, search, status filter, and date filters
   */
  async getAllOrders({ page = 1, limit = 10, search = '', status = '', dateFrom = '', dateTo = '' }) {
    const query = {};

    if (status && status !== 'All') {
      query.currentStatus = status;
    }

    if (search && search.trim()) {
      const trimmed = search.trim();
      const searchConditions = [
        { 'customer.customerName': { $regex: trimmed, $options: 'i' } },
        { 'customer.customerPhone': { $regex: trimmed, $options: 'i' } }
      ];

      // If search looks like a MongoDB ObjectId or hex
      if (mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24) {
        searchConditions.push({ _id: new mongoose.Types.ObjectId(trimmed) });
      }

      query.$or = searchConditions;
    }

    if (dateFrom || dateTo) {
      query.orderDateTime = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        start.setHours(0, 0, 0, 0);
        query.orderDateTime.$gte = start;
      }
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        query.orderDateTime.$lte = end;
      }
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (currentPage - 1) * pageLimit;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('assignedTo', 'fullname username')
        .populate('createdBy', 'fullname username')
        .sort({ orderDateTime: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean(),
      Order.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / pageLimit) || 1;

    return {
      orders,
      total,
      totalPages,
      currentPage,
      limit: pageLimit
    };
  }

  /**
   * Get opened orders (Pending or In Progress)
   */
  async getOpenedOrders({ page = 1, limit = 10, search = '', status = '' }) {
    const query = {
      currentStatus: { $in: ['Pending', 'In Progress'] }
    };

    if (status && ['Pending', 'In Progress'].includes(status)) {
      query.currentStatus = status;
    }

    if (search && search.trim()) {
      const trimmed = search.trim();
      const searchConditions = [
        { 'customer.customerName': { $regex: trimmed, $options: 'i' } },
        { 'customer.customerPhone': { $regex: trimmed, $options: 'i' } }
      ];

      if (mongoose.Types.ObjectId.isValid(trimmed) && trimmed.length === 24) {
        searchConditions.push({ _id: new mongoose.Types.ObjectId(trimmed) });
      }

      query.$or = searchConditions;
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (currentPage - 1) * pageLimit;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('assignedTo', 'fullname username')
        .populate('createdBy', 'fullname username')
        .sort({ orderDateTime: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean(),
      Order.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / pageLimit) || 1;

    return {
      orders,
      total,
      totalPages,
      currentPage,
      limit: pageLimit
    };
  }

  /**
   * Get single order by ID with all populated details
   */
  async getOrderById(id) {
    return Order.findById(id)
      .populate('createdBy', 'fullname username userRole')
      .populate('assignedTo', 'fullname username userRole')
      .populate('statusHistory.changedBy', 'fullname username userRole')
      .lean();
  }

  /**
   * Update order status with transition verification and history log
   * Allowed transitions:
   *   Pending -> In Progress
   *   Pending -> Completed
   *   In Progress -> Completed
   */
  async updateOrderStatus(orderId, newStatus, changedByUserId) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found.');
    }

    const currentStatus = order.currentStatus;

    if (currentStatus === newStatus) {
      throw new Error(`Order is already marked as "${newStatus}".`);
    }

    const allowedTransitions = {
      Pending: ['In Progress', 'Completed'],
      'In Progress': ['Completed'],
      Completed: [] // Final state
    };

    const validNextStates = allowedTransitions[currentStatus] || [];
    if (!validNextStates.includes(newStatus)) {
      throw new Error(
        `Invalid status transition from "${currentStatus}" to "${newStatus}". Completed orders cannot be changed, and transitions must move forward.`
      );
    }

    // Append to status history
    order.statusHistory.push({
      statusName: newStatus,
      statusDateTime: new Date(),
      changedBy: changedByUserId || null
    });

    order.currentStatus = newStatus;
    await order.save();

    return order;
  }

  /**
   * Assign order to an active employee
   */
  async assignOrder(orderId, employeeId) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new Error('Order not found.');
    }

    if (!employeeId) {
      // Unassign
      order.assignedTo = null;
      await order.save();
      return order;
    }

    const employee = await User.findById(employeeId);
    if (!employee) {
      throw new Error('Employee not found.');
    }

    if (!employee.isActive) {
      throw new Error('Cannot assign order to a deactivated employee.');
    }

    if (!['ORDER_MANAGER', 'OWNER'].includes(employee.userRole)) {
      throw new Error('Orders can only be assigned to an Order Manager or Owner.');
    }

    order.assignedTo = employee._id;
    await order.save();

    return order;
  }
}

module.exports = new OrderService();
