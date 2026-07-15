import bcrypt from 'bcryptjs';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = process.env.DATABASE_PATH || path.join(DB_DIR, 'app.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase() {
  const schemaPath = path.join(__dirname, '..', 'models', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);
}

export function seedDatabase() {
  // 创建默认租户：创维、海尔
  const tenantStmt = db.prepare(`
    INSERT OR IGNORE INTO tenants (id, name, code, status) VALUES (?, ?, ?, ?)
  `);
  tenantStmt.run('tenant_skyworth', '创维', 'skyworth', 'active');
  tenantStmt.run('tenant_haier', '海尔', 'haier', 'active');

  // 创建默认系统角色
  const roleStmt = db.prepare(`
    INSERT OR IGNORE INTO roles (id, tenant_id, name, permissions, is_system) VALUES (?, ?, ?, ?, ?)
  `);
  const adminPerms = JSON.stringify(['*:*']);
  const operatorPerms = JSON.stringify([
    'server:view', 'hub:view', 'cascade:switch', 'cascade:view', 'audit:view'
  ]);
  const viewerPerms = JSON.stringify(['server:view', 'hub:view', 'cascade:view']);

  roleStmt.run('role_admin_skyworth', 'tenant_skyworth', '租户管理员', adminPerms, 1);
  roleStmt.run('role_op_skyworth', 'tenant_skyworth', '运维工程师', operatorPerms, 1);
  roleStmt.run('role_viewer_skyworth', 'tenant_skyworth', '只读用户', viewerPerms, 1);
  roleStmt.run('role_admin_haier', 'tenant_haier', '租户管理员', adminPerms, 1);
  roleStmt.run('role_op_haier', 'tenant_haier', '运维工程师', operatorPerms, 1);
  roleStmt.run('role_viewer_haier', 'tenant_haier', '只读用户', viewerPerms, 1);

  // 创建默认权限定义
  const permStmt = db.prepare(`
    INSERT OR IGNORE INTO permissions (code, name, resource_type, description) VALUES (?, ?, ?, ?)
  `);
  const perms = [
    ['*:*', '全部权限', 'all', '所有资源的所有操作'],
    ['tenant:manage', '租户管理', 'tenant', '管理租户配置'],
    ['company:manage', '公司管理', 'company', '管理公司'],
    ['department:manage', '部门管理', 'department', '管理部门'],
    ['user:manage', '用户管理', 'user', '管理用户'],
    ['role:manage', '角色管理', 'role', '管理角色'],
    ['server:view', '查看服务端', 'server', '查看 VPN 服务端'],
    ['server:manage', '管理服务端', 'server', '增删改服务端'],
    ['hub:view', '查看 Hub', 'hub', '查看 Hub'],
    ['hub:manage', '管理 Hub', 'hub', '增删改 Hub'],
    ['cascade:view', '查看级联', 'cascade', '查看级联状态'],
    ['cascade:switch', '切换级联', 'cascade', '启用/禁用级联'],
    ['cascade:manage', '管理级联', 'cascade', '增删改级联配置'],
    ['audit:view', '查看审计', 'audit', '查看审计日志']
  ];
  for (const p of perms) permStmt.run(...p);

  // 创建默认用户：admin / 123456
  const hashed = bcrypt.hashSync('123456', 10);
  const userStmt = db.prepare(`
    INSERT OR IGNORE INTO users (id, tenant_id, company_id, department_id, username, email, password_hash, role_ids, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  userStmt.run('user_admin_skyworth', 'tenant_skyworth', null, null, 'admin', 'admin@skyworth.com', hashed, JSON.stringify(['role_admin_skyworth']), 'active');
  userStmt.run('user_admin_haier', 'tenant_haier', null, null, 'admin', 'admin@haier.com', hashed, JSON.stringify(['role_admin_haier']), 'active');

  // 创建默认示例服务端、Hub、级联
  const serverStmt = db.prepare(`
    INSERT OR IGNORE INTO vpn_servers (id, tenant_id, name, host, port, agent_url, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const hubStmt = db.prepare(`
    INSERT OR IGNORE INTO vpn_hubs (id, tenant_id, server_id, name, online, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const cascadeStmt = db.prepare(`
    INSERT OR IGNORE INTO cascades (id, tenant_id, hub_id, name, server_name, enabled, online, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  serverStmt.run('srv_skyworth_1', 'tenant_skyworth', '创维深圳 VPN', '10.0.1.10', 443, 'http://localhost:4001', 'unknown');
  serverStmt.run('srv_skyworth_2', 'tenant_skyworth', '创维北京 VPN', '10.0.2.10', 443, 'http://localhost:4001', 'unknown');
  hubStmt.run('hub_skyworth_sz', 'tenant_skyworth', 'srv_skyworth_1', 'Skyworth-SZ', 1, 'online');
  hubStmt.run('hub_skyworth_bj', 'tenant_skyworth', 'srv_skyworth_2', 'Skyworth-BJ', 1, 'online');
  cascadeStmt.run('cascade_skyworth_sz_main', 'tenant_skyworth', 'hub_skyworth_sz', 'Main-Cascade', '总部级联', 1, 1, 'online');
  cascadeStmt.run('cascade_skyworth_bj_backup', 'tenant_skyworth', 'hub_skyworth_bj', 'Backup-Cascade', '灾备级联', 0, 0, 'disabled');

  serverStmt.run('srv_haier_1', 'tenant_haier', '海尔青岛 VPN', '10.1.1.10', 443, 'http://localhost:4001', 'unknown');
  hubStmt.run('hub_haier_qd', 'tenant_haier', 'srv_haier_1', 'Haier-QD', 1, 'online');
  cascadeStmt.run('cascade_haier_qd', 'tenant_haier', 'hub_haier_qd', 'QD-Cascade', '青岛级联', 1, 1, 'online');

  // 示例：给创维租户默认运维角色授权级联切换权限
  const aclStmt = db.prepare(`
    INSERT OR IGNORE INTO resource_acls (id, tenant_id, subject_type, subject_id, resource_type, resource_id, permissions, granted_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  aclStmt.run('acl_skyworth_op', 'tenant_skyworth', 'role', 'role_op_skyworth', 'cascade', '*', JSON.stringify(['cascade:switch', 'cascade:view']), null);
  aclStmt.run('acl_haier_op', 'tenant_haier', 'role', 'role_op_haier', 'cascade', '*', JSON.stringify(['cascade:switch', 'cascade:view']), null);

  console.log('Database seeded.');
}

export default db;
