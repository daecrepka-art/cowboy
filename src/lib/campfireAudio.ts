/* =========================================================================
   Campfire audio rig — ASMR-balanced, 100% synthesized (no CDN, no popping).
   Layers:
     1. Fire body — brown-noise + low-pass + gentle LFO for slow rumbling bed
     2. Fire air — filtered pink-noise "whoosh" on top, adds airiness
     3. Forest  — very low-pass pink noise, extremely gentle wind gusts (LFO)
     4. Rain    — bright band-passed noise, fades in on demand
     5. Guitar  — Karplus–Strong plucked string, plays a meditative cowboy
                  arpeggio; fades in on toggle.
   Everything is controlled via gain nodes with linear ramps → no clicks.
   Call stop() on teardown; all oscillators are scheduled off gracefully.
   ========================================================================= */

export type CampfireRig = {
  ctx: AudioContext;
  master: GainNode;
  setMasterTarget: (v: number, ms?: number) => void;
  setRain: (on: boolean) => void;
  setGuitar: (on: boolean) => void;
  bumpFire: () => void; // transient "throw log" rumble swell
  stop: () => void;
};

function makeNoiseBuffer(ctx: AudioContext, seconds = 3) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Pink noise (Voss–McCartney)
  let b0 = 0,
    b1 = 0,
    b2 = 0,
    b3 = 0,
    b4 = 0,
    b5 = 0,
    b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] =
      (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  return buf;
}

function makeBrownBuffer(ctx: AudioContext, seconds = 3) {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5; // compensate gain
  }
  return buf;
}

function ramp(gain: GainNode, target: number, ctx: AudioContext, ms: number) {
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(target, now + ms / 1000);
}

export function buildCampfireRig(): CampfireRig {
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new Ctor!();

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const pink = makeNoiseBuffer(ctx, 4);
  const brown = makeBrownBuffer(ctx, 4);

  const play = (buf: AudioBuffer) => {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    return src;
  };

  /* ---------- FIRE BODY (brown-noise low rumble) ---------- */
  const fireBodySrc = play(brown);
  const fireBodyLp = ctx.createBiquadFilter();
  fireBodyLp.type = "lowpass";
  fireBodyLp.frequency.value = 380;
  fireBodyLp.Q.value = 0.6;
  const fireBodyHp = ctx.createBiquadFilter();
  fireBodyHp.type = "highpass";
  fireBodyHp.frequency.value = 60;
  const fireBodyGain = ctx.createGain();
  fireBodyGain.gain.value = 0.62;
  // slow LFO to breathe the fire
  const fireLfo = ctx.createOscillator();
  fireLfo.frequency.value = 0.12;
  const fireLfoGain = ctx.createGain();
  fireLfoGain.gain.value = 140; // +/- Hz cutoff sweep
  fireLfo.connect(fireLfoGain).connect(fireBodyLp.frequency);
  fireLfo.start();
  fireBodySrc
    .connect(fireBodyHp)
    .connect(fireBodyLp)
    .connect(fireBodyGain)
    .connect(master);
  fireBodySrc.start();

  /* ---------- FIRE AIR (pink noise hiss on top) ---------- */
  const fireAirSrc = play(pink);
  const fireAirBp = ctx.createBiquadFilter();
  fireAirBp.type = "bandpass";
  fireAirBp.frequency.value = 1400;
  fireAirBp.Q.value = 0.7;
  const fireAirGain = ctx.createGain();
  fireAirGain.gain.value = 0.16;
  const airLfo = ctx.createOscillator();
  airLfo.frequency.value = 0.07;
  const airLfoGain = ctx.createGain();
  airLfoGain.gain.value = 0.06; // subtle tremolo
  airLfo.connect(airLfoGain).connect(fireAirGain.gain);
  airLfo.start();
  fireAirSrc.connect(fireAirBp).connect(fireAirGain).connect(master);
  fireAirSrc.start();

  /* ---------- FOREST BED (deep low-pass pink noise with wind gusts) ---------- */
  const forestSrc = play(pink);
  const forestLp = ctx.createBiquadFilter();
  forestLp.type = "lowpass";
  forestLp.frequency.value = 260;
  forestLp.Q.value = 0.5;
  const forestGain = ctx.createGain();
  forestGain.gain.value = 0.22;
  const windLfo = ctx.createOscillator();
  windLfo.frequency.value = 0.05;
  const windLfoGain = ctx.createGain();
  windLfoGain.gain.value = 0.14;
  windLfo.connect(windLfoGain).connect(forestGain.gain);
  windLfo.start();
  forestSrc.connect(forestLp).connect(forestGain).connect(master);
  forestSrc.start();

  /* ---------- RAIN ---------- */
  const rainSrc = play(pink);
  const rainHp = ctx.createBiquadFilter();
  rainHp.type = "highpass";
  rainHp.frequency.value = 1300;
  const rainPeak = ctx.createBiquadFilter();
  rainPeak.type = "peaking";
  rainPeak.frequency.value = 3600;
  rainPeak.gain.value = 3;
  const rainGain = ctx.createGain();
  rainGain.gain.value = 0;
  rainSrc
    .connect(rainHp)
    .connect(rainPeak)
    .connect(rainGain)
    .connect(master);
  rainSrc.start();

  /* ---------- GUITAR (Karplus–Strong plucked string) ---------- */
  const guitarGain = ctx.createGain();
  guitarGain.gain.value = 0;
  // gentle tape/hall reverb (simple convolver with synth IR)
  const conv = ctx.createConvolver();
  conv.buffer = makeImpulseResponse(ctx, 1.8, 2.2);
  const dry = ctx.createGain();
  dry.gain.value = 0.7;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  const guitarBus = ctx.createGain();
  guitarBus.gain.value = 1;
  guitarBus.connect(dry).connect(guitarGain);
  guitarBus.connect(conv).connect(wet).connect(guitarGain);
  guitarGain.connect(master);

  // Cowboy-blues arpeggio in A minor pentatonic-ish
  // (Hz of A2 .. A5 notes we'll need)
  const notes: Record<string, number> = {
    A2: 110,
    C3: 130.81,
    D3: 146.83,
    E3: 164.81,
    G3: 196,
    A3: 220,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    G4: 392,
    A4: 440,
    C5: 523.25,
  };
  const pattern: { n: string; t: number; amp: number }[] = [
    { n: "A2", t: 0.0, amp: 0.9 },
    { n: "E3", t: 0.45, amp: 0.55 },
    { n: "A3", t: 0.9, amp: 0.6 },
    { n: "C4", t: 1.35, amp: 0.45 },
    { n: "E4", t: 1.8, amp: 0.4 },
    { n: "A3", t: 2.25, amp: 0.35 },
    { n: "D3", t: 2.9, amp: 0.8 },
    { n: "A3", t: 3.35, amp: 0.5 },
    { n: "D4", t: 3.8, amp: 0.45 },
    { n: "F4" in notes ? "F4" : "E4", t: 4.25, amp: 0.4 },
    { n: "A4", t: 4.7, amp: 0.38 },
    { n: "E3", t: 5.45, amp: 0.7 },
    { n: "G3", t: 5.9, amp: 0.5 },
    { n: "B3" in notes ? "B3" : "A3", t: 6.35, amp: 0.45 },
    { n: "E4", t: 6.8, amp: 0.4 },
    { n: "A2", t: 7.6, amp: 0.9 },
  ];
  const loopLen = 9.0;
  let guitarStart = 0;
  let guitarStopToken = 0;

  function pluck(freq: number, when: number, amp: number) {
    // Karplus–Strong: delay line = 1/freq seconds, with a lowpass in the feedback
    const delay = ctx.createDelay(0.1);
    delay.delayTime.value = 1 / freq;
    const fb = ctx.createGain();
    fb.gain.value = 0.993; // sustain
    const damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2400;
    // Burst: short noise burst shaped by envelope
    const burst = ctx.createBufferSource();
    const burstBuf = ctx.createBuffer(
      1,
      Math.ceil((ctx.sampleRate * 1) / freq),
      ctx.sampleRate,
    );
    const bd = burstBuf.getChannelData(0);
    for (let i = 0; i < bd.length; i++) bd[i] = Math.random() * 2 - 1;
    burst.buffer = burstBuf;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.02);
    burst.connect(env).connect(delay);
    delay.connect(damp).connect(fb).connect(delay);
    const out = ctx.createGain();
    out.gain.value = 0.7;
    delay.connect(out).connect(guitarBus);
    // decay: after the pluck, fade feedback so the note rings ~3-4s then dies
    fb.gain.setValueAtTime(0.993, when);
    fb.gain.linearRampToValueAtTime(0.0, when + 3.8);
    burst.start(when);
    burst.stop(when + 0.05);
    // auto-disconnect after the note is gone to keep node count bounded
    window.setTimeout(
      () => {
        try {
          out.disconnect();
          delay.disconnect();
          fb.disconnect();
          damp.disconnect();
        } catch {
          /* ok */
        }
      },
      Math.max(200, (when - ctx.currentTime + 4) * 1000),
    );
  }

  function scheduleGuitarLoop() {
    if (guitarStopToken === 0) return;
    const base = Math.max(ctx.currentTime + 0.05, guitarStart);
    for (const p of pattern) {
      const when = base + p.t;
      const f = notes[p.n] ?? notes.A3;
      pluck(f, when, p.amp * 0.75);
    }
    guitarStart = base + loopLen;
    window.setTimeout(
      () => scheduleGuitarLoop(),
      Math.max(0, (guitarStart - ctx.currentTime) * 1000 - 1500),
    );
  }

  /* ---------- public API ---------- */

  function setMasterTarget(v: number, ms = 800) {
    ramp(master, v, ctx, ms);
  }
  function setRain(on: boolean) {
    ramp(rainGain, on ? 0.45 : 0, ctx, 800);
    // slight duck on forest so rain can breathe
    ramp(forestGain, on ? 0.12 : 0.22, ctx, 800);
  }
  function setGuitar(on: boolean) {
    if (on) {
      guitarStopToken = 1;
      guitarStart = ctx.currentTime + 0.1;
      ramp(guitarGain, 0.45, ctx, 1800);
      scheduleGuitarLoop();
    } else {
      guitarStopToken = 0;
      ramp(guitarGain, 0, ctx, 1400);
    }
  }
  function bumpFire() {
    const now = ctx.currentTime;
    fireBodyGain.gain.cancelScheduledValues(now);
    fireBodyGain.gain.setValueAtTime(fireBodyGain.gain.value, now);
    fireBodyGain.gain.linearRampToValueAtTime(
      Math.min(0.95, fireBodyGain.gain.value + 0.25),
      now + 0.25,
    );
    fireBodyGain.gain.linearRampToValueAtTime(0.62, now + 5.5);
    // open the air layer briefly
    fireAirGain.gain.cancelScheduledValues(now);
    fireAirGain.gain.setValueAtTime(fireAirGain.gain.value, now);
    fireAirGain.gain.linearRampToValueAtTime(0.3, now + 0.18);
    fireAirGain.gain.linearRampToValueAtTime(0.16, now + 3.5);
  }
  function stop() {
    guitarStopToken = 0;
    ramp(master, 0, ctx, 600);
    window.setTimeout(() => {
      try {
        fireLfo.stop();
        airLfo.stop();
        windLfo.stop();
      } catch {
        /* ok */
      }
      try {
        ctx.close();
      } catch {
        /* ok */
      }
    }, 700);
  }

  return { ctx, master, setMasterTarget, setRain, setGuitar, bumpFire, stop };
}

/* Simple synthetic exponential-decay impulse for a warm reverb tail */
function makeImpulseResponse(ctx: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return ir;
}
