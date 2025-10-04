const express = require('express');
const router = express.Router();
const settingsService = require('../services/settingsService');
const { initializeCloudinary, testCloudinaryConnection } = require('../config/storage');
const { authenticateToken } = require('../middleware/auth');
const { getDatabaseType } = require('../config/database');

router.get('/storage-settings', authenticateToken, async (req, res) => {
  const data = await settingsService.getStorageSettings();
  res.json({ success:true, data });
});

router.put('/storage-settings', authenticateToken, async (req, res) => {
  const { moduleSettings } = req.body;
  await settingsService.updateStorageSettings(moduleSettings || {});
  res.json({ success:true });
});

router.get('/cloudinary-settings', authenticateToken, async (req, res) => {
  const data = await settingsService.getCloudinarySettings();
  res.json({ success:true, data });
});

router.put('/cloudinary-settings', authenticateToken, async (req, res) => {
  await settingsService.updateCloudinarySettings(req.body || {});
  await initializeCloudinary();
  res.json({ success:true });
});

router.post('/test-cloudinary', authenticateToken, async (req, res) => {
  const ok = await testCloudinaryConnection(req.body || {});
  res.json(ok);
});

router.get('/recent-uploads', authenticateToken, async (req, res) => {
  const storageService = require('../services/storageService');
  const data = storageService.recent(5);
  res.json({ success:true, data });
});

router.get('/system-info', authenticateToken, async (req, res) => {
  res.json({ success:true, data: {
    databaseType: getDatabaseType(),
    appDataPath: process.env.APP_DATA_PATH || null,
    nodeEnv: process.env.NODE_ENV || 'development'
  }});
});

module.exports = router;