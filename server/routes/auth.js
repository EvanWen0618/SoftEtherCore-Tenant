import express from 'express';
import { db } from '../db.js';
import { comparePassword } from '../utils/crypto.js';
import { generateToken, authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { createAuditLog } from '../services/audit.js';
import { hasPermission } from '../services/permission.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    createAuditLog({
      tenantId: user.tenant_id,
      userId: user.id,
      action: 'login_failed',
      resourceType: 'user',
      resourceId: user.id,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'failure',
      detail: { username, reason: 'wrong_password' }
    });
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (user.status !== 'active') {
    return res.status(403).json({ error: 'Account disabled' });
  }

  db.prepare('UPDATE users SET last_login_at = unixepoch() WHERE id = ?').run(user.id);

  const tenant = db.prepare('SELECT id, name, code FROM tenants WHERE id = ?').get(user.tenant_id);
  const token = generateToken({ userId: user.id, tenantId: user.tenant_id });
  const roleIds = JSON.parse(user.role_ids || '[]');
  const roles = db.prepare(`SELECT id, name FROM roles WHERE id IN (${roleIds.map(() => '?').join(',')})`).all(...roleIds);

  createAuditLog({
    tenantId: user.tenant_id,
    userId: user.id,
    action: 'login',
    resourceType: 'user',
    resourceId: user.id,
    requestIp: req.ip,
    userAgent: req.headers['user-agent'],
    status: 'success',
    detail: { username }
  });

  res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      tenantId: user.tenant_id,
      tenantName: tenant.name,
      roles: roles || []
    }
  });
});

router.get('/me', authMiddleware, tenantMiddleware, async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const tenant = db.prepare('SELECT id, name, code FROM tenants WHERE id = ?').get(req.user.tenantId);
  const user = db.prepare('SELECT id, username, email, role_ids FROM users WHERE id = ?').get(req.user.id);
  const roleIds = JSON.parse(user.role_ids || '[]');
  const roles = roleIds.length > 0
    ? db.prepare(`SELECT id, name FROM roles WHERE id IN (${roleIds.map(() => '?').join(',')})`).all(...roleIds)
    : [];

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    tenantId: tenant.id,
    tenantName: tenant.name,
    roles
  });
});

export default router;
