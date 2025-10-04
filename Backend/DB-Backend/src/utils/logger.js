const winston = require('winston');
const path = require('path');
const fs = require('fs');
const base = process.env.APP_DATA_PATH || path.join(process.cwd(), 'logs');
if (!fs.existsSync(base)) fs.mkdirSync(base, { recursive: true });

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: path.join(base, 'error.log'), level: 'error' }),
    new winston.transports.File({ filename: path.join(base, 'combined.log') })
  ]
});
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({ format: winston.format.simple() }));
}
module.exports = logger;