import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CloudRain,
  CloudOff,
  Flame,
  Music2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CampfireCanvas,
  FLAMES,
  type FlamePalette,
} from "./CampfireCanvas";
import { GooeyFire } from "./GooeyFire";
import { StarField } from "./StarField";
import {
  ChatDock,
  mockReply,
  NPCS,
  SpeechBubble,
  type Message,
  type NPC,
} from "./NPCChat";
import { buildCampfireRig, type CampfireRig } from "../lib/campfireAudio";

/* =========================================================================
   SecretCampfire — "Ночной Привал" scene.
   ========================================================================= */

/* ---------- NPC silhouette ---------- */

function Silhouette({
  npc,
  position,
  selected,
  onSelect,
  bubble,
}: {
  npc: NPC;
  position: { left: string; bottom: string };
  selected: boolean;
  onSelect: () => void;
  bubble: string | null;
}) {
  return (
    <motion.button
      onClick={onSelect}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 180, damping: 22 }}
      whileHover={{ y: -3 }}
      className="pointer-events-auto absolute z-20"
      style={{ left: position.left, bottom: position.bottom }}
      aria-label={`Говорить со ${npc.name}`}
    >
      <AnimatePresence>
        {bubble && <SpeechBubble key={bubble} text={bubble} />}
      </AnimatePresence>
      <div className="relative flex flex-col items-center gap-1.5">
        <div
          className={[
            "relative h-36 w-20 sm:h-44 sm:w-24 transition-[filter,transform] duration-300",
            selected ? "scale-105" : "",
          ].join(" ")}
          style={{
            filter: selected
              ? "drop-shadow(0 0 12px var(--flame-color, #ff7a2a))"
              : "drop-shadow(0 4px 8px rgba(0,0,0,0.6))",
          }}
        >
          <svg viewBox="0 0 80 180" className="h-full w-full">
            <defs>
              <linearGradient id={`sil-${npc.id}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#0a0502" />
                <stop offset="100%" stopColor="#000" />
              </linearGradient>
            </defs>
            <ellipse cx="40" cy="170" rx="30" ry="7" fill="#1a0d05" opacity="0.9" />
            <rect x="16" y="142" width="48" height="28" rx="4" fill="#2a1709" />
            <rect x="18" y="144" width="44" height="4" fill="#1a0d05" opacity="0.7" />
            <path
              d={
                npc.id === "elder"
                  ? "M40 40 Q28 56 28 86 L24 138 Q40 142 56 138 L52 86 Q52 56 40 40 Z"
                  : npc.id === "gunslinger"
                    ? "M40 38 Q30 50 30 78 L22 138 Q40 144 58 138 L50 78 Q50 50 40 38 Z"
                    : "M40 42 Q30 56 28 90 L26 140 Q40 144 54 140 L52 90 Q50 56 40 42 Z"
              }
              fill={`url(#sil-${npc.id})`}
            />
            {npc.id === "gunslinger" && (
              <>
                <ellipse cx="40" cy="28" rx="26" ry="6" fill="#0a0502" />
                <rect x="30" y="14" width="20" height="16" rx="3" fill="#0a0502" />
              </>
            )}
            {npc.id === "elder" && (
              <>
                <ellipse cx="40" cy="26" rx="22" ry="5" fill="#0a0502" />
                <path d="M30 12 L50 12 Q52 22 48 26 L32 26 Q28 22 30 12 Z" fill="#0a0502" />
              </>
            )}
            {npc.id === "stranger" && (
              <path
                d="M18 40 Q40 12 62 40 L60 70 Q40 58 20 70 Z"
                fill="#0a0502"
                opacity="0.95"
              />
            )}
            <circle cx="40" cy="34" r="9" fill="#120905" />
            <circle
              cx={npc.id === "elder" ? 38 : npc.id === "gunslinger" ? 37 : 39}
              cy="33"
              r="1.1"
              fill="var(--flame-color, #ff7a2a)"
              opacity="0.85"
            />
            <circle
              cx={npc.id === "elder" ? 42 : npc.id === "gunslinger" ? 43 : 41}
              cy="33"
              r="1.1"
              fill="var(--flame-color, #ff7a2a)"
              opacity="0.85"
            />
          </svg>
        </div>

        <div
          className={[
            "rounded-full border px-2.5 py-0.5 font-slab text-[10px] uppercase tracking-[0.28em] transition-colors",
            selected
              ? "border-[#e8b44c] bg-leather-950/80 text-[#f3dfa8]"
              : "border-sand-700/60 bg-leather-950/60 text-sand-300",
          ].join(" ")}
        >
          <span className={`bg-gradient-to-r bg-clip-text text-transparent ${npc.accent}`}>
            {npc.name}
          </span>
        </div>
      </div>
    </motion.button>
  );
}

/* ---------- main component ---------- */

export function SecretCampfire({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [intensity, setIntensity] = useState(1);
  const [flame, setFlame] = useState<FlamePalette>("ember");
  const [raining, setRaining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [guitarOn, setGuitarOn] = useState(false);
  const [selectedNpc, setSelectedNpc] = useState<NPC["id"]>("gunslinger");
  const [messages, setMessages] = useState<Message[]>([]);
  const [bubbles, setBubbles] = useState<Record<NPC["id"], string | null>>({
    elder: null,
    gunslinger: null,
    stranger: null,
  });
  const [thinking, setThinking] = useState(false);
  const [wind, setWind] = useState(0);

  const rigRef = useRef<CampfireRig | null>(null);
  const bubbleTimers = useRef<Record<string, number>>({});
  // mouse-velocity smoothing
  const lastMouseRef = useRef<{ x: number; t: number } | null>(null);
  const windRef = useRef(0);
  const windRafRef = useRef<number | null>(null);

  /* ---------- audio lifecycle ---------- */
  useEffect(() => {
    if (!open) {
      rigRef.current?.stop();
      rigRef.current = null;
      return;
    }
    try {
      const rig = buildCampfireRig();
      rigRef.current = rig;
      rig.setMasterTarget(muted ? 0 : 0.7, 1400);
      rig.setRain(raining && !muted);
      if (guitarOn && !muted) rig.setGuitar(true);
    } catch (e) {
      console.warn("[campfire] audio rig failed:", e);
    }
    return () => {
      rigRef.current?.stop();
      rigRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.setMasterTarget(muted ? 0 : 0.7, 400);
  }, [muted]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.setRain(raining && !muted);
  }, [raining, muted]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.setGuitar(guitarOn && !muted);
  }, [guitarOn, muted]);

  /* ---------- close on Escape + body lock ---------- */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  /* ---------- mouse-velocity → wind ---------- */
  useEffect(() => {
    if (!open) return;
    function onMove(e: MouseEvent) {
      const now = performance.now();
      const last = lastMouseRef.current;
      if (last) {
        const dt = Math.max(1, now - last.t);
        const vx = (e.clientX - last.x) / dt; // px per ms
        // clamp + soft-sign into -1..1
        const target = Math.max(-1, Math.min(1, vx / 2.5));
        // bias by flame position (fire lives near bottom-centre)
        windRef.current = windRef.current * 0.7 + target * 0.3;
      }
      lastMouseRef.current = { x: e.clientX, t: now };
    }
    function decay() {
      windRef.current *= 0.92; // spring back to zero
      setWind(windRef.current);
      windRafRef.current = requestAnimationFrame(decay);
    }
    window.addEventListener("mousemove", onMove);
    windRafRef.current = requestAnimationFrame(decay);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (windRafRef.current) cancelAnimationFrame(windRafRef.current);
      lastMouseRef.current = null;
    };
  }, [open]);

  /* ---------- throw log ---------- */
  const throwLog = useCallback(() => {
    setIntensity((v) => Math.min(5, v + 1));
    rigRef.current?.bumpFire();
    window.setTimeout(() => setIntensity((v) => Math.max(1, v - 1)), 6500);
  }, []);

  /* ---------- send + reply ---------- */
  const send = useCallback(
    (text: string) => {
      const npcId = selectedNpc;
      const userMsg: Message = { id: `u-${Date.now()}`, from: "you", text };
      setMessages((prev) => [...prev, userMsg]);
      setThinking(true);
      setBubbles((prev) => ({ ...prev, [npcId]: "…" }));
      window.setTimeout(
        () => {
          const reply = mockReply(npcId, text);
          const aiMsg: Message = {
            id: `a-${Date.now()}`,
            from: npcId,
            text: reply,
          };
          setMessages((prev) => [...prev, aiMsg]);
          setThinking(false);
          setBubbles((prev) => ({ ...prev, [npcId]: reply }));
          if (bubbleTimers.current[npcId])
            window.clearTimeout(bubbleTimers.current[npcId]);
          bubbleTimers.current[npcId] = window.setTimeout(() => {
            setBubbles((prev) => ({ ...prev, [npcId]: null }));
          }, 6500);
        },
        500 + Math.random() * 700,
      );
    },
    [selectedNpc],
  );

  /* ---------- flame → CSS vars ---------- */
  const cssVars = useMemo(
    () =>
      ({
        ["--flame-color" as string]: FLAMES[flame].hex,
        ["--flame-rgb" as string]: FLAMES[flame].rgb.join(", "),
      }) as React.CSSProperties,
    [flame],
  );

  /* Mirror the active flame palette onto :root so descendants/overlays that
     read the var via `documentElement` (e.g. the StarField canvas lines) pick
     it up.  Cleared on close so the rest of the site stays unaffected. */
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prevColor = root.style.getPropertyValue("--flame-color");
    const prevRgb = root.style.getPropertyValue("--flame-rgb");
    root.style.setProperty("--flame-color", FLAMES[flame].hex);
    root.style.setProperty("--flame-rgb", FLAMES[flame].rgb.join(", "));
    return () => {
      if (prevColor) root.style.setProperty("--flame-color", prevColor);
      else root.style.removeProperty("--flame-color");
      if (prevRgb) root.style.setProperty("--flame-rgb", prevRgb);
      else root.style.removeProperty("--flame-rgb");
    };
  }, [open, flame]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[100] overflow-hidden"
          style={cssVars}
        >
          {/* night base */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_68%,rgba(var(--flame-rgb),0.22),transparent_55%),linear-gradient(180deg,#02030a_0%,#050608_45%,#0a0604_80%,#120a05_100%)]" />

          {/* stars + constellations (top half of screen) */}
          <StarField coverage={0.58} radius={120} density={90} />

          {/* tree-line + horizon */}
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full opacity-90"
            aria-hidden
          >
            <defs>
              <linearGradient id="cfglow" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="rgba(var(--flame-rgb),0.16)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0)" />
              </linearGradient>
            </defs>
            <rect x="0" y="380" width="1440" height="200" fill="url(#cfglow)" />
            <path
              d="M0 560 L120 470 L220 510 L340 430 L470 500 L600 440 L730 490 L870 420 L1010 500 L1170 440 L1320 510 L1440 460 L1440 600 L0 600 Z"
              fill="#060402"
            />
            <g fill="#020100">
              {Array.from({ length: 28 }).map((_, i) => {
                const x = (i * 1440) / 28 + ((i % 2) * 18 - 9);
                const h = 70 + ((i * 37) % 80);
                return (
                  <polygon
                    key={i}
                    points={`${x - 16},600 ${x},${600 - h} ${x + 16},600`}
                  />
                );
              })}
            </g>
            <rect x="0" y="600" width="1440" height="300" fill="#050301" />
          </svg>

          {/* spark canvas under the fire */}
          <CampfireCanvas
            intensity={intensity}
            flame={flame}
            raining={raining}
            wind={wind}
          />

          {/* the living flame itself */}
          <GooeyFire intensity={intensity} wind={wind} />

          {/* logs under the fire */}
          <div
            className="pointer-events-none absolute z-[5] left-1/2 -translate-x-1/2"
            style={{ bottom: "20%" }}
          >
            <div className="relative h-10 w-56">
              <div className="absolute bottom-0 left-2 h-4 w-48 rotate-[-6deg] rounded-md bg-gradient-to-b from-[#3a210f] to-[#150a03]" />
              <div className="absolute bottom-1 right-2 h-4 w-44 rotate-[4deg] rounded-md bg-gradient-to-b from-[#4a2a14] to-[#1a0e06]" />
              <div className="absolute bottom-3 left-10 h-4 w-40 rotate-[-2deg] rounded-md bg-gradient-to-b from-[#5a3d1c] to-[#241306]" />
              <div
                className="absolute inset-0 rounded-full blur-md"
                style={{
                  background:
                    "radial-gradient(ellipse at 50% 60%, rgba(var(--flame-rgb), 0.85) 0%, rgba(var(--flame-rgb), 0.2) 45%, transparent 70%)",
                }}
              />
            </div>
          </div>

          {/* NPCs */}
          <Silhouette
            npc={NPCS[0]}
            position={{ left: "14%", bottom: "18%" }}
            selected={selectedNpc === "elder"}
            onSelect={() => setSelectedNpc("elder")}
            bubble={bubbles.elder}
          />
          <Silhouette
            npc={NPCS[2]}
            position={{ left: "42%", bottom: "6%" }}
            selected={selectedNpc === "stranger"}
            onSelect={() => setSelectedNpc("stranger")}
            bubble={bubbles.stranger}
          />
          <Silhouette
            npc={NPCS[1]}
            position={{ left: "72%", bottom: "18%" }}
            selected={selectedNpc === "gunslinger"}
            onSelect={() => setSelectedNpc("gunslinger")}
            bubble={bubbles.gunslinger}
          />

          {/* gramophone (on a log, left-bottom) */}
          <button
            onClick={() => setGuitarOn((g) => !g)}
            className="pointer-events-auto absolute z-30 flex items-center gap-2 rounded-full border-2 border-[#e8b44c]/60 bg-gradient-to-b from-[#2a1709] via-[#1a0d05] to-[#0a0502] px-3 py-2 font-slab text-[10px] uppercase tracking-[0.28em] text-[#f3dfa8] shadow-[0_10px_24px_-8px_rgba(232,180,76,0.55)] backdrop-blur-sm transition-transform hover:-translate-y-0.5"
            style={{ left: "7%", bottom: "9%" }}
            aria-label={guitarOn ? "Убрать гитару" : "Взять гитару"}
          >
            <span
              className={[
                "flex h-8 w-8 items-center justify-center rounded-full border border-[#e8b44c]/70",
                guitarOn
                  ? "bg-[#e8b44c]/30 text-[#f3dfa8] shadow-[0_0_18px_rgba(232,180,76,0.5)]"
                  : "bg-leather-900 text-sand-200",
              ].join(" ")}
            >
              <Music2
                className={[
                  "h-4 w-4 transition-transform",
                  guitarOn ? "animate-pulse" : "",
                ].join(" ")}
              />
            </span>
            {guitarOn ? "играет" : "взять гитару"}
          </button>

          {/* top bar */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
            <div className="pointer-events-auto flex flex-col gap-1 rounded-2xl border border-[#e8b44c]/30 bg-leather-950/70 px-4 py-2 backdrop-blur-md">
              <div className="font-slab text-[10px] uppercase tracking-[0.35em] text-[#e8b44c]">
                секретная стоянка
              </div>
              <div className="font-slab text-lg text-sand-50 sm:text-xl">
                Ночной Привал
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-sand-400">
                esc — уйти · ↔ води курсором над небом
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-full border border-[#e8b44c]/30 bg-leather-950/70 p-1 backdrop-blur-md">
                {(Object.keys(FLAMES) as FlamePalette[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => setFlame(k)}
                    aria-label={`Пламя ${k}`}
                    className={[
                      "h-7 w-7 rounded-full border transition-transform",
                      flame === k
                        ? "scale-110 border-[#f3dfa8] shadow-[0_0_14px_var(--flame-color)]"
                        : "border-sand-700/60 hover:scale-105",
                    ].join(" ")}
                    style={{
                      background: `radial-gradient(circle at 50% 40%, ${FLAMES[k].hex}, #1a0d05 80%)`,
                    }}
                  />
                ))}
              </div>

              <button
                onClick={() => setRaining((r) => !r)}
                className="flex items-center gap-1.5 rounded-full border border-[#e8b44c]/30 bg-leather-950/70 px-3 py-1.5 font-slab text-[11px] uppercase tracking-[0.26em] text-sand-100 backdrop-blur-md hover:text-[#e8b44c]"
              >
                {raining ? (
                  <CloudRain className="h-4 w-4" />
                ) : (
                  <CloudOff className="h-4 w-4" />
                )}
                {raining ? "дождь" : "тихо"}
              </button>

              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Включить звук" : "Выключить звук"}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e8b44c]/30 bg-leather-950/70 text-sand-100 backdrop-blur-md hover:text-[#e8b44c]"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                onClick={onClose}
                aria-label="Уйти"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand-700/60 bg-leather-950/70 text-sand-100 backdrop-blur-md hover:text-[#e8b44c]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* throw log button */}
          <div
            className="pointer-events-none absolute inset-x-0 z-30 flex justify-center"
            style={{ bottom: "44%" }}
          >
            <motion.button
              onClick={throwLog}
              whileTap={{ scale: 0.96 }}
              className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-[#e8b44c] bg-gradient-to-b from-[#5a3d1c] via-[#3a2410] to-[#1a0d05] px-5 py-2.5 font-slab text-xs uppercase tracking-[0.28em] text-[#f3dfa8] shadow-[0_10px_26px_-8px_var(--flame-color),inset_0_1px_0_rgba(255,215,140,0.25)] transition-transform hover:-translate-y-0.5"
            >
              <Flame className="h-4 w-4" />
              Подбросить дров
              <span className="rounded-full border border-[#e8b44c]/60 px-2 py-0.5 font-mono text-[9px] tracking-widest text-[#e8b44c]">
                ×{intensity}
              </span>
            </motion.button>
          </div>

          {/* chat dock */}
          <ChatDock
            selected={selectedNpc}
            onSelect={setSelectedNpc}
            messages={messages}
            onSend={send}
            thinking={thinking}
          />

          {/* vignette */}
          <div
            className="pointer-events-none absolute inset-0 z-[2]"
            style={{
              background:
                "radial-gradient(ellipse at 50% 65%, transparent 42%, rgba(0,0,0,0.82) 100%)",
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
