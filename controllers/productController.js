const productService = require('../services/productService');
const categoryService = require('../services/categoryService');
const { validate } = require('../middleware/validationMiddleware');

class ProductController {
  /**
   * List all products with search, category filter, and pagination
   */
  async index(req, res, next) {
    try {
      const { page = 1, search = '', categoryId = '', activeFilter = '' } = req.query;

      const [data, categories] = await Promise.all([
        productService.getProducts({ page, limit: 10, search, categoryId, activeFilter }),
        categoryService.getAllCategories()
      ]);

      res.render('products/index', {
        title: 'Product Catalog',
        products: data.products,
        categories,
        total: data.total,
        totalPages: data.totalPages,
        currentPage: data.currentPage,
        search,
        categoryId,
        activeFilter
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Create Product form
   */
  async showCreate(req, res, next) {
    try {
      const categories = await categoryService.getAllCategories();
      res.render('products/create', {
        title: 'Add New Product',
        categories,
        errors: {},
        oldInput: {}
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process Create Product
   */
  async handleCreate(req, res, next) {
    try {
      if (req.uploadError) {
        const categories = await categoryService.getAllCategories();
        return res.render('products/create', {
          title: 'Add New Product',
          categories,
          errors: { general: req.uploadError },
          oldInput: req.body
        });
      }

      const validation = validate(req);
      if (!validation.isValid) {
        const categories = await categoryService.getAllCategories();
        return res.render('products/create', {
          title: 'Add New Product',
          categories,
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { productName, price, categoryID } = req.body;

      // Extract uploaded photo paths
      const photos = (req.files || []).map((file) => `/uploads/products/${file.filename}`);

      await productService.createProduct({
        productName,
        price,
        categoryID,
        photos
      });

      req.flash('success', `Product "${productName}" added successfully.`);
      res.redirect('/products');
    } catch (error) {
      try {
        const categories = await categoryService.getAllCategories();
        res.render('products/create', {
          title: 'Add New Product',
          categories,
          errors: { general: error.message },
          oldInput: req.body
        });
      } catch (catErr) {
        next(catErr);
      }
    }
  }

  /**
   * Show single product details
   */
  async showDetails(req, res, next) {
    try {
      const product = await productService.getProductById(req.params.id);
      if (!product) {
        req.flash('error', 'Product not found.');
        return res.redirect('/products');
      }

      res.render('products/details', {
        title: `Product Details - ${product.productName}`,
        product
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Edit Product form
   */
  async showEdit(req, res, next) {
    try {
      const [product, categories] = await Promise.all([
        productService.getProductById(req.params.id),
        categoryService.getAllCategories()
      ]);

      if (!product) {
        req.flash('error', 'Product not found.');
        return res.redirect('/products');
      }

      res.render('products/edit', {
        title: `Edit Product - ${product.productName}`,
        product,
        categories,
        errors: {},
        oldInput: {
          productName: product.productName,
          price: product.price,
          categoryID: product.category.categoryID.toString()
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process Edit Product
   */
  async handleUpdate(req, res, next) {
    const { id } = req.params;
    try {
      if (req.uploadError) {
        const [product, categories] = await Promise.all([
          productService.getProductById(id),
          categoryService.getAllCategories()
        ]);
        return res.render('products/edit', {
          title: 'Edit Product',
          product,
          categories,
          errors: { general: req.uploadError },
          oldInput: req.body
        });
      }

      const validation = validate(req);
      if (!validation.isValid) {
        const [product, categories] = await Promise.all([
          productService.getProductById(id),
          categoryService.getAllCategories()
        ]);
        return res.render('products/edit', {
          title: 'Edit Product',
          product,
          categories,
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { productName, price, categoryID, deletePhotos } = req.body;

      // Extract new uploaded photos
      const newPhotos = (req.files || []).map((file) => `/uploads/products/${file.filename}`);

      // Parse photos to delete
      let photosToDelete = [];
      if (deletePhotos) {
        photosToDelete = Array.isArray(deletePhotos) ? deletePhotos : [deletePhotos];
      }

      await productService.updateProduct(id, {
        productName,
        price,
        categoryID,
        newPhotos,
        photosToDelete
      });

      req.flash('success', 'Product updated successfully.');
      res.redirect(`/products/${id}`);
    } catch (error) {
      try {
        const [product, categories] = await Promise.all([
          productService.getProductById(id),
          categoryService.getAllCategories()
        ]);
        res.render('products/edit', {
          title: 'Edit Product',
          product,
          categories,
          errors: { general: error.message },
          oldInput: req.body
        });
      } catch (err2) {
        next(err2);
      }
    }
  }

  /**
   * Toggle product active / inactive state (Soft Delete)
   */
  async handleDeactivate(req, res, next) {
    try {
      const { id } = req.params;
      const product = await productService.toggleProductActive(id);

      const status = product.isActive ? 'activated' : 'deactivated';
      req.flash('success', `Product "${product.productName}" has been ${status}.`);
      res.redirect('/products');
    } catch (error) {
      req.flash('error', error.message);
      res.redirect('/products');
    }
  }
}

module.exports = new ProductController();
