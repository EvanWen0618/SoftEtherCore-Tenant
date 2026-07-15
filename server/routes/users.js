import express from 'express';
import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { requirePermission } from '../services/permission.js';
import { createAuditLog } from '../services/audit.js';
import { hashPassword } from '../utils/crypto.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  const users = db.prepare(`
    SELECT u.id, u.username, u.email, u.phone, u.status, u.created_at, u.last_login_at,
           c.name as company_name, d.name as department_name
    FROM users u
    LEFT JOIN companies c ON u.company_id = c.id
    LEFT JOIN departments d ON u.department_id = d.id
    WHERE u.tenant_id = ?
  `).all(req.tenantId);
  res.json({ data: users });
});

router.post('/', requirePermission('user:manage', 'user', 'id'), async (req, res) => {
  const { username, email, password, companyId, departmentId, roleIds } = req.body;
  const id = uuidv4();
  const hashed = await hashPassword(password || '123456');
  db.prepare(`
    INSERT INTO users (id, tenant_id, company_id, department_id, username, email, password_hash, role_ids, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.tenantId, companyId || null, departmentId || null, username, email || null, hashed, JSON.stringify(roleIds || []), 'active');
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'user_create', resourceType: 'user', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, username, email } });
});

export default router;
