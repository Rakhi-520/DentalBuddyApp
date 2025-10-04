const express = require('express');
const jwt = require('jsonwebtoken');
<<<<<<< HEAD
const userService = require('../services/userService');
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '7d';

// single handler used for multiple endpoints
async function handleLogin(req, res) {
  try {
    // Accept a bunch of common shapes:
    // { username, password }  OR  { email, password }  OR  { password } (password-only)
    const body = req.body || {};
    const username = body.username || body.user || body.name || null;
    const email = body.email || null;
    const password =
      body.password || body.pass || body.pin || body.passcode || body.secret || null;

    if (!password) {
      return res.status(400).json({ success: false, error: 'Missing password' });
    }

    // If only password is given, default to admin user
    let userRow = null;
    if (username) {
      userRow = userService.findByUsername(username);
    } else if (email) {
      // if you store emails, you can add a repo method findOne({ email })
      userRow = userService.repo.findOne({ email });
    } else {
      // default to 'admin' for password-only flows
      userRow = userService.findByUsername('admin') || userService.findById(1);
    }

    if (!userRow) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const ok = await userService.verifyPassword(userRow, password);
    if (!ok) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    const payload = { id: userRow.id, username: userRow.username, role: userRow.role || 'admin' };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });

    return res.json({
      success: true,
      data: {
        token,
        user: { id: userRow.id, username: userRow.username, role: userRow.role || 'admin' }
      }
    });
  } catch (err) {
    // Log minimal info to console; your winston logger already catches unhandled errors
    console.error('Auth login error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}

// Support multiple front-end paths:
router.post('/login', handleLogin);        // /api/auth/login  when mounted there
router.post('/', handleLogin);             // /api/login       when mounted at /api/login
router.post('/admin/login', handleLogin);  // /api/admin/login when mounted at /api
=======
const path = require('path');
const Database = require('better-sqlite3');

const router = express.Router();

// Resolve DB path from env (relative works for the template)
const dbPath = process.env.DATABASE_PATH
  ? path.resolve(process.cwd(), process.env.DATABASE_PATH)
  : path.resolve(__dirname, '..', '..', 'database', 'dentalbuddy.db');

const db = new Database(dbPath);

// helpers
const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET || 'devsecret', {
    expiresIn: '7d',
  });

// POST /api/login  (also mounted at /api/auth if you keep both)
router.post('/', (req, res) => {
  try {
    const { role, password, idNumber } = req.body || {};
    if (!role) return res.status(400).json({ message: 'role is required' });

    const roleNorm = String(role).toLowerCase();
    let user;

    if (roleNorm === 'admin') {
      // Admin via password
      if (!password) return res.status(400).json({ message: 'password is required' });

      // Pick the first admin in DB (seeded as username: admin)
      user = db
        .prepare("SELECT id, username, role, id_number FROM users WHERE lower(role)='admin' LIMIT 1")
        .get();

      if (!user) return res.status(401).json({ message: 'Admin not found' });

      // If your DB stores a hash, replace this comparison with bcryptjs.compare()
      const expected = process.env.ADMIN_PASSWORD || 'admin123';
      if (password !== expected) {
        return res.status(401).json({ message: 'Invalid admin credentials' });
      }
    } else {
      // Non-admin via idNumber (e.g., Doctor)
      if (!idNumber) return res.status(400).json({ message: 'idNumber is required' });

      // Try exact role + id match; if role labels vary, fallback to id only
      user = db
        .prepare(
          `SELECT id, username, role, id_number
           FROM users
           WHERE id_number = ?
           ORDER BY CASE WHEN lower(role) = ? THEN 0 ELSE 1 END
           LIMIT 1`
        )
        .get(idNumber, roleNorm);

      if (!user) return res.status(401).json({ message: 'User not found' });
    }

    const token = signToken(user);

    // IMPORTANT: include "role" to satisfy the frontend check
    return res.json({
      success: true,
      token,
      role: user.role,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        idNumber: user.id_number,
      },
    });
  } catch (e) {
    console.error('Login error:', e);
    return res.status(500).json({ message: 'Internal error during login' });
  }
});
>>>>>>> d3a71a0 (Initial commit: DentalBuddy template)

module.exports = router;
