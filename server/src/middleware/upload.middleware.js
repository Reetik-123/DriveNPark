import multer from 'multer';
import path from 'path';

export const LISTING_PHOTO_MAX_SIZE = 5 * 1024 * 1024; // 5 MB
export const LISTING_PHOTO_MAX_COUNT = 8; // Max photos per listing
export const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

/**
 * Verify magic bytes (file signature) of an uploaded buffer to prevent MIME spoofing.
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @returns {boolean}
 */
export const verifyFileSignature = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return false;
  }

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  if (mimeType === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }

  return false;
};

/**
 * Sanitize filename to remove path traversal, control characters, and unsafe extensions.
 * @param {string} originalname
 * @returns {string}
 */
export const sanitizeFilename = (originalname = 'file') => {
  const base = path.basename(originalname);
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'upload_file';
};

const storage = multer.memoryStorage();

/**
 * Multer middleware for listing photo uploads (up to 5 files per request, 5MB each)
 */
const listingPhotoMulter = multer({
  storage,
  limits: {
    fileSize: LISTING_PHOTO_MAX_SIZE,
    files: 5,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error(
        `Invalid file type '${file.mimetype}'. Only JPEG, PNG, and WebP images are allowed.`
      );
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
}).array('photos', 5);

/**
 * Multer middleware for provider verification document upload (single file, 10MB max)
 */
const providerDocumentMulter = multer({
  storage,
  limits: {
    fileSize: DOCUMENT_MAX_SIZE,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.mimetype)) {
      const err = new Error(
        `Invalid document type '${file.mimetype}'. Only PDF, JPEG, PNG, and WebP files are allowed.`
      );
      err.statusCode = 400;
      return cb(err, false);
    }
    cb(null, true);
  },
}).single('document');

/**
 * Express middleware wrapper to normalize Multer errors and validate magic bytes
 */
export const uploadListingPhotosMiddleware = (req, res, next) => {
  listingPhotoMulter(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'File size exceeds the 5MB limit per listing photo.',
          });
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            success: false,
            message: 'Too many files or invalid field name. Use "photos" (max 5 files per upload).',
          });
        }
        return res.status(400).json({ success: false, message: err.message });
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please attach at least one image file under the "photos" field.',
      });
    }

    // Verify magic bytes for every uploaded photo
    for (const file of req.files) {
      if (!verifyFileSignature(file.buffer, file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: `File "${sanitizeFilename(file.originalname)}" failed signature verification for ${file.mimetype}.`,
        });
      }
      file.safeOriginalName = sanitizeFilename(file.originalname);
    }

    next();
  });
};

/**
 * Express middleware wrapper for single verification document upload with magic byte check
 */
export const uploadProviderDocumentMiddleware = (req, res, next) => {
  providerDocumentMulter(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Document size exceeds the 10MB limit.',
          });
        }
        return res.status(400).json({ success: false, message: err.message });
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a document file under the "document" field.',
      });
    }

    if (!verifyFileSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: `Document "${sanitizeFilename(req.file.originalname)}" failed file signature verification for ${req.file.mimetype}.`,
      });
    }

    req.file.safeOriginalName = sanitizeFilename(req.file.originalname);
    next();
  });
};

const evidenceMulter = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: DOCUMENT_MAX_SIZE,
    files: 5,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.mimetype)) {
      const error = new Error(
        `Unsupported evidence file type: ${file.mimetype}. Allowed: PDF, JPEG, PNG, WEBP.`
      );
      error.statusCode = 400;
      return cb(error, false);
    }
    cb(null, true);
  },
}).array('evidence', 5);

/**
 * Express middleware wrapper for optional supporting evidence uploads (up to 5 files)
 */
export const uploadEvidenceMiddleware = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  evidenceMulter(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({
            success: false,
            message: 'Evidence file exceeds the 10MB limit.',
          });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          return res.status(400).json({
            success: false,
            message: 'Maximum 5 evidence files can be uploaded.',
          });
        }
        return res.status(400).json({ success: false, message: err.message });
      }
      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message,
      });
    }

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      for (const file of req.files) {
        if (!verifyFileSignature(file.buffer, file.mimetype)) {
          return res.status(400).json({
            success: false,
            message: `Evidence file "${sanitizeFilename(file.originalname)}" failed file signature verification for ${file.mimetype}.`,
          });
        }
        file.safeOriginalName = sanitizeFilename(file.originalname);
      }
    }

    next();
  });
};

export default {
  uploadListingPhotosMiddleware,
  uploadProviderDocumentMiddleware,
  uploadEvidenceMiddleware,
  verifyFileSignature,
  sanitizeFilename,
  LISTING_PHOTO_MAX_SIZE,
  LISTING_PHOTO_MAX_COUNT,
  DOCUMENT_MAX_SIZE,
};

