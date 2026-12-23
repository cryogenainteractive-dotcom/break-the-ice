// Every sound is made here from noise and sine waves. No files.
let ctx, out, noise, on = localStorage.getItem("ice-sound") !== "off";

export const soundOn = () => on;
export function startSound() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = on ? 0.8 : 0;
  out.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = ctx.createBufferSource(), low = ctx.createBiquadFilter(), level = ctx.createGain(), sway = ctx.createOscillator(), depth = ctx.createGain();
  wind.buffer = noise; wind.loop = true; low.type = "bandpass"; low.frequency.value = 320; low.Q.value = 1.4; level.gain.value = 0.035;
  sway.frequency.value = 0.09; depth.gain.value = 140;
  sway.connect(depth).connect(low.frequency);
  wind.connect(low).connect(level).connect(out);
  wind.start(); sway.start();
}
export function toggleSound() {
  on = !on;
  localStorage.setItem("ice-sound", on ? "on" : "off");
  startSound();
  out.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
}
function tone(freq, start, length, loud, end = freq) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(end, t + length);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + length);
}
function snap(start, freq, length, loud) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + start;
  s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = 3;
  g.gain.setValueAtTime(loud, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 2); s.stop(t + length);
}
const glass = [1568, 2093, 2637, 3136, 3951];
export function play(name, power = 1) {
  if (!ctx) return;
  if (name === "melt") {
    for (let i = 0; i < 3 + power; i++) snap(Math.random() * 0.45, 900 + Math.random() * 3200, 0.05 + Math.random() * 0.09, 0.5);
    for (let i = 0; i < Math.ceil(power / 3) + 1; i++) tone(700 + Math.random() * 500, 0.5 + i * 0.23, 0.11, 0.16, 1700);
  }
  if (name === "freeze") {
    for (let i = 0; i < 9; i++) tone(4200 - i * 260, i * 0.045, 0.3, 0.035);
    snap(0.1, 5200, 0.7, 0.16);
  }
  if (name === "free") {
    for (let i = 0; i < 26; i++) snap(Math.random() ** 2 * 0.9, 1200 + Math.random() * 6000, 0.05 + Math.random() * 0.16, 0.55);
    tone(90, 0, 0.5, 0.5, 40);
    glass.forEach((f, i) => { tone(f / 2, 0.35 + i * 0.11, 1.9, 0.11); tone(f, 0.35 + i * 0.11, 1.2, 0.05); });
  }
  if (name === "lost") [392, 330, 262].forEach((f, i) => tone(f, i * 0.28, 0.9, 0.12, f * 0.97));
}
