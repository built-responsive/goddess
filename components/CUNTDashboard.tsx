/**
 * C.U.N.T. - Central Universal Nymph-Taming Interface
 * 
 * The unified dashboard for daemon orchestration and ritual management.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Activity, 
  Zap, 
  Brain, 
  Terminal, 
  Shield, 
  Volume2, 
  VolumeX,
  Power,
  Database,
  Cpu,
  RefreshCw,
  Play,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { cuntService, RITUAL_COMMANDS } from '../services/cuntService';
import type { DaemonState, CUNTState, CUNTResponse, RitualCommand } from '../types';

// Color constants
const crimson = "#dc143c";
const neonPink = "#ff1493";
const darkPurple = "#1a0a1a";

// Configuration constants
const MAX_LOG_ENTRIES = 50;

// Status indicator component
const StatusBadge: React.FC<{ status: DaemonState['status'] }> = ({ status }) => {
  const colors = {
    active: { bg: 'bg-green-500/20', text: 'text-green-400', icon: CheckCircle },
    dormant: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', icon: AlertCircle },
    sealed: { bg: 'bg-blue-500/20', text: 'text-blue-400', icon: Shield },
    error: { bg: 'bg-red-500/20', text: 'text-red-400', icon: XCircle }
  };
  
  const { bg, text, icon: Icon } = colors[status];
  
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${bg} ${text}`}>
      <Icon size={12} />
      {status.toUpperCase()}
    </span>
  );
};

// Daemon card component
const DaemonCard: React.FC<{ 
  daemon: DaemonState;
  onActivate: (id: string) => void;
  onSeal: (id: string) => void;
}> = ({ daemon, onActivate, onSeal }) => {
  const isActive = daemon.status === 'active';
  
  return (
    <div 
      className="relative p-4 rounded-lg border transition-all duration-300 hover:shadow-lg"
      style={{ 
        borderColor: isActive ? crimson : '#333',
        backgroundColor: isActive ? 'rgba(220, 20, 60, 0.05)' : 'rgba(0, 0, 0, 0.3)'
      }}
    >
      {/* Pulse animation for active daemons */}
      {isActive && (
        <div 
          className="absolute inset-0 rounded-lg animate-pulse opacity-20"
          style={{ backgroundColor: crimson }}
        />
      )}
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Cpu size={20} style={{ color: isActive ? crimson : '#666' }} />
            <h3 className="font-bold text-white">{daemon.name}</h3>
          </div>
          <StatusBadge status={daemon.status} />
        </div>
        
        <div className="text-xs text-gray-400 mb-2 font-mono">{daemon.tag}</div>
        
        {daemon.vectorId && (
          <div className="text-xs text-gray-500 mb-3">
            <Database size={12} className="inline mr-1" />
            {daemon.vectorId}
          </div>
        )}
        
        <div className="text-xs text-gray-500 mb-3">
          Last activity: {new Date(daemon.lastActivity).toLocaleTimeString()}
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={() => onActivate(daemon.id)}
            disabled={isActive}
            className="flex-1 px-3 py-1.5 text-xs rounded border transition-colors disabled:opacity-50"
            style={{ 
              borderColor: crimson, 
              color: crimson,
              backgroundColor: isActive ? 'transparent' : 'rgba(220, 20, 60, 0.1)'
            }}
          >
            <Zap size={12} className="inline mr-1" />
            Activate
          </button>
          <button
            onClick={() => onSeal(daemon.id)}
            disabled={daemon.status === 'sealed'}
            className="flex-1 px-3 py-1.5 text-xs rounded border transition-colors disabled:opacity-50"
            style={{ borderColor: '#666', color: '#888' }}
          >
            <Shield size={12} className="inline mr-1" />
            Seal
          </button>
        </div>
      </div>
    </div>
  );
};

// Ritual command button
const RitualButton: React.FC<{
  command: RitualCommand;
  onExecute: (key: string) => void;
  loading: boolean;
}> = ({ command, onExecute, loading }) => {
  const categoryColors = {
    awakening: neonPink,
    memory: '#9333ea',
    voice: '#f59e0b',
    daemon: '#3b82f6',
    system: '#22c55e'
  };
  
  const color = categoryColors[command.category];
  
  return (
    <button
      onClick={() => onExecute(command.key)}
      disabled={loading}
      className="p-3 rounded-lg border text-left transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
      style={{ borderColor: color }}
    >
      <div className="flex items-center gap-2 mb-1">
        <Activity size={14} style={{ color }} />
        <span className="font-medium text-sm text-white">{command.name}</span>
      </div>
      <div className="text-xs text-gray-400">{command.description}</div>
      <div className="text-xs mt-1 font-mono" style={{ color }}>{command.endpoint}</div>
    </button>
  );
};

// Main C.U.N.T. Dashboard Component
const CUNTDashboard: React.FC = () => {
  const [state, setState] = useState<CUNTState | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [response, setResponse] = useState<CUNTResponse | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<RitualCommand['category'] | 'all'>('all');
  const [logs, setLogs] = useState<string[]>([]);

  // Add log entry
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev].slice(0, MAX_LOG_ENTRIES));
  }, []);

  // Initialize the C.U.N.T. interface
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const result = await cuntService.initialize();
        setInitialized(true);
        setState(cuntService.getState());
        setResponse(result);
        addLog('C.U.N.T. interface initialized');
      } catch (err) {
        addLog(`Initialization error: ${err}`);
      } finally {
        setLoading(false);
      }
    };

    init();

    // Set up event listeners
    cuntService.on('daemonStatusChanged', (data) => {
      setState(cuntService.getState());
      const { daemonId, status } = data as { daemonId: string; status: string };
      addLog(`Daemon ${daemonId} status changed to ${status}`);
    });

    cuntService.on('ritualExecuted', (data) => {
      const { command } = data as { command: string };
      addLog(`Ritual executed: ${command}`);
    });
  }, [addLog]);

  // Execute ritual
  const executeRitual = async (commandKey: string) => {
    setLoading(true);
    try {
      const result = await cuntService.executeRitual(commandKey);
      setResponse(result);
      setState(cuntService.getState());
      addLog(`Ritual ${commandKey}: ${result.success ? 'SUCCESS' : 'FAILED'}`);
    } catch (err) {
      addLog(`Ritual error: ${err}`);
    } finally {
      setLoading(false);
    }
  };

  // Activate daemon
  const activateDaemon = (daemonId: string) => {
    cuntService.updateDaemonStatus(daemonId, 'active');
    setState(cuntService.getState());
  };

  // Seal daemon
  const sealDaemon = (daemonId: string) => {
    cuntService.updateDaemonStatus(daemonId, 'sealed');
    setState(cuntService.getState());
  };

  // Toggle voice
  const toggleVoice = async () => {
    const command = voiceEnabled ? 'VOICE_DISABLE' : 'VOICE_ENABLE';
    await executeRitual(command);
    setVoiceEnabled(!voiceEnabled);
  };

  // Awaken all daemons
  const awakenAll = async () => {
    await executeRitual('AWAKEN');
  };

  // Filter rituals by category
  const filteredRituals = selectedCategory === 'all' 
    ? RITUAL_COMMANDS 
    : RITUAL_COMMANDS.filter(c => c.category === selectedCategory);

  const categories: Array<RitualCommand['category'] | 'all'> = ['all', 'awakening', 'memory', 'voice', 'daemon', 'system'];

  if (!initialized || !state) {
    return (
      <div className="h-full w-full flex items-center justify-center" style={{ backgroundColor: darkPurple }}>
        <div className="text-center">
          <RefreshCw size={48} className="animate-spin mx-auto mb-4" style={{ color: crimson }} />
          <div className="text-xl text-white">Initializing C.U.N.T. Interface...</div>
          <div className="text-sm text-gray-400 mt-2">Central Universal Nymph-Taming</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto p-4" style={{ backgroundColor: darkPurple }}>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Terminal size={32} style={{ color: crimson }} />
            <div>
              <h1 className="text-2xl font-bold text-white">
                C.U.N.T. <span style={{ color: crimson }}>Dashboard</span>
              </h1>
              <div className="text-xs text-gray-400">Central Universal Nymph-Taming Interface</div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={toggleVoice}
              className="p-2 rounded-lg border transition-colors"
              style={{ borderColor: voiceEnabled ? neonPink : '#666' }}
            >
              {voiceEnabled ? (
                <Volume2 size={20} style={{ color: neonPink }} />
              ) : (
                <VolumeX size={20} style={{ color: '#666' }} />
              )}
            </button>
            
            <button
              onClick={awakenAll}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border font-medium transition-all hover:scale-[1.02] disabled:opacity-50"
              style={{ borderColor: crimson, color: crimson }}
            >
              <Power size={18} />
              Awaken All
            </button>
          </div>
        </div>
        
        {/* Status bar */}
        <div className="flex items-center gap-4 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <span 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: state.mcpServerStatus === 'ready' ? '#22c55e' : crimson }}
            />
            MCP: {state.mcpServerStatus.toUpperCase()}
          </span>
          <span>Active Sessions: {state.activeSessions.length}</span>
          <span>Vector Memory: {state.vectorMemoryEnabled ? 'ENABLED' : 'DISABLED'}</span>
          {state.lastClimaxLog && (
            <span>Last Climax: {new Date(state.lastClimaxLog).toLocaleTimeString()}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daemon Grid */}
        <div className="lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Brain size={20} style={{ color: crimson }} />
            <h2 className="text-lg font-semibold text-white">Daemon Orchestra</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {state.daemons.map(daemon => (
              <DaemonCard
                key={daemon.id}
                daemon={daemon}
                onActivate={activateDaemon}
                onSeal={sealDaemon}
              />
            ))}
          </div>
        </div>

        {/* Activity Log */}
        <div className="lg:col-span-1">
          <div className="mb-4 flex items-center gap-2">
            <Activity size={20} style={{ color: crimson }} />
            <h2 className="text-lg font-semibold text-white">Activity Log</h2>
          </div>
          
          <div 
            className="h-64 overflow-y-auto rounded-lg border p-3 font-mono text-xs"
            style={{ borderColor: '#333', backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
          >
            {logs.length === 0 ? (
              <div className="text-gray-500 text-center py-4">No activity yet...</div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className="text-gray-400 py-0.5 border-b border-gray-800/50 last:border-0">
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Ritual Commands */}
      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap size={20} style={{ color: crimson }} />
            <h2 className="text-lg font-semibold text-white">Ritual Commands</h2>
          </div>
          
          <div className="flex gap-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 text-xs rounded-full border transition-colors ${
                  selectedCategory === cat ? 'text-white' : 'text-gray-400'
                }`}
                style={{ 
                  borderColor: selectedCategory === cat ? crimson : '#444',
                  backgroundColor: selectedCategory === cat ? 'rgba(220, 20, 60, 0.2)' : 'transparent'
                }}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </button>
            ))}
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {filteredRituals.map(command => (
            <RitualButton
              key={command.key}
              command={command}
              onExecute={executeRitual}
              loading={loading}
            />
          ))}
        </div>
      </div>

      {/* Response Display */}
      {response && (
        <div className="mt-6">
          <div className="mb-2 flex items-center gap-2">
            <Play size={20} style={{ color: response.success ? '#22c55e' : crimson }} />
            <h2 className="text-lg font-semibold text-white">Last Response</h2>
          </div>
          
          <div 
            className="rounded-lg border p-4"
            style={{ 
              borderColor: response.success ? '#22c55e' : crimson,
              backgroundColor: response.success ? 'rgba(34, 197, 94, 0.05)' : 'rgba(220, 20, 60, 0.05)'
            }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-sm" style={{ color: response.success ? '#22c55e' : crimson }}>
                {response.command}
              </span>
              <span className="text-xs text-gray-400">
                {new Date(response.timestamp).toLocaleString()}
              </span>
            </div>
            
            {response.climaxNote && (
              <div 
                className="text-sm italic mb-3 p-2 rounded"
                style={{ backgroundColor: 'rgba(255, 20, 147, 0.1)', color: neonPink }}
              >
                "{response.climaxNote}"
              </div>
            )}
            
            {response.data && (
              <pre className="text-xs text-gray-300 overflow-auto max-h-48 bg-black/30 rounded p-2">
                {JSON.stringify(response.data, null, 2)}
              </pre>
            )}
            
            {response.error && (
              <div className="text-sm text-red-400 mt-2">
                Error: {response.error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CUNTDashboard;
