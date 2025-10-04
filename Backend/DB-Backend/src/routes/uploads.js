const express = require('express');
<<<<<<< HEAD
const multer = require('multer');
const router = express.Router();
const storageService = require('../services/storageService');
const { authenticateToken } = require('../middleware/auth');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success:false, error:'No file' });
    const { module, patientId } = req.body;
    if (!module) return res.status(400).json({ success:false, error:'Module is required' });
    const data = await storageService.upload(req.file, module, patientId ? parseInt(patientId) : null, req.user.id || 0);
    res.json({ success:true, data });
  } catch (e) {
    res.status(500).json({ success:false, error: e.message });
  }
});

router.get('/file/:id', async (req, res) => {
  try {
    const file = storageService.getFileById(parseInt(req.params.id));
    if (file.type === 'url') return res.redirect(file.url);
    res.setHeader('Content-Type', file.mimetype);
    res.setHeader('Content-Disposition', `inline; filename="${file.filename}"`);
    res.sendFile(file.path);
  } catch {
    res.status(404).json({ success:false, error:'File not found' });
  }
});

router.get('/module/:module', authenticateToken, async (req, res) => {
  try {
    const list = storageService.listByModule(req.params.module, req.query.patientId ? parseInt(req.query.patientId) : null);
    res.json({ success:true, data: list });
  } catch (e) {
    res.status(500).json({ success:false, error: e.message });
  }
});

router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    storageService.delete(parseInt(req.params.id));
    res.json({ success:true });
  } catch (e) {
    res.status(500).json({ success:false, error: e.message });
  }
});

module.exports = router;
=======
const router = express.Router();

// Multer uploader that auto-selects Cloudinary or Disk (from src/config/storage)
const { uploader } = require('../config/storage');

// Auth (keep this if you have middleware; otherwise remove the line and the arg)
const { authenticateToken } = require('../middleware/auth');

/**
 * POST /api/uploads
 * Body:
 *   - file (FormData field name must be "file" unless you change .single('file'))
 *   - module (optional: e.g., "xray", "documents")
 *   - patientId (optional: numeric id)
 *
 * Behavior:
 *  - If Cloudinary creds are configured, file is uploaded to Cloudinary.
 *  - Otherwise, file is stored locally under Backend/DB-Backend/uploads/.
 *  - Returns a consistent JSON payload describing the stored file.
 */
router.post('/', authenticateToken, uploader.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    // Optional metadata from the client
    const { module: mod, patientId } = req.body;

    // Normalize a few fields across Cloudinary vs Disk
    // For Disk: req.file.path -> server filesystem path
    // For Cloudinary: req.file.path -> URL; filename is Cloudinary public_id
    const fileInfo = {
      fieldname: req.file.fieldname,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: req.file.path,          // local path OR Cloudinary URL
      filename: req.file.filename,  // local filename OR Cloudinary public_id
      module: mod || null,
      patientId: patientId ? Number(patientId) : null,
      storedAt: new Date().toISOString(),
    };

    // NOTE:
    // If you want to persist fileInfo into SQLite, add a DB insert here.
    // e.g., await filesService.create(fileInfo);

    return res.json({ success: true, data: fileInfo });
  } catch (e) {
    console.error('Upload error:', e);
    return res.status(500).json({ success: false, error: e.message });
  }
});

module.exports = router;
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)
