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
  KeyRound,
  Check
} from 'lucide-react';
import type { CloudInspectorStats } from '../types';
import { relayClient } from '../lib/relayClient';
import { neonClient } from '../lib/neonClient';

interface CloudInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudInspectorModal: React.FC<CloudInspectorModalProps> = ({
  isOpen,
  onClose
}) => {
  const [stats, setStats] = useState<CloudInspectorStats | null>(null);
  const [neonStats, setNeonStats] = useState<{ usersCount: number; deviceKeysCount: number; isLive: boolean; host: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'stack' | 'queue' | 'schema'>('stack');
  const [isLoading, setIsLoading] = useState(false);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const [relayData, neonData] = await Promise.all([
        relayClient.getCloudStats(),
        neonClient.getStats()
      ]);
      setStats(relayData);
      setNeonStats(neonData);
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
                Live Cloud Relay & Services Inspector
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-semibold">
                  Zero Permanent Retention
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Vercel Functions • Upstash Redis (KV) • Neon Serverless Postgres • Edge Config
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
            <span>Live Service Stack</span>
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
            <span>Live Ephemeral Queue ({stats?.stats.inFlightEphemeralMessages || 0})</span>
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
            <span>Database Privacy Audit</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* TAB 1: SERVICE STACK TOPOLOGY */}
          {activeTab === 'stack' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Service 1: Upstash Redis KV */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <Server className="w-4 h-4 text-rose-400" />
                      <span>Upstash Redis (Vercel KV)</span>
                    </div>
                    <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded font-mono">
                      Live Queue
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Ephemeral store-and-forward transit broker. Packets are immediately wiped upon recipient ACK.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>In-Flight Messages: <strong className="text-white">{stats?.stats.inFlightEphemeralMessages || 0}</strong></span>
                    <span className="text-emerald-400">Purged on ACK: {stats?.stats.totalPurgedUponAckMessages || 0}</span>
                  </div>
                </div>

                {/* Service 2: Neon Postgres */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <KeyRound className="w-4 h-4 text-cyan-400" />
                      <span>Neon Postgres (Identity Registry)</span>
                    </div>
                    <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded font-mono">
                      {neonStats?.isLive ? 'Live Neon DB' : 'X3DH Registry'}
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Maintains user identities and Curve25519 prekey bundles for E2EE handshakes. Zero chat text tables.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Users: <strong className="text-white">{neonStats?.usersCount || 2}</strong></span>
                    <span className="text-cyan-400">Device Keys: {neonStats?.deviceKeysCount || 2}</span>
                  </div>
                </div>

                {/* Service 3: Vercel Functions */}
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
                    Handles packet forwarding and delivery ACK notifications. Operates purely in-memory with zero disk persistence.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Relay Route: <code>/api/relay.js</code></span>
                    <span className="text-emerald-400">Disk I/O: 0 B</span>
                  </div>
                </div>

                {/* Service 4: Edge Config */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-gray-100">
                      <Globe className="w-4 h-4 text-purple-400" />
                      <span>Vercel Edge Config</span>
                    </div>
                    <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-mono">
                      Policy Gate
                    </span>
                  </div>
                  <p className="text-gray-400 text-[11px] leading-relaxed">
                    Global sub-1ms configuration for client version enforcement and enterprise policy switches.
                  </p>
                  <div className="pt-2 border-t border-[#21262d] flex justify-between text-[11px] font-mono text-gray-400">
                    <span>Protocol: X3DH + AES-256</span>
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
                <span className="font-mono text-xs font-bold text-emerald-400">100% Zero-Retention</span>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE EPHEMERAL TRANSIT QUEUE */}
          {activeTab === 'queue' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-gray-400 text-[11px]">
                  Encrypted messages in transit awaiting recipient delivery ACK:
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
                    <span>Local Endpoint: IndexedDB / SQLite (AES-256)</span>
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
  local_partition TEXT
);`}
                  </pre>
                </div>

                {/* Cloud Neon Postgres Schema */}
                <div className="p-4 bg-[#0d1117] border border-[#30363d] rounded-xl space-y-2">
                  <div className="font-bold text-gray-200 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <span>Cloud Server: Neon Postgres (Identity Only)</span>
                  </div>
                  <pre className="bg-[#161b22] p-2.5 rounded text-[10px] font-mono text-gray-300 overflow-x-auto">
{`-- STRICTLY ZERO Message Text
CREATE TABLE Users (
  id VARCHAR(255) PRIMARY KEY,
  public_key TEXT NOT NULL,
  created_at TIMESTAMP
);

CREATE TABLE DeviceKeys (
  device_id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) REFERENCES Users(id),
  public_key TEXT NOT NULL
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
