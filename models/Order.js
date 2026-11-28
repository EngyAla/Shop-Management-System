const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    productID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required']
    },
    productName: {
      type: String,
      required: [true, 'Product name snapshot is required'],
      trim: true
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be an integer'
      }
    },
    piecePrice: {
      type: Number,
      required: [true, 'Piece price is required'],
      min: [0, 'Piece price must be non-negative']
    },
    subtotal: {
      type: Number,
      required: [true, 'Subtotal is required'],
      min: [0, 'Subtotal must be non-negative']
    }
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    statusName: {
      type: String,
      required: [true, 'Status name is required'],
      enum: {
        values: ['Pending', 'In Progress', 'Completed'],
        message: '{VALUE} is not a valid order status'
      }
    },
    statusDateTime: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      customerName: {
        type: String,
        required: [true, 'Customer name is required'],
        trim: true,
        maxlength: [100, 'Customer name cannot exceed 100 characters']
      },
      customerPhone: {
        type: String,
        required: [true, 'Customer phone is required'],
        trim: true,
        maxlength: [30, 'Customer phone cannot exceed 30 characters']
      },
      customerAddress: {
        type: String,
        trim: true,
        default: '',
        maxlength: [300, 'Customer address cannot exceed 300 characters']
      }
    },
    products: {
      type: [orderItemSchema],
      required: [true, 'Order must contain at least one product'],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'Order must contain at least one item'
      }
    },
    total: {
      type: Number,
      required: [true, 'Total is required'],
      min: [0, 'Total must be non-negative']
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: []
    },
    currentStatus: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
      index: true
    },
    orderDateTime: {
      type: Date,
      default: Date.now,
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Backward compatibility: alias 'status' to 'statusHistory' or 'currentStatus'
orderSchema.virtual('status').get(function () {
  return this.statusHistory;
});

// Compound indexes for searching and dashboard queries
orderSchema.index({ currentStatus: 1, orderDateTime: -1 });
orderSchema.index({ 'customer.customerName': 1 });
orderSchema.index({ 'customer.customerPhone': 1 });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
