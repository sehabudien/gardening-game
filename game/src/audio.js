// Tiny WebAudio synth: every sound is a few oscillators and a noise burst, made
// on the spot. No audio files, nothing to download.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, vol) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, ac.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(vol, ac.currentTime + at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.05);
}

function noise(at, dur, vol, low) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(ac.currentTime + at);
}

export const sfx = {
  till() { noise(0, 0.12, 0.25, 900); tone(140, 0, 0.08, 'triangle', 0.12); },
  plant() { tone(520, 0, 0.09, 'sine', 0.18); tone(780, 0.07, 0.12, 'sine', 0.14); },
  water() { noise(0, 0.28, 0.22, 2400); tone(300, 0.05, 0.12, 'sine', 0.06); },
  harvest() { tone(660, 0, 0.1, 'sine', 0.2); tone(880, 0.08, 0.1, 'sine', 0.2); tone(1320, 0.16, 0.16, 'sine', 0.16); },
  coin() { tone(990, 0, 0.08, 'square', 0.07); tone(1320, 0.06, 0.14, 'square', 0.07); },
  pest() { tone(220, 0, 0.12, 'sawtooth', 0.1); tone(180, 0.1, 0.14, 'sawtooth', 0.1); },
  error() { tone(160, 0, 0.16, 'square', 0.1); },
  day() { tone(523, 0, 0.12, 'sine', 0.16); tone(659, 0.1, 0.12, 'sine', 0.16); tone(784, 0.2, 0.2, 'sine', 0.16); },
  season() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.22, 'sine', 0.16)); },
  click() { tone(700, 0, 0.05, 'sine', 0.1); },
};
