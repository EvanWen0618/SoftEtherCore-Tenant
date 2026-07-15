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
  const companies = db.prepare('SELECT * FROM companies WHERE tenant_id = ?').all(req.tenantId);
  res.json({ data: companies });
});

router.post('/', requirePermission('company:manage', 'company', 'id'), (req, res) => {
  const { name, code, parentId } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO companies (id, tenant_id, name, code, parent_id) VALUES (?, ?, ?, ?, ?)')
    .run(id, req.tenantId, name, code, parentId || null);
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'company_create', resourceType: 'company', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name, code } });
});

export default router;
