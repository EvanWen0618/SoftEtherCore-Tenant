import express from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { tenantMiddleware } from '../middleware/tenant.js';

const router = express.Router();
router.use(authMiddleware, tenantMiddleware);

router.get('/', (req, res) => {
  const perms = db.prepare('SELECT * FROM permissions ORDER BY resource_type, code').all();
  res.json({ data: perms });
});

export default router;
