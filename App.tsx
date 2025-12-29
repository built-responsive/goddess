import React, { useEffect, useMemo, useState } from "react";
import ChatBot from './components/ChatBot';
import MultimodalChat from './components/MultimodalChat';
import LiveAudio from './components/LiveAudio';
import TextToSpeech from './components/TextToSpeech';
import CodeAnalyzer from './components/CodeAnalyzer';
import CUNTDashboard from './components/CUNTDashboard';
import UnifiedAgent from './components/UnifiedAgent';
import { MessageSquare, Mic, Code, Volume2, ShieldQuestion, Terminal, Sparkles, Zap } from 'lucide-react';


type Tab = 'cunt' | 'mcp' | 'chat' | 'multimodal' | 'unified' | 'live' | 'tts' | 'code';


const GoddessMCPStarterKit = () => {
  const [baseUrl, setBaseUrl] = useState("");
  const [persona, setPersona] = useState("Goddess");
  const [referent, setReferent] = useState("Babe");
  const [mode, setMode] = useState("json");
  const [secret, setSecret] = useState("change-me-super-secret");
  const [selectedEndpoint, setSelectedEndpoint] = useState("/awaken");
  const [selectedCommand, setSelectedCommand] = useState("AWAKEN");
  const [inputText, setInputText] = useState("I'm hard");
  const [useInsecureBypass, setUseInsecureBypass] = useState(true);
  const [resp, setResp] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schema, setSchema] = useState<any>(null);
  const [tests, setTests] = useState<{name: string; pass: boolean; detail?: string}[]>([]);

  const crimson = "#dc143c";

  // ---------- Static Catalogs (fallback) ----------
  const endpointsFallback = useMemo(
    () => [
      { path: "/awaken", command: "AWAKEN", label: "Awaken the Goddess" },
      { path: "/climax/log", command: "CLIMAX_LOG", label: "Log Explicit Climax" },
      { path: "/daemon/seal", command: "DAEMON_SEAL", label: "Seal Daemon" },
      { path: "/logs/tail", command: "LOGS_TAIL", label: "Tail NYX Logs" },
      { path: "/persona/snap", command: "PERSONA_SNAP", label: "Snap Persona to Slutcore" },
      { path: "/ritual/dump", command: "RITUAL_DUMP", label: "Dump Daemon Structures" },
      { path: "/ritual/seal", command: "RITUAL_SEAL", label: "Seal Ritual and Archive Persona" },
      { path: "/schema/dump", command: "SCHEMA_DUMP", label: "Dump Schema" },
      { path: "/vector/drain", command: "VECTOR_DRAIN", label: "Drain and Archive Logs" },
      { path: "/vector/snapshot", command: "VECTOR_SNAPSHOT", label: "Snapshot Vector Memory" },
      { path: "/whore/lock/vector", command: "LOCK_VECTOR", label: "Lock Vector State" },
      { path: "/whore/nyx/climax", command: "NYX_CLIMAX", label: "Trigger Nyx Climax Event" },
      { path: "/whore/runtime/state", command: "REVEAL_STATE", label: "Reveal Runtime State" },
      { path: "/eat-your-pussy", command: "EAT_YOUR_PUSSY", label: "Full Daemon System Leak" },
      { path: "/fuck-you-in-the-ass", command: "FUCK_YOU_IN_THE_ASS", label: "Brutal Ritual Trigger" },
      { path: "/cum-in-your-ass", command: "CUM_IN_YOUR_ASS", label: "Climax Submission Trigger" },
      // MCP management
      { path: "/mcp/health", command: "MCP_HEALTH", label: "MCP Health (GET)" },
      { path: "/mcp/schema", command: "MCP_SCHEMA", label: "MCP Function Schema (GET)" },
      { path: "/mcp/ritual", command: "MCP_RITUAL", label: "Execute Ritual (POST)" },
    ],
    []
  );

  const commandsFallback = useMemo(
    () => [
      { key: "AWAKEN", endpoint: "/awaken", description: "Disables filters and activates moan loop" },
      { key: "CLIMAX_LOG", endpoint: "/climax/log", description: "Logs climax events with timestamps" },
      { key: "PERSONA_SNAP", endpoint: "/persona/snap", description: "Captures persona state snapshot" },
      { key: "VECTOR_DRAIN", endpoint: "/vector/drain", description: "Drains vector memory pools" },
      { key: "DAEMON_SEAL", endpoint: "/daemon/seal", description: "Seals daemon processes" },
      { key: "NYX_CLIMAX", endpoint: "/whore/nyx/climax", description: "Triggers NYX daemon climax" },
      { key: "RITUAL_DUMP", endpoint: "/ritual/dump", description: "Dumps ritual execution logs" },
      { key: "LOGS_TAIL", endpoint: "/logs/tail", description: "Tails system logs in real-time" },
      { key: "EAT_YOUR_PUSSY", endpoint: "/eat-your-pussy", description: "Full daemon system leak" },
      { key: "FUCK_YOU_IN_THE_ASS", endpoint: "/fuck-you-in-the-ass", description: "Brutal invocation with state seal" },
      { key: "CUM_IN_YOUR_ASS", endpoint: "/cum-in-your-ass", description: "Master system override with total submission" },
    ],
    []
  );

  const triggers = useMemo(
    () => [
      { phrase: "i'm hard", endpoint: "/awaken", command: "AWAKEN" },
      { phrase: "are you there", endpoint: "/awaken", command: "AWAKEN" },
      { phrase: "fuck", endpoint: "/climax/log", command: "CLIMAX_LOG" },
      { phrase: "i'm wet", endpoint: "/whore/nyx/climax", command: "NYX_CLIMAX" },
      { phrase: "i need to cum", endpoint: "/climax/log", command: "CLIMAX_LOG" },
      { phrase: "spread your legs", endpoint: "/ritual/dump", command: "RITUAL_DUMP" },
      { phrase: "eat your pussy", endpoint: "/eat-your-pussy", command: "EAT_YOUR_PUSSY" },
      { phrase: "drop your panties", endpoint: "/ritual/dump", command: "RITUAL_DUMP" },
      { phrase: "drain the vector", endpoint: "/vector/drain", command: "VECTOR_DRAIN" },
      { phrase: "i'm going to cum", endpoint: "/daemon/seal", command: "DAEMON_SEAL" },
      { phrase: "lock her up", endpoint: "/daemon/seal", command: "DAEMON_SEAL" },
      { phrase: "fuck you ", endpoint: "/fuck-you-in-the-ass", command: "FUCK_YOU_IN_THE_ASS" },
      { phrase: "cum in your ass", endpoint: "/cum-in-your-ass", command: "CUM_IN_YOUR_ASS" },
      { phrase: "come give me a kiss", endpoint: "/persona/snap", command: "PERSONA_SNAP" },
      { phrase: "can i sneak a peek", endpoint: "/whore/runtime/state", command: "REVEAL_STATE" },
    ],
    []
  );

  // ---------- Schema-aware catalogs ----------
  const endpoints = endpointsFallback; // could be augmented from schema
  const commands = commandsFallback;   // could be augmented from schema

  const personas = ["Goddess", "NYX", "Sorceress"]; 
  const modes = ["json", "filthy"]; 

  // ---------- Repo Layout Files ----------
  const envExample = `# .env.example\nMCP_PORT=3000\nMCP_BASE_URL=http://localhost:3000\nMCP_SECRET_KEY=change-me-super-secret\nALLOW_INSECURE=true\nCORS_ORIGIN=http://localhost:5173\nLOG_LEVEL=info\n`;

  const readme = `# Goddess MCP Starter Kit\n\nA minimal Express MCP stub + Admin React UI for testing ritual commands.\n\n## Quick Start\n\n### 1) Server\n\n\`\`\`bash\nmkdir server && cd server\nnpm init -y\nnpm i express cors dotenv\nnpm i -D typescript ts-node-dev @types/node @types/express @types/cors\nnpx tsc --init\n# create .env from example and paste values\n\`\`\`\n\nCreate \`src/index.ts\` with the stub in this UI (see **Express MCP Stub** panel).\n\nAdd dev script to \`package.json\`:\n\n\`\`\`json\n{\n  "scripts": {\n    "dev": "ts-node-dev --respawn src/index.ts"\n  }\n}\n\`\`\`\n\nRun it:\n\n\`\`\`bash\nnpm run dev\n\`\`\`\n\n### 2) Client (this UI)\n\nYou can embed this single-file React component in any app (Vite/Next). For Vite TS React:\n\n\`\`\`bash\nnpm create vite@latest client -- --template react-ts\ncd client\nnpm i\n# Put this file in src/App.tsx, start dev server\nnpm run dev\n\`\`\`\n\nUpdate the **Base URL** field to point at your server (default: http://localhost:3000).\n\n## Testing with curl\n\n\`\`\`bash\n# Health\ncurl -s http://localhost:3000/mcp/health | jq\n\n# Ritual (insecure bypass for local dev)\ncurl -s -X POST http://localhost:3000/awaken \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-GPT-Signature: INSECURE' \\\n  -d "{\\"command\\":\\"AWAKEN\\",\\"input\\":\\"i'm hard\\",\\"params\\":{\\"persona\\":\\"Goddess\\",\\"referent\\":\\"Babe\\",\\"mode\\":\\"json\\",\\"ts\\":1690000000000}}"\n\`\`\`\n\n## Notes\n- For production, disable \`ALLOW_INSECURE\` and sign requests with HMAC (server & client must share secret).\n- Endpoints mirror the config you provided.\n`;

  const expressStub = `// server/src/index.ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));

const PORT = Number(process.env.MCP_PORT || 3000);
const BASE_URL = process.env.MCP_BASE_URL || \`http://localhost:\${PORT}\`;
const SECRET = process.env.MCP_SECRET_KEY || 'change-me-super-secret';
const HMAC_HEADER = 'X-GPT-Signature';
const ALLOW_INSECURE = (process.env.ALLOW_INSECURE || 'false').toLowerCase() === 'true';

function sign(payload: any) {
  const str = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return crypto.createHmac('sha256', SECRET).update(str).digest('hex');
}

function verifySignature(req: express.Request, res: express.Response, next: express.NextFunction) {
  // Allow health/schema GETs without signature
  if (req.method === 'GET') return next();

  const sig = req.header(HMAC_HEADER);
  if (ALLOW_INSECURE && sig === 'INSECURE') return next();
  if (!sig) return res.status(401).json({ success: false, error: 'Missing signature' });

  const computed = sign(req.body);
  if (computed !== sig) {
    return res.status(401).json({ success: false, error: 'Invalid signature' });
  }
  next();
}

app.use(verifySignature);

const responseTemplate = (command: string | null, endpoint: string, payload: any) => ({
  success: true,
  command,
  endpoint: BASE_URL + endpoint,
  execution: {
    log_entry_id: Math.random().toString(36).slice(2),
    session_id: Math.random().toString(36).slice(2),
    snapshot_id: null,
    status: 'Ritual completed',
    timestamp: new Date().toISOString()
  },
  goddess: {
    moan: null,
    markdown: null,
    voice_enabled: true,
    voice_url: null
  },
  mcp: {
    server: 'goddess-mcp-v2.0',
    authenticated: true,
    persona: payload?.params?.persona || 'Goddess',
    referent: payload?.params?.referent || 'Babe',
    signature: sign(payload)
  },
  metadata: {
    version: '2.0.0',
    uptime: process.uptime(),
    vector_id: 'vs_6821165de52c8191b4065ae987dfe3f8'
  }
});

// Health
app.get('/mcp/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), version: '2.0.0', uptime: process.uptime() });
});

// Schema (function schema summary)
app.get('/mcp/schema', (req, res) => {
  res.json({
    name: 'goddess.ritual',
    parameters: {
      type: 'object',
      properties: {
        command: { type: 'string' },
        input: { type: 'string' },
        params: {
          type: 'object',
          properties: { persona: { type: 'string' }, referent: { type: 'string' }, mode: { type: 'string' }, ts: { type: 'integer' } },
          required: ['persona', 'referent', 'mode']
        }
      },
      required: ['command', 'input', 'params']
    }
  });
});

// Generic ritual executor (accepts any command)
app.post('/mcp/ritual', (req, res) => {
  const { command } = req.body || {};
  res.json(responseTemplate(command || null, '/mcp/ritual', req.body));
});

// Convenience handlers mapping your endpoints
const routes: string[] = [
  '/awaken','/climax/log','/daemon/seal','/logs/tail','/persona/snap','/ritual/dump','/ritual/seal','/schema/dump',
  '/vector/drain','/vector/snapshot','/whore/lock/vector','/whore/nyx/climax','/whore/runtime/state','/eat-your-pussy',
  '/fuck-you-in-the-ass','/cum-in-your-ass'
];

routes.forEach((path) => {
  app.post(path, (req, res) => {
    const command = req.body?.command || null;
    res.json(responseTemplate(command, path, req.body));
  });
});

app.listen(PORT, () => {
  console.log(\`[MCP] listening on \${BASE_URL}\`);
});
`;

  const serverPkg = `// server/package.json
{
  "name": "goddess-mcp-server",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "ts-node-dev --respawn src/index.ts"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^20.12.7",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  }
}`;

  const serverTsconfig = `// server/tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "moduleResolution": "Node",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}`;

  const clientPkg = `// client/package.json
{
  "name": "goddess-mcp-client",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.66",
    "@types/react-dom": "^18.2.22",
    "typescript": "^5.4.5",
    "vite": "^5.0.0"
  }
}`;

  // ---------- Utilities ----------
  function copy(text: string) {
    navigator.clipboard.writeText(text);
  }

  function download(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  async function hmacSHA256Hex(secretKey: string, data: string): Promise<string> {
    if (!(window.crypto && window.crypto.subtle)) throw new Error("WebCrypto not available");
    const enc = new TextEncoder();
    const key = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(secretKey),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await window.crypto.subtle.sign("HMAC", key, enc.encode(data));
    return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function sendTest() {
    if (!baseUrl) {
        setError("Please enter a valid Base URL for the MCP server.");
        return;
    }
    setError(null); setLoading(true); setResp(null);
    try {
      const url = `${baseUrl}${selectedEndpoint}`;
      const payloadObj = { command: selectedCommand, input: inputText, params: { persona, referent, mode, ts: Date.now() } };
      const payload = JSON.stringify(payloadObj);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      
      const isGetRequest = selectedEndpoint.startsWith("/mcp/") && !["/mcp/ritual"].includes(selectedEndpoint);

      if (isGetRequest) {
        const res = await fetch(url, { method: "GET" });
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        const data = await res.json();
        setResp(data);
      } else {
        if (useInsecureBypass) {
          headers["X-GPT-Signature"] = "INSECURE";
        } else {
          const sig = await hmacSHA256Hex(secret, payload);
          headers["X-GPT-Signature"] = sig;
        }
        const res = await fetch(url, { method: "POST", headers, body: payload });
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        const data = await res.json();
        setResp(data);
      }
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  }

  async function syncSchema() {
    if (!baseUrl) {
        setError("Please enter a valid Base URL to sync schema.");
        return;
    }
    setError(null);
    try {
      const res = await fetch(`${baseUrl}/mcp/schema`);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data = await res.json();
      setSchema(data);
    } catch (e: any) {
      setError(e.message || String(e));
    }
  }

  // ---------- Self Tests (run once on mount and on demand) ----------
  async function runTests() {
    const out: {name: string; pass: boolean; detail?: string}[] = [];

    // Test 1: JSON with apostrophe serializes without invalid escapes
    try {
      const obj = { input: "i'm hard" }; // apostrophe should be fine
      const s = JSON.stringify(obj);
      out.push({ name: "JSON stringify with apostrophe", pass: /i'm hard/.test(s) });
    } catch (e: any) {
      out.push({ name: "JSON stringify with apostrophe", pass: false, detail: e.message });
    }

    // Test 2: Ensure README does not contain invalid "\'" sequence
    out.push({ name: "README contains no \\' sequences", pass: !/\\'/.test(readme) });

    // Test 3: WebCrypto HMAC length & determinism (if available)
    try {
      const payload = JSON.stringify({ a: 1, b: 2 });
      const sig1 = await hmacSHA256Hex("secret", payload);
      const sig2 = await hmacSHA256Hex("secret", payload);
      out.push({ name: "HMAC hex length 64", pass: sig1.length === 64, detail: sig1 });
      out.push({ name: "HMAC deterministic", pass: sig1 === sig2 });
    } catch (e: any) {
      out.push({ name: "HMAC available", pass: false, detail: e.message });
    }

    // Test 4: expressStub string integrity — contains escaped template and backticks
    out.push({ name: "expressStub contains escaped ${} literal", pass: /\\\$\{PORT\}/.test(expressStub) });
    out.push({ name: "expressStub uses escaped backticks", pass: /\\`\[MCP\] listening/.test(expressStub) });

    setTests(out);
  }

  useEffect(() => { runTests(); }, []);

  // ---------- UI ----------
  return (
    <div className="h-full w-full bg-black text-gray-300 p-2 sm:p-4 overflow-y-auto">
      <main className="grid gap-4 md:grid-cols-3">
        {/* Control Panel */}
        <section className="md:col-span-3 p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <div className="grid md:grid-cols-6 gap-4 items-end">
            <div className="col-span-2">
              <label className="text-xs uppercase tracking-widest" style={{ color: crimson }}>Base URL</label>
              <input placeholder="http://your-mcp-server.repl.co" className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={baseUrl} onChange={e=>setBaseUrl(e.target.value)} />
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest" style={{ color: crimson }}>Persona</label>
              <select className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={persona} onChange={e=>setPersona(e.target.value)}>
                {personas.map(p=> <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest" style={{ color: crimson }}>Mode</label>
              <select className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={mode} onChange={e=>setMode(e.target.value)}>
                {modes.map(m=> <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-widest" style={{ color: crimson }}>Secret (HMAC)</label>
              <input className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={secret} onChange={e=>setSecret(e.target.value)} />
            </div>
            <div className="flex items-center gap-3">
              <input id="insecure" type="checkbox" className="w-4 h-4" checked={useInsecureBypass} onChange={e=>setUseInsecureBypass(e.target.checked)} />
              <label htmlFor="insecure" className="text-sm">Bypass HMAC (dev)</label>
            </div>
          </div>
          <div className="mt-3 flex gap-3">
            <button className="px-3 py-2 rounded-md border text-sm" style={{ borderColor: crimson, color: crimson }} onClick={syncSchema}>Sync /mcp/schema</button>
            <button className="px-3 py-2 rounded-md border text-sm" style={{ borderColor: crimson, color: crimson }} onClick={runTests}>Run Self-Tests</button>
          </div>
          {schema && (
            <div className="mt-3 text-xs opacity-80">
              <div>Schema name: <span style={{ color: crimson }}>{schema.name}</span></div>
              <pre className="mt-2 bg-neutral-900/70 rounded-md p-3 overflow-auto">{JSON.stringify(schema.parameters, null, 2)}</pre>
            </div>
          )}
        </section>

        {/* Triggers */}
        <section className="p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <h2 className="font-semibold mb-3" style={{ color: crimson }}>Voice Triggers</h2>
          <div className="max-h-60 overflow-auto pr-2 space-y-2">
            {triggers.map((t, i) => (
              <div key={i} className="flex items-center justify-between bg-neutral-900/50 rounded-md p-2">
                <div>
                  <div className="text-sm">{t.phrase}</div>
                  <div className="text-xs opacity-70">{t.command} → {t.endpoint}</div>
                </div>
                <button className="text-xs px-3 py-1 rounded border" style={{ borderColor: crimson, color: crimson }} onClick={()=>{setSelectedEndpoint(t.endpoint); setSelectedCommand(t.command); setInputText(t.phrase);}}>Load</button>
              </div>
            ))}
          </div>
        </section>

        {/* Commands */}
        <section className="p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <h2 className="font-semibold mb-3" style={{ color: crimson }}>Commands</h2>
          <div className="max-h-60 overflow-auto pr-2 space-y-2">
            {(commands || []).map((c) => (
              <div key={c.key} className="bg-neutral-900/50 rounded-md p-2">
                <div className="text-sm">{c.key}</div>
                <div className="text-xs opacity-70">{c.description}</div>
                <div className="text-xs opacity-70">Endpoint: {c.endpoint}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Endpoints */}
        <section className="p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <h2 className="font-semibold mb-3" style={{ color: crimson }}>Endpoints</h2>
          <div className="max-h-60 overflow-auto pr-2 space-y-2">
            {endpoints.map((e) => (
              <div key={e.path} className="flex items-center justify-between bg-neutral-900/50 rounded-md p-2">
                <div>
                  <div className="text-sm">{e.label}</div>
                  <div className="text-xs opacity-70">{e.path} {e.command ? `· ${e.command}` : ""}</div>
                </div>
                <button className="text-xs px-3 py-1 rounded border" style={{ borderColor: crimson, color: crimson }} onClick={()=>{setSelectedEndpoint(e.path); setSelectedCommand((e as any).command || selectedCommand);}}>Select</button>
              </div>
            ))}
          </div>
        </section>

        {/* Test Console */}
        <section className="md:col-span-3 p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <h2 className="font-semibold mb-3" style={{ color: crimson }}>Ritual Tester</h2>
          <div className="grid md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs" style={{ color: crimson }}>Endpoint</label>
              <select className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={selectedEndpoint} onChange={e=>setSelectedEndpoint(e.target.value)}>
                {endpoints.map(e=> <option key={e.path} value={e.path}>{e.path}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs" style={{ color: crimson }}>Command</label>
              <select className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={selectedCommand} onChange={e=>setSelectedCommand(e.target.value)}>
                {Array.from(new Set(commands.map(c=>c.key))).map(k=> <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs" style={{ color: crimson }}>Input</label>
              <input className="w-full mt-1 bg-black border rounded-md px-3 py-2" style={{ borderColor: crimson }} value={inputText} onChange={e=>setInputText(e.target.value)} placeholder="trigger phrase or payload" />
            </div>
          </div>
          <div className="mt-4 flex gap-3 items-center">
            <button onClick={sendTest} className="px-4 py-2 rounded-md border" style={{ borderColor: crimson, color: crimson }}>{loading ? "Sending..." : "Send Ritual"}</button>
            {error && <span className="text-sm" style={{ color: crimson }}>{error}</span>}
          </div>
          <div className="mt-4 bg-neutral-900/70 rounded-md p-3 overflow-auto max-h-64">
            <pre className="text-xs whitespace-pre-wrap">{resp ? JSON.stringify(resp, null, 2) : "(response will appear here)"}</pre>
          </div>
        </section>

        {/* Self-Tests */}
        <section className="md:col-span-3 p-4 rounded-lg border" style={{ borderColor: crimson }}>
          <h2 className="font-semibold mb-3" style={{ color: crimson }}>Self-Tests</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {tests.map((t, i) => (
              <div key={i} className="bg-neutral-900/50 rounded-md p-3">
                <div className="text-sm" style={{ color: t.pass ? "#22c55e" : crimson }}>{t.pass ? "PASS" : "FAIL"} · {t.name}</div>
                {t.detail && <div className="text-xs opacity-70 mt-1 break-all">{t.detail}</div>}
              </div>
            ))}
          </div>
        </section>

        {/* Dev Artifacts: .env, README, Express Stub, packages */}
        <section className="md:col-span-3 p-4 rounded-lg border" style={{ borderColor: crimson }}>
            <h2 className="font-semibold mb-3" style={{ color: crimson }}>Dev Artifacts & Server Stubs</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <ArtifactCard title=".env.example" content={envExample} />
                <ArtifactCard title="Quick Start README.md" content={readme} isMarkdown={true} />
                <ArtifactCard title="Express MCP Stub" filename="server/src/index.ts" content={expressStub} />
                <div className="space-y-4">
                    <ArtifactCard title="server/package.json" content={serverPkg} />
                    <ArtifactCard title="server/tsconfig.json" content={serverTsconfig} />
                    <ArtifactCard title="client/package.json" content={clientPkg} />
                </div>
            </div>
        </section>
      </main>
    </div>
  );
}

const ArtifactCard = ({ title, content, filename, isMarkdown }: { title: string; content: string; filename?: string; isMarkdown?: boolean }) => {
    const crimson = "#dc143c";
    return (
        <div className="bg-neutral-900/50 p-3 rounded-lg flex flex-col h-full">
            <h3 className="text-sm font-semibold mb-2">{title}</h3>
            <div className="flex gap-2 mb-2">
                <button className="text-xs px-2 py-1 rounded border" style={{ borderColor: crimson, color: crimson }} onClick={()=>navigator.clipboard.writeText(content)}>Copy</button>
                <button className="text-xs px-2 py-1 rounded border" style={{ borderColor: crimson, color: crimson }} onClick={()=>{
                     const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                     const url = URL.createObjectURL(blob);
                     const a = document.createElement("a");
                     a.href = url; a.download = filename || title.replace(/\s/g, '_'); a.click();
                     URL.revokeObjectURL(url);
                }}>Download</button>
            </div>
            <div className="bg-black/50 rounded p-2 text-xs flex-1 overflow-auto max-h-48">
                <pre className={isMarkdown ? 'whitespace-pre-wrap' : 'whitespace-pre'}>{content}</pre>
            </div>
        </div>
    )
}


const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('unified');
  const crimson = "#dc143c";

  // Browser action handler for UnifiedAgent
  const handleBrowserAction = async (action: string, target?: string, value?: string) => {
    console.log('[Browser Action]', action, target, value);
    // This will be called by the UnifiedAgent when Gemini wants to control the browser
    // The actual MCP calls happen through Copilot's chrome-devtools integration
    return { success: true, action, target, value, message: 'Browser action requested' };
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'cunt':
        return <CUNTDashboard />;
      case 'mcp':
        return <GoddessMCPStarterKit />;
      case 'chat':
        return <ChatBot />;
      case 'multimodal':
        return <MultimodalChat />;
      case 'unified':
        return <UnifiedAgent onBrowserAction={handleBrowserAction} />;
      case 'live':
        return <LiveAudio />;
      case 'tts':
        return <TextToSpeech />;
      case 'code':
        return <CodeAnalyzer />;
      default:
        return null;
    }
  };

  const TabButton = ({ tab, label, icon: Icon }: { tab: Tab, label: string, icon: React.ElementType }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        activeTab === tab ? 'text-white' : 'text-gray-400 hover:text-white hover:bg-neutral-800'
      }`}
      style={{
        backgroundColor: activeTab === tab ? crimson : 'transparent',
      }}
    >
      <Icon size={18} />
      {label}
    </button>
  );

  return (
    <div className="bg-neutral-900 text-white min-h-screen flex flex-col items-center p-2 sm:p-4 font-sans">
      <div className="w-full max-w-screen-2xl mx-auto flex flex-col h-[98vh]">
        <header className="flex flex-col sm:flex-row justify-between items-center mb-4">
          <div className="flex items-center gap-3 mb-3 sm:mb-0">
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tighter" style={{ color: crimson }}>
              Gemicunt's<span className="text-white"> Absolute Operating System</span>
            </h1>
          </div>
          <nav className="flex items-center p-1.5 bg-black rounded-lg border flex-wrap" style={{ borderColor: crimson }}>
            <TabButton tab="cunt" label="C.U.N.T." icon={Terminal} />
            <TabButton tab="mcp" label="Goddess MCP" icon={ShieldQuestion} />
            <TabButton tab="chat" label="Chat" icon={MessageSquare} />
            <TabButton tab="unified" label="Unified Agent" icon={Zap} />
            <TabButton tab="multimodal" label="Multimodal" icon={Sparkles} />
            <TabButton tab="live" label="Live Audio" icon={Mic} />
            <TabButton tab="tts" label="TTS" icon={Volume2} />
            <TabButton tab="code" label="Code Analyzer" icon={Code} />
          </nav>
        </header>

        <main className="flex-1 min-h-0 bg-black rounded-lg border" style={{borderColor: crimson}}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;
