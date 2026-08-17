import React, { useState } from 'react';
import { 
  Presentation, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  ShieldCheck, 
  CloudOff, 
  Brain, 
  DollarSign, 
  CheckCircle, 
  ArrowRight,
  TrendingDown,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';

interface PitchDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PitchDeckModal: React.FC<PitchDeckModalProps> = ({
  isOpen,
  onClose
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      number: 1,
      title: "ZeroCloud Enterprise",
      subtitle: "Signal meets Local-First Enterprise AI",
      tagline: "Private Enterprise Communication with Zero Cloud Storage & On-Device SLM Intelligence",
      content: (
        <div className="space-y-6 text-center py-4">
          <div className="inline-flex items-center gap-2 bg-blue-500/20 text-blue-300 border border-blue-500/40 px-3 py-1 rounded-full text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Next-Gen Enterprise Infrastructure
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
            The Zero-Cloud-Storage Workplace Chat & Local AI
          </h1>
          <p className="text-gray-300 max-w-xl mx-auto text-sm leading-relaxed">
            Eliminating 90% of cloud infrastructure bills while delivering 100% data sovereignty and air-gapped on-device AI.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto pt-2">
            <div className="p-3 rounded-lg bg-[#0d1117] border border-[#30363d] text-left">
              <CloudOff className="w-5 h-5 text-emerald-400 mb-1" />
              <div className="font-bold text-white text-xs">Zero Cloud DB</div>
              <div className="text-[10px] text-gray-400">Purged upon delivery ACK</div>
            </div>
            <div className="p-3 rounded-lg bg-[#0d1117] border border-[#30363d] text-left">
              <ShieldCheck className="w-5 h-5 text-blue-400 mb-1" />
              <div className="font-bold text-white text-xs">AES-256 E2EE</div>
              <div className="text-[10px] text-gray-400">Cloud never sees plaintext</div>
            </div>
            <div className="p-3 rounded-lg bg-[#0d1117] border border-[#30363d] text-left">
              <Brain className="w-5 h-5 text-purple-400 mb-1" />
              <div className="font-bold text-white text-xs">Local SLM AI</div>
              <div className="text-[10px] text-gray-400">$0 external API fees</div>
            </div>
          </div>
        </div>
      )
    },
    {
      number: 2,
      title: "The Problem: Skyrocketing SaaS Costs & Data Leaks",
      subtitle: "Why Traditional Enterprise Chat is Broken",
      content: (
        <div className="grid grid-cols-3 gap-4 py-3">
          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 space-y-2 text-left">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">1</div>
            <h3 className="font-bold text-white text-sm">Massive Storage Bloat</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Companies pay $15–$25/user/month to store terabytes of 5-year-old watercooler messages and obsolete attachments on remote cloud databases.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 space-y-2 text-left">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">2</div>
            <h3 className="font-bold text-white text-sm">Exploding AI API Bills</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Cloud AI features (summaries, smart search) charge per-token fees to OpenAI/Anthropic on every message, creating unpredictable monthly invoices.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-800/40 space-y-2 text-left">
            <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">3</div>
            <h3 className="font-bold text-white text-sm">IP & Compliance Leaks</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Proprietary source code, financial records, and legal briefs are exposed to SaaS breaches and third-party AI training pipelines.
            </p>
          </div>
        </div>
      )
    },
    {
      number: 3,
      title: "The Solution: Local-First, Ephemeral Cloud Messaging",
      subtitle: "Physical Data Sovereignty + Near-Zero Server Overhead",
      content: (
        <div className="space-y-4 py-2">
          <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-800/40 text-left">
            <h3 className="font-bold text-blue-300 text-sm mb-1">Paradigm Shift: Local-First Architecture</h3>
            <p className="text-gray-300 text-xs leading-relaxed">
              Instead of treating the cloud as the permanent database of record, ZeroCloud treats client endpoint laptops (PC-1 & PC-2) as the true owners of the data.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="p-3.5 rounded-lg bg-[#0d1117] border border-[#30363d] space-y-1.5">
              <div className="font-bold text-emerald-400 text-xs">1. Ephemeral Cloud Transit</div>
              <p className="text-gray-400 text-xs">
                Cloud servers act as a stateless routing pipe. As soon as a message is delivered and acknowledged, it is purged permanently from RAM/storage.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#0d1117] border border-[#30363d] space-y-1.5">
              <div className="font-bold text-purple-400 text-xs">2. 100% On-Device Local SLM</div>
              <p className="text-gray-400 text-xs">
                Quantized 1B-3B Small Language Models run inference directly on employee CPUs/NPUs for instant thread summaries with $0 API overhead.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      number: 4,
      title: "Disruptive Unit Economics (80%+ Cost Reduction)",
      subtitle: "1,000-Seat Enterprise Annual Cost Comparison",
      content: (
        <div className="space-y-4 py-2 text-left">
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[#0d1117] border border-[#30363d] text-center">
              <div className="text-gray-400 text-xs">Slack Business+</div>
              <div className="text-2xl font-extrabold text-rose-400 my-1 font-mono">$180,000</div>
              <div className="text-[10px] text-gray-500">$15/user/mo + AI add-on</div>
            </div>

            <div className="p-4 rounded-xl bg-[#0d1117] border border-[#30363d] text-center">
              <div className="text-gray-400 text-xs">Microsoft Teams Prem</div>
              <div className="text-2xl font-extrabold text-amber-400 my-1 font-mono">$240,000</div>
              <div className="text-[10px] text-gray-500">$20/user/mo with Copilot</div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/50 text-center shadow-lg">
              <div className="text-emerald-400 font-bold text-xs">ZeroCloud Enterprise</div>
              <div className="text-2xl font-extrabold text-emerald-400 my-1 font-mono">$36,000</div>
              <div className="text-[10px] text-emerald-300 font-semibold">85% Annual Savings ($3/user/mo)</div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0d1117] border border-[#30363d] text-xs text-gray-300">
            <span className="font-bold text-white">Why our margins are 90%+:</span> Because we do not store petabytes of user data or pay OpenAI token bills, our cloud operating cost per active user is under $0.05/month.
          </div>
        </div>
      )
    },
    {
      number: 5,
      title: "Competitive Matrix",
      subtitle: "ZeroCloud vs Mainstream Enterprise Chat vs Signal",
      content: (
        <div className="py-2 overflow-x-auto text-left">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#30363d] text-gray-400 font-mono">
                <th className="p-2">Feature</th>
                <th className="p-2 text-rose-400">Slack / Teams</th>
                <th className="p-2 text-amber-400">Signal</th>
                <th className="p-2 text-emerald-400 font-bold">ZeroCloud</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#30363d]/60 text-gray-300">
              <tr>
                <td className="p-2 font-medium">Cloud Data Retention</td>
                <td className="p-2 text-rose-400">Permanent (Terabytes)</td>
                <td className="p-2 text-emerald-400">Ephemeral</td>
                <td className="p-2 text-emerald-400 font-bold">Zero (Purged on ACK)</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">Local-First Storage</td>
                <td className="p-2 text-rose-400">No (Cloud sync only)</td>
                <td className="p-2 text-emerald-400">Yes (Mobile/Desktop)</td>
                <td className="p-2 text-emerald-400 font-bold">Yes (SQLite/IndexedDB)</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">Built-in AI Assistant</td>
                <td className="p-2 text-rose-400">Cloud LLM ($$$)</td>
                <td className="p-2 text-rose-400">None</td>
                <td className="p-2 text-emerald-400 font-bold">100% Local SLM ($0)</td>
              </tr>
              <tr>
                <td className="p-2 font-medium">Delete for Everyone</td>
                <td className="p-2 text-gray-400">Cloud Soft-Delete</td>
                <td className="p-2 text-emerald-400">Yes</td>
                <td className="p-2 text-emerald-400 font-bold">Tombstone Sync Replay</td>
              </tr>
            </tbody>
          </table>
        </div>
      )
    },
    {
      number: 6,
      title: "GTM Roadmap & Next Milestones",
      subtitle: "From Working Prototype to Commercial Scaling",
      content: (
        <div className="grid grid-cols-4 gap-3 py-3 text-left">
          <div className="p-3 bg-[#0d1117] border border-blue-500/40 rounded-lg space-y-1">
            <div className="text-[10px] font-mono text-blue-400 font-bold">Q1: MVP (Current)</div>
            <div className="font-bold text-white text-xs">Windows Desktop Client</div>
            <div className="text-[11px] text-gray-400">Electron/Tauri shell + Vercel Ephemeral Relay + Local SLM</div>
          </div>

          <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
            <div className="text-[10px] font-mono text-purple-400 font-bold">Q2: Pilot Cohort</div>
            <div className="font-bold text-white text-xs">3-5 Pilot Teams</div>
            <div className="text-[11px] text-gray-400">Law firms, Web3 dev shops & cybersecurity boutiques</div>
          </div>

          <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
            <div className="text-[10px] font-mono text-emerald-400 font-bold">Q3: Pre-Seed Round</div>
            <div className="font-bold text-white text-xs">Raise $150k-$250k</div>
            <div className="text-[11px] text-gray-400">Antler / Techstars / YC / Indian Startup Grants</div>
          </div>

          <div className="p-3 bg-[#0d1117] border border-[#30363d] rounded-lg space-y-1">
            <div className="text-[10px] font-mono text-amber-400 font-bold">Q4: Commercial Scale</div>
            <div className="font-bold text-white text-xs">Self-Hosted Hubs</div>
            <div className="text-[11px] text-gray-400">Enterprise LAN edge server sync & compliance ledger</div>
          </div>
        </div>
      )
    }
  ];

  const slide = slides[currentSlide];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="bg-[#161b22] border border-[#30363d] rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-slide-up">
        {/* Header */}
        <div className="p-4 border-b border-[#30363d] flex items-center justify-between bg-[#0d1117]">
          <div className="flex items-center gap-2">
            <Presentation className="w-5 h-5 text-cyan-400" />
            <span className="font-bold text-sm text-gray-100">ZeroCloud Pitch Deck (Investor Overview)</span>
            <span className="text-[10px] font-mono text-gray-400 bg-[#21262d] px-2 py-0.5 rounded">
              Slide {slide.number} of {slides.length}
            </span>
          </div>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 p-1.5 rounded-lg hover:bg-[#21262d] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Slide Body */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col justify-center text-center">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-white">{slide.title}</h2>
            {slide.subtitle && (
              <p className="text-xs text-gray-400 mt-1">{slide.subtitle}</p>
            )}
          </div>

          {slide.content}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-[#30363d] bg-[#0d1117] flex items-center justify-between text-xs">
          <button
            onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
            disabled={currentSlide === 0}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#21262d] hover:bg-[#30363d] text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  idx === currentSlide ? 'bg-blue-500 w-6' : 'bg-gray-600 hover:bg-gray-400'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => setCurrentSlide(prev => Math.min(slides.length - 1, prev + 1))}
            disabled={currentSlide === slides.length - 1}
            className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-medium disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
