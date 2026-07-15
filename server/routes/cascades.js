import express from 'express';
import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { requirePermission, hasPermission } from '../services/permission.js';
import { createAuditLog } from '../services/audit.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  const { hubId } = req.query;
  let query = `
    SELECT c.*, h.name as hub_name, s.name as server_name, s.host as server_host
    FROM cascades c
    JOIN vpn_hubs h ON c.hub_id = h.id
    JOIN vpn_servers s ON h.server_id = s.id
    WHERE c.tenant_id = ?
  `;
  const params = [req.tenantId];
  if (hubId) {
    query += ' AND c.hub_id = ?';
    params.push(hubId);
  }
  const cascades = db.prepare(query).all(...params);
  res.json({ data: cascades.map(c => ({ ...c, enabled: !!c.enabled, online: !!c.online })) });
});

router.post('/', requirePermission('cascade:manage', 'cascade', 'id'), (req, res) => {
  const { hubId, name, serverName } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO cascades (id, tenant_id, hub_id, name, server_name, enabled, status) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(id, req.tenantId, hubId, name, serverName || '', 0, 'disabled');
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'cascade_create', resourceType: 'cascade', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name } });
});

router.post('/toggle', async (req, res) => {
  const { serverId, hubId, cascadeId, action } = req.body;

  if (!hasPermission(req.user.id, 'cascade:switch', 'cascade', cascadeId)) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  const cascade = db.prepare(`
    SELECT c.*, h.name as hub_name, s.agent_url, s.host
    FROM cascades c
    JOIN vpn_hubs h ON c.hub_id = h.id
    JOIN vpn_servers s ON h.server_id = s.id
    WHERE c.id = ? AND c.tenant_id = ?
  `).get(cascadeId, req.tenantId);

  if (!cascade) {
    return res.status(404).json({ error: 'Cascade not found' });
  }

  try {
    const AGENT_TOKEN = process.env.AGENT_TOKEN || 'dev-agent-token';
    await axios.post(`${cascade.agent_url}/rpc/cascade/toggle`, {
      hubName: cascade.hub_name,
      cascadeName: cascade.name,
      action: action // 'enable' | 'disable'
    }, {
      timeout: 10000,
      headers: { 'X-Agent-Token': AGENT_TOKEN }
    });

    const enabled = action === 'enable' ? 1 : 0;
    db.prepare('UPDATE cascades SET enabled = ?, status = ?, updated_at = unixepoch() WHERE id = ?')
      .run(enabled, action === 'enable' ? 'enabled' : 'disabled', cascadeId);

    createAuditLog({
      tenantId: req.tenantId,
      userId: req.user.id,
      action: `cascade_${action}`,
      resourceType: 'cascade',
      resourceId: cascadeId,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'success',
      detail: { serverId, hubId, cascadeName: cascade.name }
    });

    res.json({ success: true, data: { cascadeId, action, status: 'success' } });
  } catch (err) {
    createAuditLog({
      tenantId: req.tenantId,
      userId: req.user.id,
      action: `cascade_${action}`,
      resourceType: 'cascade',
      resourceId: cascadeId,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'failure',
      detail: { serverId, hubId, cascadeName: cascade.name, error: err.message }
    });
    res.status(500).json({ error: 'Agent request failed', detail: err.message });
  }
});

export default router;
