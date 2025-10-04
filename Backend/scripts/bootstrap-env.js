
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
const examplePath = path.join(__dirname, '..', '.env.example');

if (!fs.existsSync(envPath)) {
  if (!fs.existsSync(examplePath)) {
    console.error('ERROR: .env.example is missing. Cannot bootstrap .env.');
    process.exit(1);
  }
  fs.copyFileSync(examplePath, envPath);
  console.log('Created Backend/.env from .env.example');
} else {
  console.log('Backend/.env already exists — leaving it untouched.');
}
