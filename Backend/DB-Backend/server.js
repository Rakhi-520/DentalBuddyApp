require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const { initializeDatabase } = require('./src/config/database');
const { initializeStorage } = require('./src/config/storage');
const logger = require('./src/utils/logger');

const authRoutes = require('./src/routes/auth');
const uploadRoutes = require('./src/routes/uploads');
const adminRoutes = require('./src/routes/admin');

const app = express();

// ---- ENV / CONFIG ----
const PORT = process.env.PORT || 3001;
// If you need multiple origins, you can split by comma in CORS_ORIGIN
// e.g. CORS_ORIGIN="http://localhost:3000,http://127.0.0.1:3000"
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

// ---- SECURITY & COMMON MIDDLEWARE ----
app.use(helmet());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin) return cb(null, true); // allow non-browser clients (curl, Postman)
      const allowed = CORS_ORIGIN.split(',').map(s => s.trim());
      return cb(null, allowed.includes(origin));
    },
    credentials: true,
  })
);
app.use(morgan('combined'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ---- STATIC (optional local files; prod downloads normally via /api/uploads/file/:id) ----
app.use(
  '/uploads',
  express.static(path.join(process.env.APP_DATA_PATH || __dirname, 'uploads'))
);

// ---- HEALTHCHECK ----
app.get('/api/health', (_req, res) =>
  res.json({ status: 'OK', ts: new Date().toISOString() })
);

// ---- API ROUTES ----
// Keep mounts explicit to avoid collisions. Frontend can call:
//   POST /api/auth/login
//   (or, if you also need) POST /api/login — both go to authRoutes
app.use('/api/auth', authRoutes);
app.use('/api/login', authRoutes);

app.use('/api/uploads', uploadRoutes);
app.use('/api/admin', adminRoutes);

// ---- 404 for unknown API routes ----
app.use('/api', (req, res, next) => {
  if (res.headersSent) return next();
  return res.status(404).json({ error: 'Not found', path: req.originalUrl });
});

// ---- GLOBAL ERROR HANDLER (must be last middleware before boot) ----
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;

  // Log full details
  console.error('UNHANDLED_ERR', err);
  if (logger && typeof logger.error === 'function') {
    logger.error('Unhandled error', {
      status,
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
    });
  }

  const isProd = process.env.NODE_ENV === 'production';
  const payload = isProd
    ? { error: 'Internal server error' }
    : { error: 'Internal server error', message: err.message, stack: err.stack };

  res.status(status).json(payload);
});

// ---- BOOT ----
(async () => {
  try {
    await initializeDatabase();
    await initializeStorage();

    app.listen(PORT, () => {
      const msg = `DentalBuddy backend listening on ${PORT}`;
      console.log(msg);
      if (logger && typeof logger.info === 'function') logger.info(msg);
    });
  } catch (e) {
    const emsg = `Failed to start server: ${e.message}`;
    console.error(emsg);
    if (logger && typeof logger.error === 'function') {
      logger.error('Failed to start server', { message: e.message, stack: e.stack });
    }
    process.exit(1);
  }
})();

module.exports = app;
