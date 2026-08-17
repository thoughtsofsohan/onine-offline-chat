import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, initializeDefaultDatabase } from './lib/db';
import { syncEngine } from './lib/syncEngine';
import { relayClient } from './lib/relayClient';
import { neonClient } from './lib/neonClient';
import type { Channel, Message, UserProfile } from './types';

// Components
import { DeviceSimulatorBar } from './components/DeviceSimulatorBar';
import { Sidebar } from './components/Sidebar';
import { ChatArea } from './components/ChatArea';
import { MessageInput } from './components/MessageInput';
import { LocalAIPanel } from './components/LocalAIPanel';
import { CloudInspectorModal } from './components/CloudInspectorModal';
import { PitchDeckModal } from './components/PitchDeckModal';
import { SettingsModal } from './components/SettingsModal';

export const App: React.FC = () => {
  const [activePartition, setActivePartition] = useState<'pc1' | 'pc2'>('pc1');
  const [activeChannelId, setActiveChannelId] = useState<string>('general');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Modals state
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isLocalAIOpen, setIsLocalAIOpen] = useState(false);
  const [isPitchDeckOpen, setIsPitchDeckOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Initialize DB and Neon Postgres Identity Registry on mount
  useEffect(() => {
    initializeDefaultDatabase();
    neonClient.initIdentityRegistry().catch(err => console.warn('Neon init on mount:', err));
    syncEngine.setPartition(activePartition);
    syncEngine.setOnlineStatus(isOnline);
    syncEngine.startAutoSync(1500, activeChannelId);

    return () => {
      syncEngine.stopAutoSync();
    };
  }, []);

  // Update syncEngine when partition or channel changes
  useEffect(() => {
    syncEngine.setPartition(activePartition);
    syncEngine.startAutoSync(1500, activeChannelId);
  }, [activePartition, activeChannelId]);

  // Reactive DB queries (Partition isolated & ordered by monotonic sequence)
  const channels = useLiveQuery(() => db.channels.toArray()) || [];
  const users = useLiveQuery(() => db.users.toArray()) || [];
  const messages = useLiveQuery(
    async () => {
      const allForPartition = await db.messages
        .where('localDevicePartition')
        .equals(activePartition)
        .toArray();

      return allForPartition
        .filter(m => m.channelId === activeChannelId)
        .sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));
    },
    [activeChannelId, activePartition]
  ) || [];

  const currentUser: UserProfile = users.find(u => u.partition === activePartition) || {
    id: activePartition === 'pc1' ? 'alice_pc1' : 'bob_pc2',
    name: activePartition === 'pc1' ? 'Alice (SecOps Lead)' : 'Bob (Core Architect)',
    role: activePartition === 'pc1' ? 'Chief Security Officer' : 'Senior Systems Engineer',
    avatar: activePartition === 'pc1' 
      ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
      : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    deviceLabel: activePartition === 'pc1' ? 'PC-1 (Office Desktop)' : 'PC-2 (Remote Laptop)',
    status: 'online',
    partition: activePartition
  };

  const activeChannel = channels.find(c => c.id === activeChannelId) || {
    id: 'general',
    name: 'general',
    topic: 'Company-wide updates & general watercooler conversations'
  };

  // Handlers
  const handleSwitchDevice = (partition: 'pc1' | 'pc2') => {
    setActivePartition(partition);
    syncEngine.setPartition(partition);
  };

  const handleToggleOnline = (online: boolean) => {
    setIsOnline(online);
    syncEngine.setOnlineStatus(online);
  };

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      await syncEngine.triggerCatchUpSync(activeChannelId);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSendMessage = async (content: string, attachments?: any[]) => {
    await syncEngine.sendMessage(activeChannelId, content, currentUser, attachments);
  };

  const handleDeleteForEveryone = async (messageId: string) => {
    await syncEngine.deleteMessageForEveryone(messageId, currentUser);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0d1117] text-slate-100 overflow-hidden select-none font-sans">
      {/* Top Device Simulator Bar */}
      <DeviceSimulatorBar
        currentUser={currentUser}
        onSwitchDevice={handleSwitchDevice}
        isOnline={isOnline}
        onToggleOnline={handleToggleOnline}
        onManualSync={handleManualSync}
        onOpenInspector={() => setIsInspectorOpen(true)}
        onOpenPitchDeck={() => setIsPitchDeckOpen(true)}
        onOpenLocalAI={() => setIsLocalAIOpen(true)}
        isSyncing={isSyncing}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          channels={channels}
          activeChannelId={activeChannelId}
          onSelectChannel={setActiveChannelId}
          currentUser={currentUser}
          onOpenInspector={() => setIsInspectorOpen(true)}
          onOpenLocalAI={() => setIsLocalAIOpen(true)}
          onOpenPitchDeck={() => setIsPitchDeckOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {/* Center / Chat Area */}
        <main className="flex-1 flex flex-col h-full bg-[#0d1117]">
          <ChatArea
            channel={activeChannel}
            messages={messages}
            currentUser={currentUser}
            onSendMessage={handleSendMessage}
            onDeleteForEveryone={handleDeleteForEveryone}
            onOpenLocalAI={() => setIsLocalAIOpen(true)}
            isOnline={isOnline}
          />

          {/* Message Input Box */}
          <MessageInput
            channelName={activeChannel.name}
            onSendMessage={handleSendMessage}
            isOnline={isOnline}
          />
        </main>
      </div>

      {/* Modals */}
      <LocalAIPanel
        isOpen={isLocalAIOpen}
        onClose={() => setIsLocalAIOpen(false)}
        messages={messages}
        channelName={activeChannel.name}
      />

      <CloudInspectorModal
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
      />

      <PitchDeckModal
        isOpen={isPitchDeckOpen}
        onClose={() => setIsPitchDeckOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onRefreshData={() => {
          initializeDefaultDatabase();
        }}
      />
    </div>
  );
};

export default App;
