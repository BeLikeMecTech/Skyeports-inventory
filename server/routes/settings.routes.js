const express = require('express');
const db = require('../db/database');
const { makeAuth, adminOnly } = require('../middleware/auth.middleware');
const bcrypt = require('bcryptjs');

const router = express.Router();
const auth = makeAuth(db);

// GET all settings
router.get('/', auth, (req, res) => {
  const settings = db.prepare('SELECT key, value, category FROM system_settings').all();
  // Transform to a simpler object for frontend
  const settingsObj = {};
  settings.forEach(s => settingsObj[s.key] = s.value);
  res.json(settingsObj);
});

// POST update settings
router.post('/', auth, adminOnly, (req, res) => {
  const updates = req.body; // { key: value, ... }
  try {
    const stmt = db.prepare('INSERT OR REPLACE INTO system_settings (key, value, category) VALUES (?, ?, (SELECT category FROM system_settings WHERE key=?))');
    const updateStmt = db.prepare('UPDATE system_settings SET value=?, updated_at=datetime(\'now\') WHERE key=?');
    
    for (const [key, value] of Object.entries(updates)) {
      updateStmt.run(String(value), key);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Special: Password Change for current user
router.post('/change-password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = db.prepare('SELECT password FROM users WHERE id=?').get(req.user.id);
  
  if (!bcrypt.compareSync(currentPassword, user.password)) {
    return res.status(400).json({ error: 'Current password incorrect' });
  }
  
  db.prepare('UPDATE users SET password=? WHERE id=?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ success: true });
});

// Special: System Reset (CRITICAL)
router.post('/system-reset', auth, adminOnly, (req, res) => {
    const { confirmText } = req.body;
    if (confirmText !== 'RESET-ALL-DATA') return res.status(400).json({ error: 'Incorrect confirmation text' });
    
    // Clear major tables
    db.prepare('DELETE FROM assets').run();
    db.prepare('DELETE FROM asset_history').run();
    db.prepare('DELETE FROM asset_serials').run();
    db.prepare('DELETE FROM asset_media').run();
    db.prepare('DELETE FROM checkouts').run();
    db.prepare('DELETE FROM maintenance').run();
    db.prepare('DELETE FROM employees').run();
    
    res.json({ success: true, message: 'System reset successfully' });
});

module.exports = router;
