const categoryService = require('../services/categoryService');
const { validate } = require('../middleware/validationMiddleware');

class CategoryController {
  /**
   * List all categories with product count
   */
  async index(req, res, next) {
    try {
      const categories = await categoryService.getAllCategoriesWithCounts();
      res.render('categories/index', {
        title: 'Category Management',
        categories
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Display Create Category form
   */
  showCreate(req, res) {
    res.render('categories/create', {
      title: 'Add New Category',
      errors: {},
      oldInput: {}
    });
  }

  /**
   * Process Create Category
   */
  async handleCreate(req, res, next) {
    try {
      const validation = validate(req);
      if (!validation.isValid) {
        return res.render('categories/create', {
          title: 'Add New Category',
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { categoryName } = req.body;
      const category = await categoryService.createCategory(categoryName);

      req.flash('success', `Category "${category.categoryName}" created successfully.`);
      res.redirect('/categories');
    } catch (error) {
      return res.render('categories/create', {
        title: 'Add New Category',
        errors: { categoryName: error.message },
        oldInput: req.body
      });
    }
  }

  /**
   * Display Edit Category form
   */
  async showEdit(req, res, next) {
    try {
      const category = await categoryService.getCategoryById(req.params.id);
      if (!category) {
        req.flash('error', 'Category not found.');
        return res.redirect('/categories');
      }

      res.render('categories/edit', {
        title: `Edit Category - ${category.categoryName}`,
        category,
        errors: {},
        oldInput: { categoryName: category.categoryName }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Process Edit Category
   */
  async handleUpdate(req, res, next) {
    try {
      const validation = validate(req);
      const { id } = req.params;

      if (!validation.isValid) {
        const category = await categoryService.getCategoryById(id);
        return res.render('categories/edit', {
          title: 'Edit Category',
          category: category || { _id: id },
          errors: validation.errorMap,
          oldInput: req.body
        });
      }

      const { categoryName } = req.body;
      await categoryService.updateCategory(id, categoryName);

      req.flash('success', 'Category and associated products updated successfully.');
      res.redirect('/categories');
    } catch (error) {
      const category = await categoryService.getCategoryById(req.params.id);
      return res.render('categories/edit', {
        title: 'Edit Category',
        category: category || { _id: req.params.id },
        errors: { categoryName: error.message },
        oldInput: req.body
      });
    }
  }

  /**
   * Show category details or redirect to edit
   */
  async showDetails(req, res, next) {
    try {
      const category = await categoryService.getCategoryById(req.params.id);
      if (!category) {
        req.flash('error', 'Category not found.');
        return res.redirect('/categories');
      }
      res.redirect(`/categories/${category._id}/edit`);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CategoryController();
