import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';
import { hasPermission } from '../services/permission.js';
import { getAuditLogs } from '../services/audit.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  if (!hasPermission(req.user.id, 'audit:view', 'audit', '*')) {
    return res.status(403).json({ error: 'Permission denied' });
  }
  const { page, pageSize, action, userId } = req.query;
  const result = getAuditLogs(req.tenantId, {
    page: parseInt(page) || 1,
    pageSize: parseInt(pageSize) || 20,
    action,
    userId
  });
  res.json(result);
});

export default router;
