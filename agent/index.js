import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4001;
const AGENT_TOKEN = process.env.AGENT_TOKEN || 'dev-agent-token';
const SERVER_NAME = process.env.SERVER_NAME || 'vpn-server-1';

// Agent 运行模式：demo 或 real
const AGENT_MODE = process.env.AGENT_MODE || 'demo';
const VPNRPC_PATH = process.env.VPNRPC_PATH || '/usr/local/vpnserver/vpncmd';
const VPN_SERVER_HOST = process.env.VPN_SERVER_HOST || 'localhost';
const VPN_ADMIN_PASSWORD = process.env.VPN_ADMIN_PASSWORD || '';
const VPN_HUB_PASSWORD = process.env.VPN_HUB_PASSWORD || '';

app.use(cors());
app.use(express.json());

function agentAuth(req, res, next) {
  const token = req.headers['x-agent-token'];
  if (token !== AGENT_TOKEN) {
    return res.status(401).json({ error: 'Invalid agent token' });
  }
  next();
}

/**
 * 执行 SoftEther vpncmd 命令。
 * 如果指定了 hubName，则进入对应 Hub 上下文执行。
 */
async function execVpnCmd(hubName, cmd) {
  const hubArg = hubName ? `/ADMINHUB:${hubName}` : '';
  const passwordArg = VPN_ADMIN_PASSWORD ? `/PASSWORD:${VPN_ADMIN_PASSWORD}` : '';
  const hubPasswordArg = hubName && VPN_HUB_PASSWORD ? `/HUBPASSWORD:${VPN_HUB_PASSWORD}` : '';
  const fullCmd = `"${VPNRPC_PATH}" ${VPN_SERVER_HOST} /SERVER ${passwordArg} ${hubArg} ${hubPasswordArg} /CMD:${cmd}`;

  const { stdout, stderr } = await execAsync(fullCmd, { timeout: 30000 });
  if (stderr) {
    throw new Error(stderr);
  }
  return stdout;
}

/**
 * 切换级联连接状态。
 * demo 模式直接返回成功；real 模式调用 vpncmd CascadeOnline/CascadeOffline。
 */
async function toggleCascade({ hubName, cascadeName, action }) {
  if (AGENT_MODE === 'demo') {
    console.log(`[Agent/demo] ${action} cascade ${cascadeName} on hub ${hubName}`);
    return { success: true, mode: 'demo', hubName, cascadeName, action };
  }

  const command = action === 'enable' ? `CascadeOnline ${cascadeName}` : `CascadeOffline ${cascadeName}`;
  const stdout = await execVpnCmd(hubName, command);
  return { success: true, mode: 'real', hubName, cascadeName, action, stdout };
}

app.get('/health', (req, res) => res.json({ status: 'ok', mode: AGENT_MODE }));

app.get('/status', agentAuth, (req, res) => {
  res.json({
    server: SERVER_NAME,
    mode: AGENT_MODE,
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

  try {
    const result = await toggleCascade({ hubName, cascadeName, action });
    res.json({ ...result, countryCode });
  } catch (err) {
    console.error('[Agent] toggle cascade failed:', err.message);
    res.status(500).json({ error: 'Cascade toggle failed', detail: err.message });
  }
});

// 获取级联连接列表（real 模式调用 vpncmd，demo 模式返回模拟数据）
app.get('/rpc/cascade/list', agentAuth, async (req, res) => {
  const { hubName } = req.query;
  if (!hubName) {
    return res.status(400).json({ error: 'hubName is required' });
  }

  try {
    if (AGENT_MODE === 'demo') {
      return res.json({
        data: [
          { name: 'CN-Line', countryCode: 'CN', countryName: '中国', status: 'online' },
          { name: 'HK-Line', countryCode: 'HK', countryName: '香港', status: 'offline' },
          { name: 'SG-Line', countryCode: 'SG', countryName: '新加坡', status: 'offline' }
        ]
      });
    }

    const stdout = await execVpnCmd(hubName, 'CascadeList');
    // TODO: 根据实际 vpncmd 输出解析级联列表
    res.json({ data: [], raw: stdout });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list cascades', detail: err.message });
  }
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
  console.log(`Agent running on http://localhost:${PORT} [mode=${AGENT_MODE}]`);
});
