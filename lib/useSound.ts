"use client";

import { useSyncExternalStore } from "react";

/*
 * Tiny synthesized UI sounds (no audio files).
 * The AudioContext is created lazily on the first sound, which always
 * happens inside a user gesture, so browsers allow it.
 * Mute state is shared across components and kept in localStorage.
 */

const KEY = "campus-notes:muted";
const listeners = new Set<() => void>();
let muted = false;
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    muted = window.localStorage.getItem(KEY) === "1";
  } catch {
    // storage blocked (private mode etc.): keep default
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setMuted(value: boolean) {
  muted = value;
  try {
    window.localStorage.setItem(KEY, value ? "1" : "0");
  } catch {}
  listeners.forEach((l) => l());
}

/* ---------- audio engine ---------- */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio(): { c: AudioContext; out: GainNode } | null {
  load();
  if (muted || typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { c: ctx, out: master! };
}

function noiseBuffer(c: AudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function envelope(g: GainNode, t: number, peak: number, attack: number, release: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release);
}

function tone(
  a: { c: AudioContext; out: GainNode },
  type: OscillatorType,
  from: number,
  to: number,
  t: number,
  peak: number,
  attack: number,
  release: number,
) {
  const o = a.c.createOscillator();
  const g = a.c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + attack + release * 0.6);
  envelope(g, t, peak, attack, release);
  o.connect(g).connect(a.out);
  o.start(t);
  o.stop(t + attack + release + 0.02);
}

function noiseBurst(
  a: { c: AudioContext; out: GainNode },
  t: number,
  filter: BiquadFilterType,
  freqFrom: number,
  freqTo: number,
  q: number,
  peak: number,
  attack: number,
  release: number,
) {
  const src = a.c.createBufferSource();
  src.buffer = noiseBuffer(a.c);
  const f = a.c.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freqFrom, t);
  if (freqTo !== freqFrom) f.frequency.exponentialRampToValueAtTime(freqTo, t + attack + release);
  const g = a.c.createGain();
  envelope(g, t, peak, attack, release);
  src.connect(f).connect(g).connect(a.out);
  src.start(t);
  src.stop(t + attack + release + 0.02);
}

/** Soft wooden click: short filtered noise tap plus a low knock. */
function click() {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime;
  noiseBurst(a, t, "bandpass", 2600, 2600, 3.5, 0.32, 0.002, 0.035);
  tone(a, "sine", 520, 300, t, 0.16, 0.003, 0.06);
}

/** Tick whose pitch rises with the slider value (1..10). */
function tick(value: number) {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime;
  const f = 340 * Math.pow(2, (value - 1) / 9); // one octave across the range
  tone(a, "triangle", f * 2, f * 2, t, 0.07, 0.002, 0.045);
  noiseBurst(a, t, "highpass", 4000, 4000, 0.7, 0.05, 0.001, 0.015);
}

/** Airy whoosh with a soft pop, for moving between steps. */
function whoosh() {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime;
  noiseBurst(a, t, "bandpass", 500, 2200, 1.2, 0.07, 0.04, 0.16);
  tone(a, "sine", 420, 640, t + 0.05, 0.05, 0.006, 0.08);
}

/** Warm two-note chime for a successful submit. */
function chime() {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime;
  const notes: [number, number][] = [
    [523.25, 0], // C5
    [783.99, 0.13], // G5
  ];
  for (const [f, d] of notes) {
    tone(a, "sine", f, f, t + d, 0.16, 0.008, 1.1);
    tone(a, "sine", f * 2, f * 2, t + d, 0.03, 0.008, 0.5);
  }
}

const sounds = { click, tick, whoosh, chime };

export function useSound() {
  const isMuted = useSyncExternalStore(
    subscribe,
    () => {
      load();
      return muted;
    },
    () => false,
  );
  return {
    ...sounds,
    muted: isMuted,
    toggleMuted: () => {
      const next = !isMuted;
      setMuted(next);
      if (!next) click(); // confirm sound is back on
    },
  };
}
