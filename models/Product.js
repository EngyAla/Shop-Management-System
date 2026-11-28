const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      minlength: [2, 'Product name must be at least 2 characters'],
      maxlength: [150, 'Product name cannot exceed 150 characters']
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative']
    },
    photos: {
      type: [String],
      default: []
    },
    category: {
      categoryID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Category ID is required'],
        index: true
      },
      categoryName: {
        type: String,
        required: [true, 'Category name is required'],
        trim: true
      }
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for single photo backwards compatibility
productSchema.virtual('photo').get(function () {
  return this.photos && this.photos.length > 0 ? this.photos[0] : null;
});

// Index for search by productName
productSchema.index({ productName: 'text' });
productSchema.index({ 'category.categoryID': 1, isActive: 1 });

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
