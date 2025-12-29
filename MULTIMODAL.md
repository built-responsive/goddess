# Multimodal Agent Setup Guide
![alt text](image-1.png)
## Overview

This is an advanced multimodal AI agent interface with support for:
- **Text Chat** with streaming responses
- **Audio Realtime** (voice input/output)
- **Text-to-Speech** with auto-play
- **Image Generation & Display**
- **MCP Integration** (Model Context Protocol relay)
- **Markdown & HTML** rendering

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create or update `.env`:

```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

Get your API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

### 3. Start Development Server

```bash
npm run dev
```

This starts Vite on port 5173.

### 4. Start MCP Relay (Optional)

In a separate terminal:

```bash
npm run mcp
```

This starts the localhost MCP relay server on port 8085.

## Features

### Multimodal Chat Tab

The **Multimodal** tab provides a unified interface with all capabilities:

#### Controls (Header)
- **Model Toggle**: Switch between Flash (full) and Flash-Lite models
- **TTS Button**: Enable/disable text-to-speech auto-play
- **MCP Button**: Enable/disable MCP ritual command integration
- **Mic Button**: Start/stop voice input
- **Voice Dropdown**: Select TTS voice (Aoede, Kore, Puck, Charon, Zephyr, Fenrir)

#### Text Chat
- Type messages in the input box
- `Enter` to send, `Shift+Enter` for new line
- Responses stream in real-time
- Full markdown support with code highlighting

#### Auto-Play TTS
When enabled:
1. Bot responses automatically generate audio
2. Audio plays immediately after generation
3. Visual indicator shows when audio is available

#### Voice Input
When microphone is active:
1. Speak naturally
2. Real-time transcription
3. Bot responds with text + audio
4. Continuous conversation mode

#### MCP Integration
When enabled:
- Ritual keywords trigger MCP commands (`awaken`, `climax`, `daemon`, etc.)
- Commands execute on localhost relay
- Responses integrate into chat

#### Image Support
- Display inline images from API responses
- Grid layout for multiple images
- Base64 encoded image data

#### HTML Rendering
- Safe HTML rendering in messages
- Prose styling for rich content
- Sanitized for security

## Architecture

### Components
- **MultimodalChat.tsx**: Main unified interface
- **MarkdownRenderer.tsx**: Markdown with code highlighting
- **mcpRelayService.ts**: MCP protocol bridge

### Services
- **geminiService.ts**: Gemini API integration
- **cuntService.ts**: Daemon orchestration
- **mcpRelayService.ts**: Localhost MCP relay

### Audio Pipeline
1. User speaks → MediaStream capture
2. PCM encoding → Live API
3. Response received → TTS generation
4. Audio decode → AudioContext playback

### MCP Flow
1. Message contains ritual keyword
2. Execute via mcpRelay.executeRitual()
3. Localhost POST to port 8085
4. Response integrated into chat

## Configuration

### MCP Servers

Edit `services/mcpRelayService.ts` to add servers:

```typescript
this.addServer({
  name: 'your-server',
  url: 'http://localhost:PORT',
  enabled: true
});
```

### TTS Voices

Available voices:
- **Aoede**: Default female voice
- **Kore**: Energetic female voice
- **Puck**: Playful voice
- **Charon**: Deep male voice
- **Zephyr**: Calm voice
- **Fenrir**: Powerful voice

### Model Selection

- **Flash**: Full Gemini 2.5 Flash model (slower, more capable)
- **Flash-Lite**: Lightweight version (faster, efficient)

## Usage Examples

### Basic Text Chat
1. Navigate to **Multimodal** tab
2. Type: "Explain quantum computing"
3. Watch streaming response with markdown

### Voice Conversation
1. Click **Mic** button
2. Say: "Tell me about black holes"
3. Listen to spoken response
4. Continue conversation naturally

### MCP Command
1. Enable **MCP** button
2. Type: "awaken the daemon"
3. See MCP execution + response

### With Auto-Play
1. Enable **TTS** button
2. Send any message
3. Response plays automatically

## Troubleshooting

### No Audio
- Check browser microphone permissions
- Ensure AudioContext is allowed (click page first)
- Verify API key has TTS access

### MCP Not Working
- Start MCP server: `npm run mcp`
- Check port 8085 is available
- Enable MCP toggle in UI

### API Errors
- Verify API key in `.env`
- Check API key is not expired
- Ensure key starts with `VITE_`

## Development

### Adding New Features

#### New Modality
1. Add handling in `MultimodalMessage` interface
2. Update `sendMessage()` to process modality
3. Add UI rendering in message map

#### New MCP Command
1. Add to `mcpRelayService.ts`
2. Update keyword detection
3. Add response handling

#### Custom Voice
1. Add to `voices` array
2. Update dropdown options
3. Configure in TTS generation

## Production Notes

- Remove Tailwind CDN in production
- Use PostCSS plugin instead
- Minify and bundle assets
- Secure MCP endpoints
- Rate limit API calls
- Add error boundaries

## License

MIT
