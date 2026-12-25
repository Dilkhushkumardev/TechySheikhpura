import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Compass, Loader2, Send, Sparkles, Ticket, X } from 'lucide-react';
import type { FestEvent, ScheduleItem } from '../../data/techySheikhpuraData';
import {
  verifyRegistrations,
  verifyTeamRegistrations,
  type EventResultRecord,
  type FaqItem,
  type FestInfoPayload,
} from '../../services/api';
import { getOfflineRegistrations, getOfflineTeams } from '../../services/offlineStorage';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  verifyLink?: string;
}

interface TechyBotWidgetProps {
  festInfo: FestInfoPayload;
  events: FestEvent[];
  schedule: ScheduleItem[];
  faqs: FaqItem[];
  results: EventResultRecord[];
  onOpenCampusMap: () => void;
  onOpenRegister: () => void;
}

function buildSmartReply(
  query: string,
  ctx: {
    festInfo: FestInfoPayload;
    events: FestEvent[];
    schedule: ScheduleItem[];
    faqs: FaqItem[];
    results: EventResultRecord[];
  }
): string {
  const q = query.toLowerCase().trim();

  if (/free|fee|price|cost|paisa|charge|payment/.test(q)) {
    return `100% Free Entry (₹0)! Every TechySheikhpura '26 delegate pass, Hackathon bench, Robotics entry, and BGMI/Free Fire squad pass at ${ctx.festInfo.shortCollegeName} is completely free.`;
  }

  if (/date|when|kab|time|schedule|day 1|day 2/.test(q)) {
    const firstItems = ctx.schedule
      .slice(0, 4)
      .map((s) => `• ${s.day} (${s.time}): ${s.title} @ ${s.venue}`)
      .join('\n');
    return `TechySheikhpura '26 runs ${ctx.festInfo.dates} at ${ctx.festInfo.shortCollegeName}.\n\nTop highlights:\n${firstItems}`;
  }

  if (/venue|where|kaha|location|address|map|campus|hall/.test(q)) {
    return `Venue: ${ctx.festInfo.venue}.\nClick "Campus Map" below anytime to see exact building blocks for Admin Block, CSE/ECE Labs, Robotics Lawn, and Amphitheater!`;
  }

  if (/winner|result|prize|trophy|reward|gold/.test(q)) {
    if (ctx.results.length === 0) {
      return 'Prizes include ₹10,000+ overall rewards, trophies, and Gold Winner Certificates! Check the Results & Scoreboard sections for live standings.';
    }
    const lines = ctx.results
      .slice(0, 3)
      .map((r) => `• ${r.eventTitle}: ${r.position} — ${r.winnerName} (${r.prize})`)
      .join('\n');
    return `Recent published winners (plus Gold Certificate auto-unlock on /verify!):\n${lines}`;
  }

  if (/contact|help|convenor|coordinator|support|linkedin|telegram|email/.test(q)) {
    return `Student Convenor: ${ctx.festInfo.contacts.studentConvenor}\nEmail: ${ctx.festInfo.contacts.email}\nUse the Helpdesk section or Telegram group to reach coordinators quickly!`;
  }

  // Match specific event keywords
  const matchedEvent = ctx.events.find(
    (ev) =>
      q.includes(ev.id.toLowerCase()) ||
      q.includes(ev.title.toLowerCase()) ||
      ev.title
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.length >= 4 && q.includes(word))
  );
  if (matchedEvent) {
    return `${matchedEvent.title} (${matchedEvent.category})\n• Date & Time: ${matchedEvent.date}, ${matchedEvent.time}\n• Venue: ${matchedEvent.venue}\n• Team Size: ${matchedEvent.teamSize} | Entry: ${matchedEvent.entryFee}\n• Prizes: ${matchedEvent.prizes}`;
  }

  // Fuzzy match FAQs
  const tokens = q.split(/\s+/).filter((t) => t.length >= 3);
  const scoredFaq = ctx.faqs
    .map((f) => {
      const hay = `${f.q} ${f.a}`.toLowerCase();
      const score = tokens.reduce((acc, t) => (hay.includes(t) ? acc + 1 : acc), 0);
      return { faq: f, score };
    })
    .sort((a, b) => b.score - a.score)[0];

  if (scoredFaq && scoredFaq.score > 0) {
    return `FAQ Match — ${scoredFaq.faq.q}\n${scoredFaq.faq.a}`;
  }

  return `Try asking about:\n• Event rules/timing (e.g. "HackArena", "BGMI", "Track-O-Bot")\n• Gate Pass or Squad check: enter your ID (like TS26-GECS-10021) or Roll No\n• Campus venue, fees (₹0), or E-Certificate upgrade!`;
}

export const TechyBotWidget: React.FC<TechyBotWidgetProps> = ({
  festInfo,
  events,
  schedule,
  faqs,
  results,
  onOpenCampusMap,
  onOpenRegister,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: "Hi! I'm TechyBot (100% free offline + live assistant). Ask about events, timings, campus venues, or paste your Pass ID / Roll No to check status!",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const pushMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const handleQuery = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;

    pushMessage({ id: `u-${Date.now()}`, sender: 'user', text: clean });
    setInput('');

    // Check if user entered a Pass ID, Team ID, or Roll Number lookup
    const looksLikeIdOrRoll =
      /ts26-/i.test(clean) || /^\d{5,15}$/.test(clean.replace(/\s+/g, ''));

    if (looksLikeIdOrRoll) {
      setIsLookingUp(true);
      try {
        const [passRes, teamRes] = await Promise.allSettled([
          verifyRegistrations(clean),
          verifyTeamRegistrations(clean),
        ]);
        const onlinePasses = passRes.status === 'fulfilled' ? passRes.value.registrations : [];
        const onlineTeams = teamRes.status === 'fulfilled' ? teamRes.value.teams : [];

        const passes =
          onlinePasses.length > 0
            ? onlinePasses
            : getOfflineRegistrations().filter(
                (p) =>
                  p.regId.toLowerCase() === clean.toLowerCase() ||
                  p.rollNo.toLowerCase() === clean.toLowerCase()
              );
        const teams =
          onlineTeams.length > 0
            ? onlineTeams
            : getOfflineTeams().filter(
                (t) =>
                  t.teamId.toLowerCase() === clean.toLowerCase() ||
                  t.leaderRoll.toLowerCase() === clean.toLowerCase() ||
                  t.members.some((m) => m.rollNo.toLowerCase() === clean.toLowerCase())
              );

        if (passes.length > 0 || teams.length > 0) {
          const lines: string[] = [];
          for (const p of passes) {
            lines.push(
              `Pass ${p.regId}: ${p.fullName} (${p.passName}) — ${p.checkedIn ? 'Checked In ✅' : 'Confirmed ⏳'}`
            );
          }
          for (const t of teams) {
            lines.push(
              `Squad ${t.teamId}: ${t.teamName} [${t.eventTitle}] — ${t.checkedIn ? 'Checked In ✅' : 'Confirmed ⏳'}`
            );
          }
          pushMessage({
            id: `b-${Date.now()}`,
            sender: 'bot',
            text: lines.join('\n'),
            verifyLink: `/verify?q=${encodeURIComponent(clean)}`,
          });
          return;
        }
        pushMessage({
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `No pass or squad matched "${clean}". Double-check your ID or register a free pass anytime.`,
        });
        return;
      } finally {
        setIsLookingUp(false);
      }
    }

    const answer = buildSmartReply(clean, { festInfo, events, schedule, faqs, results });
    pushMessage({
      id: `b-${Date.now()}`,
      sender: 'bot',
      text: answer,
    });
  };

  const quickPrompts = [
    'Entry fee kya hai?',
    'HackArena venue & time',
    'ESports prize & winners',
    'TechyBot dates?',
  ];

  return (
    <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-50 print:hidden">
      {isOpen ? (
        <div
          role="dialog"
          aria-label="TechyBot Fest Help Assistant"
          className="w-[calc(100vw-2rem)] sm:w-96 rounded-3xl bg-[#0b0b11]/95 backdrop-blur-2xl border border-fuchsia-500/40 shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#14081e] via-[#0b0b11] to-[#080512] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-300">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-sm font-black font-display text-white flex items-center gap-1.5">
                  <span>TechyBot Assistant</span>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                </strong>
                <span className="text-[10px] font-mono text-emerald-300 block">
                  100% Free • Instant Pass &amp; Event Help
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close TechyBot assistant"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="p-4 space-y-3 overflow-y-auto flex-1 text-xs font-mono max-h-80">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl whitespace-pre-line leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white'
                      : 'bg-white/[0.06] border border-white/10 text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.verifyLink && (
                  <Link
                    to={msg.verifyLink}
                    className="mt-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold hover:text-white inline-flex items-center gap-1.5"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Open Pass &amp; Gold Certificate</span>
                  </Link>
                )}
              </div>
            ))}
            {isLookingUp && (
              <div className="inline-flex items-center gap-2 text-fuchsia-300 text-[11px] font-mono">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Checking student pass database...</span>
              </div>
            )}
          </div>

          {/* Quick Chips */}
          <div className="px-3 pb-2 flex flex-wrap gap-1.5">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void handleQuery(prompt)}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-fuchsia-500/20 border border-white/10 text-[10px] font-mono text-slate-300 hover:text-white transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Shortcut Action Bar */}
          <div className="px-3 py-2 border-t border-white/10 bg-black/30 flex items-center justify-between gap-2 text-[10px] font-mono">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenCampusMap();
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 font-bold inline-flex items-center gap-1"
            >
              <Compass className="w-3 h-3" />
              <span>Campus Map</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenRegister();
              }}
              className="px-2.5 py-1 rounded-lg bg-fuchsia-500/15 border border-fuchsia-400/35 text-fuchsia-200 font-bold inline-flex items-center gap-1"
            >
              <Ticket className="w-3 h-3" />
              <span>Free Pass</span>
            </button>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleQuery(input);
            }}
            className="p-3 border-t border-white/10 flex items-center gap-2 bg-[#050308]"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask event, venue, or Roll / Pass ID..."
              aria-label="Ask TechyBot about events, venues, or pass ID"
              className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#080512] border border-white/15 text-xs font-mono text-white placeholder:text-slate-400 focus:border-fuchsia-400 focus:ring-1 focus:ring-fuchsia-400/30 outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-purple-600 text-white hover:opacity-95 shadow-glow-fuchsia transition-opacity"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open TechyBot 24x7 Help Assistant"
          className="min-h-[44px] px-3.5 sm:px-4 py-2.5 rounded-full bg-gradient-to-r from-[#14081c] via-[#0d0615] to-[#080512] border border-fuchsia-500/50 hover:border-pink-400 text-white shadow-glow-fuchsia flex items-center gap-2 text-xs font-mono font-bold transition-transform hover:scale-105"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Bot className="w-4 h-4 text-fuchsia-300" />
          <span className="hidden xs:inline sm:inline">TechyBot</span>
          <span className="hidden sm:inline">Help</span>
        </button>
      )}
    </div>
  );
};
