import React from 'react';
import { 
  Hash, 
  Lock, 
  ShieldCheck, 
  Brain, 
  HardDrive, 
  CloudOff, 
  Sliders, 
  FileText, 
  HelpCircle,
  FolderGit2,
  Users,
  ChevronDown
} from 'lucide-react';
import type { Channel, UserProfile } from '../types';

interface SidebarProps {
  channels: Channel[];
  activeChannelId: string;
  onSelectChannel: (channelId: string) => void;
  currentUser: UserProfile;
  onOpenInspector: () => void;
  onOpenLocalAI: () => void;
  onOpenPitchDeck: () => void;
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  channels,
  activeChannelId,
  onSelectChannel,
  currentUser,
  onOpenInspector,
  onOpenLocalAI,
  onOpenPitchDeck,
  onOpenSettings
}) => {
  return (
    <aside className="w-64 bg-[#161b22] border-r border-[#30363d] flex flex-col justify-between h-full select-none text-gray-300">
      {/* Header / Brand */}
      <div>
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-gray-100 flex items-center gap-1.5">
                ZeroCloud
                <span className="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1 py-0.2 rounded font-semibold uppercase tracking-wider">
                  Enterprise
                </span>
              </h1>
              <p className="text-[11px] text-gray-400">Signal-Grade Local AI</p>
            </div>
          </div>
        </div>

        {/* Local Security & Zero-Storage Guarantee Banner */}
        <div className="mx-3 my-2.5 p-2.5 rounded-lg bg-[#0d1117] border border-[#30363d] text-xs">
          <div className="flex items-center justify-between text-emerald-400 font-semibold mb-1">
            <div className="flex items-center gap-1.5">
              <CloudOff className="w-3.5 h-3.5" />
              <span>Zero Cloud Retained</span>
            </div>
            <span className="text-[10px] bg-emerald-500/20 px-1.5 py-0.2 rounded text-emerald-300">0 B Storage</span>
          </div>
          <p className="text-[11px] text-gray-400 leading-tight">
            Transits are decrypted locally and purged immediately from server memory on delivery ACK.
          </p>
        </div>

        {/* Navigation Channels */}
        <div className="px-3 pt-2">
          <div className="flex items-center justify-between text-gray-400 text-[11px] font-semibold tracking-wider uppercase px-2 mb-1.5">
            <span className="flex items-center gap-1">
              <ChevronDown className="w-3 h-3" />
              Encrypted Channels
            </span>
            <span className="text-[10px] font-normal text-gray-400">AES-256</span>
          </div>

          <div className="space-y-0.5">
            {channels.map(channel => {
              const isActive = channel.id === activeChannelId;
              return (
                <button
                  key={channel.id}
                  onClick={() => onSelectChannel(channel.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold shadow-sm'
                      : 'text-gray-300 hover:bg-[#21262d] hover:text-gray-100'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    {channel.isDirect ? (
                      <Lock className="w-3.5 h-3.5 opacity-70" />
                    ) : (
                      <Hash className="w-3.5 h-3.5 opacity-70" />
                    )}
                    <span className="truncate">{channel.name}</span>
                  </div>
                  {channel.unreadCount && channel.unreadCount > 0 ? (
                    <span className="bg-rose-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                      {channel.unreadCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Workspaces & Direct Peers */}
        <div className="px-3 pt-4">
          <div className="flex items-center justify-between text-gray-400 text-[11px] font-semibold tracking-wider uppercase px-2 mb-1.5">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              Direct Peers (E2EE)
            </span>
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-gray-300 hover:bg-[#21262d]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Alice (SecOps)</span>
              </div>
              <span className="text-[10px] text-gray-400">PC-1</span>
            </div>
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-gray-300 hover:bg-[#21262d]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Bob (Architect)</span>
              </div>
              <span className="text-[10px] text-gray-400">PC-2</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Tools & Local AI Workspace */}
      <div className="p-3 border-t border-[#30363d] space-y-1.5 bg-[#0d1117]/60">
        <button
          onClick={onOpenLocalAI}
          className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-purple-950/40 hover:bg-purple-900/50 border border-purple-800/60 text-purple-300 text-xs font-semibold transition-colors"
        >
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-purple-400" />
            <span>Local SLM Workspace</span>
          </div>
          <span className="text-[10px] bg-purple-800 text-purple-200 px-1 rounded">100% Offline</span>
        </button>

        <button
          onClick={onOpenInspector}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-gray-300 hover:bg-[#21262d] transition-colors"
        >
          <HardDrive className="w-4 h-4 text-blue-400" />
          <span>Cloud Broker Audit</span>
        </button>

        <button
          onClick={onOpenPitchDeck}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-gray-300 hover:bg-[#21262d] transition-colors"
        >
          <FileText className="w-4 h-4 text-cyan-400" />
          <span>Pitch Deck (12 Slides)</span>
        </button>

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-gray-300 hover:bg-[#21262d] transition-colors"
        >
          <Sliders className="w-4 h-4 text-gray-400" />
          <span>Settings & Relay Config</span>
        </button>
      </div>
    </aside>
  );
};
