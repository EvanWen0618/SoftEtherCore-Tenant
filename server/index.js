import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { authMiddleware, optionalAuthMiddleware } from './middleware/auth.js';
import { tenantMiddleware } from './middleware/tenant.js';
import { initDatabase } from './db.js';

import authRoutes from './routes/auth.js';
import tenantRoutes from './routes/tenants.js';
import companyRoutes from './routes/companies.js';
import departmentRoutes from './routes/departments.js';
import userRoutes from './routes/users.js';
import roleRoutes from './routes/roles.js';
import permissionRoutes from './routes/permissions.js';
import aclRoutes from './routes/acls.js';
import serverRoutes from './routes/servers.js';
import hubRoutes from './routes/hubs.js';
import cascadeRoutes from './routes/cascades.js';
import auditRoutes from './routes/audit.js';

dotenv.config();
initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// 公开路由
app.use('/api/auth', authRoutes);

// 受保护路由
app.use(authMiddleware, tenantMiddleware);
app.use('/api/tenants', tenantRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/acls', aclRoutes);
app.use('/api/servers', serverRoutes);
app.use('/api/hubs', hubRoutes);
app.use('/api/cascades', cascadeRoutes);
app.use('/api/audit', auditRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
