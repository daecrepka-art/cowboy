import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Film, Popcorn, Train } from "lucide-react";
import { AnimePlayer } from "./AnimePlayer";
import { getAnimeEpisodes, type AnimeEpisode } from "../lib/api";

export function EasternExpress() {
  const [episodes, setEpisodes] = useState<AnimeEpisode[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getAnimeEpisodes("eastern-express")
      .then((list) => {
        if (!alive) return;
        setEpisodes(list);
        setActiveId(list[0]?.id ?? null);
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const active = episodes.find((e) => e.id === activeId) ?? null;
  const activeIdx = episodes.findIndex((e) => e.id === activeId);

  function go(delta: number) {
    if (!episodes.length) return;
    const next = (activeIdx + delta + episodes.length) % episodes.length;
    setActiveId(episodes[next].id);
  }

  return (
    <section
      id="express"
      className="relative overflow-hidden border-t border-sand-800/60 py-24"
    >
      <div className="absolute inset-0 wood opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_10%,rgba(232,180,76,0.16),transparent_55%),linear-gradient(180deg,rgba(12,8,4,0.6),rgba(12,8,4,0.95))]" />
      <div className="noise-hard opacity-40" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="flex flex-wrap items-end justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#c9a24a]/40 bg-leather-900/50 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.35em] text-[#e8b44c]">
              <Train className="h-3.5 w-3.5" />
              секретный вагон · восточный экспресс
            </div>
            <h2 className="mt-4 font-slab text-4xl leading-tight text-sand-50 sm:text-5xl">
              Иллюзии Востока —
              <span className="text-[#e8b44c]"> у костра, под плёнку.</span>
            </h2>
            <p className="mt-3 max-w-xl font-body text-sand-200/85">
              Место, где уставшие ковбои ставят плёнку и смотрят классику.
              Эстетика <em className="font-slab not-italic">Cowboy Bebop</em>,
              старый проектор, латунные ручки и запах машинного масла. See
              you space cowboy.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-sand-700/60 bg-leather-900/60 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.3em] text-sand-200">
            <Popcorn className="h-4 w-4 text-[#e8b44c]" />
            {loading
              ? "заряжаем плёнку…"
              : `эпизодов в катушке: ${episodes.length}`}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]"
        >
          <AnimePlayer
            episode={active}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
          />

          <aside className="relative flex max-h-[560px] flex-col overflow-hidden rounded-3xl border border-sand-700/50 bg-leather-900/70">
            <div className="noise opacity-40" />
            <div className="relative flex items-center justify-between border-b border-sand-800/60 px-5 py-3">
              <div className="flex items-center gap-2 font-slab text-[11px] uppercase tracking-[0.3em] text-sand-100">
                <Film className="h-4 w-4 text-[#e8b44c]" /> каталог плёнки
              </div>
              <span className="font-mono text-[10px] uppercase tracking-widest text-sand-400">
                bebop · 1998
              </span>
            </div>
            <ul className="relative flex-1 overflow-y-auto divide-y divide-sand-800/50">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <li key={i} className="flex gap-3 p-4">
                      <div className="h-16 w-28 animate-pulse rounded-md bg-leather-800/60" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 animate-pulse rounded bg-leather-800/60" />
                        <div className="h-2 w-1/2 animate-pulse rounded bg-leather-800/40" />
                      </div>
                    </li>
                  ))
                : episodes.map((ep) => {
                    const isActive = ep.id === activeId;
                    return (
                      <li key={ep.id}>
                        <button
                          onClick={() => setActiveId(ep.id)}
                          className={[
                            "group flex w-full items-start gap-3 p-4 text-left transition-colors",
                            isActive
                              ? "bg-gradient-to-r from-[#e8b44c]/15 via-transparent to-transparent"
                              : "hover:bg-leather-800/40",
                          ].join(" ")}
                        >
                          <div className="relative h-16 w-28 flex-shrink-0 overflow-hidden rounded-md border border-sand-800/60">
                            <img
                              src={ep.thumbnail_url}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.55))]" />
                            <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-[#f3dfa8]">
                              {ep.duration}
                            </span>
                            {isActive && (
                              <span className="absolute inset-0 border-2 border-[#e8b44c] shadow-[inset_0_0_12px_rgba(232,180,76,0.4)]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] uppercase tracking-widest text-[#e8b44c]">
                                ep.{String(ep.number).padStart(2, "0")}
                              </span>
                              {isActive && (
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#e8b44c]" />
                              )}
                            </div>
                            <div className="mt-0.5 truncate font-slab text-sm text-sand-50">
                              {ep.title}
                            </div>
                            <p className="mt-1 line-clamp-2 font-body text-[11px] leading-snug text-sand-300/80">
                              {ep.description}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
            </ul>
          </aside>
        </motion.div>

        {active && (
          <motion.div
            key={active.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-6 rounded-2xl border border-sand-800/60 bg-leather-900/60 p-5 font-body text-sm leading-relaxed text-sand-200/90"
          >
            <div className="font-slab text-[10px] uppercase tracking-[0.32em] text-[#e8b44c]">
              синопсис · эпизод {String(active.number).padStart(2, "0")}
            </div>
            <div className="mt-1 font-slab text-xl text-sand-50">
              {active.title}
            </div>
            <p className="mt-2">{active.description}</p>
          </motion.div>
        )}
      </div>
    </section>
  );
}
