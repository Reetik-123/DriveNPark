import { v2 as cloudinary } from 'cloudinary';
import crypto from 'crypto';

/**
 * Cloudinary Media & Private Document Service
 *
 * Encapsulates all interactions with the Cloudinary Node.js SDK.
 * Supports public listing image uploads, private/authenticated verification document uploads,
 * short-lived signed URL generation, and safe asset deletion.
 * Includes a mock hook for isolated automated testing.
 */
class CloudinaryService {
  constructor() {
    this.mockAdapter = null;
    this._configured = false;
  }

  /**
   * Inject a mock implementation for automated testing
   * @param {Object|null} adapter
   */
  setMockAdapter(adapter) {
    this.mockAdapter = adapter;
  }

  /**
   * Verify whether Cloudinary environment variables are configured
   * @returns {boolean}
   */
  isConfigured() {
    if (this.mockAdapter) {
      return true;
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    const isPlaceholder = (val) =>
      !val ||
      typeof val !== 'string' ||
      val.trim() === '' ||
      val.includes('your_cloudinary_');

    return !isPlaceholder(cloudName) && !isPlaceholder(apiKey) && !isPlaceholder(apiSecret);
  }

  /**
   * Lazily configure Cloudinary SDK with environment variables
   */
  _ensureConfigured() {
    if (this.mockAdapter) return;

    if (!this.isConfigured()) {
      const error = new Error(
        'Media storage service (Cloudinary) is not configured. Please contact the administrator.'
      );
      error.statusCode = 503;
      throw error;
    }

    if (!this._configured) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
        api_key: process.env.CLOUDINARY_API_KEY.trim(),
        api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
        secure: true,
      });
      this._configured = true;
    }
  }

  /**
   * Upload a buffer to Cloudinary using upload_stream
   * @param {Buffer} buffer
   * @param {Object} options
   * @returns {Promise<Object>}
   */
  _uploadBuffer(buffer, options) {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
        if (error) {
          const safeError = new Error('Cloud media upload failed. Please try again later.');
          safeError.statusCode = 502;
          return reject(safeError);
        }
        resolve(result);
      });
      uploadStream.end(buffer);
    });
  }

  /**
   * Upload a parking listing photo to drivenpark/listings (publicly deliverable)
   * @param {Buffer} fileBuffer
   * @param {Object} metadata
   * @returns {Promise<{ publicId: string, secureUrl: string, format: string, resourceType: string }>}
   */
  async uploadListingImage(fileBuffer, { listingId, originalFilename } = {}) {
    if (this.mockAdapter) {
      return this.mockAdapter.uploadListingImage(fileBuffer, { listingId, originalFilename });
    }

    this._ensureConfigured();

    const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const publicId = `listing_${listingId || 'asset'}_${uniqueSuffix}`;

    const result = await this._uploadBuffer(fileBuffer, {
      folder: 'drivenpark/listings',
      public_id: publicId,
      resource_type: 'image',
      type: 'upload',
      overwrite: false,
    });

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      format: result.format || 'jpg',
      resourceType: result.resource_type || 'image',
    };
  }

  /**
   * Upload a private provider verification document to drivenpark/provider-documents
   * Uses Cloudinary `type: 'private'` so the asset cannot be accessed via public URLs.
   *
   * @param {Buffer} fileBuffer
   * @param {Object} metadata
   * @returns {Promise<{ publicId: string, format: string, resourceType: string }>}
   */
  async uploadPrivateDocument(fileBuffer, { providerId, mimeType } = {}) {
    if (this.mockAdapter) {
      return this.mockAdapter.uploadPrivateDocument(fileBuffer, { providerId, mimeType });
    }

    this._ensureConfigured();

    const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const publicId = `doc_${providerId || 'provider'}_${uniqueSuffix}`;
    const isPdf = mimeType === 'application/pdf';

    const result = await this._uploadBuffer(fileBuffer, {
      folder: 'drivenpark/provider-documents',
      public_id: publicId,
      resource_type: isPdf ? 'raw' : 'image',
      type: 'private',
      overwrite: false,
    });

    return {
      publicId: result.public_id,
      format: result.format || (isPdf ? 'pdf' : 'jpg'),
      resourceType: result.resource_type || (isPdf ? 'raw' : 'image'),
    };
  }

  /**
   * Upload private supporting evidence to drivenpark/evidence
   * Uses Cloudinary `type: 'private'` so the evidence cannot be accessed via public CDN URLs.
   *
   * @param {Buffer} fileBuffer
   * @param {Object} metadata
   * @returns {Promise<{ publicId: string, secureUrl: string, format: string, resourceType: string }>}
   */
  async uploadPrivateEvidence(fileBuffer, { userId, mimeType, originalName } = {}) {
    if (this.mockAdapter && this.mockAdapter.uploadPrivateEvidence) {
      return this.mockAdapter.uploadPrivateEvidence(fileBuffer, { userId, mimeType, originalName });
    }

    if (this.mockAdapter) {
      const isPdf = mimeType === 'application/pdf';
      const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      return {
        publicId: `evidence_${userId || 'user'}_${uniqueSuffix}`,
        secureUrl: `https://res.cloudinary.com/mock/image/upload/evidence_${uniqueSuffix}`,
        format: isPdf ? 'pdf' : 'jpg',
        resourceType: isPdf ? 'raw' : 'image',
      };
    }

    this._ensureConfigured();

    const uniqueSuffix = `${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
    const publicId = `evidence_${userId || 'user'}_${uniqueSuffix}`;
    const isPdf = mimeType === 'application/pdf';

    const result = await this._uploadBuffer(fileBuffer, {
      folder: 'drivenpark/evidence',
      public_id: publicId,
      resource_type: isPdf ? 'raw' : 'image',
      type: 'private',
      overwrite: false,
    });

    return {
      publicId: result.public_id,
      secureUrl: result.secure_url,
      format: result.format || (isPdf ? 'pdf' : 'jpg'),
      resourceType: result.resource_type || (isPdf ? 'raw' : 'image'),
    };
  }

  /**
   * Generate a short-lived signed access URL for a private verification document.
   *
   * @param {string} publicId
   * @param {Object} options
   * @returns {string} Short-lived signed URL
   */
  generateSignedDocumentUrl(publicId, { resourceType = 'image', format = 'pdf', expiresInSeconds = 300 } = {}) {
    if (this.mockAdapter) {
      return this.mockAdapter.generateSignedDocumentUrl(publicId, {
        resourceType,
        format,
        expiresInSeconds,
      });
    }

    this._ensureConfigured();

    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;

    return cloudinary.utils.private_download_url(publicId, format, {
      resource_type: resourceType,
      type: 'private',
      expires_at: expiresAt,
      attachment: false,
    });
  }

  /**
   * Delete an asset from Cloudinary (supports both public images and private documents)
   *
   * @param {string} publicId
   * @param {Object} options
   * @returns {Promise<{ result: string }>}
   */
  async deleteAsset(publicId, { resourceType = 'image', type = 'upload' } = {}) {
    if (!publicId) return { result: 'not_found' };

    if (this.mockAdapter) {
      return this.mockAdapter.deleteAsset(publicId, { resourceType, type });
    }

    this._ensureConfigured();

    try {
      const response = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
        type,
        invalidate: true,
      });
      return response;
    } catch (error) {
      const safeError = new Error('Failed to remove media asset from cloud storage.');
      safeError.statusCode = 502;
      throw safeError;
    }
  }
}

export const cloudinaryService = new CloudinaryService();
export default cloudinaryService;

