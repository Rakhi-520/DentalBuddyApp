const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;
const SQLiteRepository = require('../repositories/sqliteRepository');
const settingsService = require('./settingsService');

class StorageService {
  constructor() {
    this.repo = new SQLiteRepository('uploads');
  }
  async upload(file, module, patientId, uploadedBy) {
    const type = await settingsService.getSetting('storage_type', module) || 'local';
    if (type === 'cloud') return this._uploadCloud(file, module, patientId, uploadedBy);
    return this._uploadLocal(file, module, patientId, uploadedBy);
  }
  async _uploadLocal(file, module, patientId, uploadedBy) {
    const base = await settingsService.getSetting('storage_path', module);
    if (!base) throw new Error(`Local storage path not configured for ${module}`);
    if (!fs.existsSync(base)) fs.mkdirSync(base, { recursive: true });
    const ext = path.extname(file.originalname) || '';
    const name = `${uuidv4()}${ext}`;
    const full = path.join(base, name);
    fs.writeFileSync(full, file.buffer);
    const rec = this.repo.create({
      filename: name, originalName: file.originalname, mimetype: file.mimetype, size: file.size,
      module, patientId, uploadedBy, storageType: 'local', storagePath: full
    });
    return { id: rec.id, url: `/api/uploads/file/${rec.id}`, type: 'local', originalName: file.originalname };
  }
  async _uploadCloud(file, module, patientId, uploadedBy) {
    const res = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: `dentalbuddy/${module}`, resource_type: 'auto', public_id: `${module}_${uuidv4()}` },
        (err, result) => err ? reject(err) : resolve(result)
      ).end(file.buffer);
    });
    const rec = this.repo.create({
      filename: res.public_id, originalName: file.originalname, mimetype: file.mimetype, size: file.size,
      module, patientId, uploadedBy, storageType: 'cloud', storagePath: res.secure_url, cloudUrl: res.secure_url
    });
    return { id: rec.id, url: res.secure_url, type: 'cloud', originalName: file.originalname };
  }
  getFileById(id) {
    const rec = this.repo.findById(id);
    if (!rec) throw new Error('File not found');
    if (rec.storageType === 'cloud') {
      return { type: 'url', url: rec.cloudUrl, mimetype: rec.mimetype, filename: rec.originalName };
    }
    if (!fs.existsSync(rec.storagePath)) throw new Error('File missing');
    return { type: 'file', path: rec.storagePath, mimetype: rec.mimetype, filename: rec.originalName };
  }
  listByModule(module, patientId) {
    const cond = patientId ? { module, patientId } : { module };
    return this.repo.findAll(cond, { orderBy: 'createdAt DESC' });
  }
  delete(id) {
    const rec = this.repo.findById(id);
    if (!rec) return false;
    if (rec.storageType === 'cloud') cloudinary.uploader.destroy(rec.filename).catch(()=>{});
    else if (fs.existsSync(rec.storagePath)) fs.unlinkSync(rec.storagePath);
    return this.repo.delete(id);
  }
  recent(limit=5) {
    return this.repo.findAll({}, { orderBy: 'createdAt DESC', limit });
  }
}
module.exports = new StorageService();