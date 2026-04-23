import { useEffect, useRef } from "react";

/* =========================================================================
   StarField — starry sky + mouse-driven constellations.
   - Hundreds of twinkling points, generated once, reused across frames
   - When the cursor is over the sky, stars within `radius` draw lines
     between each other AND a faint line from the cursor to each star
   - Lines tint with the current flame colour (`--flame-color` CSS var)
   - Single requestAnimationFrame loop, no per-frame allocations.
   ========================================================================= */

type Star = {
  x: number;
  y: number;
  r: number;         // radius
  base: number;      // base opacity
  phase: number;
  speed: number;
};

type Props = {
  /** CSS colour (usually var(--flame-color) is read from computed styles) */
  lineColorFallback?: string;
  /** How tall the star area is, in % of viewport height (0..1). */
  coverage?: number;
  /** cursor-radius connection distance, px */
  radius?: number;
  /** number of stars per 1000x1000 area */
  density?: number;
};

export function StarField({
  lineColorFallback = "#ff7a2a",
  coverage = 0.58,
  radius = 110,
  density = 90,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const raf = useRef<number | null>(null);
  const starsRef = useRef<Star[]>([]);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const lineColorRef = useRef(lineColorFallback);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    function readLineColor() {
      try {
        const v = getComputedStyle(document.documentElement).getPropertyValue(
          "--flame-color",
        );
        if (v && v.trim()) lineColorRef.current = v.trim();
      } catch {
        /* no-op */
      }
    }
    readLineColor();

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = Math.floor(window.innerHeight * coverage);
      sizeRef.current = { w, h, dpr };
      canvas!.width = Math.floor(w * dpr);
      canvas!.height = Math.floor(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      // regenerate stars based on new area
      const area = (w * h) / (1000 * 1000);
      const n = Math.round(density * Math.max(0.2, area) * 18);
      const stars: Star[] = [];
      for (let i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.pow(Math.random(), 1.2) * h, // denser near the top
          r: Math.random() * 1.2 + 0.3,
          base: 0.3 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          speed: 0.4 + Math.random() * 1.1,
        });
      }
      starsRef.current = stars;
    }
    resize();
    window.addEventListener("resize", resize);

    function onMove(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = y >= 0 && y <= rect.height && x >= 0 && x <= rect.width;
      mouseRef.current = { x, y, active: inside };
    }
    function onLeave() {
      mouseRef.current = { x: -9999, y: -9999, active: false };
    }
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);

    // refresh line color periodically (palette can change)
    const colorTimer = window.setInterval(readLineColor, 300);

    function step(now: number) {
      const { w, h } = sizeRef.current;
      ctx!.clearRect(0, 0, w, h);

      // soft top-of-sky gradient (very subtle, keeps the canvas alive on bg)
      const grad = ctx!.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(10, 18, 34, 0.35)");
      grad.addColorStop(1, "rgba(10, 18, 34, 0)");
      ctx!.fillStyle = grad;
      ctx!.fillRect(0, 0, w, h);

      const stars = starsRef.current;
      const m = mouseRef.current;

      // draw stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle =
          0.55 + 0.45 * Math.sin(now * 0.001 * s.speed + s.phase);
        const opacity = Math.max(0, s.base * twinkle);
        ctx!.fillStyle = `rgba(245, 235, 210, ${opacity})`;
        ctx!.beginPath();
        ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx!.fill();
      }

      // constellations: stars near the cursor connect to each other
      if (m.active) {
        const r2 = radius * radius;
        // gather neighbours (cheap linear pass — star counts are modest)
        const near: number[] = [];
        for (let i = 0; i < stars.length; i++) {
          const dx = stars[i].x - m.x;
          const dy = stars[i].y - m.y;
          if (dx * dx + dy * dy <= r2) near.push(i);
          if (near.length > 14) break; // cap to keep it clean
        }

        if (near.length) {
          const col = lineColorRef.current || "#ff7a2a";
          // cursor → each near star
          for (let k = 0; k < near.length; k++) {
            const s = stars[near[k]];
            const dx = s.x - m.x;
            const dy = s.y - m.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const a = 1 - dist / radius;
            ctx!.strokeStyle = toRGBA(col, a * 0.55);
            ctx!.lineWidth = 1;
            ctx!.beginPath();
            ctx!.moveTo(m.x, m.y);
            ctx!.lineTo(s.x, s.y);
            ctx!.stroke();
          }
          // between neighbours: only if close to each other too
          for (let a = 0; a < near.length; a++) {
            const sa = stars[near[a]];
            for (let b = a + 1; b < near.length; b++) {
              const sb = stars[near[b]];
              const dx = sa.x - sb.x;
              const dy = sa.y - sb.y;
              const d2 = dx * dx + dy * dy;
              if (d2 > r2) continue;
              const d = Math.sqrt(d2);
              const alpha = (1 - d / radius) * 0.45;
              ctx!.strokeStyle = toRGBA(col, alpha);
              ctx!.lineWidth = 0.9;
              ctx!.beginPath();
              ctx!.moveTo(sa.x, sa.y);
              ctx!.lineTo(sb.x, sb.y);
              ctx!.stroke();
            }
          }
          // pulse dot at cursor
          ctx!.fillStyle = toRGBA(col, 0.8);
          ctx!.beginPath();
          ctx!.arc(m.x, m.y, 2.5, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      raf.current = requestAnimationFrame(step);
    }
    raf.current = requestAnimationFrame(step);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      window.clearInterval(colorTimer);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [coverage, density, radius]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute left-0 right-0 top-0 z-[3]"
      style={{ height: `${coverage * 100}vh`, width: "100%" }}
    />
  );
}

/* ---------- helpers ---------- */

function toRGBA(css: string, a: number) {
  const c = css.trim();
  if (c.startsWith("#")) {
    const hex = c.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((x) => x + x)
            .join("")
        : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }
  if (c.startsWith("rgb")) {
    // inject alpha into rgba/rgb string
    const m = c.match(/rgba?\(([^)]+)\)/i);
    if (m) {
      const parts = m[1].split(",").map((p) => p.trim());
      const [r, g, b] = parts;
      return `rgba(${r},${g},${b},${a})`;
    }
  }
  return `rgba(255,122,42,${a})`;
}
