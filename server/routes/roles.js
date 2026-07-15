import express from 'express';
import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { requirePermission } from '../services/permission.js';
import { createAuditLog } from '../services/audit.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  const roles = db.prepare('SELECT * FROM roles WHERE tenant_id = ?').all(req.tenantId);
  res.json({ data: roles.map(r => ({ ...r, permissions: JSON.parse(r.permissions || '[]') })) });
});

router.post('/', requirePermission('role:manage', 'role', 'id'), (req, res) => {
  const { name, permissions } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO roles (id, tenant_id, name, permissions) VALUES (?, ?, ?, ?)')
    .run(id, req.tenantId, name, JSON.stringify(permissions || []));
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'role_create', resourceType: 'role', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name } });
});

export default router;
