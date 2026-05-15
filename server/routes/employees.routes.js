const express = require('express');
const db = require('../db/database');
const { makeAuth, adminOnly, logAction } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { z } = require('zod');

const router = express.Router();
const auth = makeAuth(db);

const employeeSchema = z.object({
  body: z.object({
    full_name: z.string().min(1),
    employee_id: z.string().optional().or(z.literal('')),
    email: z.string().email().optional().or(z.literal('')),
    department: z.string().optional(),
    phone: z.string().optional()
  })
}).passthrough();

router.get('/', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM employees WHERE is_active=1 ORDER BY full_name').all());
});

router.post('/', auth, adminOnly, validate(employeeSchema), (req, res) => {
  const { full_name, employee_id, email, department, phone } = req.body;
  const n = (db.prepare('SELECT COUNT(*) as c FROM employees').get()?.c||0) + 1;
  const eid = employee_id || `SKYEM-${String(n).padStart(4,'0')}`;
  
  const r = db.prepare('INSERT INTO employees (full_name, employee_id, email, department, phone) VALUES (?,?,?,?,?)')
    .run(full_name, eid, email || null, department || null, phone || null);
  logAction(db, req, 'CREATE_EMPLOYEE', 'employees', r.lastInsertRowid, { full_name, employee_id: eid });
  res.json({ id: r.lastInsertRowid, employee_id: eid });
});

router.put('/:id', auth, adminOnly, validate(employeeSchema), (req, res) => {
  const { full_name, employee_id, email, department, phone } = req.body;
  db.prepare('UPDATE employees SET full_name=?, employee_id=?, email=?, department=?, phone=? WHERE id=?')
    .run(full_name, employee_id || null, email || null, department || null, phone || null, req.params.id);
  res.json({ message: 'Updated' });
});

router.delete('/:id', auth, adminOnly, (req, res) => {
  db.prepare('UPDATE employees SET is_active=0 WHERE id=?').run(req.params.id);
  res.json({ message: 'Deactivated' });
});

module.exports = router;
