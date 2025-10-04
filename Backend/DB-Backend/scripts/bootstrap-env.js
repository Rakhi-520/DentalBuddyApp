const fs = require('fs');
const path = require('path');

// Copies .env.example -> .env if .env doesn't exist (in DB-Backend folder)
const root = path.resolve(__dirname, '..');
const src = path.join(root, '.env.example');
const dest = path.join(root, '.env');

if (fs.existsSync(dest)) {
  console.log('DB-Backend/.env already exists — leaving it untouched.');
} else if (fs.existsSync(src)) {
  fs.copyFileSync(src, dest);
  console.log('Created DB-Backend/.env from .env.example');
} else {
  console.log('No .env.example found to copy.');
}
