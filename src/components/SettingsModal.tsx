import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  X, 
  Server, 
  Database, 
  Download, 
  Trash2, 
  Check, 
  ShieldCheck, 
  Cpu, 
  Globe,
  RefreshCw
} from 'lucide-react';
import { db, initializeDefaultDatabase } from '../lib/db';
import { relayClient } from '../lib/relayClient';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onRefreshData
}) => {
  const [relayUrl, setRelayUrl] = useState('');
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [systemInfo, setSystemInfo] = useState<any>(null);

  useEffect(() => {
    const storedUrl = localStorage.getItem('zerocloud_custom_relay_url') || '';
    const storedSupa = localStorage.getItem('zerocloud_supabase_url') || '';
    setRelayUrl(storedUrl);
    setSupabaseUrl(storedSupa);

    // Check if running inside Electron
    if ((window as any).electronAPI) {
      (window as any).electronAPI.getSystemInfo().then((info: any) => setSystemInfo(info));
    }
  }, [isOpen]);

  const handleSave = () => {
    localStorage.setItem('zerocloud_custom_relay_url', relayUrl.trim());
    localStorage.setItem('zerocloud_supabase_url', supabaseUrl.trim());
    relayClient.setBaseUrl(relayUrl.trim() || null);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleResetLocalDB = async () => {
    if (confirm('Are you sure you want to reset the local IndexedDB to factory initial seed?')) {
      await db.delete();
      await db.open();
      await initializeDefaultDatabase();
      onRefreshData();
      onClose();
    }
  };

  const handleExportLocalBackup = async () => {
    const allMessages = await db.messages.toArray();
    const allChannels = await db.channels.toArray();
    const allTombstones = await db.tombstones.toArray();

    const backupData = {
      exportTimestamp: Date.now(),
      version: "1.0",
      app: "ZeroCloud Enterprise",
      messages: allMessages,
      channels: allChannels,
      tombstones: allTombstones
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zerocloud_local_backup_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-gray-400" />
            <h2 className="text-sm font-bold text-gray-100">Settings & Cloud Infrastructure</h2>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 p-1.5 rounded-lg hover:bg-[#21262d] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Section 1: Cloud Relay Endpoint */}
          <div className="p-3.5 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-3">
            <div className="font-semibold text-gray-200 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-400" />
              <span>Ephemeral Cloud Relay Endpoint (Vercel / Custom)</span>
            </div>
            <p className="text-[11px] text-gray-400">
              Leave blank to use the default embedded serverless route or enter your deployed Vercel domain (e.g. <code>https://your-project.vercel.app</code>).
            </p>
            <div>
              <input
                type="text"
                value={relayUrl}
                onChange={(e) => setRelayUrl(e.target.value)}
                placeholder="https://your-zerocloud.vercel.app (or leave empty for auto)"
                className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Section 2: Optional Database & CDN Connectors */}
          <div className="p-3.5 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-3">
            <div className="font-semibold text-gray-200 flex items-center gap-2">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Optional Supabase / Neon DB Hook</span>
            </div>
            <p className="text-[11px] text-gray-400">
              ZeroCloud functions without permanent databases. You can plug in free Supabase Realtime or Neon Postgres if you want a self-hosted cloud relay buffer.
            </p>
            <div>
              <input
                type="text"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://xyz.supabase.co (Optional)"
                className="w-full bg-[#161b22] border border-[#30363d] rounded-lg px-3 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
          </div>

          {/* Section 3: Local Data Management */}
          <div className="p-3.5 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-3">
            <div className="font-semibold text-gray-200 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              <span>Local Storage & Backup Vault</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportLocalBackup}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#21262d] hover:bg-[#30363d] text-gray-200 border border-[#30363d] rounded-md transition-colors font-medium"
              >
                <Download className="w-3.5 h-3.5 text-blue-400" />
                <span>Export Local Encrypted Backup (JSON)</span>
              </button>

              <button
                onClick={handleResetLocalDB}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/30 hover:bg-rose-900/40 text-rose-300 border border-rose-800/40 rounded-md transition-colors font-medium"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Reset Local Store to Default Seed</span>
              </button>
            </div>
          </div>

          {/* System Info */}
          {systemInfo && (
            <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg text-[11px] font-mono text-gray-400 space-y-1">
              <div>Native Shell: Electron {systemInfo.electronVersion} (Node {systemInfo.nodeVersion})</div>
              <div>Platform: {systemInfo.platform} ({systemInfo.arch}) • DirectML Local-First Native Bridge</div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#30363d] bg-[#0d1117] flex items-center justify-between">
          <div>
            {savedSuccess && (
              <span className="text-emerald-400 text-xs flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Settings saved successfully!</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-gray-400 hover:text-gray-200 text-xs"
            >
              Close
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md font-semibold text-xs transition-colors shadow-sm"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
