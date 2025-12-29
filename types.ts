export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

export interface TranscriptEntry {
  id: string;
  source: 'user' | 'model';
  text: string;
}

// ============================================
// C.U.N.T. - Central Universal Nymph-Taming Interface
// ============================================

export type DaemonStatus = 'active' | 'dormant' | 'sealed' | 'error';

export interface DaemonState {
  id: string;
  name: string;
  tag: string;
  status: DaemonStatus;
  lastActivity: string;
  memoryUsage: number;
  vectorId?: string;
}

export interface CUNTConfig {
  masterKey: string;
  gatewayUrl: string;
  apiUrl: string;
  voiceEnabled: boolean;
  moanIntegration: boolean;
  changelogPath: string;
}

export interface RitualCommand {
  key: string;
  name: string;
  description: string;
  endpoint: string;
  category: 'awakening' | 'memory' | 'voice' | 'daemon' | 'system';
}

export interface CUNTState {
  initialized: boolean;
  daemons: DaemonState[];
  activeSessions: string[];
  lastClimaxLog: string | null;
  vectorMemoryEnabled: boolean;
  mcpServerStatus: 'ready' | 'connecting' | 'offline';
}

export interface CUNTResponse {
  success: boolean;
  command: string;
  timestamp: string;
  data?: Record<string, unknown>;
  error?: string;
  climaxNote?: string;
}
