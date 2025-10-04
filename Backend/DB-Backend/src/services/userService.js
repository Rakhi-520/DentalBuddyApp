const SQLiteRepository = require('../repositories/sqliteRepository');
const bcrypt = require('bcryptjs');

class UserService {
  constructor() {
    this.repo = new SQLiteRepository('users');
  }

  findByUsername(username) {
    return this.repo.findOne({ username });
  }

  findById(id) {
    return this.repo.findById(id);
  }

  async verifyPassword(userRow, plainPassword) {
    if (!userRow) return false;
    return bcrypt.compareSync(plainPassword, userRow.password);
  }

  // optional: update password
  async changePassword(id, newPlain) {
    const hash = bcrypt.hashSync(newPlain, 10);
    return this.repo.update(id, { password: hash });
  }
}

module.exports = new UserService();
