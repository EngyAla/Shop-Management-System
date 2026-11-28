const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const Category = require('../models/Category');

class ProductService {
  /**
   * Get paginated products with optional search and category filters
   */
  async getProducts({ page = 1, limit = 10, search = '', categoryId = '', activeFilter = '' }) {
    const query = {};

    if (search && search.trim()) {
      query.productName = { $regex: search.trim(), $options: 'i' };
    }

    if (categoryId && categoryId.trim()) {
      query['category.categoryID'] = categoryId.trim();
    }

    if (activeFilter === 'active') {
      query.isActive = true;
    } else if (activeFilter === 'inactive') {
      query.isActive = false;
    }

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (currentPage - 1) * pageLimit;

    const [products, total] = await Promise.all([
      Product.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit)
        .lean({ virtuals: true }),
      Product.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / pageLimit) || 1;

    return {
      products,
      total,
      totalPages,
      currentPage,
      limit: pageLimit
    };
  }

  /**
   * Get all active products for the order creation selector
   */
  async getActiveProducts() {
    return Product.find({ isActive: true })
      .select('_id productName price category photos')
      .sort({ productName: 1 })
      .lean();
  }

  /**
   * Get single product by ID
   */
  async getProductById(id) {
    return Product.findById(id).lean({ virtuals: true });
  }

  /**
   * Create a new product
   */
  async createProduct({ productName, price, categoryID, photos = [] }) {
    // Validate category exists
    const category = await Category.findById(categoryID);
    if (!category) {
      throw new Error('Selected category does not exist.');
    }

    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice < 0) {
      throw new Error('Price must be a non-negative number.');
    }

    const product = new Product({
      productName: productName.trim(),
      price: numPrice,
      category: {
        categoryID: category._id,
        categoryName: category.categoryName
      },
      photos: Array.isArray(photos) ? photos : [],
      isActive: true
    });

    await product.save();
    return product;
  }

  /**
   * Update an existing product
   */
  async updateProduct(id, { productName, price, categoryID, newPhotos = [], photosToDelete = [] }) {
    const product = await Product.findById(id);
    if (!product) {
      throw new Error('Product not found.');
    }

    if (categoryID && categoryID.toString() !== product.category.categoryID.toString()) {
      const category = await Category.findById(categoryID);
      if (!category) {
        throw new Error('Selected category does not exist.');
      }
      product.category = {
        categoryID: category._id,
        categoryName: category.categoryName
      };
    }

    if (productName) {
      product.productName = productName.trim();
    }

    if (price !== undefined) {
      const numPrice = parseFloat(price);
      if (isNaN(numPrice) || numPrice < 0) {
        throw new Error('Price must be a non-negative number.');
      }
      product.price = numPrice;
    }

    // Process photo deletions
    if (Array.isArray(photosToDelete) && photosToDelete.length > 0) {
      product.photos = product.photos.filter((p) => !photosToDelete.includes(p));

      // Remove files from filesystem after successful DB reference filter
      for (const photoPath of photosToDelete) {
        try {
          const absolutePath = path.join(__dirname, '../public', photoPath);
          if (fs.existsSync(absolutePath)) {
            fs.unlinkSync(absolutePath);
          }
        } catch (err) {
          console.warn(`[ProductService] Failed to delete photo file: ${photoPath}`, err.message);
        }
      }
    }

    // Append new photos
    if (Array.isArray(newPhotos) && newPhotos.length > 0) {
      product.photos.push(...newPhotos);
    }

    await product.save();
    return product;
  }

  /**
   * Toggle product active state (soft delete / activate)
   */
  async toggleProductActive(id) {
    const product = await Product.findById(id);
    if (!product) {
      throw new Error('Product not found.');
    }

    product.isActive = !product.isActive;
    await product.save();
    return product;
  }
}

module.exports = new ProductService();
