# SoftEtherCore Tenant

SoftEther VPN 多租户集中运维平台（SaaS 版）。

## 定位

面向创维、海尔等多客户场景，提供：

- 多租户数据隔离
- 公司 / 部门 / 成员组织架构
- 跨服务端、跨 Hub 的细粒度权限控制
- 集中级联切换与状态监控
- 全操作审计

## 技术栈

- 前端：React + Vite + Tailwind CSS
- 后端：Express + better-sqlite3
- 认证：JWT
- 被控端：Node.js Agent（调用本地 SoftEther RPC）

## 快速开始

```bash
# 安装依赖并初始化数据库
npm install
npm run setup

# 同时启动前后端
npm run dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:3001

## 产品形态

本项目是集中版（Enterprise / SaaS），在单服务器 Web 控制台基础上扩展：

- 控制机：统一认证、租户路由、任务编排、状态聚合
- Agent：部署在每个 SoftEther VPN 服务器上，本地执行 RPC 并上报状态

## 目录结构

```
softops-tenant/
├── client/     # React 前端
├── server/     # Express 后端
├── agent/      # 被控机 Agent
└── README.md
```
