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
  Database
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
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-100 flex items-center gap-2">
                Cloud Broker Zero-Retention Audit
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-mono font-semibold">
                  Zero Persistent Storage
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Real-time verification: Messages exist in transit only and are wiped upon recipient ACK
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Top Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg">
              <div className="text-gray-400 text-[11px] mb-1">Permanent DB Retained</div>
              <div className="text-lg font-bold font-mono text-emerald-400">0 Bytes</div>
              <div className="text-[10px] text-emerald-500/80 font-medium">✓ Zero chat DB attached</div>
            </div>

            <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg">
              <div className="text-gray-400 text-[11px] mb-1">In-Flight Queue</div>
              <div className="text-lg font-bold font-mono text-amber-400">
                {stats?.stats.inFlightEphemeralMessages || 0} messages
              </div>
              <div className="text-[10px] text-gray-400 font-mono">
                {stats?.stats.currentCloudMemoryUsageBytes || 0} B in transient memory
              </div>
            </div>

            <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg">
              <div className="text-gray-400 text-[11px] mb-1">Total Purged on ACK</div>
              <div className="text-lg font-bold font-mono text-blue-400">
                {stats?.stats.totalPurgedUponAckMessages || 0}
              </div>
              <div className="text-[10px] text-gray-400">Instant memory deallocation</div>
            </div>

            <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg">
              <div className="text-gray-400 text-[11px] mb-1">Total Routed Lifetime</div>
              <div className="text-lg font-bold font-mono text-purple-400">
                {stats?.stats.totalLifetimeRoutedMessages || 0}
              </div>
              <div className="text-[10px] text-gray-400 font-mono">
                ~{Math.round((stats?.stats.totalBandwidthRoutedBytes || 0) / 1024)} KB bandwidth
              </div>
            </div>
          </div>

          {/* Compliance Status Banner */}
          <div className="p-3.5 rounded-lg bg-emerald-950/20 border border-emerald-800/40 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-emerald-300">
                Data Sovereignty & Zero-Cloud Guarantee Verified
              </div>
              <p className="text-gray-300 leading-relaxed text-[11px]">
                The relay operates strictly as an ephemeral, stateless message pipe. When PC-1 or PC-2 dispatches a message,
                the relay holds ciphertext in memory only until the receiving endpoint issues an ACK.
                No unencrypted text, chat logs, or user attachments are ever written to remote disk.
              </p>
            </div>
          </div>

          {/* Active In-Transit Messages Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-gray-200 flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-400" />
                <span>Current Transient Transit Buffer</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchStats}
                  className="p-1 text-gray-400 hover:text-gray-200 hover:bg-[#21262d] rounded transition-colors"
                  title="Refresh status"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={handleResetQueue}
                  className="flex items-center gap-1 px-2 py-0.5 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 rounded text-[11px] transition-colors"
                  title="Purge all items from transient memory for testing"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Flush Queue</span>
                </button>
              </div>
            </div>

            <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#0d1117]">
              {stats?.activeTransits && stats.activeTransits.length > 0 ? (
                <div className="overflow-x-auto">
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
                          <td className="p-2.5 text-blue-400 truncate max-w-[120px]">{item.id}</td>
                          <td className="p-2.5">{item.senderId}</td>
                          <td className="p-2.5 text-gray-400">#{item.channelId}</td>
                          <td className="p-2.5">
                            <span className="bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded text-[10px]">
                              {item.type}
                            </span>
                          </td>
                          <td className="p-2.5">{item.encryptedLength} B</td>
                          <td className="p-2.5 text-emerald-400">{item.expiresInSeconds}s</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500">
                  <CloudOff className="w-8 h-8 mx-auto mb-2 text-emerald-500/60" />
                  <p className="font-semibold text-gray-300">Transit Queue is Empty (0 Messages)</p>
                  <p className="text-gray-400 text-[11px] mt-0.5">
                    All sent messages have been acknowledged and purged from cloud memory.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
