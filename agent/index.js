import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { exec } from 'child_process';
import util from 'util';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4001;
const AGENT_TOKEN = process.env.AGENT_TOKEN || 'dev-agent-token';
const VPNRPC_PATH = process.env.VPNRPC_PATH || '/usr/local/vpnserver/vpncmd';

app.use(cors());
app.use(express.json());

// Agent 鉴权中间件
function agentAuth(req, res, next) {
  const token = req.headers['x-agent-token'];
  if (token !== AGENT_TOKEN) {
    return res.status(401).json({ error: 'Invalid agent token' });
  }
  next();
}

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// 获取状态
app.get('/status', agentAuth, (req, res) => {
  res.json({
    server: process.env.SERVER_NAME || 'vpn-server-1',
    uptime: process.uptime(),
    timestamp: Date.now()
  });
});

// 级联切换
app.post('/rpc/cascade/toggle', agentAuth, async (req, res) => {
  const { hubName, cascadeName, action, countryCode } = req.body;
  if (!hubName || !cascadeName || !['enable', 'disable'].includes(action)) {
    return res.status(400).json({ error: 'Invalid parameters' });
  }

  // 演示模式：不调用真实 vpncmd，直接返回成功
  // 生产环境可替换为：
  // const command = `${VPNRPC_PATH} localhost /SERVER /HUB:${hubName} /CMD:Cascade${action === 'enable' ? 'Create' : 'Delete'} ${cascadeName}`;
  console.log(`[Agent] ${action} cascade ${cascadeName} (${countryCode}) on hub ${hubName}`);

  res.json({ success: true, action, hubName, cascadeName, countryCode });
});

// 获取 Hub 列表（模拟）
app.get('/rpc/hubs', agentAuth, (req, res) => {
  res.json({
    data: [
      { name: 'Hub-A', online: true },
      { name: 'Hub-B', online: false }
    ]
  });
});

app.listen(PORT, () => {
  console.log(`Agent running on http://localhost:${PORT}`);
});
