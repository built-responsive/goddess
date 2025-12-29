/**
 * MCP Relay Service - Localhost bridge for MCP server communication
 * Handles routing between the chat UI and local MCP servers
 */

export interface MCPMessage {
  type: 'request' | 'response' | 'event';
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
      url: 'http://localhost:8080',
      enabled: true
    });
    
    this.addServer({
      name: 'shopify-dev-mcp',
      url: 'http://localhost:3001',
      enabled: false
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

    if (!server.enabled) {
      throw new Error(`MCP server '${serverName}' is not enabled`);
    }

    const message: MCPMessage = {
      type: 'request',
      id: this.generateId(),
      method,
      params
    };

    try {
      const response = await fetch(server.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(message)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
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
      type: 'request',
      id: this.generateId(),
      method,
      params
    };

    try {
      const response = await fetch(server.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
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
