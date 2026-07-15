import { db } from '../db.js';

export function getUserPermissions(userId) {
  const user = db.prepare('SELECT role_ids FROM users WHERE id = ?').get(userId);
  if (!user) return [];

  const roleIds = JSON.parse(user.role_ids || '[]');
  const permissions = new Set();

  for (const roleId of roleIds) {
    const role = db.prepare('SELECT permissions FROM roles WHERE id = ?').get(roleId);
    if (role) {
      const perms = JSON.parse(role.permissions || '[]');
      perms.forEach(p => permissions.add(p));
    }
  }

  return Array.from(permissions);
}

export function getUserAclPermissions(userId, resourceType, resourceId) {
  const user = db.prepare('SELECT role_ids FROM users WHERE id = ?').get(userId);
  const roleIds = user ? JSON.parse(user.role_ids || '[]') : [];

  const params = [userId, userId];
  let roleFilter = '';
  if (roleIds.length > 0) {
    const placeholders = roleIds.map(() => '?').join(',');
    roleFilter = `OR (a.subject_type = 'role' AND a.subject_id IN (${placeholders}))`;
    params.push(...roleIds);
  }

  const acls = db.prepare(`
    SELECT permissions, resource_type, resource_id FROM resource_acls
    WHERE subject_type = 'user' AND subject_id = ?
    UNION ALL
    SELECT a.permissions, a.resource_type, a.resource_id FROM resource_acls a
    JOIN user_group_members ugm ON a.subject_id = ugm.group_id
    WHERE a.subject_type = 'user_group' AND ugm.user_id = ?
    ${roleFilter}
  `).all(...params);

  const perms = new Set();
  for (const acl of acls) {
    const resType = acl.resource_type;
    const resId = acl.resource_id;
    const aclPerms = JSON.parse(acl.permissions || '[]');

    if ((resType === resourceType && (resId === resourceId || resId === '*')) ||
        (resType === '*' && (resId === '*' || resId === resourceId))) {
      aclPerms.forEach(p => perms.add(p));
    }
  }

  return Array.from(perms);
}

export function hasPermission(userId, permission, resourceType = 'all', resourceId = '*') {
  const rolePerms = getUserPermissions(userId);
  if (rolePerms.includes('*:*') || rolePerms.includes(permission)) {
    return true;
  }

  const aclPerms = getUserAclPermissions(userId, resourceType, resourceId);
  if (aclPerms.includes('*:*') || aclPerms.includes(permission)) {
    return true;
  }

  return false;
}

export function requirePermission(permission, resourceType = 'all', resourceIdField = null) {
  return (req, res, next) => {
    const resourceId = resourceIdField ? req.params[resourceIdField] : (req.params.id || '*');
    if (hasPermission(req.user.id, permission, resourceType, resourceId)) {
      return next();
    }
    return res.status(403).json({ error: 'Permission denied' });
  };
}
