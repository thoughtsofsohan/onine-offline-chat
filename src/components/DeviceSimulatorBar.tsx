import React, { useState, useEffect } from 'react';
import { 
  Laptop, 
  Monitor, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  ShieldCheck, 
  Cloud, 
  Brain, 
  Presentation, 
  Activity, 
  Zap,
  Radio
} from 'lucide-react';
import type { UserProfile } from '../types';
import { relayClient } from '../lib/relayClient';
import { wsClient } from '../lib/wsClient';

interface DeviceSimulatorBarProps {
  currentUser: UserProfile;
  onSwitchDevice: (partition: 'pc1' | 'pc2') => void;
  isOnline: boolean;
  onToggleOnline: (online: boolean) => void;
  onManualSync: () => void;
  onOpenInspector: () => void;
  onOpenPitchDeck: () => void;
  onOpenLocalAI: () => void;
  isSyncing: boolean;
}

export const DeviceSimulatorBar: React.FC<DeviceSimulatorBarProps> = ({
  currentUser,
  onSwitchDevice,
  isOnline,
  onToggleOnline,
  onManualSync,
  onOpenInspector,
  onOpenPitchDeck,
  onOpenLocalAI,
  isSyncing
}) => {
  const [cloudQueueCount, setCloudQueueCount] = useState<number>(0);
  const [wsStatus, setWsStatus] = useState<{ isConnected: boolean; latencyMs: number }>({
    isConnected: true,
    latencyMs: 1
  });

  useEffect(() => {
    const updateStats = async () => {
      const stats = await relayClient.getCloudStats();
      setCloudQueueCount(stats.stats.inFlightEphemeralMessages);
      setWsStatus(wsClient.getStatus());
    };

    updateStats();
    const interval = setInterval(updateStats, 1500);
    return () => clearInterval(interval);
  }, []);

  const isPC1 = currentUser.partition === 'pc1';

  return (
    <div className="bg-[#161b22] border-b border-[#30363d] px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs select-none">
      {/* Left: Device / Partition Switcher */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 bg-[#0d1117] px-2.5 py-1 rounded-md border border-[#30363d]">
          <span className="text-gray-400 font-medium">Device:</span>
          <button
            onClick={() => onSwitchDevice('pc1')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-all ${
              isPC1
                ? 'bg-blue-600/30 text-blue-400 border border-blue-500/40 shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#21262d]'
            }`}
            title="Switch to PC-1 (Office Desktop)"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>PC-1 (Office)</span>
          </button>
          
          <button
            onClick={() => onSwitchDevice('pc2')}
            className={`flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-all ${
              !isPC1
                ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-[#21262d]'
            }`}
            title="Switch to PC-2 (Remote WFH Laptop)"
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>PC-2 (Remote WFH)</span>
          </button>
        </div>

        {/* User Identity Pill */}
        <div className="flex items-center gap-2 bg-[#21262d] px-2.5 py-1 rounded-md border border-[#30363d]/80 text-gray-300">
          <img src={currentUser.avatar} alt="" className="w-4 h-4 rounded-full object-cover" />
          <span className="font-semibold text-gray-200">{currentUser.name}</span>
          <span className="text-[10px] text-gray-400 hidden sm:inline">({currentUser.deviceLabel})</span>
        </div>
      </div>

      {/* Center: Network & Sync Simulator Controls */}
      <div className="flex items-center gap-2">
        {/* Real-Time WebSocket Push Badge */}
        <div 
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-mono text-[11px]"
          title="Sub-millisecond WebSocket instant push and immediate cloud ACK purge"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <Zap className="w-3 h-3 text-amber-400" />
          <span>WebSocket: Live ({wsStatus.latencyMs}ms)</span>
        </div>

        <button
          onClick={() => onToggleOnline(!isOnline)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md border font-medium transition-all ${
            isOnline
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-400 hover:bg-rose-500/25 animate-pulse'
          }`}
          title="Toggle network connectivity to test offline store-and-forward queueing"
        >
          {isOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5" />
              <span>Online (WAN)</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline</span>
            </>
          )}
        </button>

        <button
          onClick={onManualSync}
          disabled={!isOnline || isSyncing}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#21262d] hover:bg-[#30363d] text-gray-300 border border-[#30363d] font-medium transition-all ${
            isSyncing ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          title="Query ephemeral relay for sequence updates and catch-up logs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-400' : ''}`} />
          <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
        </button>

        {/* Ephemeral Cloud Storage Counter */}
        <div 
          onClick={onOpenInspector}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border cursor-pointer transition-all ${
            cloudQueueCount === 0
              ? 'bg-blue-500/10 border-blue-500/30 text-blue-400 hover:bg-blue-500/20'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
          }`}
          title="Click to inspect live Cloud Relay storage"
        >
          <Cloud className="w-3.5 h-3.5" />
          <span>Cloud Queue:</span>
          <span className="font-mono font-bold px-1.5 py-0.2 bg-black/40 rounded">
            {cloudQueueCount} {cloudQueueCount === 1 ? 'item' : 'items'}
          </span>
          {cloudQueueCount === 0 && (
            <span className="text-[10px] text-emerald-400 font-semibold">(0 Bytes)</span>
          )}
        </div>
      </div>

      {/* Right: Quick Tools */}
      <div className="flex items-center gap-2">
        <button
          onClick={onOpenLocalAI}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 font-medium transition-all"
          title="Open Local SLM Inference Workspace ($0 Cloud API Cost)"
        >
          <Brain className="w-3.5 h-3.5 text-purple-400" />
          <span>Local SLM</span>
          <span className="bg-purple-950 text-purple-300 text-[10px] px-1 py-0.2 rounded border border-purple-800">$0</span>
        </button>

        <button
          onClick={onOpenPitchDeck}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-medium transition-all"
          title="View the 12-slide Pitch Deck document from PDF"
        >
          <Presentation className="w-3.5 h-3.5 text-cyan-400" />
          <span>Pitch Deck</span>
        </button>
      </div>
    </div>
  );
};
