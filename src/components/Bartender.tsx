import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Send, Sparkles, X } from "lucide-react";
import { askBartender, isBartenderLive, type ChatTurn } from "../lib/bartender";

function BarmanMustache({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="bmFace" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#f3dfa8" />
          <stop offset="100%" stopColor="#b6873b" />
        </radialGradient>
      </defs>
      {/* hat */}
      <path
        d="M8 22 Q32 6 56 22 L58 26 Q32 18 6 26 Z"
        fill="#2a1709"
      />
      <path
        d="M2 26 Q32 22 62 26 L60 30 Q32 26 4 30 Z"
        fill="#1a0d05"
      />
      {/* face */}
      <circle cx="32" cy="38" r="16" fill="url(#bmFace)" />
      {/* eyes */}
      <circle cx="26" cy="36" r="1.8" fill="#1a0d05" />
      <circle cx="38" cy="36" r="1.8" fill="#1a0d05" />
      {/* moustache */}
      <path
        d="M16 44 Q22 50 32 46 Q42 50 48 44 Q42 42 32 44 Q22 42 16 44 Z"
        fill="#1a0d05"
      />
      {/* chin shade */}
      <path
        d="M20 50 Q32 56 44 50 Q38 54 32 54 Q26 54 20 50 Z"
        fill="#8b5a28"
        opacity="0.45"
      />
    </svg>
  );
}

const INTRO: ChatTurn = {
  role: "assistant",
  content:
    "Налил тебе крепкого кофе. Что интересует — промты, курсы или секретный вагон с плёнкой?",
};

export function Bartender() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([INTRO]);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [turns, open]);

  async function onSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    const next: ChatTurn[] = [...turns, { role: "user", content: text }];
    setTurns(next);
    setSending(true);
    try {
      const reply = await askBartender(
        next.filter((t) => t !== INTRO),
        text,
      );
      setTurns((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Связь пропала в прерии. Попробуй ещё раз, стрелок.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Floating button */}
      <motion.button
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 22, delay: 1 }}
        onClick={() => setOpen((o) => !o)}
        aria-label="Открыть чат с барменом"
        className="fixed bottom-5 right-5 z-[80] flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#e8b44c]/80 bg-gradient-to-b from-[#2a1709] via-[#1a0d05] to-[#0a0502] text-[#f3dfa8] shadow-[0_14px_36px_-8px_rgba(232,180,76,0.55),inset_0_1px_0_rgba(255,215,140,0.3)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_18px_44px_-8px_rgba(232,180,76,0.75)] sm:bottom-7 sm:right-7"
      >
        <BarmanMustache className="h-11 w-11" />
        <span className="absolute -right-1 -top-1 flex h-5 items-center gap-1 rounded-full border border-[#e8b44c] bg-leather-950 px-1.5 font-mono text-[8px] uppercase tracking-widest text-[#e8b44c]">
          <Sparkles className="h-2.5 w-2.5" />
          AI
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 240, damping: 24 }}
            className="fixed bottom-24 right-3 z-[80] w-[min(92vw,380px)] sm:bottom-28 sm:right-7"
          >
            <div className="relative overflow-hidden rounded-3xl border-2 border-[#e8b44c]/60 bg-leather-950 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="absolute inset-0 wood opacity-90" />
              <div className="noise opacity-30" />

              {/* header */}
              <div className="relative flex items-center justify-between border-b border-[#e8b44c]/30 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e8b44c]/70 bg-leather-900">
                    <BarmanMustache className="h-7 w-7" />
                  </span>
                  <div className="leading-tight">
                    <div className="font-slab text-sm text-sand-50">
                      Бармен-ИИ
                    </div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#e8b44c]">
                      {isBartenderLive()
                        ? "в сети · OpenAI"
                        : "офлайн · заготовки"}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Закрыть чат"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-sand-700/60 bg-leather-900 text-sand-200 hover:text-[#e8b44c]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* messages */}
              <div
                ref={scrollRef}
                className="relative max-h-[340px] min-h-[260px] space-y-3 overflow-y-auto p-4"
              >
                {turns.map((t, i) => (
                  <div
                    key={i}
                    className={[
                      "flex",
                      t.role === "user" ? "justify-end" : "justify-start",
                    ].join(" ")}
                  >
                    <div
                      className={[
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 font-body text-sm leading-relaxed shadow",
                        t.role === "user"
                          ? "bg-gradient-to-br from-[#c9a24a] via-[#e8b44c] to-[#a57a2a] text-leather-950"
                          : "bg-leather-900/90 text-sand-100 border border-sand-800/60",
                      ].join(" ")}
                    >
                      {t.content}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-1.5 rounded-2xl border border-sand-800/60 bg-leather-900/90 px-3 py-2 text-sand-200">
                      <Dot delay={0} />
                      <Dot delay={0.15} />
                      <Dot delay={0.3} />
                    </div>
                  </div>
                )}
              </div>

              {/* input */}
              <form
                onSubmit={onSend}
                className="relative flex items-center gap-2 border-t border-[#e8b44c]/30 bg-leather-950/80 p-3"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Спроси бармена…"
                  className="flex-1 rounded-full border border-sand-700/60 bg-leather-900 px-4 py-2 font-body text-sm text-sand-50 placeholder:text-sand-400 focus:border-[#e8b44c] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  aria-label="Отправить"
                  className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#e8b44c] bg-gradient-to-b from-[#f3dfa8] via-[#e8b44c] to-[#a57a2a] text-leather-950 shadow-[0_4px_12px_-2px_rgba(232,180,76,0.55)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <motion.span
      className="h-1.5 w-1.5 rounded-full bg-[#e8b44c]"
      animate={{ opacity: [0.2, 1, 0.2], y: [0, -3, 0] }}
      transition={{ duration: 0.9, repeat: Infinity, delay }}
    />
  );
}
