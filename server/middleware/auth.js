import jwt from 'jsonwebtoken';
import { db } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'softops-tenant-secret-change-in-production';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '8h';

export function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.slice(7);
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  // 重新查询用户确保状态有效
  const user = db.prepare('SELECT id, tenant_id, company_id, department_id, username, role_ids, status FROM users WHERE id = ?').get(decoded.userId);
  if (!user || user.status !== 'active') {
    return res.status(401).json({ error: 'User disabled' });
  }

  req.user = {
    id: user.id,
    tenantId: user.tenant_id,
    companyId: user.company_id,
    departmentId: user.department_id,
    username: user.username,
    roleIds: JSON.parse(user.role_ids || '[]')
  };

  next();
}

export function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const decoded = verifyToken(token);
    if (decoded) {
      const user = db.prepare('SELECT id, tenant_id, company_id, department_id, username, role_ids, status FROM users WHERE id = ?').get(decoded.userId);
      if (user && user.status === 'active') {
        req.user = {
          id: user.id,
          tenantId: user.tenant_id,
          companyId: user.company_id,
          departmentId: user.department_id,
          username: user.username,
          roleIds: JSON.parse(user.role_ids || '[]')
        };
      }
    }
  }
  next();
}
