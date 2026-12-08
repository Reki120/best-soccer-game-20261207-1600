// Tiny WebAudio synth: kicks, whistle, crowd swell on goals. No audio files.
let ac = null, crowdGain = null;
export function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; d[i] = last * 3.2; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ac.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.value = 700;
    crowdGain = ac.createGain(); crowdGain.gain.value = 0.015;
    src.connect(filt).connect(crowdGain).connect(ac.destination); src.start();
  } catch { ac = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  kick(power) { tone(120 + power * 0.12, 0.09, 'triangle', 0.16, -60); },
  tackle() { tone(90, 0.12, 'square', 0.07, -40); },
  post() { tone(620, 0.35, 'sine', 0.14, -80); },
  save() { tone(240, 0.14, 'triangle', 0.13, 120); },
  whistle(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => tone(2350, 0.22, 'square', 0.045), i * 300); },
  goal() {
    if (!ac || !crowdGain) return;
    const t = ac.currentTime;
    crowdGain.gain.cancelScheduledValues(t);
    crowdGain.gain.setValueAtTime(0.22, t);
    crowdGain.gain.exponentialRampToValueAtTime(0.02, t + 3.2);
    [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.12), i * 130));
  },
};
