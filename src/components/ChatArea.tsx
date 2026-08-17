import React, { useState, useRef, useEffect } from 'react';
import { 
  Hash, 
  Lock, 
  ShieldCheck, 
  CheckCheck, 
  Check, 
  Clock, 
  Trash2, 
  Smile, 
  Copy, 
  Search, 
  X,
  FileText,
  Download,
  AlertTriangle,
  Zap,
  Sparkles
} from 'lucide-react';
import type { Message, Channel, UserProfile } from '../types';

interface ChatAreaProps {
  channel: Channel;
  messages: Message[];
  currentUser: UserProfile;
  onSendMessage: (content: string, attachments?: any[]) => void;
  onDeleteForEveryone: (messageId: string) => void;
  onOpenLocalAI: () => void;
  isOnline: boolean;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  channel,
  messages,
  currentUser,
  onSendMessage,
  onDeleteForEveryone,
  onOpenLocalAI,
  isOnline
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filteredMessages = messages.filter(m => {
    if (!searchQuery.trim()) return true;
    return m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
           m.senderName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0d1117] relative overflow-hidden">
      {/* Header */}
      <div className="h-14 border-b border-[#30363d] px-4 flex items-center justify-between bg-[#161b22]/90 backdrop-blur select-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-gray-100 text-sm">
            <Hash className="w-4 h-4 text-gray-400" />
            <span>{channel.name}</span>
          </div>
          {channel.topic && (
            <span className="text-xs text-gray-400 border-l border-[#30363d] pl-3 max-w-md truncate hidden md:inline">
              {channel.topic}
            </span>
          )}
        </div>

        {/* Header Right Controls */}
        <div className="flex items-center gap-2 text-xs">
          {/* E2EE Shield Indicator */}
          <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2.5 py-1 rounded-full font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>AES-256 E2EE</span>
          </div>

          {/* Sequence Tracker */}
          <div className="bg-[#21262d] text-gray-300 px-2.5 py-1 rounded-md border border-[#30363d] font-mono text-[11px] hidden sm:block">
            Events: #{messages.length > 0 ? messages[messages.length - 1].sequenceNumber : 1000}
          </div>

          {/* Search Toggle */}
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-1.5 rounded-md border transition-colors ${
              showSearch
                ? 'bg-blue-600/30 border-blue-500/40 text-blue-400'
                : 'text-gray-400 hover:text-gray-200 border-transparent hover:bg-[#21262d]'
            }`}
            title="Local In-Memory Search"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Bar Overlay */}
      {showSearch && (
        <div className="px-4 py-2 bg-[#161b22] border-b border-[#30363d] flex items-center gap-2 animate-slide-up">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search local decrypted message index..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 bg-transparent text-xs text-gray-100 placeholder-gray-500 focus:outline-none"
            autoFocus
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-gray-400 hover:text-gray-200">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {filteredMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 text-xs py-16">
            <ShieldCheck className="w-10 h-10 text-gray-600 mb-2 opacity-50" />
            <p className="font-semibold text-gray-300">No messages in this local channel</p>
            <p className="text-gray-400 max-w-xs mt-1">
              All messages sent here will be end-to-end encrypted and wiped from the cloud relay once delivered.
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, index) => {
            const isMe = msg.senderId === currentUser.id;
            const timeStr = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            return (
              <div
                key={msg.id}
                className={`group flex items-start gap-3 rounded-lg p-2 transition-colors hover:bg-[#161b22]/50 ${
                  msg.isDeleted ? 'opacity-60' : ''
                }`}
              >
                <img
                  src={msg.senderAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                  alt=""
                  className="w-8 h-8 rounded-full object-cover border border-[#30363d] flex-shrink-0 mt-0.5"
                />

                <div className="flex-1 min-w-0">
                  {/* Sender & Meta Header */}
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-xs text-gray-200">
                      {msg.senderName}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {timeStr}
                    </span>
                    <span className="text-[9px] text-gray-500 font-mono bg-[#21262d] px-1 rounded">
                      #{msg.sequenceNumber}
                    </span>

                    {/* Delivery Status Tag */}
                    <div className="flex items-center gap-1 text-[10px] ml-auto">
                      {msg.status === 'DELIVERED_PURGED' && (
                        <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20" title="Delivered & Purged from Cloud Broker">
                          <CheckCheck className="w-3 h-3" />
                          <span className="hidden sm:inline">Delivered & Cloud-Purged</span>
                        </span>
                      )}
                      {msg.status === 'IN_CLOUD_TRANSIT' && (
                        <span className="flex items-center gap-1 text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20" title="In Ephemeral Cloud Transit (Awaiting ACK)">
                          <Clock className="w-3 h-3 animate-pulse" />
                          <span className="hidden sm:inline">In Cloud Transit</span>
                        </span>
                      )}
                      {msg.status === 'PENDING' && (
                        <span className="flex items-center gap-1 text-gray-400 bg-gray-500/10 px-1.5 py-0.5 rounded border border-gray-500/20" title="In Local Queue (Offline)">
                          <Clock className="w-3 h-3" />
                          <span className="hidden sm:inline">Local Outbox</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Message Body */}
                  {msg.isDeleted ? (
                    <div className="text-xs italic text-gray-400 bg-[#161b22] px-3 py-1.5 rounded border border-[#30363d]/60 flex items-center gap-2">
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>{msg.content}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-200 leading-relaxed break-words">
                      {msg.content}
                    </div>
                  )}

                  {/* Attachments if any */}
                  {msg.attachments && msg.attachments.length > 0 && !msg.isDeleted && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {msg.attachments.map(att => (
                        <div
                          key={att.id}
                          className="flex items-center gap-2 bg-[#21262d] border border-[#30363d] px-2.5 py-1.5 rounded-md text-xs text-blue-300"
                        >
                          <FileText className="w-4 h-4 text-blue-400" />
                          <span className="font-medium">{att.name}</span>
                          <span className="text-[10px] text-gray-400">({Math.round(att.size / 1024)} KB)</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hover Actions Menu */}
                {!msg.isDeleted && (
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 bg-[#21262d] border border-[#30363d] rounded-md p-0.5 shadow-md self-start ml-2">
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="p-1 text-gray-400 hover:text-gray-200 hover:bg-[#30363d] rounded"
                      title="Copy Message"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {isMe && (
                      <button
                        onClick={() => onDeleteForEveryone(msg.id)}
                        className="p-1 text-rose-400 hover:text-rose-300 hover:bg-rose-500/20 rounded"
                        title="Delete for Everyone (Dispatches Deletion Tombstone)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
};
