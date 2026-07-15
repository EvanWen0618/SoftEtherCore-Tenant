import express from 'express';
import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { requirePermission } from '../services/permission.js';
import { createAuditLog } from '../services/audit.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/me', (req, res) => {
  const acls = db.prepare(`
    SELECT a.*, u.username as granted_by_name
    FROM resource_acls a
    LEFT JOIN users u ON a.granted_by = u.id
    WHERE a.tenant_id = ? AND a.subject_type = 'user' AND a.subject_id = ?
  `).all(req.tenantId, req.user.id);
  res.json({ data: acls.map(a => ({ ...a, permissions: JSON.parse(a.permissions || '[]') })) });
});

router.get('/users/:userId', (req, res) => {
  const { userId } = req.params;
  const acls = db.prepare(`
    SELECT a.*, u.username as granted_by_name
    FROM resource_acls a
    LEFT JOIN users u ON a.granted_by = u.id
    WHERE a.tenant_id = ? AND a.subject_type = 'user' AND a.subject_id = ?
  `).all(req.tenantId, userId);
  res.json({ data: acls.map(a => ({ ...a, permissions: JSON.parse(a.permissions || '[]') })) });
});

router.post('/', requirePermission('role:manage', 'role', 'id'), (req, res) => {
  const { subjectType, subjectId, resourceType, resourceId, permissions } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO resource_acls (id, tenant_id, subject_type, subject_id, resource_type, resource_id, permissions, granted_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.tenantId, subjectType, subjectId, resourceType, resourceId, JSON.stringify(permissions || []), req.user.id);
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'acl_create', resourceType: 'acl', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id } });
});

router.delete('/:id', requirePermission('role:manage', 'role', 'id'), (req, res) => {
  db.prepare('DELETE FROM resource_acls WHERE id = ? AND tenant_id = ?').run(req.params.id, req.tenantId);
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'acl_delete', resourceType: 'acl', resourceId: req.params.id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.json({ success: true });
});

export default router;
