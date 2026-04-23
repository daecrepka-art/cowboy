import { useEffect, useRef } from "react";

/* =========================================================================
   CampfireCanvas — subtle, physically-driven spark & rain layer.
   The main flame body now lives in <GooeyFire />. This canvas adds:
   - rising embers with Perlin-ish noise drift (organic, not fountain-like)
   - rare high-arc sparks after a "throw log" burst
   - optional rain
   - responds to `wind` (mouse-velocity smoothed) with lateral bias
   Single requestAnimationFrame loop, pooled objects, 60 FPS target.
   ========================================================================= */

export type FlamePalette = "ember" | "cobalt" | "ghost";

export const FLAMES: Record<FlamePalette, { hex: string; rgb: [number, number, number] }> =
  {
    ember: { hex: "#ff7a2a", rgb: [255, 122, 42] },
    cobalt: { hex: "#4aa8ff", rgb: [74, 168, 255] },
    ghost: { hex: "#6bffb0", rgb: [107, 255, 176] },
  };

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  heat: number;
  phase: number;
};

type Drop = {
  x: number;
  y: number;
  vy: number;
  len: number;
  alpha: number;
};

type Props = {
  intensity: number;     // 1..5
  flame: FlamePalette;
  raining: boolean;
  wind: number;          // -1..1, lateral bias
};

const MAX_SPARKS = 160;
const MAX_DROPS = 180;

// Simple 1-D value-noise helper (cheap, no allocations)
function noise1(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const s = (n: number) => {
    const v = Math.sin(n * 127.1) * 43758.5453;
    return v - Math.floor(v);
  };
  const a = s(i);
  const b = s(i + 1);
  const t = f * f * (3 - 2 * f);
  return a * (1 - t) + b * t;
}

export function CampfireCanvas({ intensity, flame, raining, wind }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const raf = useRef<number | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const dropsRef = useRef<Drop[]>([]);
  const intensityRef = useRef(intensity);
  const flameRef = useRef(flame);
  const rainingRef = useRef(raining);
  const windRef = useRef(wind);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });

  useEffect(() => { intensityRef.current = intensity; }, [intensity]);
  useEffect(() => { flameRef.current = flame; }, [flame]);
  useEffect(() => { rainingRef.current = raining; }, [raining]);
  useEffect(() => { windRef.current = wind; }, [wind]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      sizeRef.current = { w, h, dpr };
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    let sparkAccum = 0;
    let dropAccum = 0;
    let tNoise = 0;

    function spawnSpark() {
      const { w, h } = sizeRef.current;
      const cx = w * 0.5;
      const cy = h * 0.72;
      const radius = 22;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      const sx = cx + Math.cos(angle) * r;
      const sy = cy - 6 + Math.sin(angle) * r * 0.4;
      const boost = intensityRef.current;
      const s: Spark = {
        x: sx,
        y: sy,
        vx: (Math.random() - 0.5) * 14,
        vy: -(55 + Math.random() * 70 + boost * 16),
        life: 1,
        maxLife: 1.4 + Math.random() * 2.2 + boost * 0.12,
        size: 0.8 + Math.random() * 1.4,
        heat: 0.6 + Math.random() * 0.4,
        phase: Math.random() * 10,
      };
      const arr = sparksRef.current;
      if (arr.length < MAX_SPARKS) arr.push(s);
      else arr[Math.floor(Math.random() * arr.length)] = s;
    }

    function spawnDrop() {
      const { w } = sizeRef.current;
      const d: Drop = {
        x: Math.random() * w,
        y: -20,
        vy: 520 + Math.random() * 280,
        len: 10 + Math.random() * 14,
        alpha: 0.3 + Math.random() * 0.35,
      };
      const arr = dropsRef.current;
      if (arr.length < MAX_DROPS) arr.push(d);
      else arr[Math.floor(Math.random() * arr.length)] = d;
    }

    function step(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tNoise += dt;
      const { w, h } = sizeRef.current;
      const intensityNow = intensityRef.current;
      const flameNow = FLAMES[flameRef.current];
      const windNow = windRef.current;

      // spawn: gentler rate than before — gooey fire carries the visual
      const spawnPerSec = 30 + intensityNow * 22;
      sparkAccum += dt * spawnPerSec;
      while (sparkAccum >= 1) {
        sparkAccum -= 1;
        spawnSpark();
      }

      if (rainingRef.current) {
        dropAccum += dt * 220;
        while (dropAccum >= 1) {
          dropAccum -= 1;
          spawnDrop();
        }
      } else {
        dropAccum = 0;
      }

      ctx!.clearRect(0, 0, w, h);

      // warm ground glow
      const cx = w * 0.5;
      const cy = h * 0.72;
      const gRadius = 300 + intensityNow * 48;
      const glow = ctx!.createRadialGradient(cx, cy, 0, cx, cy, gRadius);
      const [r, g, b] = flameNow.rgb;
      glow.addColorStop(0, `rgba(${r},${g},${b},${0.22 + intensityNow * 0.04})`);
      glow.addColorStop(0.55, `rgba(${r},${g},${b},0.05)`);
      glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx!.fillStyle = glow;
      ctx!.fillRect(0, 0, w, h);

      // sparks
      ctx!.globalCompositeOperation = "lighter";
      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        // organic drift: sinusoidal + value-noise
        const drift = (noise1(s.phase + tNoise * 0.8) - 0.5) * 60 * dt;
        s.vx += drift + windNow * 60 * dt;
        s.vy += -38 * dt;         // hot rise
        s.vx *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt / s.maxLife;
        if (s.life <= 0 || s.y < -40) {
          sparks.splice(i, 1);
          continue;
        }
        const t = Math.max(0, s.life);
        const mix = t * s.heat;
        const cr = Math.round(r + (255 - r) * mix);
        const cg = Math.round(g + (230 - g) * mix);
        const cb = Math.round(b + (190 - b) * mix);
        const a = Math.max(0, s.life * 0.85);
        ctx!.fillStyle = `rgba(${cr},${cg},${cb},${a})`;
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.size * (0.55 + s.life * 0.8), 0, Math.PI * 2);
        ctx!.fill();
      }

      // rain
      ctx!.globalCompositeOperation = "source-over";
      if (rainingRef.current && dropsRef.current.length) {
        const drops = dropsRef.current;
        ctx!.strokeStyle = "rgba(200,220,240,0.55)";
        ctx!.lineWidth = 1;
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i];
          d.y += d.vy * dt;
          if (d.y > h + 30) {
            drops.splice(i, 1);
            continue;
          }
          ctx!.globalAlpha = d.alpha;
          ctx!.beginPath();
          ctx!.moveTo(d.x, d.y);
          ctx!.lineTo(d.x - 1, d.y + d.len);
          ctx!.stroke();
        }
        ctx!.globalAlpha = 1;
      }

      raf.current = requestAnimationFrame(step);
    }

    raf.current = requestAnimationFrame(step);

    return () => {
      window.removeEventListener("resize", resize);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
