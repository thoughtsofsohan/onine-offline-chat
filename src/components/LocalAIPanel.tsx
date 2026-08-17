import React, { useState } from 'react';
import { 
  Brain, 
  Sparkles, 
  ShieldCheck, 
  DollarSign, 
  Cpu, 
  CheckCircle2, 
  ListOrdered, 
  Search, 
  X, 
  RefreshCw, 
  FileCheck,
  AlertCircle,
  Clock
} from 'lucide-react';
import type { Message, AISummaryResult } from '../types';
import { summarizeThreadLocally, searchMessagesLocally, getLocalAISystemStats } from '../lib/localAI';

interface LocalAIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  messages: Message[];
  channelName: string;
}

export const LocalAIPanel: React.FC<LocalAIPanelProps> = ({
  isOpen,
  onClose,
  messages,
  channelName
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'search' | 'stats'>('summary');
  const [summaryResult, setSummaryResult] = useState<AISummaryResult | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ message: Message; score: number; highlighted: string }[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const stats = getLocalAISystemStats();

  const handleGenerateSummary = async () => {
    setIsSummarizing(true);
    try {
      const res = await summarizeThreadLocally(messages);
      setSummaryResult(res);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const results = await searchMessagesLocally(query, messages);
      setSearchResults(results);
    } finally {
      setIsSearching(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-100 flex items-center gap-2">
                Local SLM Intelligence Center
                <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded font-mono">
                  100% Offline
                </span>
              </h2>
              <p className="text-xs text-gray-400">
                Zero API calls • Zero cloud prompt exposure • Native hardware execution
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

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#30363d] bg-[#161b22] px-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab('summary')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'summary'
                ? 'border-purple-500 text-purple-300 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Thread Recap & Actions</span>
          </button>

          <button
            onClick={() => setActiveTab('search')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'search'
                ? 'border-purple-500 text-purple-300 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Smart Semantic Search</span>
          </button>

          <button
            onClick={() => setActiveTab('stats')}
            className={`py-2.5 px-3 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'stats'
                ? 'border-purple-500 text-purple-300 font-semibold'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy & Cost Audit</span>
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* TAB 1: SUMMARY */}
          {activeTab === 'summary' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-[#0d1117] p-3 rounded-lg border border-[#30363d]">
                <div>
                  <div className="font-semibold text-gray-200">
                    Channel: #{channelName} ({messages.length} messages)
                  </div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    Local model processes all messages in memory without external API requests.
                  </div>
                </div>

                <button
                  onClick={handleGenerateSummary}
                  disabled={isSummarizing || messages.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-md transition-colors disabled:opacity-40 shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSummarizing ? 'animate-spin' : ''}`} />
                  <span>{isSummarizing ? 'Synthesizing...' : 'Summarize Thread'}</span>
                </button>
              </div>

              {summaryResult ? (
                <div className="space-y-3 animate-fade-in">
                  {/* Executive Summary Card */}
                  <div className="p-3.5 rounded-lg bg-purple-950/20 border border-purple-800/40 space-y-2">
                    <div className="flex items-center gap-2 text-purple-300 font-semibold">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      <span>Executive Overview</span>
                    </div>
                    <p className="text-gray-300 leading-relaxed">
                      {summaryResult.summary}
                    </p>
                  </div>

                  {/* Bullet Takeaways */}
                  <div className="p-3.5 rounded-lg bg-[#0d1117] border border-[#30363d] space-y-2">
                    <div className="flex items-center gap-2 text-gray-200 font-semibold">
                      <ListOrdered className="w-4 h-4 text-blue-400" />
                      <span>Key Takeaways</span>
                    </div>
                    <ul className="space-y-1.5 text-gray-300 list-disc list-inside">
                      {summaryResult.bulletPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Action Items */}
                  {summaryResult.actionItems.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-[#0d1117] border border-[#30363d] space-y-2">
                      <div className="flex items-center gap-2 text-gray-200 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>Detected Action Items</span>
                      </div>
                      <div className="space-y-1.5">
                        {summaryResult.actionItems.map((item, i) => (
                          <div key={i} className="flex items-center justify-between p-2 rounded bg-[#161b22] border border-[#30363d]/60">
                            <span className="text-gray-200 font-medium">{item.task}</span>
                            <div className="flex items-center gap-2">
                              {item.assignee && (
                                <span className="text-[10px] text-gray-400 bg-[#21262d] px-1.5 py-0.5 rounded">
                                  {item.assignee}
                                </span>
                              )}
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                item.urgency === 'high' ? 'bg-rose-500/20 text-rose-300' : 'bg-blue-500/20 text-blue-300'
                              }`}>
                                {item.urgency}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Air-gap guarantee badge */}
                  <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-800/40 flex items-center justify-between text-emerald-300 text-[11px]">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>{summaryResult.privacyGuarantee}</span>
                    </div>
                    <span className="font-mono font-bold">$0.00 Cloud Cost</span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-gray-500">
                  <Brain className="w-10 h-10 mx-auto mb-2 text-gray-600 opacity-60" />
                  <p>Click "Summarize Thread" above to execute local on-device SLM inference.</p>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SEMANTIC SEARCH */}
          {activeTab === 'search' && (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search keywords, topics, cryptographic keys or action items..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full bg-[#0d1117] border border-[#30363d] rounded-lg pl-9 pr-4 py-2.5 text-xs text-gray-100 placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {searchResults.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-gray-400 text-[11px]">
                    Found {searchResults.length} relevant message(s) in local storage:
                  </div>
                  {searchResults.map((res, idx) => (
                    <div key={idx} className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                        <span className="font-semibold text-gray-200">{res.message.senderName}</span>
                        <span className="font-mono text-purple-400">Relevance Score: {res.score}</span>
                      </div>
                      <div
                        className="text-gray-300 text-xs"
                        dangerouslySetInnerHTML={{ __html: res.highlighted }}
                      />
                    </div>
                  ))}
                </div>
              ) : searchQuery.trim() ? (
                <div className="text-center py-8 text-gray-500">
                  No local messages matched your search query.
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Type any search term to perform instant offline BM25 semantic querying.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PRIVACY & COST AUDIT */}
          {activeTab === 'stats' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
                  <div className="text-gray-400 text-[11px] flex items-center gap-1.5">
                    <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                    <span>External AI Cost</span>
                  </div>
                  <div className="text-lg font-bold font-mono text-emerald-400">$0.00 / month</div>
                  <div className="text-[10px] text-gray-500">Traditional SaaS spends $0.02 - $0.05 per prompt</div>
                </div>

                <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
                  <div className="text-gray-400 text-[11px] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    <span>Prompts Sent to Cloud</span>
                  </div>
                  <div className="text-lg font-bold font-mono text-blue-400">0 Prompts (0 KB)</div>
                  <div className="text-[10px] text-gray-500">Zero corporate data leaks to OpenAI/Anthropic</div>
                </div>
              </div>

              <div className="p-3.5 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-2.5">
                <div className="font-semibold text-gray-200 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-purple-400" />
                  <span>Local AI Runtime Specification</span>
                </div>

                <div className="space-y-1.5 text-gray-300 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Quantized SLM Model:</span>
                    <span>{stats.modelName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Inference Hardware:</span>
                    <span>{stats.architecture}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">RAM Footprint:</span>
                    <span>{stats.memoryUsageMB} MB (Ultra-compact)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Local Tokens Synthesized:</span>
                    <span>{stats.tokensProcessed.toLocaleString()} tokens</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
