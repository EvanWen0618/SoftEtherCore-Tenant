import { db } from '../db.js';

export function tenantMiddleware(req, res, next) {
  if (!req.user) {
    return next();
  }

  const tenantId = req.headers['x-tenant-id'] || req.user.tenantId;
  if (!tenantId) {
    return res.status(400).json({ error: 'Tenant id required' });
  }

  // 校验租户存在且有效
  const tenant = db.prepare('SELECT id, status FROM tenants WHERE id = ?').get(tenantId);
  if (!tenant || tenant.status !== 'active') {
    return res.status(403).json({ error: 'Invalid or inactive tenant' });
  }

  // 普通用户只能访问自己租户
  if (req.user.tenantId !== tenantId) {
    return res.status(403).json({ error: 'Cross-tenant access denied' });
  }

  req.tenantId = tenantId;
  next();
}

export function tenantContext(req) {
  return req.tenantId || req.user?.tenantId;
}
