import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Maximize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AnimeEpisode } from "../lib/api";

function fmt(sec: number): string {
  if (!Number.isFinite(sec)) return "00:00";
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60)
    .toString()
    .padStart(2, "0");
  const r = (s % 60).toString().padStart(2, "0");
  return `${m}:${r}`;
}

export function AnimePlayer({
  episode,
  onPrev,
  onNext,
}: {
  episode: AnimeEpisode | null;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !episode) return;
    v.pause();
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    v.load();
  }, [episode?.id, episode]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted]);

  function onToggle() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
    } else {
      v.pause();
    }
  }

  function onSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const v = videoRef.current;
    if (!v) return;
    const next = Number(e.target.value);
    v.currentTime = next;
    setCurrent(next);
  }

  function onFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen();
    }
  }

  function onRestart() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    void v.play();
  }

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-3xl border-2 border-leather-600/70 bg-leather-950 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.9)]"
    >
      {/* projector frame */}
      <div className="relative aspect-video bg-black">
        {episode ? (
          <video
            ref={videoRef}
            key={episode.id}
            poster={episode.thumbnail_url}
            preload="metadata"
            playsInline
            className="h-full w-full object-cover"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onWaiting={() => setLoading(true)}
            onPlaying={() => setLoading(false)}
            onCanPlay={() => setLoading(false)}
            onTimeUpdate={(e) =>
              setCurrent((e.target as HTMLVideoElement).currentTime)
            }
            onLoadedMetadata={(e) =>
              setDuration((e.target as HTMLVideoElement).duration)
            }
            onProgress={(e) => {
              const v = e.target as HTMLVideoElement;
              if (v.buffered.length > 0 && v.duration) {
                setBuffered(v.buffered.end(v.buffered.length - 1) / v.duration);
              }
            }}
            onEnded={() => {
              setPlaying(false);
              onNext?.();
            }}
          >
            <source src={episode.video_url} type="video/mp4" />
          </video>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sand-500">
            Выберите серию
          </div>
        )}

        {/* flicker film-grain overlay */}
        <div className="pointer-events-none absolute inset-0 mix-blend-overlay opacity-40 noise-hard" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(0,0,0,0.65))]" />
        {/* scan lines */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.6) 0 1px, transparent 1px 3px)",
          }}
        />

        {/* big play button when paused */}
        {!playing && episode ? (
          <button
            onClick={onToggle}
            aria-label="Play"
            className="group absolute inset-0 flex items-center justify-center"
          >
            <motion.span
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#c9a24a] bg-[#1b0e05]/80 text-[#f3dfa8] shadow-[0_0_30px_-6px_rgba(232,180,76,0.7)] backdrop-blur-sm transition-transform group-hover:scale-105"
            >
              <Play className="h-8 w-8 translate-x-[2px]" />
            </motion.span>
          </button>
        ) : null}

        {loading && playing && (
          <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-[#c9a24a]/40 bg-black/60 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-[#f3dfa8]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#f3dfa8]" />
            проектор загружает плёнку
          </div>
        )}
      </div>

      {/* controls: wood + brass */}
      <div className="relative border-t-2 border-leather-700/70">
        <div className="absolute inset-0 wood opacity-90" aria-hidden />
        <div className="noise opacity-40" />
        <div className="relative flex flex-col gap-3 p-4 sm:p-5">
          {/* progress */}
          <div className="relative flex items-center gap-3">
            <span className="font-mono text-[11px] tracking-widest text-[#f3dfa8]">
              {fmt(current)}
            </span>
            <div className="relative flex-1">
              {/* brass rail */}
              <div className="h-2 w-full rounded-full bg-gradient-to-b from-[#3a2410] to-[#1a0f06] shadow-inner" />
              {/* buffered */}
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#6b4a1c]/70"
                style={{ width: `${buffered * 100}%` }}
              />
              {/* progress */}
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#c9a24a] via-[#e8b44c] to-[#c9a24a] shadow-[0_0_12px_-2px_rgba(232,180,76,0.8)]"
                style={{
                  width: duration ? `${(current / duration) * 100}%` : "0%",
                }}
              />
              <input
                type="range"
                min={0}
                max={duration || 0}
                step={0.1}
                value={current}
                onChange={onSeek}
                aria-label="Прогресс"
                className="absolute inset-0 w-full cursor-pointer appearance-none bg-transparent"
                style={{ height: "100%" }}
              />
            </div>
            <span className="font-mono text-[11px] tracking-widest text-[#f3dfa8]">
              {fmt(duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <BrassButton onClick={onPrev} title="Предыдущая серия">
              <SkipBack className="h-4 w-4" />
            </BrassButton>
            <BrassButton onClick={onRestart} title="С начала">
              <RotateCcw className="h-4 w-4" />
            </BrassButton>
            <BrassButton
              onClick={onToggle}
              title={playing ? "Пауза" : "Играть"}
              accent
            >
              {playing ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px]" />
              )}
            </BrassButton>
            <BrassButton onClick={onNext} title="Следующая серия">
              <SkipForward className="h-4 w-4" />
            </BrassButton>

            <div className="ml-2 flex items-center gap-2 rounded-full border border-[#6b4a1c]/70 bg-black/30 px-3 py-1.5">
              <button
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? "Включить звук" : "Выключить звук"}
                className="text-[#f3dfa8] transition hover:text-[#e8b44c]"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  setVolume(Number(e.target.value));
                  setMuted(false);
                }}
                aria-label="Громкость"
                className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-[#3a2410] accent-[#e8b44c]"
              />
            </div>

            <div className="ml-auto flex items-center gap-3">
              <div className="hidden font-mono text-[10px] uppercase tracking-[0.28em] text-[#f3dfa8]/80 sm:block">
                {episode
                  ? `EP.${String(episode.number).padStart(2, "0")} · ${episode.title}`
                  : "нет плёнки"}
              </div>
              <BrassButton onClick={onFullscreen} title="На весь экран">
                <Maximize className="h-4 w-4" />
              </BrassButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BrassButton({
  children,
  onClick,
  title,
  accent,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  accent?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      className={[
        "group relative flex h-10 w-10 items-center justify-center rounded-full border transition-all",
        accent
          ? "border-[#e8b44c] bg-gradient-to-b from-[#f3dfa8] via-[#e8b44c] to-[#a57a2a] text-leather-950 shadow-[0_4px_12px_-2px_rgba(232,180,76,0.55),inset_0_1px_0_rgba(255,255,255,0.6)]"
          : "border-[#8b6a32]/70 bg-gradient-to-b from-[#5a3d1c] via-[#3a2410] to-[#2a180a] text-[#f3dfa8] shadow-[inset_0_1px_0_rgba(255,215,140,0.25),inset_0_-2px_2px_rgba(0,0,0,0.6)] hover:text-[#e8b44c]",
        "active:translate-y-px",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
