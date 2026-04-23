import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from "framer-motion";
import {
  BookOpen,
  Camera,
  ChevronRight,
  CircleDollarSign,
  Cloud,
  CloudRain,
  Flame,
  LogIn,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  PlaySquare,
  Quote,
  Rss,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Skull,
  Sparkles,
  Star,
  Sun,
  Target,
  User,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from "lucide-react";
import { fetchCourses, fetchProducts } from "./lib/api";
import { EasternExpress } from "./components/EasternExpress";
import { TelegramFormModal } from "./components/TelegramForm";
import { Bartender } from "./components/Bartender";
import { Tracker } from "./components/Tracker";
import { SecretCampfire } from "./components/SecretCampfire";

/* ---------- lucide icon name → component map for DB-driven products ---------- */
const ICON_MAP: Record<string, typeof Sparkles> = {
  BookOpen,
  Camera,
  Flame,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Zap,
};

/* =========================================================================
   NEURO-SALOON · Wild West neural network school & prompt shop
   Single-file SPA simulating multi-page navigation via internal route state.
   ========================================================================= */

type Route = "home" | "school" | "shop" | "express" | "about";

const NAV: { id: Route; label: string; hint: string }[] = [
  { id: "home", label: "Главная", hint: "Въезд в город" },
  { id: "school", label: "Школа", hint: "Обучение стрелков" },
  { id: "shop", label: "Лавка", hint: "Промты и оснащение" },
  { id: "express", label: "Экспресс", hint: "Иллюзии Востока" },
  { id: "about", label: "О нас", hint: "История банды" },
];

const HERO_VIDEO =
  "https://cdn.coverr.co/videos/coverr-the-desert-road-4735/1080p.mp4";
const HERO_VIDEO_FALLBACK =
  "https://cdn.coverr.co/videos/coverr-the-desert-road-4735/720p.mp4";
const HERO_POSTER =
  "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=60";

/* ---------- reveal hook ---------- */

/* ---------- parallax on mouse ---------- */

function useMouseParallax(strength = 20) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 80, damping: 18, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 80, damping: 18, mass: 0.6 });
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const px = (e.clientX / window.innerWidth - 0.5) * 2;
      const py = (e.clientY / window.innerHeight - 0.5) * 2;
      x.set(px * strength);
      y.set(py * strength);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [x, y, strength]);
  return { x: sx, y: sy };
}

/* ---------- lock body scroll ---------- */

function useBodyLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [locked]);
}

/* ---------- atmosphere (wind + rain via Web Audio) ---------- */

type AtmosphereState = {
  isRaining: boolean;
  isAudioOn: boolean;
  toggleRain: () => void;
  toggleAudio: () => void;
};

type AudioRig = {
  ctx: AudioContext;
  master: GainNode;
  windGain: GainNode;
  rainGain: GainNode;
  nodes: AudioNode[];
};

function buildAudioRig(): AudioRig {
  const Ctor: typeof AudioContext =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new Ctor();

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // --- noise buffer (pink-ish) ---
  const bufSize = 2 * ctx.sampleRate;
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < bufSize; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }

  // --- wind ---
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = buffer;
  windSrc.loop = true;
  const windLP = ctx.createBiquadFilter();
  windLP.type = "lowpass";
  windLP.frequency.value = 320;
  windLP.Q.value = 0.9;
  const windBP = ctx.createBiquadFilter();
  windBP.type = "bandpass";
  windBP.frequency.value = 500;
  windBP.Q.value = 1.1;
  const windGain = ctx.createGain();
  windGain.gain.value = 0.6;

  // slow LFO on wind gain to imitate gusts
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.35;
  lfo.connect(lfoGain);
  lfoGain.connect(windGain.gain);

  windSrc.connect(windLP);
  windLP.connect(windBP);
  windBP.connect(windGain);
  windGain.connect(master);

  // --- rain ---
  const rainSrc = ctx.createBufferSource();
  rainSrc.buffer = buffer;
  rainSrc.loop = true;
  const rainHP = ctx.createBiquadFilter();
  rainHP.type = "highpass";
  rainHP.frequency.value = 1800;
  rainHP.Q.value = 0.8;
  const rainPeak = ctx.createBiquadFilter();
  rainPeak.type = "peaking";
  rainPeak.frequency.value = 3800;
  rainPeak.Q.value = 0.9;
  rainPeak.gain.value = 4;
  const rainGain = ctx.createGain();
  rainGain.gain.value = 0; // off by default
  rainSrc.connect(rainHP);
  rainHP.connect(rainPeak);
  rainPeak.connect(rainGain);
  rainGain.connect(master);

  windSrc.start();
  rainSrc.start();
  lfo.start();

  return {
    ctx,
    master,
    windGain,
    rainGain,
    nodes: [windSrc, rainSrc, lfo, lfoGain, windLP, windBP, rainHP, rainPeak],
  };
}

function useAtmosphere(): AtmosphereState {
  const [isRaining, setRaining] = useState(false);
  const [isAudioOn, setAudioOn] = useState(false);
  const rigRef = useRef<AudioRig | null>(null);

  const ensureRig = useCallback(async () => {
    if (!rigRef.current) {
      try {
        rigRef.current = buildAudioRig();
      } catch {
        return null;
      }
    }
    if (rigRef.current.ctx.state === "suspended") {
      try {
        await rigRef.current.ctx.resume();
      } catch {
        /* ignore */
      }
    }
    return rigRef.current;
  }, []);

  const applyLevels = useCallback(
    (rig: AudioRig, audio: boolean, rain: boolean) => {
      const now = rig.ctx.currentTime;
      const ramp = 1.4;
      rig.master.gain.cancelScheduledValues(now);
      rig.master.gain.linearRampToValueAtTime(audio ? 0.75 : 0, now + ramp);

      rig.windGain.gain.cancelScheduledValues(now);
      rig.windGain.gain.linearRampToValueAtTime(
        audio ? (rain ? 0.55 : 0.7) : 0,
        now + ramp,
      );

      rig.rainGain.gain.cancelScheduledValues(now);
      rig.rainGain.gain.linearRampToValueAtTime(
        audio && rain ? 0.9 : 0,
        now + ramp,
      );
    },
    [],
  );

  const toggleAudio = useCallback(async () => {
    const next = !isAudioOn;
    setAudioOn(next);
    const rig = await ensureRig();
    if (rig) applyLevels(rig, next, isRaining);
  }, [isAudioOn, isRaining, ensureRig, applyLevels]);

  const toggleRain = useCallback(async () => {
    const nextRain = !isRaining;
    setRaining(nextRain);
    // first rain toggle also enables audio for a richer feel
    let nextAudio = isAudioOn;
    if (nextRain && !isAudioOn) {
      nextAudio = true;
      setAudioOn(true);
    }
    const rig = await ensureRig();
    if (rig) applyLevels(rig, nextAudio, nextRain);
  }, [isRaining, isAudioOn, ensureRig, applyLevels]);

  useEffect(() => {
    return () => {
      const rig = rigRef.current;
      if (!rig) return;
      try {
        rig.master.gain.cancelScheduledValues(rig.ctx.currentTime);
        rig.master.gain.setValueAtTime(0, rig.ctx.currentTime);
        rig.ctx.close();
      } catch {
        /* noop */
      }
    };
  }, []);

  return { isRaining, isAudioOn, toggleRain, toggleAudio };
}

/* =========================================================================
   Primitive components
   ========================================================================= */

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] } },
};

function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "header" | "li";
}) {
  const MotionTag = motion[Tag] as typeof motion.div;
  return (
    <MotionTag
      className={className}
      variants={fadeUp}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay }}
    >
      {children}
    </MotionTag>
  );
}

function SectionHeading({
  kicker,
  title,
  subtitle,
}: {
  kicker: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <Reveal>
        <div className="inline-flex items-center gap-3 text-sand-300">
          <span className="h-px w-10 bg-sand-300/60" />
          <span className="font-mono text-[11px] uppercase tracking-[0.32em]">
            {kicker}
          </span>
          <span className="h-px w-10 bg-sand-300/60" />
        </div>
      </Reveal>
      <Reveal delay={0.05}>
        <h2 className="mt-4 font-slab text-4xl leading-tight text-sand-50 sm:text-5xl md:text-6xl">
          {title}
        </h2>
      </Reveal>
      {subtitle ? (
        <Reveal delay={0.1}>
          <p className="mt-5 text-base leading-relaxed text-sand-200/80 sm:text-lg">
            {subtitle}
          </p>
        </Reveal>
      ) : null}
    </div>
  );
}

/* =========================================================================
   Atmosphere toggle (cloud UI)
   ========================================================================= */

function AtmosphereToggle({
  atmosphere,
  compact = false,
}: {
  atmosphere: AtmosphereState;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { isRaining, isAudioOn, toggleRain, toggleAudio } = atmosphere;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!hostRef.current) return;
      if (!hostRef.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDoc);
    return () => window.removeEventListener("mousedown", onDoc);
  }, [open]);

  const active = isRaining || isAudioOn;

  return (
    <div ref={hostRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Атмосфера прерий"
        title="Атмосфера прерий"
        className={[
          "group relative flex h-10 items-center gap-2 rounded-full border px-3 text-sand-200 transition-all",
          active
            ? "atmosphere-active border-gold/80 bg-leather-800/60 text-gold"
            : "border-sand-700/60 bg-leather-800/40 hover:border-gold/70 hover:text-gold",
          compact ? "" : "",
        ].join(" ")}
      >
        <motion.span
          animate={{ rotate: isRaining ? -8 : 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 18 }}
          className="flex h-5 w-5 items-center justify-center"
        >
          {isRaining ? (
            <CloudRain className="h-4 w-4" />
          ) : (
            <Cloud className="h-4 w-4" />
          )}
        </motion.span>
        <span className="hidden font-slab text-[10px] uppercase tracking-[0.28em] sm:inline">
          атмосфера
        </span>
        {active ? (
          <span className="ml-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />
        ) : null}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="absolute right-0 top-12 z-[70] w-[260px] origin-top-right"
          >
            <div className="relative overflow-hidden rounded-2xl border border-sand-700/60 leather shadow-[0_30px_80px_-20px_rgba(0,0,0,.85)]">
              <div className="noise-hard opacity-30" />
              <div className="relative p-4">
                <div className="flex items-center justify-between pb-3">
                  <span className="font-slab text-[11px] uppercase tracking-[0.3em] text-sand-200">
                    атмосфера прерий
                  </span>
                  <Sun className="h-4 w-4 text-gold/70" />
                </div>

                <ControlRow
                  label="Ветер"
                  description={isAudioOn ? "шумит сквозь каньон" : "тишина"}
                  Icon={Wind}
                  active={isAudioOn}
                  onClick={toggleAudio}
                />
                <ControlRow
                  label="Дождь"
                  description={isRaining ? "льёт как из ведра" : "сухо и пыльно"}
                  Icon={CloudRain}
                  active={isRaining}
                  onClick={toggleRain}
                />
                <ControlRow
                  label={isAudioOn ? "Звук вкл." : "Звук выкл."}
                  description="управляет общей громкостью"
                  Icon={isAudioOn ? Volume2 : VolumeX}
                  active={isAudioOn}
                  onClick={toggleAudio}
                />
                <p className="mt-2 border-t border-sand-800/60 pt-3 font-mono text-[10px] leading-relaxed text-sand-400">
                  звук включается по клику — браузер не любит, когда
                  незнакомцы врываются без стука.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ControlRow({
  label,
  description,
  Icon,
  active,
  onClick,
}: {
  label: string;
  description: string;
  Icon: typeof Cloud;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all",
        active
          ? "border-gold/60 bg-leather-800/50"
          : "border-sand-800/60 bg-leather-900/40 hover:border-sand-600/70",
      ].join(" ")}
    >
      <span
        className={[
          "flex h-9 w-9 items-center justify-center rounded-lg border transition-all",
          active
            ? "border-gold/70 bg-gradient-to-br from-rust-500 via-ember to-gold text-leather-900"
            : "border-sand-800/70 bg-leather-900/60 text-sand-300 group-hover:text-gold",
        ].join(" ")}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-slab text-sm text-sand-50">{label}</span>
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-sand-400">
          {description}
        </span>
      </span>
      <span
        className={[
          "relative flex h-5 w-9 items-center rounded-full border transition-colors",
          active
            ? "border-gold/70 bg-gradient-to-r from-rust-500 to-gold"
            : "border-sand-700/70 bg-leather-900",
        ].join(" ")}
      >
        <motion.span
          layout
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className={[
            "absolute h-3.5 w-3.5 rounded-full bg-sand-50 shadow",
            active ? "right-0.5" : "left-0.5",
          ].join(" ")}
        />
      </span>
    </button>
  );
}

/* =========================================================================
   Rain overlay — lightweight CSS droplets + lightning
   ========================================================================= */

function RainOverlay({ active }: { active: boolean }) {
  const near = useMemo(
    () =>
      Array.from({ length: 70 }).map(() => ({
        left: Math.random() * 100,
        delay: -Math.random() * 1.4,
        duration: 0.75 + Math.random() * 0.75,
        angle: -6 - Math.random() * 4,
      })),
    [],
  );
  const far = useMemo(
    () =>
      Array.from({ length: 55 }).map(() => ({
        left: Math.random() * 100,
        delay: -Math.random() * 2.4,
        duration: 1.4 + Math.random() * 1.1,
        angle: -8 - Math.random() * 3,
      })),
    [],
  );

  return (
    <motion.div
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
    >
      {active ? <div className="absolute inset-0 hero-rain-dim" /> : null}

      {/* far layer */}
      {active && (
        <div className="absolute inset-0">
          {far.map((d, i) => (
            <span
              key={`f${i}`}
              className="rain-drop far"
              style={{
                left: `${d.left}%`,
                animation: `rain-fall-far ${d.duration}s linear ${d.delay}s infinite`,
                transform: `rotate(${d.angle}deg)`,
              }}
            />
          ))}
        </div>
      )}

      {/* near layer */}
      {active && (
        <div className="absolute inset-0">
          {near.map((d, i) => (
            <span
              key={`n${i}`}
              className="rain-drop"
              style={{
                left: `${d.left}%`,
                animation: `rain-fall ${d.duration}s linear ${d.delay}s infinite`,
                transform: `rotate(${d.angle}deg)`,
              }}
            />
          ))}
        </div>
      )}

      {active ? <div className="lightning" /> : null}
    </motion.div>
  );
}

/* =========================================================================
   Header
   ========================================================================= */

function Header({
  route,
  setRoute,
  onOpenSearch,
  onOpenAuth,
  onOpenCart,
  cartCount,
  user,
  onLogout,
  atmosphere,
}: {
  route: Route;
  setRoute: (r: Route) => void;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
  onOpenCart: () => void;
  cartCount: number;
  user: string | null;
  onLogout: () => void;
  atmosphere: AtmosphereState;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useBodyLock(menuOpen);

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
        className={[
          "fixed inset-x-0 top-0 z-50 transition-[background,backdrop-filter,border-color] duration-500",
          scrolled
            ? "border-b border-leather-500/70 bg-leather-900/70 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent",
        ].join(" ")}
      >
        <div className="relative mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-5 sm:px-8">
          {/* wood grain overlay when scrolled */}
          <div
            className={[
              "pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",
              scrolled ? "opacity-100" : "opacity-0",
            ].join(" ")}
          >
            <div className="absolute inset-0 wood" />
            <div className="noise" />
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-sand-400/70 to-transparent" />
          </div>

          {/* logo */}
          <button
            onClick={() => setRoute("home")}
            className="group flex items-center gap-3"
            aria-label="На главную"
          >
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rust-500 via-sand-400 to-rust-700 text-leather-900 shadow-ember">
              <Flame className="h-5 w-5" strokeWidth={2.2} />
              <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-leather-900/40" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-slab text-[11px] uppercase tracking-[0.4em] text-sand-300">
                est. 1874
              </span>
              <span className="font-slab text-xl text-sand-50 transition-colors group-hover:text-gold">
                НЕЙРО-САЛУН
              </span>
            </span>
          </button>

          {/* nav desktop */}
          <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
            {NAV.map((n) => {
              const active = n.id === route;
              return (
                <button
                  key={n.id}
                  onClick={() => setRoute(n.id)}
                  className={[
                    "group relative px-4 py-2 font-slab text-sm uppercase tracking-[0.22em] transition-colors",
                    active ? "text-gold" : "text-sand-200 hover:text-gold",
                  ].join(" ")}
                >
                  <span className="relative">
                    {n.label}
                    <span
                      className={[
                        "pointer-events-none absolute -bottom-1 left-1/2 h-px bg-gold transition-[width] duration-300",
                        active ? "w-full -translate-x-1/2" : "w-0 -translate-x-1/2 group-hover:w-full",
                      ].join(" ")}
                    />
                  </span>
                </button>
              );
            })}
          </nav>

          {/* actions */}
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block">
              <AtmosphereToggle atmosphere={atmosphere} />
            </div>
            <button
              onClick={onOpenSearch}
              aria-label="Поиск"
              className="group flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800/40 text-sand-200 transition-all hover:border-gold/70 hover:bg-leather-700/60 hover:text-gold hover:shadow-ember"
            >
              <Search className="h-4 w-4 transition-transform group-hover:scale-110" />
            </button>

            <button
              onClick={onOpenCart}
              aria-label="Корзина"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800/40 text-sand-200 transition-all hover:border-gold/70 hover:bg-leather-700/60 hover:text-gold hover:shadow-ember"
            >
              <ShoppingBag className="h-4 w-4" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 22 }}
                    className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-br from-rust-500 to-sand-400 px-1 font-mono text-[10px] font-bold text-leather-900 shadow"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {user ? (
              <div className="ml-1 hidden items-center gap-2 md:flex">
                <div className="flex items-center gap-2 rounded-full border border-sand-700/60 bg-leather-800/40 px-3 py-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sand-300 to-rust-500 text-[11px] font-bold text-leather-900">
                    {user.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[120px] truncate font-mono text-xs text-sand-100">
                    {user}
                  </span>
                </div>
                <button
                  onClick={onLogout}
                  aria-label="Выход"
                  className="flex h-10 items-center gap-1.5 rounded-full border border-sand-700/60 bg-leather-800/40 px-3 font-slab text-[11px] uppercase tracking-[0.22em] text-sand-200 transition-all hover:border-rust-400 hover:text-rust-300"
                >
                  <LogOut className="h-3.5 w-3.5" /> Выход
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="ml-1 hidden h-10 items-center gap-2 rounded-full btn-hot px-4 font-slab text-[11px] uppercase tracking-[0.26em] text-leather-900 shadow-ember md:inline-flex"
              >
                <LogIn className="h-3.5 w-3.5" /> Вход
              </button>
            )}

            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Меню"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 bg-leather-800/40 text-sand-200 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </motion.header>

      {/* mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="fixed inset-0 z-[70]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="absolute inset-0 bg-leather-900/80 backdrop-blur"
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 32 }}
              className="absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col gap-2 overflow-hidden"
            >
              <div className="relative flex h-full flex-col bg-leather-900/95">
                <div className="absolute inset-0 wood opacity-80" />
                <div className="noise" />

                <div className="relative flex items-center justify-between border-b border-sand-700/50 px-6 py-5">
                  <span className="font-slab text-lg tracking-[0.2em] text-sand-100">
                    МЕНЮ
                  </span>
                  <button
                    aria-label="Закрыть"
                    onClick={() => setMenuOpen(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 text-sand-200 hover:text-gold"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="relative flex-1 space-y-1 p-6">
                  {NAV.map((n, i) => (
                    <motion.button
                      key={n.id}
                      initial={{ x: 40, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: 0.06 * i + 0.1 }}
                      onClick={() => {
                        setRoute(n.id);
                        setMenuOpen(false);
                      }}
                      className={[
                        "group flex w-full items-center justify-between border-b border-sand-800/50 py-4 font-slab text-2xl tracking-wider transition-colors",
                        route === n.id ? "text-gold" : "text-sand-100 hover:text-gold",
                      ].join(" ")}
                    >
                      <span>{n.label}</span>
                      <ChevronRight className="h-5 w-5 opacity-60 transition-transform group-hover:translate-x-1" />
                    </motion.button>
                  ))}
                </nav>

                <div className="relative border-t border-sand-700/50 p-6">
                  <div className="mb-4 flex justify-center">
                    <AtmosphereToggle atmosphere={atmosphere} />
                  </div>
                  {user ? (
                    <button
                      onClick={() => {
                        onLogout();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-full border border-sand-700/60 py-3 font-slab tracking-[0.24em] text-sand-100"
                    >
                      <LogOut className="h-4 w-4" /> Выход
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        onOpenAuth();
                        setMenuOpen(false);
                      }}
                      className="btn-hot flex w-full items-center justify-center gap-2 rounded-full py-3 font-slab tracking-[0.24em] text-leather-900"
                    >
                      <LogIn className="h-4 w-4" /> Вход в салун
                    </button>
                  )}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}


/* =========================================================================
   Auth modal (saloon doors)
   ========================================================================= */

function GoogleGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
      <path fill="none" d="M0 0h48v48H0z" />
    </svg>
  );
}


function AuthModal({
  open,
  onClose,
  onLogin,
}: {
  open: boolean;
  onClose: () => void;
  onLogin: (username: string) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  useBodyLock(open);

  useEffect(() => {
    if (!open) {
      setName("");
      setEmail("");
      setPass("");
      setMode("login");
    }
  }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = (name || email.split("@")[0] || "Странник").trim();
    onLogin(u);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* saloon doors */}
          <motion.div
            initial={{ x: "-50%" }}
            animate={{ x: "-100%" }}
            exit={{ x: "-50%" }}
            transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute inset-y-0 left-0 w-1/2 origin-right wood shadow-[20px_0_40px_rgba(0,0,0,0.6)]"
          >
            <div className="absolute inset-y-10 right-10 w-16 rounded-full bg-leather-900/50 shadow-inner" />
            <div className="absolute inset-y-[28%] right-10 w-16 rounded-full border border-sand-700/60" />
          </motion.div>
          <motion.div
            initial={{ x: "50%" }}
            animate={{ x: "100%" }}
            exit={{ x: "50%" }}
            transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
            className="absolute inset-y-0 right-0 w-1/2 origin-left wood shadow-[-20px_0_40px_rgba(0,0,0,0.6)]"
          >
            <div className="absolute inset-y-10 left-10 w-16 rounded-full bg-leather-900/50 shadow-inner" />
            <div className="absolute inset-y-[28%] left-10 w-16 rounded-full border border-sand-700/60" />
          </motion.div>

          <div
            className="absolute inset-0 bg-leather-900/60 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.form
            onSubmit={submit}
            initial={{ y: 60, opacity: 0, rotate: -0.4 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ delay: 0.25, type: "spring", stiffness: 200, damping: 22 }}
            className="relative z-10 w-full max-w-md"
          >
            <div className="relative overflow-hidden rounded-[26px] paper torn-bottom px-7 pb-9 pt-8 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="noise-hard" />
              <button
                type="button"
                aria-label="Закрыть"
                onClick={onClose}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-leather-500/50 text-leather-600 hover:bg-leather-500/10"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-4 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.4em] text-leather-600">
                <span className="h-px flex-1 bg-leather-500/40" />
                Салун · Устав
                <span className="h-px flex-1 bg-leather-500/40" />
              </div>

              <h3 className="font-slab text-3xl text-leather-800">
                {mode === "login" ? "Заходи, стрелок" : "Новый в этих краях?"}
              </h3>
              <p className="mt-1 font-body text-sm text-leather-600">
                {mode === "login"
                  ? "Оставь револьвер у порога. Вискари за счет заведения."
                  : "Подпиши имя кровью (или просто email). Шериф не возражает."}
              </p>

              <div className="mt-6 space-y-3">
                {mode === "register" && (
                  <label className="block">
                    <span className="mb-1 block font-slab text-xs uppercase tracking-[0.22em] text-leather-700">
                      Прозвище
                    </span>
                    <div className="flex items-center gap-2 rounded-lg border-2 border-leather-500/40 bg-[#f6e6bf] px-3 py-2">
                      <User className="h-4 w-4 text-leather-500" />
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        placeholder="Кид Неонный"
                        className="w-full bg-transparent font-body text-base text-leather-800 placeholder:text-leather-500/60 focus:outline-none"
                      />
                    </div>
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block font-slab text-xs uppercase tracking-[0.22em] text-leather-700">
                    Почтовый голубь
                  </span>
                  <div className="flex items-center gap-2 rounded-lg border-2 border-leather-500/40 bg-[#f6e6bf] px-3 py-2">
                    <Mail className="h-4 w-4 text-leather-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ranger@prairie.io"
                      className="w-full bg-transparent font-body text-base text-leather-800 placeholder:text-leather-500/60 focus:outline-none"
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="mb-1 block font-slab text-xs uppercase tracking-[0.22em] text-leather-700">
                    Тайное слово
                  </span>
                  <div className="flex items-center gap-2 rounded-lg border-2 border-leather-500/40 bg-[#f6e6bf] px-3 py-2">
                    <ShieldCheck className="h-4 w-4 text-leather-500" />
                    <input
                      type="password"
                      required
                      value={pass}
                      onChange={(e) => setPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent font-body text-base text-leather-800 placeholder:text-leather-500/60 focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              <button
                type="submit"
                className="btn-hot mt-6 flex w-full items-center justify-center gap-2 rounded-full py-3 font-slab text-sm uppercase tracking-[0.3em] text-leather-900 shadow-ember"
              >
                {mode === "login" ? <LogIn className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                {mode === "login" ? "Войти в салун" : "Поднять бокал"}
              </button>

              {/* OR divider */}
              <div className="relative my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-leather-500/40" />
                <span className="font-slab text-[11px] uppercase tracking-[0.32em] text-leather-600">
                  или
                </span>
                <span className="h-px flex-1 bg-leather-500/40" />
              </div>

              {/* Google stamped button */}
              <button
                type="button"
                onClick={() => {
                  const u = (email.split("@")[0] || "Google-стрелок").trim();
                  onLogin(u);
                  onClose();
                }}
                className="group relative flex w-full items-center justify-center gap-3 rounded-xl border-2 border-leather-500/50 bg-[#f3dfa8] px-4 py-3 text-leather-800 shadow-[inset_0_-3px_0_rgba(90,50,15,0.18),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:border-leather-600 hover:bg-[#ecd69a] hover:shadow-[inset_0_-1px_0_rgba(90,50,15,0.25),0_0_22px_-6px_rgba(232,180,76,0.7)] active:translate-y-0.5 active:shadow-[inset_0_4px_10px_rgba(80,40,10,0.35)]"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-leather-500/50 bg-[#faf3e4] shadow-[inset_0_-2px_0_rgba(90,50,15,0.18)] transition-transform duration-200 group-hover:scale-105 group-active:scale-95">
                  <GoogleGlyph className="h-4 w-4" />
                </span>
                <span className="font-slab text-sm uppercase tracking-[0.26em]">
                  Войти через Google
                </span>
                <span className="stamp absolute -right-3 -top-2 text-[8px]">
                  sealed
                </span>
              </button>

              <div className="mt-5 flex items-center justify-between font-mono text-[11px] text-leather-600">
                <button
                  type="button"
                  onClick={() =>
                    setMode((m) => (m === "login" ? "register" : "login"))
                  }
                  className="underline-offset-4 hover:underline"
                >
                  {mode === "login"
                    ? "Нет значка? — Зарегистрироваться"
                    : "Уже в розыске? — Войти"}
                </button>
                <span className="stamp text-[10px]">approved</span>
              </div>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* =========================================================================
   Cart drawer
   ========================================================================= */

type CartItem = { id: string; title: string; price: number; qty: number };

function CartDrawer({
  open,
  onClose,
  items,
  onRemove,
  onCheckout,
}: {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemove: (id: string) => void;
  onCheckout: () => void;
}) {
  useBodyLock(open);
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[85]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-leather-900/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 240, damping: 30 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col"
          >
            <div className="relative h-full overflow-hidden leather">
              <div className="noise" />
              <div className="relative flex items-center justify-between border-b border-sand-700/50 px-6 py-5">
                <div className="flex items-center gap-2 font-slab text-lg tracking-[0.2em] text-sand-100">
                  <ShoppingBag className="h-5 w-5 text-gold" /> Седельная сумка
                </div>
                <button
                  aria-label="Закрыть"
                  onClick={onClose}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 text-sand-200 hover:text-gold"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative flex-1 overflow-auto px-6 py-5">
                {items.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-sand-700/50 bg-leather-800/40">
                      <ShoppingBag className="h-8 w-8 text-sand-500" />
                    </div>
                    <p className="font-slab text-xl text-sand-200">
                      Пусто, как в кобуре новичка
                    </p>
                    <p className="mt-2 text-sm text-sand-400">
                      Загляни в Лавку — там уже греется промт для сайта.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-3">
                    {items.map((it) => (
                      <motion.li
                        key={it.id}
                        layout
                        initial={{ opacity: 0, x: 30 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 30 }}
                        className="flex items-center gap-4 rounded-xl border border-sand-700/50 bg-leather-800/50 p-3"
                      >
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-rust-500 to-leather-700 text-gold">
                          <Sparkles className="h-5 w-5" />
                        </span>
                        <div className="flex-1">
                          <p className="font-slab text-sm uppercase tracking-wider text-sand-100">
                            {it.title}
                          </p>
                          <p className="font-mono text-xs text-sand-400">
                            × {it.qty} · {it.price} ₽
                          </p>
                        </div>
                        <button
                          onClick={() => onRemove(it.id)}
                          aria-label="Убрать"
                          className="flex h-8 w-8 items-center justify-center rounded-full text-sand-400 hover:bg-leather-700 hover:text-rust-300"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="relative border-t border-sand-700/50 px-6 py-5">
                <div className="mb-4 flex items-baseline justify-between">
                  <span className="font-slab text-xs uppercase tracking-[0.22em] text-sand-300">
                    Итого к оплате
                  </span>
                  <span className="font-slab text-3xl text-gold">{total} ₽</span>
                </div>
                <button
                  onClick={onCheckout}
                  disabled={items.length === 0}
                  className="btn-hot flex w-full items-center justify-center gap-2 rounded-full py-3 font-slab text-sm uppercase tracking-[0.28em] text-leather-900 shadow-ember disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CircleDollarSign className="h-4 w-4" /> Расплатиться золотом
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* =========================================================================
   Hero section
   ========================================================================= */

function DustLayer({ density = 12, duration = 18 }: { density?: number; duration?: number }) {
  const particles = useMemo(() => Array.from({ length: density }), [density]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((_, i) => {
        const top = Math.random() * 80 + 10;
        const size = Math.random() * 110 + 60;
        const delay = Math.random() * duration;
        const speed = duration + Math.random() * 6;
        const opacity = Math.random() * 0.25 + 0.1;
        return (
          <span
            key={i}
            className="absolute block rounded-full"
            style={{
              top: `${top}%`,
              width: size,
              height: size / 3,
              background:
                "radial-gradient(ellipse at center, rgba(232,180,76,.55), rgba(185,83,42,.25) 55%, transparent 80%)",
              filter: "blur(18px)",
              opacity,
              animation: `dust ${speed}s linear ${delay}s infinite`,
              willChange: "transform,opacity",
            }}
          />
        );
      })}
    </div>
  );
}

function Hero({
  setRoute,
  scrollY,
  atmosphere,
}: {
  setRoute: (r: Route) => void;
  scrollY: MotionValue<number>;
  atmosphere: AtmosphereState;
}) {
  const { x: mx, y: my } = useMouseParallax(24);
  const { x: mtnX, y: mtnY } = useMouseParallax(8);
  const { x: fgX } = useMouseParallax(14);
  const yBackdrop = useTransform(scrollY, [0, 800], [0, 220]);
  const yMid = useTransform(scrollY, [0, 800], [0, 120]);
  const yFore = useTransform(scrollY, [0, 800], [0, 60]);
  const opacity = useTransform(scrollY, [0, 500], [1, 0.4]);

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[100svh] items-center overflow-hidden"
    >
      {/* video background */}
      <motion.div style={{ y: yBackdrop }} className="absolute inset-0 -z-20">
        <div className="kenburns h-full w-full">
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster={HERO_POSTER}
            className="h-[120%] w-full object-cover"
          >
            <source src={HERO_VIDEO} type="video/mp4" />
            <source src={HERO_VIDEO_FALLBACK} type="video/mp4" />
          </video>
        </div>
      </motion.div>

      {/* warm overlays */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_60%_30%,rgba(232,180,76,0.25),transparent_55%),linear-gradient(180deg,rgba(15,8,3,0.55)_0%,rgba(15,8,3,0.75)_40%,rgba(15,8,3,0.95)_100%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 mix-blend-multiply bg-[linear-gradient(180deg,rgba(112,53,15,0.35),rgba(15,8,3,0.75))]" />
      <div className="noise" />

      {/* silhouette mountains parallax + cinematic mouse drift */}
      <motion.svg
        style={{ y: yMid, x: mtnX, translateY: mtnY }}
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[55%] w-full"
      >
        <defs>
          <linearGradient id="mt1" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#2a1709" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0f0803" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0,280 L120,210 L220,260 L340,180 L460,250 L580,200 L700,240 L820,160 L960,230 L1080,190 L1200,240 L1320,200 L1440,260 L1440,400 L0,400 Z"
          fill="url(#mt1)"
        />
      </motion.svg>
      <motion.svg
        style={{ y: yFore, x: fgX }}
        viewBox="0 0 1440 400"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[38%] w-full"
      >
        <path
          d="M0,340 L80,310 L200,330 L320,290 L460,320 L620,280 L780,310 L920,270 L1080,320 L1200,290 L1320,320 L1440,300 L1440,400 L0,400 Z"
          fill="#0a0502"
        />
      </motion.svg>

      <DustLayer density={10} />

      {/* rain overlay above mountains, below content */}
      <RainOverlay active={atmosphere.isRaining} />

      {/* content */}
      <motion.div
        style={{ opacity }}
        className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start px-5 pt-32 sm:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="mb-8 inline-flex items-center gap-3 rounded-full border border-sand-700/60 bg-leather-900/60 px-4 py-1.5 backdrop-blur"
        >
          <Flame className="h-3.5 w-3.5 text-ember" />
          <span className="font-mono text-[11px] uppercase tracking-[0.32em] text-sand-200">
            дикий промт-инжиниринг · серия 01
          </span>
        </motion.div>

        <motion.h1
          style={{ x: mx, y: my }}
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 1.1, ease: [0.2, 0.8, 0.2, 1] }}
          className="font-slab text-[clamp(3rem,9vw,8rem)] leading-[0.95] tracking-tight text-sand-50"
        >
          <span className="block">
            Приручи <span className="text-gold drop-shadow-[0_0_30px_rgba(232,180,76,0.35)]">ИИ</span>,
          </span>
          <span className="block text-sand-100/90">стрелок.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.9 }}
          className="mt-8 max-w-xl font-body text-lg leading-relaxed text-sand-200/80 sm:text-xl"
        >
          Школа нейросетей и лавка боевых промтов на границе прерии и кода.
          Без мусорных туториалов. Только чистая, пыльная практика — от костра до
          продакшена.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.05, duration: 0.8 }}
          className="mt-10 flex flex-col gap-3 sm:flex-row"
        >
          <button
            onClick={() => setRoute("school")}
            className="btn-hot group flex items-center justify-center gap-3 rounded-full px-8 py-4 font-slab text-sm uppercase tracking-[0.28em] text-leather-900 shadow-ember"
          >
            <Target className="h-4 w-4" />
            Вступить в банду
            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => setRoute("shop")}
            className="btn-ghost flex items-center justify-center gap-3 rounded-full border border-sand-300/80 px-8 py-4 font-slab text-sm uppercase tracking-[0.28em] text-sand-100"
          >
            <ShoppingBag className="h-4 w-4" /> В лавку за промтами
          </button>
        </motion.div>

        {/* stats */}
        <motion.ul
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.25, duration: 0.9 }}
          className="mt-14 grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4"
        >
          {[
            { v: "14 320", l: "стрелков в банде" },
            { v: "72", l: "курса в салуне" },
            { v: "1 893", l: "боевых промта" },
            { v: "∞", l: "закатов в прерии" },
          ].map((s) => (
            <li
              key={s.l}
              className="rounded-xl border border-sand-700/40 bg-leather-900/40 p-4 backdrop-blur"
            >
              <div className="font-slab text-2xl text-gold">{s.v}</div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-sand-300">
                {s.l}
              </div>
            </li>
          ))}
        </motion.ul>
      </motion.div>

      {/* scroll hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-sand-400"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.35em]">
            скролл
          </span>
          <motion.span
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="h-8 w-px bg-sand-400/60"
          />
        </div>
      </motion.div>
    </section>
  );
}

/* =========================================================================
   Feature strip
   ========================================================================= */

const FEATURES = [
  {
    icon: Zap,
    title: "Молниеносный результат",
    text: "От первой искры промта до готового кейса — за один закат.",
  },
  {
    icon: ShieldCheck,
    title: "Железный устав",
    text: "Без пустой воды. Каждый модуль проверен в полевых условиях.",
  },
  {
    icon: Target,
    title: "Снайперская точность",
    text: "Учим формулировать промты так, чтобы ИИ попадал в монету.",
  },
  {
    icon: Flame,
    title: "Пламенное комьюнити",
    text: "Банда стрелков 24/7: бэкканал, менторы, совместные рейды.",
  },
];

function FeatureStrip() {
  return (
    <section className="relative py-24">
      <div className="noise" />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          kicker="правила прерии"
          title="Почему стрелки выбирают нас"
          subtitle="Четыре причины закинуть шляпу через порог салуна и остаться до рассвета."
        />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08}>
              <article className="group relative h-full overflow-hidden rounded-2xl border border-sand-700/40 leather p-6 transition-transform duration-500 hover:-translate-y-1 hover:border-gold/60">
                <div className="noise-hard opacity-30" />
                <div className="relative">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rust-500 via-sand-400 to-gold text-leather-900 shadow-ember transition-transform duration-500 group-hover:rotate-6">
                    <f.icon className="h-6 w-6" strokeWidth={2.4} />
                  </div>
                  <h3 className="font-slab text-xl text-sand-50">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-sand-300/90">
                    {f.text}
                  </p>
                </div>
                <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gold/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   School section — Wanted posters with 3D tilt
   ========================================================================= */

const COURSES = [
  {
    bounty: "12 000",
    title: "Разыскивается: GPT-стрелок",
    tag: "Начальный",
    lessons: 18,
    hours: 9,
    desc: "Основы промт-инжиниринга, шаблоны, системные инструкции и приёмы, которыми не поделится ни один бармен.",
    crimes: ["Системные промты", "Chain-of-Thought", "Функции и JSON"],
  },
  {
    bounty: "18 500",
    title: "Банда Stable Diffusion",
    tag: "Средний",
    lessons: 26,
    hours: 14,
    desc: "Дикие LoRA, ControlNet и инпейнтинг. Получаем кадры, за которые в приличных городах вешают.",
    crimes: ["LoRA", "ControlNet", "Инпейнтинг"],
  },
  {
    bounty: "27 400",
    title: "Шериф автоматизации",
    tag: "Продвинутый",
    lessons: 22,
    hours: 12,
    desc: "Собираем агентов, хуки, RAG-поезда. ИИ работает, пока вы потягиваете виски на веранде.",
    crimes: ["RAG", "Агенты", "Интеграции"],
  },
  {
    bounty: "33 900",
    title: "Ковбой мультимодальности",
    tag: "Про",
    lessons: 30,
    hours: 16,
    desc: "Голос, видео, 3D, дубляж и дипфейки в законе. Снимаем короткометражку в одиночку.",
    crimes: ["Voice", "Video", "3D"],
  },
  {
    bounty: "21 800",
    title: "Легенда прерий: LLM-тюнинг",
    tag: "Средний",
    lessons: 24,
    hours: 13,
    desc: "SFT, DPO, RLAIF — делаем так, чтобы модель отвечала вашим голосом и вашими принципами.",
    crimes: ["SFT", "DPO", "Оценка"],
  },
  {
    bounty: "15 700",
    title: "Охотник за промтами",
    tag: "Начальный",
    lessons: 14,
    hours: 7,
    desc: "Учимся красть лучшие приёмы у индустрии, адаптировать и делать их своими.",
    crimes: ["Рисерч", "A/B", "Каталог"],
  },
];

function TiltPoster({
  children,
  className = "",
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 180, damping: 18 });
  const sry = useSpring(ry, { stiffness: 180, damping: 18 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = e.clientX - r.left;
    const cy = e.clientY - r.top;
    const px = (cx / r.width - 0.5) * 2;
    const py = (cy / r.height - 0.5) * 2;
    ry.set(px * 8);
    rx.set(-py * 8);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        rotateX: srx,
        rotateY: sry,
        transformStyle: "preserve-3d",
        ...style,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SchoolSection({ courses = COURSES }: { courses?: typeof COURSES }) {
  return (
    <section id="school" className="relative py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          kicker="школа · обучение нейросетям"
          title="Разыскиваются по всей прерии"
          subtitle="За каждую голову обещано золото и навык. Выбирай ордер и выходи на тропу."
        />

        <div className="tilt-host mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c, i) => (
            <Reveal key={c.title} delay={i * 0.06}>
              <TiltPoster className="group relative h-full">
                <article
                  className="relative h-full overflow-hidden rounded-[18px] shadow-poster"
                  style={{
                    background:
                      "linear-gradient(145deg,#e9d3a4 0%, #c6a06a 60%, #8a5a2b 100%)",
                    color: "#1a0d04",
                  }}
                >
                  <div className="noise-hard" />
                  {/* nails */}
                  {[
                    "left-3 top-3",
                    "right-3 top-3",
                    "left-3 bottom-3",
                    "right-3 bottom-3",
                  ].map((p) => (
                    <span
                      key={p}
                      className={`absolute ${p} h-2.5 w-2.5 rounded-full bg-leather-800 shadow-[inset_0_1px_0_rgba(255,255,255,.25)]`}
                    />
                  ))}
                  <div className="relative px-7 pb-8 pt-9">
                    <div className="flex items-baseline justify-between">
                      <span className="font-wanted text-4xl uppercase tracking-widest text-leather-800">
                        Wanted
                      </span>
                      <span className="rounded-md border-2 border-leather-800/70 px-2 py-0.5 font-slab text-[10px] uppercase tracking-[0.24em] text-leather-800">
                        {c.tag}
                      </span>
                    </div>

                    <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.35em] text-leather-600">
                      — dead or alive —
                    </div>

                    <div className="relative mt-5 overflow-hidden rounded-md border-2 border-leather-800/40">
                      <div
                        className="aspect-[4/3] w-full bg-[radial-gradient(circle_at_50%_40%,rgba(0,0,0,0.35),rgba(0,0,0,0.7)_70%)]"
                        style={{
                          backgroundImage:
                            "radial-gradient(circle at 50% 40%, rgba(0,0,0,.25), rgba(0,0,0,.75) 75%), linear-gradient(135deg,#3a210f,#0f0803)",
                        }}
                      >
                        <div className="flex h-full items-center justify-center">
                          <Skull className="h-24 w-24 text-sand-200/80" strokeWidth={1.2} />
                        </div>
                      </div>
                    </div>

                    <h3 className="mt-5 font-slab text-2xl leading-tight text-leather-800">
                      {c.title}
                    </h3>
                    <p className="mt-2 font-body text-sm leading-relaxed text-leather-700">
                      {c.desc}
                    </p>

                    <ul className="mt-4 flex flex-wrap gap-2">
                      {c.crimes.map((k) => (
                        <li
                          key={k}
                          className="rounded-full border border-leather-800/40 bg-[rgba(255,240,200,0.3)] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-leather-700"
                        >
                          {k}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex items-end justify-between">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-leather-600">
                          награда
                        </div>
                        <div className="font-slab text-3xl text-leather-800">
                          ${c.bounty}
                        </div>
                      </div>
                      <button className="btn-hot flex items-center gap-2 rounded-full px-4 py-2 font-slab text-[11px] uppercase tracking-[0.24em] text-leather-900 shadow-ember">
                        <Target className="h-3.5 w-3.5" /> Взять след
                      </button>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t-2 border-dashed border-leather-800/30 pt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-leather-700">
                      <span>{c.lessons} уроков</span>
                      <span>{c.hours} ч практики</span>
                      <span className="stamp text-[9px]">sheriff</span>
                    </div>
                  </div>
                </article>

                <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[24px] bg-ember/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
              </TiltPoster>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   Shop section
   ========================================================================= */

type Product = {
  id: string;
  title: string;
  desc: string;
  price: number;
  badge?: string;
  icon: typeof Sparkles;
  accent: string;
  hit?: boolean;
};

const PRODUCTS: Product[] = [
  {
    id: "prompt-site",
    title: "ПРОМТ ДЛЯ САЙТА",
    desc: "Универсальный промт-ствол для генерации полноценного сайта под ключ. Закажи один раз — стреляет во все ниши: лендинги, сервисы, магазины. Совместим с GPT, Claude, Gemini. Входит: системные инструкции, шаблон ТЗ, чек-лист и 12 готовых патронов-примеров.",
    price: 500,
    badge: "Особо опасен · Хит продаж",
    icon: Flame,
    accent: "from-rust-500 via-ember to-gold",
    hit: true,
  },
  {
    id: "prompt-copy",
    title: "Револьвер копирайтера",
    desc: "Промт-пак для текстов: офферы, заголовки, e-mail. Выбивает конверсию даже у самых упрямых шерифов.",
    price: 350,
    badge: "Новинка",
    icon: Quote,
    accent: "from-sand-400 to-rust-500",
  },
  {
    id: "prompt-midjourney",
    title: "Седло Midjourney",
    desc: "60 стилей, 30 жанров. От ретрофутуризма до пыльного реализма RDR. Правь модификаторы как поводья.",
    price: 450,
    icon: Sparkles,
    accent: "from-gold to-rust-500",
  },
  {
    id: "bundle-agent",
    title: "Набор охотника за головами",
    desc: "Сборка для агентов: системный промт, инструменты, тест-кейсы и метрики. Ставь ИИ на след — он не слезет.",
    price: 900,
    badge: "Банда рекомендует",
    icon: Target,
    accent: "from-rust-700 to-leather-500",
  },
  {
    id: "bundle-video",
    title: "Пистолеты видео-генерации",
    desc: "Промты под Runway, Sora и Kling. Клипы, трейлеры, разговорные ролики. Снимаем кино, пока остальные чистят сапоги.",
    price: 750,
    icon: Zap,
    accent: "from-rust-400 to-sand-400",
  },
  {
    id: "bundle-rag",
    title: "Паровоз RAG",
    desc: "Готовый блок retrieval-augmented generation под ваши документы. Разворачиваем банк знаний за час.",
    price: 1200,
    badge: "Для шерифов",
    icon: BookOpen,
    accent: "from-sand-500 to-leather-400",
  },
];

function ShopSection({
  onBuy,
  onAddToCart,
  featured,
  products = PRODUCTS,
}: {
  onBuy: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  featured?: Product;
  products?: Product[];
}) {
  const f = featured || products.find((p) => p.hit) || products[0];
  const rest = products.filter((p) => p.id !== f.id);

  return (
    <section id="shop" className="relative py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          kicker="лавка · магазин"
          title="Оружейная для стрелков ИИ"
          subtitle="Промты, сборки и пресеты, проверенные в перестрелках. Шериф ставит клеймо — работает."
        />

        {/* featured */}
        <Reveal>
          <article
            className="relative mt-14 overflow-hidden rounded-3xl border border-sand-700/50 leather burn-edge"
            style={{ boxShadow: "0 30px 80px -20px rgba(0,0,0,0.8)" }}
          >
            <div className="noise-hard opacity-40" />
            <div className="grid gap-0 md:grid-cols-[1.1fr_1fr]">
              <div className="relative p-8 sm:p-10 md:p-12">
                <div className="mb-5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rust-500 via-ember to-gold px-3 py-1 font-slab text-[10px] uppercase tracking-[0.3em] text-leather-900 shadow-ember">
                    <Skull className="h-3 w-3" /> {f.badge}
                  </span>
                  <span className="rounded-full border border-sand-700/60 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.3em] text-sand-200">
                    цифровой товар
                  </span>
                </div>
                <h3 className="font-slab text-4xl leading-tight text-sand-50 sm:text-5xl">
                  {f.title}
                </h3>
                <p className="mt-4 max-w-xl font-body text-base leading-relaxed text-sand-200/90 sm:text-lg">
                  {f.desc}
                </p>

                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {[
                    "Системные инструкции для ИИ",
                    "Шаблон ТЗ на сайт",
                    "12 готовых кейсов-патронов",
                    "Чек-лист запуска",
                  ].map((x) => (
                    <li
                      key={x}
                      className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-sand-300"
                    >
                      <span className="h-1 w-1 rounded-full bg-gold" />
                      {x}
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap items-end gap-6">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-sand-300">
                      цена головы
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="font-slab text-6xl text-gold">
                        {f.price}
                      </span>
                      <span className="font-slab text-xl text-sand-200">₽</span>
                      <span className="ml-2 font-mono text-[11px] text-sand-500 line-through">
                        990 ₽
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-wrap gap-3">
                    <button
                      onClick={() => onBuy(f)}
                      className="btn-hot flex items-center gap-2 rounded-full px-7 py-3.5 font-slab text-sm uppercase tracking-[0.28em] text-leather-900 shadow-ember"
                    >
                      <CircleDollarSign className="h-4 w-4" /> Купить — 500 ₽
                    </button>
                    <button
                      onClick={() => onAddToCart(f)}
                      className="btn-ghost flex items-center gap-2 rounded-full border border-sand-300/70 px-5 py-3.5 font-slab text-sm uppercase tracking-[0.28em] text-sand-100"
                    >
                      <ShoppingBag className="h-4 w-4" /> В седельную сумку
                    </button>
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.28em] text-sand-400">
                  <span className="flex items-center gap-1.5">
                    <Star className="h-3 w-3 fill-gold text-gold" /> 4.9 · 1 284 отзыва
                  </span>
                  <span>·</span>
                  <span>доставка молнией на email</span>
                </div>
              </div>

              {/* visual side */}
              <div className="relative min-h-[320px] overflow-hidden bg-[radial-gradient(circle_at_50%_40%,rgba(232,180,76,0.35),transparent_55%)]">
                <div className="noise" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: [0, 2, -2, 0] }}
                    transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
                    className="relative"
                  >
                    <div
                      className={`h-56 w-56 rounded-full bg-gradient-to-br ${f.accent} blur-2xl opacity-70`}
                    />
                  </motion.div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-2 border-gold/60 bg-leather-900/60 shadow-ember backdrop-blur">
                    <Flame className="h-16 w-16 text-gold drop-shadow-[0_0_20px_rgba(232,180,76,0.6)]" />
                    <div className="absolute -inset-3 animate-ping rounded-full border border-gold/30" />
                  </div>
                </div>
                <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.3em] text-sand-300">
                  <span>№ 007 / 500</span>
                  <span className="stamp text-[10px]">hit</span>
                </div>
              </div>
            </div>
          </article>
        </Reveal>

        {/* rest grid */}
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.05}>
              <article className="group relative h-full overflow-hidden rounded-2xl border border-sand-700/50 leather transition-transform duration-500 hover:-translate-y-1 hover:border-gold/60">
                <div className="noise-hard opacity-30" />
                <div className="relative flex h-full flex-col">
                  <div
                    className={`relative flex h-40 items-center justify-center bg-gradient-to-br ${p.accent}`}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.25),transparent_55%)]" />
                    <p.icon className="relative h-14 w-14 text-leather-900/80 drop-shadow-lg transition-transform duration-500 group-hover:scale-110" />
                    {p.badge ? (
                      <span className="absolute left-4 top-4 rounded-full bg-leather-900/80 px-3 py-1 font-slab text-[10px] uppercase tracking-[0.24em] text-gold backdrop-blur">
                        {p.badge}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="font-slab text-xl text-sand-50">{p.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-sand-300/90">
                      {p.desc}
                    </p>
                    <div className="mt-6 flex items-center justify-between">
                      <div className="flex items-baseline gap-1">
                        <span className="font-slab text-3xl text-gold">
                          {p.price}
                        </span>
                        <span className="font-slab text-sm text-sand-300">₽</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onAddToCart(p)}
                          aria-label="В корзину"
                          className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 text-sand-200 transition-colors hover:border-gold hover:text-gold"
                        >
                          <ShoppingBag className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => onBuy(p)}
                          className="btn-hot flex items-center gap-2 rounded-full px-4 py-2 font-slab text-[11px] uppercase tracking-[0.22em] text-leather-900"
                        >
                          <CircleDollarSign className="h-3.5 w-3.5" /> Купить
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================================
   Testimonials + About
   ========================================================================= */

const TESTIMONIALS = [
  {
    name: "Док Харрис",
    role: "Продюсер нейропродакшена",
    text: "После «Промта для сайта» я закрыл пять проектов за неделю. Клиенты думают, у меня банда дизайнеров — а там один ноутбук и костёр.",
  },
  {
    name: "Мэй Колби",
    role: "AI-арт директор",
    text: "Это не курсы — это полевой устав. Жёстко, по делу, без воды. Красота как у RDR2, а знания как у военной академии.",
  },
  {
    name: "Рэй Фостер",
    role: "Соло-фаундер",
    text: "Седельная сумка с промтами окупилась за три дня. Лавка — огонь. Школа — пожар. Беру всё.",
  },
];

function Testimonials() {
  return (
    <section className="relative py-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sand-500/40 to-transparent"
      />
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          kicker="слова прерии"
          title="Истории у костра"
          subtitle="Они пришли новичками. Ушли — с револьвером ИИ в кобуре."
        />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.08}>
              <figure className="relative h-full overflow-hidden rounded-2xl border border-sand-700/40 leather p-7">
                <div className="noise-hard opacity-25" />
                <Quote className="absolute right-5 top-5 h-8 w-8 text-gold/30" />
                <blockquote className="relative font-body text-[15px] leading-relaxed text-sand-100/90">
                  «{t.text}»
                </blockquote>
                <figcaption className="relative mt-6 flex items-center gap-3 border-t border-sand-800/60 pt-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-sand-300 to-rust-500 font-slab text-base text-leather-900">
                    {t.name.slice(0, 1)}
                  </span>
                  <div>
                    <div className="font-slab text-sm text-sand-50">{t.name}</div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-sand-400">
                      {t.role}
                    </div>
                  </div>
                  <div className="ml-auto flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star
                        key={j}
                        className="h-3.5 w-3.5 fill-gold text-gold"
                      />
                    ))}
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <section id="about" className="relative py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <Reveal>
            <span className="inline-flex items-center gap-3 text-sand-300">
              <span className="h-px w-10 bg-sand-300/60" />
              <span className="font-mono text-[11px] uppercase tracking-[0.32em]">
                история банды
              </span>
            </span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-4 font-slab text-5xl leading-tight text-sand-50">
              Собрались у костра. <br className="hidden sm:block" />
              <span className="text-gold">Подожгли индустрию.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-xl font-body text-lg leading-relaxed text-sand-200/85">
              Мы — бывшие рейнджеры продуктов, дизайна и инженерии. Проходили
              бизоньи стада ML-хайпа, выжили и решили рассказать, как делать
              нейросети полезным оружием, а не сувениром из пыльной лавки.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="mt-8 grid grid-cols-3 gap-4 max-w-lg">
              {[
                { v: "6 лет", l: "в AI-прерии" },
                { v: "14 000+", l: "выпускников" },
                { v: "98%", l: "доходят до кейса" },
              ].map((s) => (
                <div
                  key={s.l}
                  className="rounded-xl border border-sand-700/40 bg-leather-900/40 p-4"
                >
                  <div className="font-slab text-2xl text-gold">{s.v}</div>
                  <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-sand-300">
                    {s.l}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-3xl border border-sand-700/50 leather">
            <div className="noise-hard opacity-30" />
            <div className="relative aspect-[4/5] bg-[radial-gradient(circle_at_50%_30%,rgba(232,180,76,0.35),transparent_55%)]">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                  <div className="h-64 w-64 rounded-full bg-gradient-to-br from-rust-500 via-ember to-gold blur-2xl opacity-60 animate-flicker" />
                </div>
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Flame className="h-32 w-32 text-gold drop-shadow-[0_0_40px_rgba(232,180,76,0.6)] animate-flicker" />
              </div>
              <div className="absolute inset-x-8 bottom-8">
                <div className="rounded-xl border border-sand-700/40 bg-leather-900/70 p-4 backdrop-blur">
                  <div className="flex items-center justify-between">
                    <span className="font-slab text-lg text-sand-50">
                      Лагерь «Нейро-Салун»
                    </span>
                    <span className="stamp text-[10px]">est. 1874</span>
                  </div>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.24em] text-sand-300">
                    координаты: где-то между кодом и прерией
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* =========================================================================
   CTA strip + Footer
   ========================================================================= */

function CTAStrip({ onJoin }: { onJoin: () => void }) {
  return (
    <section className="relative py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-sand-700/50 leather p-10 sm:p-14">
            <div className="noise-hard opacity-30" />
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gradient-to-br from-ember/50 to-rust-700/40 blur-3xl" />
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xl">
                <div className="font-mono text-[11px] uppercase tracking-[0.35em] text-sand-300">
                  последний поезд уходит на рассвете
                </div>
                <h3 className="mt-3 font-slab text-4xl leading-tight text-sand-50 sm:text-5xl">
                  Запрыгивай в вагон банды.
                </h3>
                <p className="mt-3 font-body text-sand-200/80">
                  Первое занятие бесплатно. Шляпу выдаём на входе.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={onJoin}
                  className="btn-hot flex items-center gap-2 rounded-full px-7 py-3.5 font-slab text-sm uppercase tracking-[0.28em] text-leather-900 shadow-ember"
                >
                  <Send className="h-4 w-4" /> Подать заявку
                </button>
                <a
                  href="#shop"
                  className="btn-ghost flex items-center gap-2 rounded-full border border-sand-300/70 px-5 py-3.5 font-slab text-sm uppercase tracking-[0.28em] text-sand-100"
                >
                  <ShoppingBag className="h-4 w-4" /> В лавку
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer({
  setRoute,
  onOpenCampfire,
}: {
  setRoute: (r: Route) => void;
  onOpenCampfire: () => void;
}) {
  return (
    <footer className="relative mt-10 overflow-hidden border-t border-sand-800/60">
      <div className="absolute inset-0 wood opacity-80" />
      <div className="noise" />
      <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rust-500 via-sand-400 to-rust-700 text-leather-900 shadow-ember">
                <Flame className="h-5 w-5" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-slab text-[11px] uppercase tracking-[0.4em] text-sand-300">
                  est. 1874
                </span>
                <span className="font-slab text-xl text-sand-50">НЕЙРО-САЛУН</span>
              </span>
            </div>
            <p className="mt-5 max-w-sm font-body text-sm leading-relaxed text-sand-300/80">
              Школа нейросетей, лавка промтов и лагерь у костра. Учим ИИ
              стрелять метко — и платить по счетам.
            </p>
            <div className="mt-5 flex gap-2">
              {[
                { Icon: MessageCircle, href: "#" },
                { Icon: PlaySquare, href: "#" },
                { Icon: Camera, href: "#" },
                { Icon: Rss, href: "#" },
              ].map(({ Icon, href }, i) => (
                <a
                  key={i}
                  href={href}
                  aria-label="social"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-sand-700/60 text-sand-300 transition-colors hover:border-gold hover:text-gold"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <FooterCol
            title="Салун"
            links={[
              { label: "Главная", onClick: () => setRoute("home") },
              { label: "Школа", onClick: () => setRoute("school") },
              { label: "Лавка", onClick: () => setRoute("shop") },
              { label: "О нас", onClick: () => setRoute("about") },
            ]}
          />
          <FooterCol
            title="Арсенал"
            links={[
              { label: "Промт для сайта", onClick: () => setRoute("shop") },
              { label: "Промт-пак копирайтера", onClick: () => setRoute("shop") },
              { label: "Midjourney седло", onClick: () => setRoute("shop") },
              { label: "Сборки агентов", onClick: () => setRoute("shop") },
            ]}
          />
          <FooterCol
            title="Связь"
            links={[
              { label: "hello@neuro-saloon.ai", href: "mailto:hello@neuro-saloon.ai" },
              { label: "Телеграм банды", href: "#" },
              { label: "Discord шерифа", href: "#" },
              { label: "Партнерам", href: "#" },
            ]}
          />
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sand-800/60 pt-6 font-mono text-[11px] uppercase tracking-[0.22em] text-sand-400 sm:flex-row">
          <span>© {new Date().getFullYear()} Нейро-Салун · Все патроны пересчитаны</span>
          <button
            onClick={onOpenCampfire}
            className="group flex items-center gap-2 rounded-full border border-transparent px-2 py-1 transition-colors hover:border-ember/60 hover:text-ember"
            aria-label="Ночной Привал"
            title="…шепни костру: ↑ ↑ ↓ ↓ ← → ← → B A"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-ember shadow-[0_0_10px_2px_rgba(255,122,42,0.6)] group-hover:shadow-[0_0_16px_4px_rgba(255,122,42,0.85)]" />
            костёр в лагере горит
          </button>
          <span>сделано с виски и трансформерами</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; href?: string; onClick?: () => void }[];
}) {
  return (
    <div>
      <h4 className="font-slab text-sm uppercase tracking-[0.3em] text-gold">
        {title}
      </h4>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.label}>
            {l.href ? (
              <a
                href={l.href}
                className="font-body text-sm text-sand-300 transition-colors hover:text-gold"
              >
                {l.label}
              </a>
            ) : (
              <button
                onClick={l.onClick}
                className="font-body text-sm text-sand-300 transition-colors hover:text-gold"
              >
                {l.label}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =========================================================================
   Toast
   ========================================================================= */

function Toast({ message, visible }: { message: string; visible: boolean }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="fixed bottom-6 left-1/2 z-[120] -translate-x-1/2"
        >
          <div className="flex items-center gap-3 rounded-full border border-sand-700/60 leather px-5 py-3 shadow-ember">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-rust-500 to-gold text-leather-900">
              <Flame className="h-3.5 w-3.5" />
            </span>
            <span className="font-slab text-sm uppercase tracking-[0.22em] text-sand-100">
              {message}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* =========================================================================
   App
   ========================================================================= */

export default function App() {
  const [route, setRoute] = useState<Route>("home");
  const [searchOpen, setSearchOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const atmosphere = useAtmosphere();
  const { scrollY } = useScroll();

  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [courses, setCourses] = useState(COURSES);
  const [telegramOpen, setTelegramOpen] = useState(false);
  const [campfireOpen, setCampfireOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const [prodRows, courseRows] = await Promise.all([
        fetchProducts(),
        fetchCourses(),
      ]);
      if (!alive) return;
      if (prodRows.length) {
        const mapped: Product[] = prodRows.map((r) => ({
          id: r.slug || r.id,
          title: r.title,
          desc: r.description ?? "",
          price: r.price,
          badge: r.badge ?? undefined,
          icon: ICON_MAP[r.icon_name || "Sparkles"] || Sparkles,
          accent: r.accent ?? "from-rust-500 via-ember to-gold",
          hit: r.featured,
        }));
        setProducts(mapped);
      }
      if (courseRows.length) {
        setCourses(
          courseRows.map((r) => ({
            bounty: r.bounty,
            title: r.title,
            tag: r.tag,
            lessons: r.lessons,
            hours: r.hours,
            desc: r.description ?? "",
            crimes: r.crimes ?? [],
          })),
        );
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // scroll route when changed via nav (on same page jump to anchor)
  useEffect(() => {
    if (route === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      const el = document.getElementById(route);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [route]);

  // keyboard shortcut for search + konami code → secret campfire
  useEffect(() => {
    const KONAMI = [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "b",
      "a",
    ];
    let buf: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        return;
      }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      buf = [...buf, k].slice(-KONAMI.length);
      if (KONAMI.every((v, i) => buf[i] === v)) {
        buf = [];
        setCampfireOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const addToCart = useCallback(
    (p: Product) => {
      setCart((prev) => {
        const ex = prev.find((i) => i.id === p.id);
        if (ex) return prev.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i));
        return [...prev, { id: p.id, title: p.title, price: p.price, qty: 1 }];
      });
      showToast(`${p.title} — в седельной сумке`);
    },
    [showToast],
  );

  const buyNow = useCallback(
    (p: Product) => {
      addToCart(p);
      setCartOpen(true);
    },
    [addToCart],
  );

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const checkout = useCallback(() => {
    setCart([]);
    setCartOpen(false);
    showToast("Сделка закрыта. Ждём на письме.");
  }, [showToast]);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Header
        route={route}
        setRoute={setRoute}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        cartCount={cartCount}
        user={user}
        onLogout={() => {
          setUser(null);
          showToast("Удачи на тропе, стрелок");
        }}
        atmosphere={atmosphere}
      />

      <main>
        <Hero setRoute={setRoute} scrollY={scrollY} atmosphere={atmosphere} />
        <FeatureStrip />
        <SchoolSection courses={courses} />
        <Testimonials />
        <ShopSection onBuy={buyNow} onAddToCart={addToCart} products={products} />
        <EasternExpress />
        <AboutSection />
        <CTAStrip onJoin={() => setTelegramOpen(true)} />
      </main>

      <Footer setRoute={setRoute} onOpenCampfire={() => setCampfireOpen(true)} />

      <Tracker
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
        courses={courses}
        onNavigate={(target) => setRoute(target)}
      />
      <SecretCampfire
        open={campfireOpen}
        onClose={() => setCampfireOpen(false)}
      />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={(u) => {
          setUser(u);
          showToast(`Добро пожаловать, ${u}`);
        }}
      />
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onRemove={removeFromCart}
        onCheckout={checkout}
      />
      <TelegramFormModal
        open={telegramOpen}
        onClose={() => setTelegramOpen(false)}
        source="cta"
        onResult={(ok, msg) =>
          showToast(ok ? "Почтовый голубь отправлен" : msg)
        }
      />

      <Bartender />

      <Toast message={toast ?? ""} visible={!!toast} />
    </div>
  );
}
