<<<<<<< HEAD
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const logger = require('../utils/logger');
// ✅ Import the singleton instance (NOT destructuring)
const settingsService = require('../services/settingsService');

let state = { cloudinaryEnabled: false };

const initializeStorage = async () => {
  try {
    // Ensure base media folders exist for each module (for local storage)
=======

const fs = require('fs');
const path = require('path');
const multer = require('multer');
const logger = require('../utils/logger');

// Optional: dynamic creds via DB "settings" table.
// If you don't have this service wired up, it will be skipped gracefully.
let settingsService = null;
try {
  // Keep your original design if the service exists
  settingsService = require('../services/settingsService');
} catch (_) {
  // no-op: service not present; we'll read from ENV instead
}

/* ---------------------------------------------------------
   Internal state
--------------------------------------------------------- */
let state = {
  cloudinaryEnabled: false,
  source: 'disk', // 'cloudinary' | 'disk'
};

// The active multer instance. We update this when (re)configuring.
let uploader = null;

/* ---------------------------------------------------------
   Helpers to create storages
--------------------------------------------------------- */
const createDiskUploader = () => {
  // Default uploads dir inside this package (works for template reuse)
  const uploadDir = path.resolve(__dirname, '..', '..', 'uploads');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) =>
      cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`),
  });

  return multer({ storage });
};

const createCloudinaryUploader = (cfg) => {
  const { v2: cloudinary } = require('cloudinary');
  const { CloudinaryStorage } = require('multer-storage-cloudinary');

  cloudinary.config({
    cloud_name: cfg.cloud_name,
    api_key: cfg.api_key,
    api_secret: cfg.api_secret,
  });

  const storage = new CloudinaryStorage({
    cloudinary,
    params: async (_req, file) => ({
      folder: 'dentalbuddy',
      public_id: `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`,
      resource_type: 'auto',
    }),
  });

  return multer({ storage });
};

/* ---------------------------------------------------------
   Cloudinary init (DB settings first, then ENV fallback)
--------------------------------------------------------- */
const initializeCloudinary = async () => {
  // Try DB settings first (if service exists)
  let cloudName, apiKey, apiSecret;

  try {
    if (settingsService?.getSettingsByModule) {
      const s = await settingsService.getSettingsByModule('cloudinary');
      cloudName = s.find((x) => x.key === 'cloud_name')?.value;
      apiKey = s.find((x) => x.key === 'api_key')?.value;
      apiSecret = s.find((x) => x.key === 'api_secret')?.value;
    }
  } catch (err) {
    logger.warn?.('Cloudinary settings lookup failed; falling back to ENV', {
      message: err.message,
    });
  }

  // Fallback to ENV if DB settings are missing
  cloudName = cloudName || process.env.CLOUDINARY_CLOUD_NAME;
  apiKey = apiKey || process.env.CLOUDINARY_API_KEY;
  apiSecret = apiSecret || process.env.CLOUDINARY_API_SECRET;

  if (cloudName && apiKey && apiSecret) {
    try {
      uploader = createCloudinaryUploader({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
      });
      state.cloudinaryEnabled = true;
      state.source = 'cloudinary';
      logger.info?.('Cloudinary configured');
    } catch (err) {
      // If cloudinary packages missing or config fails, fall back to disk
      logger.error?.('Failed to configure Cloudinary, falling back to disk', {
        message: err.message,
      });
      uploader = createDiskUploader();
      state.cloudinaryEnabled = false;
      state.source = 'disk';
    }
  } else {
    // No creds → disk
    uploader = createDiskUploader();
    state.cloudinaryEnabled = false;
    state.source = 'disk';
    logger.info?.('Cloudinary not configured (missing credentials) — using disk storage');
  }
};

/* ---------------------------------------------------------
   Public API
--------------------------------------------------------- */
const initializeStorage = async () => {
  // Ensure base media folders (for any local exports your app uses)
  try {
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
    const base = path.join(process.env.APP_DATA_PATH || process.cwd(), 'media');
    const modules = [
      'xray',
      'photos',
      'labReports',
      'documents',
      'consentForms',
      'prescriptions',
      'invoices',
      'insurance',
      'inventoryImages',
<<<<<<< HEAD
      'generalMedia'
=======
      'generalMedia',
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
    ];
    for (const m of modules) {
      const dir = path.join(base, m);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    }
<<<<<<< HEAD

    await initializeCloudinary();
    logger.info('Storage initialized');
  } catch (err) {
    logger.error('Storage initialization failed', { message: err.message, stack: err.stack });
    throw err;
  }
};

const initializeCloudinary = async () => {
  try {
    // Pull Cloudinary creds from settings (module = 'cloudinary')
    const s = await settingsService.getSettingsByModule('cloudinary');
    const cloudName = s.find(x => x.key === 'cloud_name')?.value;
    const apiKey = s.find(x => x.key === 'api_key')?.value;
    const apiSecret = s.find(x => x.key === 'api_secret')?.value;

    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret
      });
      state.cloudinaryEnabled = true;
      logger.info('Cloudinary configured');
    } else {
      state.cloudinaryEnabled = false;
      logger.info('Cloudinary not configured (missing credentials)');
    }
  } catch (err) {
    state.cloudinaryEnabled = false;
    logger.error('Failed to configure Cloudinary', { message: err.message, stack: err.stack });
  }
=======
  } catch (err) {
    logger.warn?.('Could not create base media folders', { message: err.message });
  }

  // Configure uploader (cloudinary or disk)
  await initializeCloudinary();
  logger.info?.('Storage initialized', { source: state.source });
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
};

const testCloudinaryConnection = async ({ cloudName, apiKey, apiSecret }) => {
  try {
<<<<<<< HEAD
    const cfg = {
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret
    };
    cloudinary.config(cfg);
=======
    const { v2: cloudinary } = require('cloudinary');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
    await cloudinary.api.ping();
    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
};

<<<<<<< HEAD
const getStorageState = () => state;

module.exports = {
  initializeStorage,
  initializeCloudinary,
  testCloudinaryConnection,
  getStorageState
=======
const getStorageState = () => ({ ...state });

const getUploader = () => {
  // Build a safe default if someone imports before initializeStorage()
  if (!uploader) {
    uploader = createDiskUploader();
    state.cloudinaryEnabled = false;
    state.source = 'disk';
  }
  return uploader;
};

/* ---------------------------------------------------------
   Module exports
--------------------------------------------------------- */
module.exports = {
  // lifecycle
  initializeStorage,
  initializeCloudinary,
  // diagnostics
  testCloudinaryConnection,
  getStorageState,
  // middleware
  uploader: getUploader(),
  getUploader,
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
};
