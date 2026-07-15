# SoftEtherCore Tenant

SoftEther VPN 多租户集中运维平台（SaaS 版）。

## 定位

面向创维、海尔等多客户场景，提供：

- 多租户数据隔离
- 公司 / 部门 / 成员组织架构
- 跨服务端、跨 Hub 的细粒度权限控制（RBAC + 资源级 ACL）
- 集中级联切换与状态监控
- 全操作审计

## 产品形态

本项目是**集中版（Enterprise / SaaS）**，在单服务器 Web 控制台基础上扩展：

- 控制机：统一认证、租户路由、任务编排、状态聚合
- Agent：部署在每个 SoftEther VPN 服务器上，本地执行 RPC 并上报状态

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React + Vite + Tailwind CSS + React Router + Lucide React |
| 后端 | Express + better-sqlite3 + JWT |
| 被控端 | Node.js Agent（调用本地 SoftEther RPC） |

## 快速开始

```bash
# 1. 克隆项目
git clone https://github.com/EvanWen0618/SoftEtherCore-Tenant.git
cd SoftEtherCore-Tenant

# 2. 安装依赖
npm install
cd server && npm install && cd ..
cd client && npm install && cd ..
cd agent && npm install && cd ..

# 3. 初始化数据库
cd server && npm run setup && cd ..

# 4. 同时启动前后端
cd server && node index.js &
cd agent && node index.js &
cd client && npm run dev
```

- 前端：http://localhost:5173
- 后端 API：http://localhost:3001
- Agent：http://localhost:4001

## 默认账号

| 租户 | 用户名 | 密码 |
|------|--------|------|
| 创维 | admin | 123456 |
| 海尔 | admin | 123456 |

登录时会默认进入第一个匹配的用户（创维 admin）。

## 核心功能

### 多租户

- 每个租户数据通过 `tenant_id` 行级隔离
- 租户管理员只能管理本租户下的组织和资源

### 组织架构

```
租户（Tenant）
  └── 公司（Company）
        └── 部门（Department）
              └── 成员（User / Member）
```

### 权限模型

- **RBAC 角色权限**：角色包含一组操作权限，如 `cascade:switch`、`hub:view`
- **资源级 ACL**：把用户 / 用户组 / 角色绑定到具体资源（Server / Hub / Cascade）
- 关键场景：一个成员可被授权多个服务端的多个 Hub 的级联切换权限

### 级联切换

在 Cascades 页面可以：

- 查看所有被授权 Hub 的级联状态
- 一键启用 / 停用级联
- 后端通过 Agent 远程调用 SoftEther RPC 执行实际切换

当前 Agent 支持两种运行模式：

- `AGENT_MODE=demo`：模拟执行，不调用真实 vpncmd，适合开发测试。
- `AGENT_MODE=real`：调用本地 SoftEther `vpncmd` 执行 `CascadeOnline` / `CascadeOffline`。

切换为真实模式前，请配置环境变量：

```bash
AGENT_MODE=real
VPNRPC_PATH=/usr/local/vpnserver/vpncmd
VPN_SERVER_HOST=localhost
VPN_ADMIN_PASSWORD=your-admin-password
VPN_HUB_PASSWORD=your-hub-password       # 如 Hub 单独设置了管理员密码
```

## 后续规划

- [x] 接入真实 SoftEther `vpncmd` / `vpnrpc`（已完成基础适配层）
- [x] 状态自动轮询与告警（前端已支持自动刷新）
- [x] 组织架构管理页面（已完成）
- [x] 角色与权限管理页面（已完成）
- [x] 审计日志筛选与导出（已完成）
- [ ] 批量级联切换任务中心
- [ ] 状态自动告警（钉钉 / 邮件 / Webhook）
- [ ] PostgreSQL 支持

```
softops-tenant/
├── client/          # React 前端
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   └── services/
│   │   └── styles/
├── server/          # Express 后端
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── scripts/
├── agent/           # 被控机 Agent
├── models/          # SQLite schema
└── README.md
```

## 环境变量

### 后端

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | 3001 | 后端端口 |
| `JWT_SECRET` | softops-tenant-secret-change-in-production | JWT 密钥，生产环境必须修改 |
| `DATABASE_PATH` | ../data/app.db | 数据库路径 |
| `AGENT_TOKEN` | dev-agent-token | 与 Agent 通信的 Token |

### Agent

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `PORT` | 4001 | Agent 端口 |
| `AGENT_TOKEN` | dev-agent-token | 鉴权 Token，需与后端一致 |
| `AGENT_MODE` | demo | `demo` 或 `real`，是否调用真实 vpncmd |
| `VPNRPC_PATH` | /usr/local/vpnserver/vpncmd | vpncmd 可执行文件路径 |
| `VPN_SERVER_HOST` | localhost | SoftEther Server 地址 |
| `VPN_ADMIN_PASSWORD` | （空） | Server 管理员密码 |
| `VPN_HUB_PASSWORD` | （空） | Hub 管理员密码（可选） |

## 部署建议

1. **控制机**：部署在可访问所有 VPN 服务端的网络位置，使用 HTTPS。
2. **Agent**：每台 SoftEther VPN 服务器部署一个 Agent，使用 mTLS 或固定 Token + IP 白名单。
3. **数据库**：当前使用 SQLite，适合中小规模；大规模可迁移至 PostgreSQL/MySQL。
4. **生产安全**：
   - 修改 `JWT_SECRET` 和 `AGENT_TOKEN`
   - 使用 HTTPS
   - 服务端管理密码加密存储
   - 定期备份 SQLite 数据库

## License

MIT
