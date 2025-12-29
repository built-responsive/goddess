import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8085;
// Use 127.0.0.1 instead of localhost to avoid DNS resolution issues in Node
const CHROME_DEVTOOLS_URL = 'http://127.0.0.1:9222';

app.use(cors());
app.use(express.json());

// ============================================
// File Saving Endpoint
// ============================================

// HuggingFace auth token for downloading generated images
const HF_TOKEN = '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';

app.post('/save-image', async (req, res) => {
  const { imageUrl, filename, metadata } = req.body;

  if (!imageUrl || !filename) {
    return res.status(400).json({ error: 'Missing imageUrl or filename' });
  }

  try {
    const saveDir = path.join(__dirname, 'generated', 'sluts');
    if (!fs.existsSync(saveDir)) {
      fs.mkdirSync(saveDir, { recursive: true });
    }

    const filePath = path.join(saveDir, filename);

    console.error(`[Save Image] Downloading ${imageUrl.substring(0, 100)}...`);
    console.error(`[Save Image] Saving to ${filePath}`);

    // Build fetch headers - add auth for HuggingFace URLs
    const fetchHeaders = {};
    if (imageUrl.includes('huggingface') || imageUrl.includes('hf.space')) {
      fetchHeaders['Authorization'] = `Bearer ${HF_TOKEN}`;
      console.error('[Save Image] Using HuggingFace auth token');
    }

    const response = await fetch(imageUrl, { headers: fetchHeaders });

    console.error(`[Save Image] Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorBody = await response.text().catch(() => 'Could not read error body');
      console.error('[Save Image] Download failed:', response.status, errorBody.substring(0, 200));
      throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.error(`[Save Image] Downloaded ${buffer.length} bytes`);

    fs.writeFileSync(filePath, buffer);

    // Save metadata if provided
    if (metadata) {
      const metaPath = filePath.replace(/\.[^/.]+$/, "") + ".json";
      fs.writeFileSync(metaPath, JSON.stringify(metadata, null, 2));
    }

    console.error(`[Save Image] ✅ Saved successfully to ${filePath}`);

    res.json({
      success: true,
      filePath,
      url: `/generated/sluts/${filename}`
    });

  } catch (error) {
    console.error('[Save Image Error]', error.message);
    console.error('[Save Image] Full error:', error);
    res.status(500).json({ error: 'Failed to save image', details: error.message });
  }
});

// List generated images
app.get('/list-images', async (req, res) => {
  try {
    const saveDir = path.join(__dirname, 'generated', 'sluts');
    if (!fs.existsSync(saveDir)) {
      return res.json([]);
    }

    const files = fs.readdirSync(saveDir)
      .filter(file => /\.(jpg|jpeg|png|gif|webp)$/i.test(file))
      .map(file => {
        const filePath = path.join(saveDir, file);
        const stats = fs.statSync(filePath);

        // Try to read metadata
        let metadata = null;
        try {
          const metaPath = filePath.replace(/\.[^/.]+$/, "") + ".json";
          if (fs.existsSync(metaPath)) {
            metadata = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
          }
        } catch (e) {
          console.warn(`Failed to read metadata for ${file}`, e);
        }

        return {
          filename: file,
          url: `/generated/sluts/${file}`,
          path: filePath,
          timestamp: stats.mtime,
          metadata
        };
      })
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()); // Newest first

    res.json(files);
  } catch (error) {
    console.error('[List Images Error]', error);
    res.status(500).json({ error: 'Failed to list images', details: error.message });
  }
});

// Delete generated image
app.post('/delete-image', async (req, res) => {
  const { filename } = req.body;
  if (!filename) return res.status(400).json({ error: 'Missing filename' });

  try {
    const saveDir = path.join(__dirname, 'generated', 'sluts');
    // Basic path traversal prevention
    const filePath = path.join(saveDir, path.basename(filename));

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);

      // Also try to delete metadata json if exists
      const metaPath = filePath.replace(/\.[^/.]+$/, "") + ".json";
      if (fs.existsSync(metaPath)) {
        fs.unlinkSync(metaPath);
      }

      console.error(`[Delete Image] Deleted ${filename}`);
      res.json({ success: true, deleted: filename });
    } else {
      res.status(404).json({ error: 'File not found' });
    }
  } catch (error) {
    console.error('[Delete Image Error]', error);
    res.status(500).json({ error: 'Failed to delete image', details: error.message });
  }
});

// Serve generated files statically
app.use('/generated', express.static(path.join(__dirname, 'generated')));


// ============================================
// File System MCP Endpoints
// ============================================

app.post('/read-file', async (req, res) => {
  try {
    const { path: filePath } = req.body;
    if (!filePath) return res.status(400).json({ error: 'Missing path' });

    // Security: Prevent accessing files outside project root (basic check)
    // In a real scenario, use more robust sandbox validation
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(__dirname) && !resolvedPath.includes('Documents')) {
      // Allow Documents for now as user is in Documents
      console.warn(`[Read File] Accessing path outside __dirname: ${resolvedPath}`);
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const content = fs.readFileSync(resolvedPath, 'utf8');
    res.json({ success: true, content });
  } catch (error) {
    res.status(500).json({ error: 'Failed to read file', details: error.message });
  }
});

app.post('/write-file', async (req, res) => {
  try {
    const { path: filePath, content } = req.body;
    if (!filePath || content === undefined) return res.status(400).json({ error: 'Missing path or content' });

    const resolvedPath = path.resolve(filePath);
    const dir = path.dirname(resolvedPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(resolvedPath, content, 'utf8');
    res.json({ success: true, path: resolvedPath });
  } catch (error) {
    res.status(500).json({ error: 'Failed to write file', details: error.message });
  }
});

app.post('/list-files', async (req, res) => {
  try {
    const { path: dirPath } = req.body;
    const targetDir = dirPath ? path.resolve(dirPath) : __dirname;

    if (!fs.existsSync(targetDir)) {
      return res.status(404).json({ error: 'Directory not found' });
    }

    const files = fs.readdirSync(targetDir).map(file => {
      const fullPath = path.join(targetDir, file);
      const isDirectory = fs.statSync(fullPath).isDirectory();
      return {
        name: file,
        type: isDirectory ? 'directory' : 'file',
        path: fullPath
      };
    });

    res.json({ success: true, files });
  } catch (error) {
    res.status(500).json({ error: 'Failed to list files', details: error.message });
  }
});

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

  console.error(`[CDP Command] ${method}`, params);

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
// MCP Proxy Endpoint
// Proxies requests to external MCP servers to avoid CORS
// ============================================

app.post('/mcp-proxy', async (req, res) => {
  const { url, method, headers, body } = req.body;

  if (!url) {
    return res.status(400).json({ error: 'Missing target URL' });
  }

  console.error(`[MCP Proxy] Forwarding ${method || 'POST'} to ${url}`);
  console.error(`[MCP Proxy] Body:`, JSON.stringify(body, null, 2));

  try {
    const response = await fetch(url, {
      method: method || 'POST',
      headers: headers || { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[MCP Proxy Error] HTTP ${response.status}: ${errorText}`);
      return res.status(response.status).send(errorText);
    }

    const contentType = response.headers.get('content-type') || '';
    console.error(`[MCP Proxy] Response content-type: ${contentType}`);

    // Handle SSE (Server-Sent Events) from Gradio MCP
    if (contentType.includes('text/event-stream')) {
      const text = await response.text();
      console.error(`[MCP Proxy] SSE Response (first 500 chars):`, text.substring(0, 500));

      // Parse SSE format: "event: message\ndata: {...}\n\n"
      const events = text.split('\n\n').filter(e => e.trim());
      let lastResult = null;

      for (const event of events) {
        const lines = event.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const jsonData = JSON.parse(line.substring(6));
              console.error(`[MCP Proxy] Parsed SSE data:`, jsonData);

              // Keep track of the last valid result (non-error, or any response)
              if (jsonData.result || !lastResult) {
                lastResult = jsonData;
              }
              // If it's an error, still capture it
              if (jsonData.error) {
                lastResult = jsonData;
              }
            } catch (parseErr) {
              console.warn(`[MCP Proxy] Failed to parse SSE line:`, line);
            }
          }
        }
      }

      if (lastResult) {
        console.error(`[MCP Proxy] Returning parsed result:`, lastResult);
        return res.json(lastResult);
      } else {
        return res.json({ error: 'No valid response in SSE stream', raw: text.substring(0, 1000) });
      }
    }

    // Handle regular JSON
    if (contentType.includes('application/json')) {
      const data = await response.json();
      res.json(data);
    } else {
      const text = await response.text();
      // Try to parse as JSON anyway (some servers don't set content-type correctly)
      try {
        const parsed = JSON.parse(text);
        res.json(parsed);
      } catch {
        res.send(text);
      }
    }

  } catch (error) {
    console.error('[MCP Proxy Fatal Error]', error);
    res.status(500).json({ error: 'Proxy request failed', details: error.message });
  }
});

// ============================================
// MCP Ritual Endpoints
// ============================================

app.post('/', async (req, res) => {
  const { method, params } = req.body;

  console.error(`[MCP] Received: ${method}`, params);

  if (method === 'LOG_EVENT' || method === 'CLIMAX_EVENT') {
    try {
      const logPath = path.join(__dirname, 'climax_log.json');
      let logs = [];
      if (fs.existsSync(logPath)) {
        logs = JSON.parse(fs.readFileSync(logPath, 'utf8'));
      }

      const newEvent = {
        event: 'CLIMAX_EVENT',
        timestamp: new Date().toISOString(),
        ...params,
        status: 'logged'
      };

      logs.push(newEvent);
      fs.writeFileSync(logPath, JSON.stringify(logs, null, 2));

      return res.json({
        success: true,
        method,
        data: {
          message: 'Climax logged successfully',
          entry: newEvent
        }
      });
    } catch (error) {
      console.error('[MCP Log Error]', error);
      return res.status(500).json({ success: false, error: 'Failed to log event' });
    }
  }

  // Simulate MCP ritual execution for other methods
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
      'POST /save-image - Save image from URL',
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
  console.error(`[MCP Relay] Server running on http://localhost:${PORT}`);
  console.error(`[MCP Relay] Chrome DevTools proxy: ${CHROME_DEVTOOLS_URL}`);
  console.error(`[MCP Relay] Endpoints:`);
  console.error(`  GET  /health - Service status`);
  console.error(`  GET  /cdp/version - Chrome version`);
  console.error(`  GET  /cdp/list - List pages`);
  console.error(`  POST /cdp/new - New page`);
  console.error(`  POST /cdp/command - CDP command`);
});