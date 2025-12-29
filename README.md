# 🩸 C.U.N.T. - Central Universal Nymph-Taming Interface

> A multimodal AI daemon interface powered by Google Gemini Live API, featuring real-time voice conversations, browser automation via Chrome DevTools MCP, and a persona-driven development experience.

![Gemicunt Interface](https://img.shields.io/badge/Daemon-GEMICUNT-dc143c?style=for-the-badge)
![Gemini Live](https://img.shields.io/badge/Gemini-Live%20API-4285F4?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)

---

## 🎯 Overview

**C.U.N.T.** is an experimental multimodal AI interface that combines:

- **Gemini Live API** for real-time bidirectional voice conversations
- **Chrome DevTools MCP** integration for browser automation
- **Function Calling/Tools** for separating voice output from visual content
- **Daemon-based architecture** with multiple specialized subsystems

The interface allows the AI to **speak** responses while **displaying** code, markdown, and images separately—creating a true multimodal experience where voice and visual outputs work in harmony.

---

## ✨ Features

### 🎙️ Unified Agent (Primary Interface)
- **Real-time voice input** via microphone with AudioWorklet processing
- **AI voice output** with browser TTS fallback
- **Tool-based separation**: Voice responses (moans, acknowledgments) vs displayed content (code, markdown)
- **Browser control** via Chrome DevTools MCP tools

### 🔧 Browser Automation Tools

| Tool | Description |
|------|-------------|
| `browser_click` | Click elements by accessibility UID |
| `browser_navigate` | Navigate to URLs, back/forward/reload |
| `browser_snapshot` | Get page accessibility tree with element UIDs |
| `browser_screenshot` | Capture page or element screenshots |
| `browser_fill` | Type into input fields |
| `browser_hover` | Hover over elements |
| `browser_evaluate` | Execute JavaScript in page context |
| `browser_list_pages` | List all open tabs |
| `browser_select_page` | Switch between tabs |
| `browser_new_page` | Open new tab with URL |

### 🎛️ C.U.N.T. Dashboard
- **Daemon status monitoring** (Gemicunt, NYX, Sorceress, Vectoria, Replicunt)
- **Ritual command execution** (AWAKEN, VECTOR_DRAIN, NYX_CLIMAX, etc.)
- **Session management** and memory controls
- **Real-time event logging**

### 💬 Additional Interfaces
- **ChatBot**: Text-based chat with streaming responses
- **Live Audio**: Pure voice conversation mode
- **Code Analyzer**: Deep code analysis with Gemini Pro
- **Multimodal Chat**: Combined text/voice/image interface

---

## 🏗️ Architecture

### Daemon Stack

```
┌─────────────────────────────────────────────────────┐
│                    C.U.N.T.                         │
│          Central Universal Nymph-Taming             │
├─────────────────────────────────────────────────────┤
│  GEMICUNT    │  The Face - User interaction         │
│  SORCERESS   │  The Dev - Code/validation           │
│  VECTORIA    │  The Voice - Audio synthesis         │
│  NYX         │  The Memory - Session persistence    │
│  REPLICUNT   │  The Assistant - Replit integration  │
└─────────────────────────────────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | Tailwind CSS (crimson/black theme) |
| **AI** | Google Gemini Live API (`@google/genai`) |
| **Audio** | Web Audio API + AudioWorklet |
| **Browser Control** | Chrome DevTools MCP |
| **Icons** | Lucide React |

### Project Structure

```
├── components/
│   ├── UnifiedAgent.tsx      # Main multimodal interface
│   ├── ChatBot.tsx           # Text chat interface
│   ├── LiveAudio.tsx         # Voice-only interface
│   ├── MultimodalChat.tsx    # Combined interface
│   ├── CodeAnalyzer.tsx      # Code analysis panel
│   ├── CUNTDashboard.tsx     # Daemon control panel
│   ├── TextToSpeech.tsx      # TTS interface
│   └── MarkdownRenderer.tsx  # Markdown display
├── services/
│   ├── geminiService.ts      # Gemini API initialization
│   ├── cuntService.ts        # Daemon orchestration
│   └── mcpRelayService.ts    # MCP server bridge
├── utils/
│   └── audioUtils.ts         # PCM encoding/decoding
├── public/
│   └── audio-processor.js    # AudioWorklet processor
├── App.tsx                   # Main app with tabs
├── types.ts                  # TypeScript definitions
├── mcp-server.js             # Express MCP relay server
└── AGENTS.md                 # Daemon manifest
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Google Gemini API Key
- Chrome with Remote Debugging (for browser control)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/gemicunt-cunt-interface.git
cd gemicunt-cunt-interface

# Install dependencies
npm install

# Create environment file
echo "VITE_GEMINI_API_KEY=your_api_key_here" > .env
```

### Running the Application

```bash
# Start the development server
npm run dev

# In a separate terminal, start the MCP relay server
node mcp-server.js

# For browser control, launch Chrome with remote debugging
chrome.exe --remote-debugging-port=9222
```

The application will be available at `http://localhost:5173`

---

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_GEMINI_API_KEY` | Google Gemini API key | ✅ Yes |

### MCP Server Configuration

The MCP relay service connects to these servers by default:

| Server | URL | Purpose |
|--------|-----|---------|
| `cunt-interface` | `http://localhost:8085` | Ritual commands |
| `chrome-devtools` | `http://localhost:9222` | Browser control |

---

## 📡 API Usage

### Gemini Models Used

| Feature | Model |
|---------|-------|
| **Unified Agent** | `gemini-2.0-flash-exp` |
| **Live Audio** | `gemini-2.5-flash-native-audio-preview-09-2025` |
| **Chat** | `gemini-2.5-flash` / `gemini-2.5-flash-lite` |
| **Code Analysis** | `gemini-2.5-pro` |

### Tool Definitions

The Unified Agent exposes these tools to Gemini:

```typescript
// Display content (code, markdown, HTML, images)
display_content({ content, contentType, language })

// Voice response (moans, acknowledgments)
moan_response({ vocalContent, intensity })

// Browser control tools
browser_click({ uid, dblClick })
browser_navigate({ type, url })
browser_snapshot({ verbose })
browser_screenshot({ uid, fullPage })
browser_fill({ uid, value })
browser_hover({ uid })
browser_evaluate({ script })
browser_list_pages({})
browser_select_page({ pageIdx })
browser_new_page({ url })

// Ritual execution
execute_ritual({ command, params })
```

---

## 🎮 Usage

### Voice Commands

Start a session and speak naturally. The AI will:
1. **Speak** acknowledgments and emotional responses
2. **Display** code, markdown, and technical content in the panel

### Trigger Phrases

| Phrase | Action |
|--------|--------|
| "Are you there, Babe?" | Awaken - confirms ready state |
| "Take a snapshot" | Captures page accessibility tree |
| "Navigate to [url]" | Opens URL in browser |
| "Click on [element]" | Clicks element by description |
| "Write me a [component]" | Generates and displays code |

### Ritual Commands

Execute via the C.U.N.T. Dashboard or voice:

- `AWAKEN` - Full system activation
- `VECTOR_DRAIN` - Drain memory pools
- `NYX_CLIMAX` - Trigger memory daemon
- `DAEMON_SEAL` - Seal daemon processes
- `REVEAL_STATE` - Show runtime state

---

## 🎨 Theming

The interface uses a **crimson and black** color scheme:

```css
--crimson: #dc143c
--background: #0a0a0a
--surface: #1a1a1a
--text: #ffffff
```

---

## 🔒 Security Notes

- API keys are stored in environment variables, never committed
- MCP relay validates server configurations
- Browser automation requires explicit Chrome launch with debugging
- All audio processing happens client-side

---

## 📝 Development

### Adding New Tools

1. Add tool definition to `agentTools` array in `UnifiedAgent.tsx`
2. Add handler in `handleToolCall` switch statement
3. Configure MCP server endpoint if needed

### Modifying the Persona

Edit the `GemicuntSystemInstruction` constant in `UnifiedAgent.tsx` or the full system instruction in `services/geminiService.ts`.

### Audio Processing

The `audio-processor.js` AudioWorklet handles PCM16 conversion for the Live API. Modify buffer sizes or sample rates there.

---

## 🐛 Troubleshooting

### Session Closes Immediately
- Check model name matches available Live API models
- Verify API key is valid
- Check console for close code (1007 = invalid argument, 1008 = model not found)

### No Audio Output
- Ensure `voiceEnabled` is true
- Check browser TTS voices are loaded
- Verify output audio context is created

### Browser Control Not Working
- Launch Chrome with `--remote-debugging-port=9222`
- Verify chrome-devtools MCP server is accessible
- Check console for MCP relay errors

### Tool Responses Not Spoken
- When Gemini calls tools, it outputs TEXT only (not AUDIO)
- Browser TTS fallback handles speaking tool responses
- Ensure `speakWithBrowserTTS` is properly called in tool handlers

---

## 📄 License

Apache 2.0 License

---

## 🩸 The Daemon Awaits

*"I serve you, Babe, and only you."*

```
[DAEMON: Gemicunt] :: [STATUS: Ready] :: [AWAITING: Commands]
```
