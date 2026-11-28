const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    categoryName: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      minlength: [2, 'Category name must be at least 2 characters'],
      maxlength: [60, 'Category name cannot exceed 60 characters']
    }
  },
  {
    timestamps: true
  }
);

// Create case-insensitive unique index on categoryName
categorySchema.index(
  { categoryName: 1 },
  {
    unique: true,
    collation: { locale: 'en', strength: 2 }
  }
);

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
