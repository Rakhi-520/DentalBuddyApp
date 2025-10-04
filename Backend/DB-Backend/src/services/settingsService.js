const SQLiteRepository = require('../repositories/sqliteRepository');

class SettingsService {
  constructor() {
    this.repo = new SQLiteRepository('settings');
  }
  async getSetting(key, module = null) {
    const row = this.repo.findOne(module ? { key, module } : { key });
    return row ? row.value : null;
  }
  async setSetting(key, value, module = null) {
    const existing = this.repo.findOne(module ? { key, module } : { key });
    if (existing) return this.repo.update(existing.id, { value });
    return this.repo.create({ key, value, module });
  }
  async getSettingsByModule(module) {
    return this.repo.findAll({ module });
  }
  async getStorageSettings() {
    const modules = ['xray','photos','labReports','documents','consentForms','prescriptions','invoices','insurance','inventoryImages','generalMedia'];
    const out = {};
    for (const m of modules) {
      const list = await this.getSettingsByModule(m);
      out[m] = {
        storageType: list.find(s=>s.key==='storage_type')?.value || 'local',
        storagePath: list.find(s=>s.key==='storage_path')?.value || ''
      };
    }
    return out;
  }
  async updateStorageSettings(modulesObj) {
    for (const [m, cfg] of Object.entries(modulesObj)) {
      if (cfg.storageType) await this.setSetting('storage_type', cfg.storageType, m);
      if (cfg.storagePath) await this.setSetting('storage_path', cfg.storagePath, m);
    }
    return true;
  }
  async getCloudinarySettings() {
    const list = await this.getSettingsByModule('cloudinary');
    return {
      cloudName: list.find(s=>s.key==='cloud_name')?.value || '',
      apiKey: list.find(s=>s.key==='api_key')?.value || '',
      hasApiSecret: !!list.find(s=>s.key==='api_secret')?.value
    };
  }
  async updateCloudinarySettings({ cloudName, apiKey, apiSecret }) {
    if (cloudName != null) await this.setSetting('cloud_name', cloudName, 'cloudinary');
    if (apiKey != null) await this.setSetting('api_key', apiKey, 'cloudinary');
    if (apiSecret != null) await this.setSetting('api_secret', apiSecret, 'cloudinary');
    return true;
  }
}
module.exports = new SettingsService();