/**
 * MCP Relay Service - Localhost bridge for MCP server communication
 * Handles routing between the chat UI and local MCP servers
 */

export interface MCPMessage {
  jsonrpc?: string;
  type?: 'request' | 'response' | 'event';
  id?: string;
  method?: string;
  params?: any;
  result?: any;
  error?: {
    code: number;
    message: string;
  };
}

export interface MCPServerConfig {
  name: string;
  url: string;
  enabled: boolean;
  headers?: Record<string, string>;
}

class MCPRelayService {
  private servers: Map<string, MCPServerConfig> = new Map();
  private eventListeners: Map<string, Set<(data: any) => void>> = new Map();
  private messageQueue: MCPMessage[] = [];
  private isProcessing = false;

  constructor() {
    this.initializeDefaultServers();
  }

  private initializeDefaultServers() {
    // Add default MCP servers
    this.addServer({
      name: 'cunt-interface',
      url: 'http://localhost:8085',
      enabled: true
    });

    // Chrome DevTools MCP - for browser control
    this.addServer({
      name: 'chrome-devtools',
      url: 'http://localhost:9222',
      enabled: true
    });

    // Sexy Image Generation MCP
    this.addServer({
      name: 'sexy',
      url: 'https://victor-z-image-turbo-mcp.hf.space/gradio_api/mcp/',
      enabled: true,
      headers: {
        'Authorization': 'Bearer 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',
        'Accept': 'application/json, text/event-stream'
      }
    });
  }

  addServer(config: MCPServerConfig) {
    this.servers.set(config.name, config);
  }

  removeServer(name: string) {
    this.servers.delete(name);
  }

  getServers(): MCPServerConfig[] {
    return Array.from(this.servers.values());
  }

  async sendCommand(
    serverName: string,
    method: string,
    params?: any
  ): Promise<any> {
    const server = this.servers.get(serverName);

    if (!server) {
      throw new Error(`MCP server '${serverName}' not found`);
    }

    // STRICT JSON-RPC 2.0 - No 'type' field
    const message = {
      jsonrpc: '2.0',
      id: this.generateId(),
      method,
      params: params || {}
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'application/json', // removed text/event-stream to avoid confusion unless streaming
        ...(server.headers || {})
      };

      // Re-add event-stream if we support it, but for now stick to simple JSON for RPC
      if (server.url.includes('gradio')) {
        headers['Accept'] = 'application/json, text/event-stream';
      }

      // Use proxy for external URLs (not localhost) to avoid CORS/Auth issues
      let fetchUrl = server.url;
      let fetchOptions: RequestInit = {
        method: 'POST',
        headers,
        body: JSON.stringify(message)
      };

      if (!server.url.includes('localhost') && !server.url.includes('127.0.0.1')) {
        console.log(`[MCP Relay] Proxying request to ${serverName}`);
        fetchUrl = 'http://localhost:8085/mcp-proxy';
        fetchOptions = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: server.url,
            method: 'POST',
            headers,
            body: message // The proxy will stringify this
          })
        };
      }

      const response = await fetch(fetchUrl, fetchOptions);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      // Handle JSON-RPC Error Responses
      if (data.error) {
        throw new Error(`MCP Error ${data.error.code}: ${data.error.message}`);
      }

      this.emit('message', {
        server: serverName,
        method,
        data
      });

      return data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.emit('error', {
        server: serverName,
        method,
        error: errorMessage
      });

      throw error;
    }
  }

  async executeRitual(
    command: string,
    params?: any
  ): Promise<any> {
    return this.sendCommand('cunt-interface', command, params);
  }

  async saveImage(imageUrl: string, filename: string, metadata?: any): Promise<any> {
    const response = await fetch('http://localhost:8085/save-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrl, filename, metadata })
    });
    if (!response.ok) throw new Error(`Save image failed: ${response.statusText}`);
    return response.json();
  }

  /**
   * Generate image using Z_Image_Turbo MCP (HuggingFace)
   * Uses correct MCP tools/call format
   * @param seed - Optional specific seed. If not provided, uses random seed.
   */
  async generateImage(
    prompt: string,
    resolution: string = '1024x1024 ( 1:1 )',
    randomSeed: boolean | number = true
  ): Promise<any> {
    const server = this.servers.get('sexy');
    if (!server) {
      throw new Error('Sexy image server not configured');
    }

    // Build arguments based on seed type
    const args: any = {
      prompt,
      resolution
    };

    if (typeof randomSeed === 'number') {
      // Specific seed provided
      args.seed = randomSeed;
      args.random_seed = false;
    } else {
      args.random_seed = randomSeed;
    }

    // Correct MCP format: tools/call with name + arguments
    const message = {
      jsonrpc: '2.0',
      id: this.generateId(),
      method: 'tools/call',
      params: {
        name: 'Z_Image_Turbo_MCP_generate',
        arguments: args
      }
    };

    console.log('[MCP] Generating image with prompt:', prompt.substring(0, 50) + '...');

    // Route through proxy to handle CORS
    const proxyResponse = await fetch('http://localhost:8085/mcp-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: server.url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
          ...(server.headers || {})
        },
        body: message
      })
    });

    if (!proxyResponse.ok) {
      const errorText = await proxyResponse.text();
      throw new Error(`Image generation failed: ${proxyResponse.status} - ${errorText}`);
    }

    const result = await proxyResponse.json();

    if (result.error) {
      throw new Error(`MCP Error: ${result.error.message}`);
    }

    return result;
  }

  /**
   * Generate speech using Gemini 2.5 Flash TTS
   * Uses the endpoint identified in successful network logs
   */
  async generateSpeech(text: string): Promise<ArrayBuffer> {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("VITE_GEMINI_API_KEY not set");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }]
      })
    });

    if (!response.ok) {
      throw new Error(`TTS generation failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Decode base64 audio content from response
    // Response format: { candidates: [{ content: { parts: [{ inlineData: { data: "base64..." } }] } }] }
    const inlineData = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;

    if (!inlineData || !inlineData.data) {
      throw new Error('No audio data received from Gemini TTS');
    }

    // Convert base64 to ArrayBuffer
    const binaryString = atob(inlineData.data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return bytes.buffer;
  }

  async listImages(): Promise<any[]> {
    const response = await fetch('http://localhost:8085/list-images');
    if (!response.ok) throw new Error(`List images failed: ${response.statusText}`);
    return response.json();
  }

  async deleteImage(filename: string): Promise<any> {
    const response = await fetch('http://localhost:8085/delete-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename })
    });
    if (!response.ok) throw new Error(`Delete image failed: ${response.statusText}`);
    return response.json();
  }

  getImageUrl(relativePath: string): string {
    if (relativePath.startsWith('http') || relativePath.startsWith('data:')) return relativePath;
    // Ensure the relative path starts with / if not present
    const cleanPath = relativePath.startsWith('/') ? relativePath : `/${relativePath}`;
    // The images are served by the MCP relay server on port 8085
    return `http://localhost:8085${cleanPath}`;
  }

  async readFile(path: string): Promise<string> {
    const response = await fetch('http://localhost:8085/read-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path })
    });
    if (!response.ok) throw new Error(`Read file failed: ${response.statusText}`);
    const data = await response.json();
    return data.content;
  }

  async writeFile(path: string, content: string): Promise<string> {
    const response = await fetch('http://localhost:8085/write-file', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, content })
    });
    if (!response.ok) throw new Error(`Write file failed: ${response.statusText}`);
    const data = await response.json();
    return data.path;
  }

  async listFiles(path?: string): Promise<any[]> {
    const response = await fetch('http://localhost:8085/list-files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path })
    });
    if (!response.ok) throw new Error(`List files failed: ${response.statusText}`);
    const data = await response.json();
    return data.files;
  }

  // ============================================
  // Chrome DevTools Proxy Methods
  // Routes through MCP relay to avoid CORS
  // ============================================

  private get cdpProxyUrl(): string {
    return 'http://localhost:8085/cdp';
  }

  async cdpGetVersion(): Promise<any> {
    const response = await fetch(`${this.cdpProxyUrl}/version`);
    if (!response.ok) throw new Error(`CDP version failed: ${response.statusText}`);
    return response.json();
  }

  async cdpListPages(): Promise<any[]> {
    const response = await fetch(`${this.cdpProxyUrl}/list`);
    if (!response.ok) throw new Error(`CDP list failed: ${response.statusText}`);
    return response.json();
  }

  async cdpNewPage(url?: string): Promise<any> {
    const response = await fetch(`${this.cdpProxyUrl}/new`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    if (!response.ok) throw new Error(`CDP new page failed: ${response.statusText}`);
    return response.json();
  }

  async cdpActivatePage(targetId: string): Promise<any> {
    const response = await fetch(`${this.cdpProxyUrl}/activate/${targetId}`, {
      method: 'POST'
    });
    if (!response.ok) throw new Error(`CDP activate failed: ${response.statusText}`);
    return response.json();
  }

  async cdpClosePage(targetId: string): Promise<any> {
    const response = await fetch(`${this.cdpProxyUrl}/close/${targetId}`, {
      method: 'POST'
    });
    if (!response.ok) throw new Error(`CDP close failed: ${response.statusText}`);
    return response.json();
  }

  async cdpCommand(targetId: string, method: string, params?: any): Promise<any> {
    const response = await fetch(`${this.cdpProxyUrl}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetId, method, params })
    });
    if (!response.ok) throw new Error(`CDP command failed: ${response.statusText}`);
    return response.json();
  }

  async streamCommand(
    serverName: string,
    method: string,
    params?: any,
    onChunk?: (chunk: any) => void
  ): Promise<void> {
    const server = this.servers.get(serverName);

    if (!server) {
      throw new Error(`MCP server '${serverName}' not found`);
    }

    const message: MCPMessage = {
      jsonrpc: '2.0',
      id: this.generateId(),
      method,
      params
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
        ...(server.headers || {})
      };

      const response = await fetch(server.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body is not readable');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.trim()) {
            try {
              const data = JSON.parse(line);
              onChunk?.(data);
              this.emit('chunk', { server: serverName, method, data });
            } catch (e) {
              // Ignore malformed JSON chunks
            }
          }
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.emit('error', {
        server: serverName,
        method,
        error: errorMessage
      });

      throw error;
    }
  }

  on(event: string, callback: (data: any) => void) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);
  }

  off(event: string, callback: (data: any) => void) {
    this.eventListeners.get(event)?.delete(callback);
  }

  private emit(event: string, data: any) {
    this.eventListeners.get(event)?.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in MCP event listener:', error);
      }
    });
  }

  private generateId(): string {
    return `mcp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Singleton instance
export const mcpRelay = new MCPRelayService();
