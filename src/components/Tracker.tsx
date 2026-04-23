import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  Film,
  MessageSquare,
  Search,
  ShoppingBag,
  Target,
  X,
} from "lucide-react";
import { Typewriter } from "./NPCChat";
import { FALLBACK_ANIME, type AnimeEpisode } from "../lib/api";

/* =========================================================================
   Следопыт — night dialogue with the sheriff.
   Behaviour:
     - always searches site catalogs (products, courses, episodes)
     - if the query looks like a general question (not a product-ish hit)
       it additionally asks the sheriff, who answers with a typewriter
     - handleSearch is isolated so a real API (OpenAI) can be dropped in later.
   ========================================================================= */

type Product = {
  id: string;
  title: string;
  desc: string;
  price: number;
  badge?: string;
};
type Course = {
  title: string;
  desc: string;
  bounty: string;
  tag: string;
};

export type TrackerResult =
  | { kind: "product"; item: Product }
  | { kind: "course"; item: Course }
  | { kind: "episode"; item: AnimeEpisode };

function cowboyAnswer(q: string): string {
  const t = q.toLowerCase();
  if (/прив|здоров|хай|hi|hello/.test(t))
    return "Здорова, стрелок. Ищешь промт, курс или просто перевести дух у костра?";
  if (/как\s+дела|как\s+ты/.test(t))
    return "Живы будем — не помрём. Рассказывай, зачем зашёл в салун.";
  if (/погод|дождь|закат/.test(t))
    return "На западе дождь, на востоке — закат. Работает для обоих лагерей. Бери промт — прорвёмся.";
  if (/кто\s+ты|ты\s+кто|сам\s+кто|what\s+are\s+you/.test(t))
    return "Я — Следопыт. Слежу, какие тропы в этом салуне короче всего ведут к нужному промту.";
  if (/rag|вектор|embedding|retrieval/.test(t))
    return "RAG — это когда память модели живёт в твоей базе. Делай короткие куски, переранжируй, цитируй — и будет толк.";
  if (/agent|агент|автом/.test(t))
    return "Агент — это LLM с руками. Дай ему 3-4 инструмента, чётко обозначь цель и границы — работает.";
  if (/промт|prompt\b|gpt|llm/.test(t))
    return "Промт пишется как телеграмма: роль, цель, контекст, формат. Лишнее слово — и модель сворачивает не туда.";
  if (/цена|стоит|оплат|купить|buy/.test(t))
    return "Главный товар — ПРОМТ ДЛЯ САЙТА, 500 ₽. Остальное обсудим лично: @Scallymeladze в Telegram.";
  if (/school|курс|обуч|учить/.test(t))
    return "Школа в городе работает: шесть курсов, от основ до лаборатории агентов. Тропа начинается с первого.";
  if (/аниме|bebop|bepop|экспресс|восточ/.test(t))
    return "Секретный вагон уже прицеплен: Восточный экспресс, Cowboy Bebop. Ставь первую серию — Asteroid Blues.";
  if (/костёр|костер|ночь|привал|campfire/.test(t))
    return "В прерии есть тихое место — Ночной Привал. Набери на клавиатуре ↑ ↑ ↓ ↓ ← → ← → B A и узнаешь.";
  if (/ошибк|баг|fix|ругается|не\s+работ/.test(t))
    return "Сначала тест, который падает. Потом — изменение, чтобы он встал. Потом — сон. Всё остальное — от лукавого.";
  return "Уточни, что ищешь: промт, курс, серию Bebop или совет у костра. Стреляю по цели, а не по кустам.";
}

type Item<T> = { score: number; item: T };

function score(text: string, q: string): number {
  const a = text.toLowerCase();
  const b = q.toLowerCase();
  if (!b) return 0;
  if (a === b) return 1000;
  if (a.startsWith(b)) return 500;
  if (a.includes(b)) return 200;
  // token overlap
  const tokens = b.split(/\s+/).filter(Boolean);
  return tokens.reduce((acc, t) => acc + (a.includes(t) ? 20 : 0), 0);
}

export function Tracker({
  open,
  onClose,
  products,
  courses,
  episodes = FALLBACK_ANIME,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  courses: Course[];
  episodes?: AnimeEpisode[];
  onNavigate?: (target: "school" | "shop" | "express" | "home") => void;
}) {
  const [q, setQ] = useState("");
  const [pendingAI, setPendingAI] = useState(false);
  const [aiText, setAiText] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQ("");
      setAiText(null);
      return;
    }
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const hits = useMemo(() => {
    const query = q.trim();
    if (!query) return [] as (TrackerResult & { score: number })[];

    const prodHits: Item<Product>[] = products
      .map((p) => ({
        score: Math.max(
          score(p.title, query),
          score(p.desc, query) * 0.5,
        ),
        item: p,
      }))
      .filter((x) => x.score > 0);

    const courseHits: Item<Course>[] = courses
      .map((c) => ({
        score: Math.max(
          score(c.title, query),
          score(c.desc, query) * 0.5,
          score(c.tag, query) * 0.4,
        ),
        item: c,
      }))
      .filter((x) => x.score > 0);

    const epHits: Item<AnimeEpisode>[] = episodes
      .map((e) => ({
        score: Math.max(
          score(e.title, query),
          score(e.description, query) * 0.5,
        ),
        item: e,
      }))
      .filter((x) => x.score > 0);

    return [
      ...prodHits.map((h) => ({ ...h, kind: "product" as const })),
      ...courseHits.map((h) => ({ ...h, kind: "course" as const })),
      ...epHits.map((h) => ({ ...h, kind: "episode" as const })),
    ]
      .sort((a, b) => b.score - a.score)
      .slice(0, 7) as (TrackerResult & { score: number })[];
  }, [q, products, courses, episodes]);

  /* handleSearch — debounced AI-mock, isolated so an OpenAI call can plug in */
  useEffect(() => {
    const query = q.trim();
    setAiText(null);
    if (query.length < 2) {
      setPendingAI(false);
      return;
    }
    setPendingAI(true);
    const id = window.setTimeout(() => {
      // eventually: askTracker(query) → OpenAI; for now — mock
      setAiText(cowboyAnswer(query));
      setPendingAI(false);
    }, 420);
    return () => window.clearTimeout(id);
  }, [q]);

  function chooseResult(r: TrackerResult) {
    if (r.kind === "product") onNavigate?.("shop");
    if (r.kind === "course") onNavigate?.("school");
    if (r.kind === "episode") onNavigate?.("express");
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,rgba(232,180,76,0.08),transparent_55%),rgba(6,4,2,0.9)] backdrop-blur-md"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
            className="relative mx-auto mt-[8vh] w-[94%] max-w-2xl"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[#e8b44c]/30 bg-leather-950/95 shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)]">
              {/* subtle glow */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(232,180,76,0.14),transparent_55%)]" />
              <div className="relative flex items-center gap-3 border-b border-[#e8b44c]/20 px-5 py-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e8b44c]/60 bg-leather-900 text-[#e8b44c]">
                  <Search className="h-4 w-4" />
                </span>
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Следопыт слушает — промт, курс, серия или вопрос…"
                  className="flex-1 bg-transparent font-body text-base text-sand-50 placeholder:text-sand-500/70 focus:outline-none"
                />
                <kbd className="hidden rounded border border-sand-700/70 bg-leather-800 px-2 py-1 font-mono text-[10px] text-sand-300 sm:block">
                  ESC
                </kbd>
                <button
                  aria-label="Закрыть"
                  onClick={onClose}
                  className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-sand-700/60 text-sand-300 hover:text-[#e8b44c]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative max-h-[62vh] overflow-auto">
                {/* AI answer block */}
                {q.trim() && (
                  <div className="border-b border-sand-800/60 px-5 py-4">
                    <div className="mb-2 flex items-center gap-2 font-slab text-[10px] uppercase tracking-[0.32em] text-[#e8b44c]">
                      <MessageSquare className="h-3.5 w-3.5" />
                      следопыт говорит
                    </div>
                    <div className="relative rounded-xl border border-sand-800/60 bg-leather-900/70 px-4 py-3 font-body text-sm leading-relaxed text-sand-100">
                      {pendingAI ? (
                        <span className="flex items-center gap-1.5 text-sand-400">
                          <Dot delay={0} />
                          <Dot delay={0.12} />
                          <Dot delay={0.24} />
                        </span>
                      ) : (
                        <Typewriter text={aiText ?? ""} speed={16} />
                      )}
                    </div>
                  </div>
                )}

                {/* catalog results */}
                <div className="px-2 py-2">
                  {!q.trim() ? (
                    <Empty />
                  ) : hits.length === 0 ? (
                    <div className="px-5 py-8 text-center font-slab text-sand-400">
                      Тропа пуста — но Следопыт всё равно ответил выше.
                    </div>
                  ) : (
                    <ul className="flex flex-col">
                      {hits.map((h, i) => (
                        <li key={i}>
                          <ResultRow
                            result={h}
                            onClick={() => chooseResult(h)}
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-sand-800/60 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.26em] text-sand-500">
                <span>↑↓ выбор</span>
                <span>enter — ехать</span>
                <span>esc — уйти</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Empty() {
  const chips = [
    "промт для сайта",
    "курс агентов",
    "bebop",
    "RAG",
    "как писать промт",
    "цена",
  ];
  return (
    <div className="px-5 py-6">
      <div className="mb-3 font-slab text-[11px] uppercase tracking-[0.3em] text-sand-400">
        начни с темы
      </div>
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <span
            key={c}
            className="rounded-full border border-sand-700/70 bg-leather-900/70 px-3 py-1 font-mono text-[11px] text-sand-200"
          >
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

function ResultRow({
  result,
  onClick,
}: {
  result: TrackerResult;
  onClick: () => void;
}) {
  if (result.kind === "product") {
    const p = result.item;
    return (
      <button
        onClick={onClick}
        className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-leather-800/50"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800 text-[#e8b44c] group-hover:border-[#e8b44c]">
          <ShoppingBag className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="font-slab text-sm text-sand-50">{p.title}</span>
            {p.badge && (
              <span className="rounded-full border border-[#e8b44c]/40 bg-[#e8b44c]/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-[#e8b44c]">
                {p.badge}
              </span>
            )}
          </span>
          <span className="mt-0.5 line-clamp-1 font-body text-xs text-sand-300/80">
            {p.desc}
          </span>
        </span>
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-slab text-sm text-[#e8b44c]">{p.price}₽</span>
          <ChevronRight className="h-4 w-4 text-sand-500 transition-transform group-hover:translate-x-1 group-hover:text-[#e8b44c]" />
        </span>
      </button>
    );
  }
  if (result.kind === "course") {
    const c = result.item;
    return (
      <button
        onClick={onClick}
        className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-leather-800/50"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800 text-[#e8b44c] group-hover:border-[#e8b44c]">
          <BookOpen className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <Target className="h-3 w-3 text-sand-400" />
            <span className="font-slab text-sm text-sand-50">{c.title}</span>
            <span className="rounded-full border border-sand-700/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-widest text-sand-300">
              {c.tag}
            </span>
          </span>
          <span className="mt-0.5 line-clamp-1 font-body text-xs text-sand-300/80">
            {c.desc}
          </span>
        </span>
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-slab text-sm text-[#e8b44c]">${c.bounty}</span>
          <ChevronRight className="h-4 w-4 text-sand-500 transition-transform group-hover:translate-x-1 group-hover:text-[#e8b44c]" />
        </span>
      </button>
    );
  }
  const e = result.item;
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-leather-800/50"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800 text-[#e8b44c] group-hover:border-[#e8b44c]">
        <Film className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#e8b44c]">
            ep.{String(e.number).padStart(2, "0")}
          </span>
          <span className="font-slab text-sm text-sand-50">{e.title}</span>
        </span>
        <span className="mt-0.5 line-clamp-1 font-body text-xs text-sand-300/80">
          {e.description}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 text-sand-500 transition-transform group-hover:translate-x-1 group-hover:text-[#e8b44c]" />
    </button>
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
