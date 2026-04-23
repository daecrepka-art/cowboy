import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Code2, Eye, Flame, Send, Target } from "lucide-react";

/* =========================================================================
   NPC Chat — 3 silhouettes around the campfire.
   Messages appear in a side log + floating speech bubbles above the
   currently speaking NPC. Replies are mocked per-character; swap
   `mockReply` for a real API call later.
   ========================================================================= */

export type NPC = {
  id: "elder" | "gunslinger" | "stranger";
  name: string;
  role: string;
  tone: string;
  Icon: typeof Flame;
  accent: string;    // tailwind gradient for the silhouette/accent
};

export const NPCS: NPC[] = [
  {
    id: "elder",
    name: "Старец",
    role: "кодер",
    tone: "медленно, взвешенно, с кодом между строк",
    Icon: Code2,
    accent: "from-[#3a6b4c] via-[#5a8a45] to-[#2f4a2a]",
  },
  {
    id: "gunslinger",
    name: "Стрелок",
    role: "промпт-инженер",
    tone: "резко, коротко, как выстрел",
    Icon: Target,
    accent: "from-[#c9a24a] via-[#e8b44c] to-[#8a5a2b]",
  },
  {
    id: "stranger",
    name: "Незнакомка",
    role: "свободный диалог",
    tone: "мягко, про душу",
    Icon: Eye,
    accent: "from-[#8a5ab0] via-[#6b4a7a] to-[#2a1c3a]",
  },
];

export type Message = {
  id: string;
  from: NPC["id"] | "you";
  text: string;
};

function elderReply(q: string): string {
  const t = q.toLowerCase();
  if (/код|баг|ошибк|refactor|deploy|docker/.test(t))
    return "Код — это тропа, а баги — камни на ней. Начни с теста, который падает. Пока он красный — ты знаешь, куда идти.";
  if (/архитектур|паттерн|design|fsd|clean/.test(t))
    return "Архитектура — это не башня, а мост. Сначала ходи пешком, потом клади доски. Граница модуля там, где ты сам её перестаёшь помнить.";
  if (/учит|изучить|старт|where to start/.test(t))
    return "Сначала прочти чужой код три раза. Потом напиши свой один. Повтори сто закатов — увидишь разницу.";
  return "Сядь ближе к огню, стрелок. Любая задача рассыпается на три: данные, правило, сигнал. Разложи — и она решится.";
}

function gunslingerReply(q: string): string {
  const t = q.toLowerCase();
  if (/промт|prompt|gpt|llm/.test(t))
    return "Промт — как выстрел. Цель, роль, контекст, формат. Лишнее слово — и пуля уходит в стену.";
  if (/agent|агент|tool|инструмент/.test(t))
    return "Агент без инструментов — просто болтун. Дай ему три острых ножа и один счётчик патронов.";
  if (/rag|база|знан/.test(t))
    return "RAG — это не магия, это словарь. Хорошая нарезка кусков решает больше, чем любая модель.";
  if (/цена|стоит|купить/.test(t))
    return "Промт для сайта — 500 рублей. Остальные разговоры — в Telegram @Scallymeladze.";
  return "Говори жёстче, чего хочешь от ИИ. Полумеры на этой тропе не работают.";
}

function strangerReply(q: string): string {
  const t = q.toLowerCase();
  if (/устал|выгор|burnout|лень/.test(t))
    return "Усталость — это когда душа обгоняет тело. Сядь. Смотри в огонь. Он тоже работает посменно.";
  if (/страх|боюс|fear|anxiety/.test(t))
    return "Страх — это проводник, а не враг. Спроси, куда он тебя ведёт, прежде чем прогонять.";
  if (/любов|одинок|отнош|family/.test(t))
    return "У костра всем одинаково одиноко — и всем одинаково тепло. Это и есть ответ.";
  if (/смысл|meaning|зачем/.test(t))
    return "Смысл не ищут — его разводят, как этот костёр. Одна палка за раз.";
  return "Говори, стрелок. Я умею слушать молча и отвечать без морали. Что сжигает изнутри?";
}

export function mockReply(npc: NPC["id"], q: string): string {
  if (npc === "elder") return elderReply(q);
  if (npc === "gunslinger") return gunslingerReply(q);
  return strangerReply(q);
}

/* ---------- typewriter text ---------- */

export function Typewriter({
  text,
  speed = 24,
  onDone,
  className = "",
}: {
  text: string;
  speed?: number;
  onDone?: () => void;
  className?: string;
}) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    setShown("");
    if (!text) return;
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setShown(text.slice(0, i));
      if (i >= text.length) {
        window.clearInterval(id);
        onDone?.();
      }
    }, Math.max(8, speed));
    return () => window.clearInterval(id);
  }, [text, speed, onDone]);
  return <span className={className}>{shown}</span>;
}

/* ---------- Bubble above NPC silhouette ---------- */

export function SpeechBubble({
  text,
  side = "top",
}: {
  text: string;
  side?: "top" | "left" | "right";
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={[
        "absolute z-30 max-w-[220px] rounded-2xl border border-[#e8b44c]/40 bg-leather-950/90 px-3.5 py-2 font-body text-[13px] leading-snug text-sand-50 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.9)] backdrop-blur-sm",
        side === "top" && "bottom-full left-1/2 mb-3 -translate-x-1/2",
        side === "left" && "right-full mr-3 top-1/2 -translate-y-1/2",
        side === "right" && "left-full ml-3 top-1/2 -translate-y-1/2",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Typewriter text={text} />
      <span
        aria-hidden
        className={[
          "absolute h-2 w-2 rotate-45 border border-[#e8b44c]/40 bg-leather-950",
          side === "top" && "left-1/2 top-full -mt-1 -translate-x-1/2",
          side === "left" && "left-full top-1/2 -ml-1 -translate-y-1/2",
          side === "right" && "right-full top-1/2 -mr-1 -translate-y-1/2",
        ]
          .filter(Boolean)
          .join(" ")}
      />
    </motion.div>
  );
}

/* ---------- Chat input + side log ---------- */

export function ChatDock({
  selected,
  onSelect,
  messages,
  onSend,
  thinking,
}: {
  selected: NPC["id"];
  onSelect: (id: NPC["id"]) => void;
  messages: Message[];
  onSend: (text: string) => void;
  thinking: boolean;
}) {
  const [input, setInput] = useState("");
  const logRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = logRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = input.trim();
    if (!t || thinking) return;
    setInput("");
    onSend(t);
  }

  return (
    <div className="pointer-events-auto absolute bottom-6 left-1/2 z-30 w-[min(94vw,720px)] -translate-x-1/2">
      <div className="overflow-hidden rounded-2xl border-2 border-[#e8b44c]/40 bg-leather-950/85 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.95)] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-1 border-b border-[#e8b44c]/20 px-2 py-1.5">
          {NPCS.map((n) => {
            const active = n.id === selected;
            return (
              <button
                key={n.id}
                onClick={() => onSelect(n.id)}
                className={[
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 font-slab text-[11px] uppercase tracking-[0.24em] transition-colors",
                  active
                    ? "bg-gradient-to-r from-[#e8b44c]/25 via-[#e8b44c]/10 to-transparent text-[#f3dfa8]"
                    : "text-sand-300/70 hover:text-sand-100",
                ].join(" ")}
              >
                <n.Icon className="h-3.5 w-3.5" />
                {n.name}
                <span className="ml-1 hidden font-body normal-case tracking-normal text-sand-400/80 sm:inline">
                  · {n.role}
                </span>
              </button>
            );
          })}
        </div>

        <div
          ref={logRef}
          className="relative max-h-[180px] min-h-[120px] overflow-y-auto px-4 py-3"
        >
          {messages.length === 0 && (
            <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-sand-500">
              костёр трещит · выбери собеседника и скажи, что жжёт
            </div>
          )}
          <ul className="flex flex-col gap-2.5">
            <AnimatePresence initial={false}>
              {messages.map((m) => {
                const me = m.from === "you";
                const npc = NPCS.find((n) => n.id === m.from);
                return (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={["flex", me ? "justify-end" : "justify-start"].join(" ")}
                  >
                    <div
                      className={[
                        "max-w-[80%] rounded-2xl border px-3 py-2 font-body text-sm leading-snug",
                        me
                          ? "border-[#e8b44c]/40 bg-gradient-to-br from-[#e8b44c] via-[#c9a24a] to-[#8a5a2b] text-leather-950"
                          : "border-sand-800/70 bg-leather-900/80 text-sand-100",
                      ].join(" ")}
                    >
                      {!me && npc && (
                        <div className="mb-0.5 font-slab text-[10px] uppercase tracking-[0.26em] text-[#e8b44c]/80">
                          {npc.name}
                        </div>
                      )}
                      <div>{m.text}</div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {thinking && (
              <li className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl border border-sand-800/70 bg-leather-900/80 px-3 py-2 text-sand-200">
                  <Dot delay={0} />
                  <Dot delay={0.15} />
                  <Dot delay={0.3} />
                </div>
              </li>
            )}
          </ul>
        </div>

        <form
          onSubmit={submit}
          className="flex items-center gap-2 border-t border-[#e8b44c]/20 bg-leather-950/70 p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Говори с ${NPCS.find((n) => n.id === selected)?.name}…`}
            className="flex-1 rounded-full border border-sand-700/60 bg-leather-900 px-4 py-2 font-body text-sm text-sand-50 placeholder:text-sand-500 focus:border-[#e8b44c] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            aria-label="Отправить"
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#e8b44c] bg-gradient-to-b from-[#f3dfa8] via-[#e8b44c] to-[#a57a2a] text-leather-950 shadow-[0_4px_14px_-2px_rgba(232,180,76,0.55)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <motion.span
      className="h-1.5 w-1.5 rounded-full bg-[#e8b44c]"
      animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
      transition={{ duration: 0.9, repeat: Infinity, delay }}
    />
  );
}
