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
  const { serverId } = req.query;
  let query = 'SELECT h.*, s.name as server_name FROM vpn_hubs h JOIN vpn_servers s ON h.server_id = s.id WHERE h.tenant_id = ?';
  const params = [req.tenantId];
  if (serverId) {
    query += ' AND h.server_id = ?';
    params.push(serverId);
  }
  const hubs = db.prepare(query).all(...params);
  res.json({ data: hubs });
});

router.post('/', requirePermission('hub:manage', 'hub', 'id'), (req, res) => {
  const { serverId, name } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO vpn_hubs (id, tenant_id, server_id, name) VALUES (?, ?, ?, ?)')
    .run(id, req.tenantId, serverId, name);
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'hub_create', resourceType: 'hub', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name } });
});

export default router;
