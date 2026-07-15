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

const AGENT_TOKEN = process.env.AGENT_TOKEN || 'dev-agent-token';

router.get('/', (req, res) => {
  const { hubId } = req.query;
  let query = `
    SELECT c.*, h.name as hub_name, h.id as hub_id, s.name as server_name, s.host as server_host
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
  const { hubId, name, countryCode, countryName, serverName } = req.body;
  const id = uuidv4();
  db.prepare(`
    INSERT INTO cascades (id, tenant_id, hub_id, name, country_code, country_name, server_name, enabled, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.tenantId, hubId, name, countryCode || null, countryName || null, serverName || '', 0, 'disabled');
  createAuditLog({ tenantId: req.tenantId, userId: req.user.id, action: 'cascade_create', resourceType: 'cascade', resourceId: id, requestIp: req.ip, userAgent: req.headers['user-agent'], status: 'success' });
  res.status(201).json({ data: { id, name } });
});

// 切换国家：同一 Hub 下只能有一个级联在线
router.post('/switch', async (req, res) => {
  const { cascadeId } = req.body;

  if (!hasPermission(req.user.id, 'cascade:switch', 'cascade', cascadeId)) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  const target = db.prepare(`
    SELECT c.*, h.name as hub_name, h.id as hub_id, s.agent_url, s.host
    FROM cascades c
    JOIN vpn_hubs h ON c.hub_id = h.id
    JOIN vpn_servers s ON h.server_id = s.id
    WHERE c.id = ? AND c.tenant_id = ?
  `).get(cascadeId, req.tenantId);

  if (!target) {
    return res.status(404).json({ error: 'Cascade not found' });
  }

  if (target.enabled) {
    return res.json({ success: true, data: { cascadeId, action: 'noop', message: 'Already active' } });
  }

  // 找出同一 Hub 下当前在线的级联
  const activeCascades = db.prepare(`
    SELECT c.*, h.name as hub_name FROM cascades c
    JOIN vpn_hubs h ON c.hub_id = h.id
    WHERE c.hub_id = ? AND c.tenant_id = ? AND c.enabled = 1 AND c.id != ?
  `).all(target.hub_id, req.tenantId, target.id);

  try {
    // 1. 先禁用当前在线的级联
    for (const active of activeCascades) {
      await axios.post(`${target.agent_url}/rpc/cascade/toggle`, {
        hubName: target.hub_name,
        cascadeName: active.name,
        action: 'disable',
        countryCode: active.country_code
      }, {
        timeout: 10000,
        headers: { 'X-Agent-Token': AGENT_TOKEN }
      });
      db.prepare('UPDATE cascades SET enabled = 0, online = 0, status = ?, updated_at = unixepoch() WHERE id = ?')
        .run('offline', active.id);
    }

    // 2. 启用目标级联
    await axios.post(`${target.agent_url}/rpc/cascade/toggle`, {
      hubName: target.hub_name,
      cascadeName: target.name,
      action: 'enable',
      countryCode: target.country_code
    }, {
      timeout: 10000,
      headers: { 'X-Agent-Token': AGENT_TOKEN }
    });

    db.prepare('UPDATE cascades SET enabled = 1, online = 1, status = ?, updated_at = unixepoch() WHERE id = ?')
      .run('online', cascadeId);

    createAuditLog({
      tenantId: req.tenantId,
      userId: req.user.id,
      action: 'cascade_switch',
      resourceType: 'cascade',
      resourceId: cascadeId,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'success',
      detail: {
        hubId: target.hub_id,
        hubName: target.hub_name,
        countryCode: target.country_code,
        countryName: target.country_name,
        deactivatedCascades: activeCascades.map(c => c.id)
      }
    });

    res.json({
      success: true,
      data: {
        cascadeId,
        countryCode: target.country_code,
        countryName: target.country_name,
        deactivatedCascades: activeCascades.map(c => c.id)
      }
    });
  } catch (err) {
    createAuditLog({
      tenantId: req.tenantId,
      userId: req.user.id,
      action: 'cascade_switch',
      resourceType: 'cascade',
      resourceId: cascadeId,
      requestIp: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'failure',
      detail: { hubId: target.hub_id, countryCode: target.country_code, error: err.message }
    });
    res.status(500).json({ error: 'Agent request failed', detail: err.message });
  }
});

export default router;
