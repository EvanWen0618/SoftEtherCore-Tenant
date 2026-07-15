import { db } from '../db.js';
import { v4 as uuidv4 } from 'uuid';

export function createAuditLog({ tenantId, userId, action, resourceType, resourceId, requestIp, userAgent, status, detail }) {
  const id = uuidv4();
  db.prepare(`
    INSERT INTO audit_logs (id, tenant_id, user_id, action, resource_type, resource_id, request_ip, user_agent, status, detail, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, unixepoch())
  `).run(id, tenantId, userId || null, action, resourceType || null, resourceId || null, requestIp || null, userAgent || null, status, detail ? JSON.stringify(detail) : null);
}

export function getAuditLogs(tenantId, { page = 1, pageSize = 20, userId, action }) {
  const offset = (page - 1) * pageSize;
  let where = 'WHERE tenant_id = ?';
  const params = [tenantId];

  if (userId) {
    where += ' AND user_id = ?';
    params.push(userId);
  }
  if (action) {
    where += ' AND action = ?';
    params.push(action);
  }

  const total = db.prepare(`SELECT COUNT(*) as count FROM audit_logs ${where}`).get(...params).count;
  const rows = db.prepare(`
    SELECT * FROM audit_logs ${where}
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, pageSize, offset);

  return {
    total,
    page,
    pageSize,
    data: rows.map(row => ({
      ...row,
      detail: row.detail ? JSON.parse(row.detail) : null
    }))
  };
}
