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
  const servers = db.prepare('SELECT * FROM vpn_servers WHERE tenant_id = ?').all(req.tenantId);
  res.json({ data: servers });
});

router.post('/', requirePermission('server:manage', 'server', 'id'), (req, res) => {
  const { name, host, port, agentUrl, companyId } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO vpn_servers (id, tenant_id, company_id, name, host, port, agent_url, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.tenantId, companyId || null, name, host, port || 443, agentUrl, 'unknown');
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'server_create', resourceType: 'server', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name, host } });
});

export default router;
