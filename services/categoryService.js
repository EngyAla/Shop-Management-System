const Category = require('../models/Category');
const Product = require('../models/Product');

class CategoryService {
  /**
   * Get all categories with product count
   */
  async getAllCategoriesWithCounts() {
    // Left outer join products count
    const categories = await Category.aggregate([
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: 'category.categoryID',
          as: 'products'
        }
      },
      {
        $project: {
          categoryName: 1,
          createdAt: 1,
          updatedAt: 1,
          productCount: { $size: '$products' }
        }
      },
      { $sort: { categoryName: 1 } }
    ]);

    return categories;
  }

  /**
   * Get simple list of all categories for dropdowns
   */
  async getAllCategories() {
    return Category.find().sort({ categoryName: 1 }).lean();
  }

  /**
   * Get category by ID
   */
  async getCategoryById(id) {
    return Category.findById(id).lean();
  }

  /**
   * Create a new category
   */
  async createCategory(categoryName) {
    const trimmed = categoryName.trim();

    // Check duplicate case-insensitively
    const existing = await Category.findOne({
      categoryName: { $regex: new RegExp(`^${trimmed}$`, 'i') }
    });

    if (existing) {
      throw new Error(`Category "${trimmed}" already exists.`);
    }

    const category = new Category({ categoryName: trimmed });
    await category.save();
    return category;
  }

  /**
   * Update category name and synchronize categoryName across all related Products
   */
  async updateCategory(id, newCategoryName) {
    const trimmed = newCategoryName.trim();

    const category = await Category.findById(id);
    if (!category) {
      throw new Error('Category not found.');
    }

    // Check duplicate name
    const existing = await Category.findOne({
      _id: { $ne: id },
      categoryName: { $regex: new RegExp(`^${trimmed}$`, 'i') }
    });

    if (existing) {
      throw new Error(`Another category named "${trimmed}" already exists.`);
    }

    category.categoryName = trimmed;
    await category.save();

    // Synchronize stored category name in all related products
    await Product.updateMany(
      { 'category.categoryID': category._id },
      { $set: { 'category.categoryName': trimmed } }
    );

    return category;
  }
}

module.exports = new CategoryService();
