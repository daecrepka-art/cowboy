import { memo } from "react";

/* =========================================================================
   GooeyFire — gooey-filter flame built from layered blurred blobs.
   Sits inside a container that applies `filter: blur() contrast()` so the
   shapes fuse into a living, liquid body of fire.

   Props:
   - intensity 1..5  — controls height + blob size
   - wind     -1..1  — mouse-velocity derived sway, already smoothed
   The flame colour comes from CSS variables (`--flame-color`, `--flame-rgb`)
   set by the parent so swapping the palette lights the whole scene.
   ========================================================================= */

type Props = {
  intensity: number;
  wind: number;
};

function FireImpl({ intensity, wind }: Props) {
  // Scale everything in proportion to intensity (1..5)
  const scale = 0.9 + intensity * 0.08;
  const sway = Math.max(-1, Math.min(1, wind));

  return (
    <div
      className="pointer-events-none absolute left-1/2 z-[7] -translate-x-1/2"
      style={{
        bottom: "22%",
        width: 360,
        height: 360,
        transform: `translate(-50%, 0) skewX(${sway * 10}deg)`,
        transition: "transform 140ms cubic-bezier(0.22, 0.9, 0.31, 1)",
        filter:
          "blur(18px) contrast(22) saturate(1.1) drop-shadow(0 0 22px var(--flame-color))",
      }}
    >
      {/* inner container: all shapes blended by the outer filter */}
      <div
        className="relative h-full w-full"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "50% 100%",
        }}
      >
        {/* main body — largest, slowest, cool flame colour */}
        <span
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: 20,
            width: 170,
            height: 220,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),1) 0%, rgba(var(--flame-rgb),0.92) 45%, rgba(var(--flame-rgb),0) 75%)",
            animation: "fireBody 2.4s ease-in-out infinite alternate",
            filter: "blur(6px)",
          }}
        />
        {/* secondary lobes */}
        <span
          className="absolute left-[38%] rounded-full"
          style={{
            bottom: 34,
            width: 120,
            height: 160,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),0.95) 0%, rgba(var(--flame-rgb),0) 75%)",
            animation: "fireL 1.9s ease-in-out infinite alternate",
            filter: "blur(5px)",
          }}
        />
        <span
          className="absolute left-[48%] rounded-full"
          style={{
            bottom: 44,
            width: 110,
            height: 150,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),0.9) 0%, rgba(var(--flame-rgb),0) 75%)",
            animation: "fireR 2.2s ease-in-out infinite alternate",
            filter: "blur(5px)",
          }}
        />
        {/* hot core — narrower, warm-white for center */}
        <span
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: 30,
            width: 90,
            height: 140,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(255,244,210,1) 0%, rgba(255,210,150,0.95) 38%, rgba(var(--flame-rgb),0.6) 70%, rgba(var(--flame-rgb),0) 90%)",
            animation: "fireCore 1.5s ease-in-out infinite alternate",
            filter: "blur(3px)",
          }}
        />
        {/* tongues — small fast flickers at the top */}
        <span
          className="absolute left-[40%] rounded-full"
          style={{
            bottom: 140,
            width: 44,
            height: 72,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),0.9) 0%, rgba(var(--flame-rgb),0) 80%)",
            animation: "fireTongueA 1.1s ease-in-out infinite alternate",
            filter: "blur(3px)",
          }}
        />
        <span
          className="absolute left-[52%] rounded-full"
          style={{
            bottom: 150,
            width: 40,
            height: 64,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),0.85) 0%, rgba(var(--flame-rgb),0) 80%)",
            animation: "fireTongueB 1.3s ease-in-out infinite alternate",
            filter: "blur(3px)",
          }}
        />
        <span
          className="absolute left-[46%] rounded-full"
          style={{
            bottom: 170,
            width: 30,
            height: 50,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(var(--flame-rgb),0.8) 0%, rgba(var(--flame-rgb),0) 80%)",
            animation: "fireTongueC 0.9s ease-in-out infinite alternate",
            filter: "blur(2px)",
          }}
        />
        {/* base embers */}
        <span
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: 8,
            width: 200,
            height: 46,
            background:
              "radial-gradient(ellipse at 50% 100%, rgba(255,230,180,0.9) 0%, rgba(var(--flame-rgb),0.6) 40%, rgba(var(--flame-rgb),0) 80%)",
            filter: "blur(4px)",
          }}
        />
      </div>
    </div>
  );
}

export const GooeyFire = memo(FireImpl);
