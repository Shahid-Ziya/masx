import { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Send, Sparkles, Loader2 } from 'lucide-react';
import { fetchChatReply } from '../lib/geminiClient';
import type { ChatMessage, PlanContextPayload } from '../lib/types';

interface ChatDrawerProps {
  context: PlanContextPayload;
  onAiSource: (source: 'gemini' | 'offline') => void;
}

const STARTER_QUESTIONS: string[] = [
  'I live on a busy main road — when should I open windows?',
  'How do I build the ₹2,500 DIY HEPA purifier?',
  "Safe routine for my kid's morning school bus commute?",
  'Which mask works best for Delhi smog?',
];

export function ChatDrawer({ context, onAiSource }: ChatDrawerProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);

    try {
      const result = await fetchChatReply(nextMessages, context);
      onAiSource(result.source);
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-[0_8px_30px_rgba(16,185,129,0.4)] transition hover:scale-[1.02] hover:bg-emerald-400"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Ask MASX AI</span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="MASX AI Assistant"
          className="flex h-[30rem] max-h-[80vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.04] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">MASX AI</div>
                <div className="text-[11px] text-slate-400">
                  {context.city} · AQI {context.cpcbAqi} ({context.category})
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat drawer"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-relaxed text-slate-300">
              Ask anything about {context.city}'s smog today — ventilation timing, masks, school commutes, or the ₹2,500 DIY purifier.
            </div>

            {messages.length === 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Starter Questions
                </div>
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="block w-full rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-left text-xs font-medium text-emerald-100 transition hover:border-emerald-400/50 hover:bg-emerald-500/20"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-emerald-500 font-medium text-slate-950'
                      : 'border border-white/10 bg-white/[0.06] text-slate-100'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                <span>Thinking with live {context.city} readings...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 bg-white/[0.03] p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              aria-label="Ask MASX AI"
              className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder-slate-400 outline-none focus:border-emerald-500/50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950 transition hover:bg-emerald-400 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
