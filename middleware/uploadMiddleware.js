const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../public/uploads/products');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniquePrefix = crypto.randomBytes(16).toString('hex');
    const timestamp = Date.now();
    cb(null, `${uniquePrefix}-${timestamp}${ext}`);
  }
});

// File filter for safe image uploads
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];

  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedMimeTypes.includes(file.mimetype) && allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP image files are allowed.'));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per file
    files: 5 // up to 5 photos per upload
  }
});

// Middleware wrapper that handles Multer errors
const handleUpload = (fieldName = 'photos', maxCount = 5) => {
  const multerUpload = upload.array(fieldName, maxCount);

  return (req, res, next) => {
    multerUpload(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          req.uploadError = 'One or more uploaded files exceed the maximum allowed size of 5MB.';
        } else if (err.code === 'LIMIT_FILE_COUNT') {
          req.uploadError = `You cannot upload more than ${maxCount} photos at once.`;
        } else {
          req.uploadError = `Upload error: ${err.message}`;
        }
        return next();
      } else if (err) {
        req.uploadError = err.message;
        return next();
      }
      next();
    });
  };
};

module.exports = handleUpload;
