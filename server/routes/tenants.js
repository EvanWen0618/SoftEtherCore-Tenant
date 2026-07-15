import express from 'express';
import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { requirePermission, hasPermission } from '../services/permission.js';
import { createAuditLog } from '../services/audit.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  if (!hasPermission(req.user.id, 'tenant:manage', 'tenant', req.tenantId)) {
    return res.status(403).json({ error: 'Permission denied' });
  }
  const tenants = db.prepare('SELECT id, name, code, status, plan_type, created_at FROM tenants').all();
  res.json({ data: tenants });
});

router.get('/current', (req, res) => {
  const tenant = db.prepare('SELECT id, name, code, status, plan_type FROM tenants WHERE id = ?').get(req.tenantId);
  res.json({ data: tenant });
});

router.post('/', requirePermission('tenant:manage', 'tenant', 'id'), (req, res) => {
  const { name, code, planType } = req.body;
  const id = `tenant_${Date.now()}`;
  db.prepare('INSERT INTO tenants (id, name, code, status, plan_type) VALUES (?, ?, ?, ?, ?)')
    .run(id, name, code, 'active', planType || 'standard');
  createAuditLog({ tenantId: id, userId: req.user.id, action: 'tenant_create', resourceType: 'tenant', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name, code } });
});

export default router;
