import React, { useState } from 'react';
import { 
  Send, 
  Paperclip, 
  Sparkles, 
  ShieldCheck, 
  Wand2, 
  Check, 
  FileText, 
  X,
  Lock
} from 'lucide-react';
import { polishDraftLocally } from '../lib/localAI';

interface MessageInputProps {
  channelName: string;
  onSendMessage: (content: string, attachments?: any[]) => void;
  isOnline: boolean;
}

export const MessageInput: React.FC<MessageInputProps> = ({
  channelName,
  onSendMessage,
  isOnline
}) => {
  const [text, setText] = useState('');
  const [isPolishing, setIsPolishing] = useState(false);
  const [attachments, setAttachments] = useState<{ id: string; name: string; size: number; type: string }[]>([]);

  const handleSend = () => {
    if (!text.trim() && attachments.length === 0) return;
    onSendMessage(text.trim(), attachments);
    setText('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleLocalAIPolish = async (tone: 'professional' | 'concise' | 'technical') => {
    if (!text.trim()) return;
    setIsPolishing(true);
    try {
      const polished = await polishDraftLocally(text, tone);
      setText(polished);
    } finally {
      setIsPolishing(false);
    }
  };

  const handleAttachMockFile = () => {
    const mockFiles = [
      { id: `att_${Date.now()}_1`, name: 'ZeroCloud_Audit_Report_2026.pdf', size: 142000, type: 'application/pdf' },
      { id: `att_${Date.now()}_2`, name: 'E2EE_Architecture_Spec.docx', size: 86400, type: 'application/vnd.word' },
      { id: `att_${Date.now()}_3`, name: 'local_slm_benchmark_results.json', size: 28400, type: 'application/json' }
    ];
    const picked = mockFiles[Math.floor(Math.random() * mockFiles.length)];
    setAttachments(prev => [...prev, picked]);
  };

  const removeAttachment = (id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id));
  };

  return (
    <div className="p-4 bg-[#161b22] border-t border-[#30363d] select-none">
      {/* AI Drafting Toolbar */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 text-[11px]">
          <span className="text-gray-400 font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>Local AI Assistant:</span>
          </span>
          <button
            onClick={() => handleLocalAIPolish('professional')}
            disabled={!text.trim() || isPolishing}
            className="px-2 py-0.5 rounded bg-[#21262d] hover:bg-purple-900/30 text-purple-300 border border-[#30363d] hover:border-purple-600/40 disabled:opacity-40 transition-colors"
          >
            ✨ Polish (Formal)
          </button>
          <button
            onClick={() => handleLocalAIPolish('concise')}
            disabled={!text.trim() || isPolishing}
            className="px-2 py-0.5 rounded bg-[#21262d] hover:bg-blue-900/30 text-blue-300 border border-[#30363d] hover:border-blue-600/40 disabled:opacity-40 transition-colors"
          >
            ⚡ Make Concise
          </button>
          <button
            onClick={() => handleLocalAIPolish('technical')}
            disabled={!text.trim() || isPolishing}
            className="px-2 py-0.5 rounded bg-[#21262d] hover:bg-emerald-900/30 text-emerald-300 border border-[#30363d] hover:border-emerald-600/40 disabled:opacity-40 transition-colors"
          >
            🔒 Append E2EE Hash
          </button>
        </div>

        {/* Status Indicator */}
        <div className="text-[10px] text-gray-400 font-mono hidden sm:flex items-center gap-1">
          <Lock className="w-3 h-3 text-emerald-400" />
          <span>Zero Prompt Leaks</span>
        </div>
      </div>

      {/* Attachments preview */}
      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachments.map(att => (
            <div
              key={att.id}
              className="flex items-center gap-2 bg-[#21262d] border border-blue-500/30 px-2.5 py-1 rounded-md text-xs text-blue-300"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>{att.name}</span>
              <button
                onClick={() => removeAttachment(att.id)}
                className="text-gray-400 hover:text-rose-400 ml-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Input container */}
      <div className="bg-[#0d1117] border border-[#30363d] rounded-lg p-2 focus-within:border-blue-500/80 transition-colors">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isOnline 
              ? `Message #${channelName} (encrypted with AES-GCM-256 before send)...` 
              : `[Offline Mode] Message will queue in local SQLite/IndexedDB outbox...`
          }
          className="w-full bg-transparent text-xs text-gray-100 placeholder-gray-500 focus:outline-none resize-none"
        />

        <div className="flex items-center justify-between pt-1 border-t border-[#21262d] text-xs">
          <div className="flex items-center gap-1">
            <button
              onClick={handleAttachMockFile}
              className="p-1.5 text-gray-400 hover:text-gray-200 hover:bg-[#21262d] rounded-md transition-colors"
              title="Attach Local File (Zero-Knowledge Hash)"
            >
              <Paperclip className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-gray-500 hidden sm:inline">
              Press Enter ↵ to send
            </span>
            <button
              onClick={handleSend}
              disabled={!text.trim() && attachments.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-md font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
