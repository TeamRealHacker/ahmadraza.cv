// Original synthesized sound for the Rift transition (CC0, made for ahmadraza.cv).
import fs from "fs";
const SR = 44100, DUR = 0.66, N = Math.floor(SR * DUR);
const out = new Float32Array(N);
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
// state-variable bandpass for noise sweeps
function sweep(t0, t1, f0, f1, q, gain, envA, envR) {
  let lp = 0, bp = 0;
  for (let i = Math.floor(t0 * SR); i < Math.min(N, Math.floor(t1 * SR)); i++) {
    const t = i / SR - t0, T = t1 - t0, k = t / T;
    const f = f0 * Math.pow(f1 / f0, k);
    const F = 2 * Math.sin(Math.PI * f / SR);
    const x = rnd() * 2 - 1;
    const hp = x - lp - q * bp; bp += F * hp; lp += F * bp;
    const env = Math.min(1, t / envA) * Math.pow(Math.max(0, 1 - k), envR);
    out[i] += bp * gain * env;
  }
}
function grain(t, f, len, gain) {
  for (let i = 0; i < len * SR; i++) {
    const j = Math.floor(t * SR) + i; if (j >= N) break;
    const k = i / (len * SR); const env = Math.sin(Math.PI * k) ** 2;
    out[j] += Math.sin(2 * Math.PI * f * i / SR) * env * gain;
  }
}
function tone(t, f, len, gain) {
  for (let i = 0; i < len * SR; i++) {
    const j = Math.floor(t * SR) + i; if (j >= N) break;
    const tt = i / SR; const env = Math.min(1, tt / 0.004) * Math.exp(-tt / (len / 4));
    out[j] += (Math.sin(2 * Math.PI * f * tt) + 0.25 * Math.sin(4 * Math.PI * f * tt)) * env * gain;
  }
}
// 1. the cover: airy rising whoosh
sweep(0.0, 0.34, 420, 2600, 0.55, 0.55, 0.05, 1.4);
// 2. pixels: soft pentatonic blips scattered across the sweep
const scale = [1318.5, 1568, 1760, 2093, 2349, 2637, 3136];
for (let g = 0; g < 18; g++) grain(0.02 + rnd() * 0.26, scale[Math.floor(rnd() * scale.length)], 0.006 + rnd() * 0.004, 0.06 + rnd() * 0.05);
// 3. the reveal: falling breath + a quiet glassy two-note tick
sweep(0.38, 0.64, 2800, 700, 0.7, 0.35, 0.02, 1.8);
tone(0.39, 1318.5, 0.22, 0.07); tone(0.415, 1975.5, 0.2, 0.05);
// fade edges, normalise peak to -3 dBFS
let pk = 0; for (let i = 0; i < N; i++) { const e = Math.min(1, i / 200, (N - i) / 2000); out[i] *= e; pk = Math.max(pk, Math.abs(out[i])); }
const g = 0.707 / (pk || 1);
const buf = Buffer.alloc(44 + N * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(out[i] * g * 32767))), 44 + i * 2);
fs.writeFileSync("rift.wav", buf);
