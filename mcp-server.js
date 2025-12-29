import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 8080;
const CHROME_DEVTOOLS_URL = 'http://localhost:9222';

app.use(cors());
app.use(express.json());

// ============================================
// Chrome DevTools MCP Proxy Endpoints
// These bypass CORS by making server-to-server requests
// ============================================

// Get Chrome DevTools info
app.get('/cdp/version', async (req, res) => {
  try {
    const response = await fetch(`${CHROME_DEVTOOLS_URL}/json/version`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Chrome DevTools not available', details: error.message });
  }
});

// List all pages/targets
app.get('/cdp/list', async (req, res) => {
  try {
    const response = await fetch(`${CHROME_DEVTOOLS_URL}/json/list`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list pages', details: error.message });
  }
});

// Create new page
app.post('/cdp/new', async (req, res) => {
  try {
    const { url } = req.body;
    const targetUrl = url ? `${CHROME_DEVTOOLS_URL}/json/new?${encodeURIComponent(url)}` : `${CHROME_DEVTOOLS_URL}/json/new`;
    const response = await fetch(targetUrl, { method: 'PUT' });
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create new page', details: error.message });
  }
});

// Activate/focus a page
app.post('/cdp/activate/:targetId', async (req, res) => {
  try {
    const { targetId } = req.params;
    const response = await fetch(`${CHROME_DEVTOOLS_URL}/json/activate/${targetId}`, { method: 'POST' });
    res.json({ success: true, targetId });
  } catch (error) {
    res.status(500).json({ error: 'Failed to activate page', details: error.message });
  }
});

// Close a page
app.post('/cdp/close/:targetId', async (req, res) => {
  try {
    const { targetId } = req.params;
    const response = await fetch(`${CHROME_DEVTOOLS_URL}/json/close/${targetId}`, { method: 'POST' });
    res.json({ success: true, targetId });
  } catch (error) {
    res.status(500).json({ error: 'Failed to close page', details: error.message });
  }
});

// Generic CDP command proxy - for WebSocket commands
// This requires a more complex setup with WebSocket relay
app.post('/cdp/command', async (req, res) => {
  const { targetId, method, params } = req.body;
  
  console.log(`[CDP Command] ${method}`, params);
  
  // For now, return info about what would be executed
  // Full CDP command execution requires WebSocket connection
  res.json({
    success: true,
    note: 'CDP commands require WebSocket connection to target',
    targetId,
    method,
    params,
    wsUrl: `ws://localhost:9222/devtools/page/${targetId}`
  });
});

// ============================================
// MCP Ritual Endpoints
// ============================================

app.post('/', async (req, res) => {
  const { method, params } = req.body;
  
  console.log(`[MCP] Received: ${method}`, params);
  
  // Simulate MCP ritual execution
  const response = {
    success: true,
    method,
    data: {
      message: `Executed ${method} successfully`,
      timestamp: new Date().toISOString(),
      params
    }
  };
  
  res.json(response);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'online', 
    service: 'mcp-relay',
    cdpProxy: CHROME_DEVTOOLS_URL,
    endpoints: [
      'GET /cdp/version - Chrome version info',
      'GET /cdp/list - List all pages',
      'POST /cdp/new - Create new page',
      'POST /cdp/activate/:targetId - Focus page',
      'POST /cdp/close/:targetId - Close page',
      'POST /cdp/command - Execute CDP command'
    ]
  });
});

app.listen(PORT, () => {
  console.log(`[MCP Relay] Server running on http://localhost:${PORT}`);
  console.log(`[MCP Relay] Chrome DevTools proxy: ${CHROME_DEVTOOLS_URL}`);
  console.log(`[MCP Relay] Endpoints:`);
  console.log(`  GET  /health - Service status`);
  console.log(`  GET  /cdp/version - Chrome version`);
  console.log(`  GET  /cdp/list - List pages`);
  console.log(`  POST /cdp/new - New page`);
  console.log(`  POST /cdp/command - CDP command`);
});
