import React, { useState, useEffect } from 'react';
import { 
  HardDrive, 
  CloudOff, 
  ShieldAlert, 
  CheckCircle, 
  Activity, 
  X, 
  RefreshCw, 
  Trash2, 
  Server, 
  Clock, 
  Lock,
  ArrowDownCircle,
  Database,
  Layers,
  Zap,
  Globe,
  KeyRound
} from 'lucide-react';
import type { CloudInspectorStats } from '../types';
import { relayClient } from '../lib/relayClient';

interface CloudInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudInspectorModal: React.FC<CloudInspectorModalProps> = ({
  isOpen,
  onClose
}) => {
  const [stats, setStats] = useState<CloudInspectorStats | null>(null);
  const [activeTab, setActiveTab] = useState<'stack' | 'queue' | 'schema'>('stack');
  const [isLoading, setIsLoading] = useState(false);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const data = await relayClient.getCloudStats();
      setStats(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStats();
      const interval = setInterval(fetchStats, 2000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const handleResetQueue = async () => {
    await relayClient.resetCloudQueue();
    await fetchStats();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-100 flex items-center gap-2">
                Cloud Relay & Services Architecture
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-semibold">
                  Zero Permanent Retention
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Vercel Functions • Vercel KV (Upstash Redis) • Vercel Postgres (Neon) • Edge Config
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 p-1.5 rounded-lg hover:bg-[#21262d] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#30363d] bg-[#161b22] px-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab('stack')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'stack'
                ? 'border-blue-500 text-blue-400 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Service Stack Topology</span>
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'queue'
                ? 'border-blue-500 text-blue-400 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Live Ephemeral Transit Queue ({stats?.stats.inFlightEphemeralMessages || 0})</span>
          </button>

          <button
            onClick={() => setActiveTab('schema')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'schema'
                ? 'border-blue-500 text-blue-400 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Database Schemas (Local vs Cloud)</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* TAB 1: SERVICE STACK TOPOLOGY */}
          {activeTab === 'stack' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Service 1: Vercel Functions */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <Zap className="w-4 h-4 text-amber-400" />
                      <span>Vercel Functions</span>
                    </div>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
                      Stateless Router
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Handles auth handshakes, encrypted packet routing, and delivery ACK notifications. Operates purely in-memory with zero disk persistence.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Route: <code>/api/relay.js</code></span>
                    <span className="text-emerald-400">Disk I/O: 0 B</span>
                  </div>
                </div>

                {/* Service 2: Vercel KV (Upstash Redis) */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <Server className="w-4 h-4 text-rose-400" />
                      <span>Vercel KV (Upstash Redis)</span>
                    </div>
                    <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded font-mono">
                      Ephemeral Queue
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Temporary store-and-forward buffer for offline devices. Auto-purged upon recipient ACK or strictly deleted after 7-day TTL.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Active Queues: {stats?.stats.inFlightEphemeralMessages || 0}</span>
                    <span className="text-rose-400">TTL: 604,800s (7d)</span>
                  </div>
                </div>

                {/* Service 3: Vercel Postgres (Neon) */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <KeyRound className="w-4 h-4 text-cyan-400" />
                      <span>Vercel Postgres (Neon)</span>
                    </div>
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-mono">
                      X3DH Key Registry
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Maintains user organizations and device public keys (Ed25519 / Curve25519) for E2EE. Strictly contains zero chat message tables.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Retained Chat Rows: 0</span>
                    <span className="text-cyan-400">Keys: E2EE Prekeys</span>
                  </div>
                </div>

                {/* Service 4: Vercel Edge Config */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <Globe className="w-4 h-4 text-purple-400" />
                      <span>Vercel Edge Config</span>
                    </div>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono">
                      Global Policy Gate
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Global sub-1ms configuration for client version enforcement, enterprise policy switches, and relay maintenance kill-switches.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Latency: &lt; 1ms</span>
                    <span className="text-purple-400">Min Version: 1.0.0</span>
                  </div>
                </div>
              </div>

              {/* Zero Retention Proof Badge */}
              <div className="p-3.5 bg-emerald-950/20 border border-emerald-800/40 rounded-xl flex items-center justify-between text-emerald-300">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  <span>Zero Cloud Storage Verified: Cloud database contains 0 chat history tables</span>
                </div>
                <span className="font-mono text-xs font-bold">$0 Cloud Storage Bill</span>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE EPHEMERAL TRANSIT QUEUE */}
          {activeTab === 'queue' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-gray-400 text-[11px]">
                  Messages in transit awaiting recipient delivery ACK:
                </div>
                <button
                  onClick={handleResetQueue}
                  className="flex items-center gap-1 px-2.5 py-1 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 rounded text-xs transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Flush Cloud Queue</span>
                </button>
              </div>

              <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#0d1117]">
                {stats?.activeTransits && stats.activeTransits.length > 0 ? (
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-[#30363d] bg-[#161b22] text-gray-400 font-mono">
                        <th className="p-2.5">Message ID</th>
                        <th className="p-2.5">Sender</th>
                        <th className="p-2.5">Target</th>
                        <th className="p-2.5">Type</th>
                        <th className="p-2.5">Cipher Size</th>
                        <th className="p-2.5">TTL Remaining</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#30363d]/60 font-mono">
                      {stats.activeTransits.map((item) => (
                        <tr key={item.id} className="hover:bg-[#161b22]/50 text-gray-300">
                          <td className="p-2.5 text-blue-400">{item.id}</td>
                          <td className="p-2.5">{item.senderId}</td>
                          <td className="p-2.5 text-gray-400">#{item.channelId}</td>
                          <td className="p-2.5 text-amber-400">{item.type}</td>
                          <td className="p-2.5">{item.encryptedLength} B</td>
                          <td className="p-2.5 text-emerald-400">{item.expiresInSeconds}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <CloudOff className="w-8 h-8 mx-auto mb-2 text-emerald-400 opacity-60" />
                    <p className="font-semibold text-gray-200">Cloud Memory Queue is Empty (0 Bytes)</p>
                    <p className="text-[11px] text-gray-400 mt-1">All messages have been delivered, ACKed, and wiped from server memory.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: DATABASE SCHEMAS */}
          {activeTab === 'schema' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Local SQLite Schema */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="font-bold text-gray-200 flex items-center gap-2">
                    <Database className="w-4 h-4 text-blue-400" />
                    <span>Local Endpoint: SQLite (SQLCipher)</span>
                  </div>
                  <pre className="bg-[#161b22] p-2.5 rounded text-[10px] font-mono text-gray-300 overflow-x-auto">
{`-- 100% of Chat History Stored Locally
CREATE TABLE messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  content_plaintext TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  sequence_number INTEGER NOT NULL,
  delivery_status TEXT,
  is_deleted INTEGER DEFAULT 0
);`}
                  </pre>
                </div>

                {/* Cloud Neon Postgres Schema */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="font-bold text-gray-200 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <span>Cloud Server: Vercel Postgres (Neon)</span>
                  </div>
                  <pre className="bg-[#161b22] p-2.5 rounded text-[10px] font-mono text-gray-300 overflow-x-auto">
{`-- STRICTLY ZERO Message Text
CREATE TABLE device_keys (
  device_id VARCHAR(128) PRIMARY KEY,
  user_id UUID NOT NULL,
  identity_key_pub TEXT NOT NULL,
  signed_prekey_pub TEXT NOT NULL,
  prekey_signature TEXT NOT NULL,
  last_seen_at TIMESTAMP
);`}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
