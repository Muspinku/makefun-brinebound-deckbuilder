// Procedural WebAudio: no audio files, everything synthesized.
// Starts lazily after the first user interaction (browser autoplay rules).

let audioContext = null;
let masterGain = null;
let ambientStarted = false;
let muted = false;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  audioContext = new AudioCtor();
  masterGain = audioContext.createGain();
  masterGain.gain.value = muted ? 0 : 0.5;
  masterGain.connect(audioContext.destination);
  startRiverAmbience();
  return audioContext;
}

export function setMuted(value) {
  muted = Boolean(value);
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.5, audioContext.currentTime, 0.03);
  }
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq, endFreq, type = "sine", duration = 0.15, volume = 0.2, delay = 0 }) {
  if (!audioContext || muted) return;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, start);
  if (endFreq) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noiseBurst({ duration = 0.12, volume = 0.15, filterFreq = 1200, delay = 0 }) {
  if (!audioContext || muted) return;
  const start = audioContext.currentTime + delay;
  const bufferSize = Math.floor(audioContext.sampleRate * duration);
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const gain = audioContext.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(masterGain);
  source.start(start);
}

// Slow filtered-noise swell that loops like water against a hull.
function startRiverAmbience() {
  if (!audioContext || ambientStarted) return;
  ambientStarted = true;
  const bufferSize = audioContext.sampleRate * 4;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.98 + white * 0.02; // brown-ish, soft
    data[i] = last * 3.2;
  }
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = audioContext.createGain();
  gain.gain.value = 0.05;
  const lfo = audioContext.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = audioContext.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(gain.gain);
  source.connect(filter).connect(gain).connect(masterGain);
  source.start();
  lfo.start();
}

export function playSound(name) {
  if (!audioContext || muted) return;
  switch (name) {
    case "card":
      noiseBurst({ duration: 0.08, volume: 0.1, filterFreq: 2400 });
      tone({ freq: 620, endFreq: 880, type: "triangle", duration: 0.08, volume: 0.06 });
      break;
    case "hit":
      noiseBurst({ duration: 0.14, volume: 0.22, filterFreq: 900 });
      tone({ freq: 160, endFreq: 60, type: "square", duration: 0.14, volume: 0.12 });
      break;
    case "hurt":
      tone({ freq: 220, endFreq: 90, type: "sawtooth", duration: 0.2, volume: 0.14 });
      break;
    case "block":
      tone({ freq: 340, endFreq: 300, type: "triangle", duration: 0.12, volume: 0.16 });
      tone({ freq: 510, duration: 0.1, volume: 0.08, delay: 0.02 });
      break;
    case "coin":
      tone({ freq: 1180, duration: 0.09, volume: 0.12 });
      tone({ freq: 1560, duration: 0.16, volume: 0.12, delay: 0.07 });
      break;
    case "heal":
      tone({ freq: 520, endFreq: 780, type: "sine", duration: 0.28, volume: 0.1 });
      break;
    case "power":
      tone({ freq: 392, duration: 0.18, volume: 0.1 });
      tone({ freq: 587, duration: 0.22, volume: 0.1, delay: 0.09 });
      break;
    case "status":
      tone({ freq: 740, endFreq: 440, type: "triangle", duration: 0.16, volume: 0.09 });
      break;
    case "energy":
      tone({ freq: 880, endFreq: 1320, duration: 0.14, volume: 0.09 });
      break;
    case "die":
      tone({ freq: 300, endFreq: 45, type: "sawtooth", duration: 0.45, volume: 0.14 });
      noiseBurst({ duration: 0.4, volume: 0.12, filterFreq: 500 });
      break;
    case "charge":
      tone({ freq: 110, endFreq: 330, type: "sawtooth", duration: 0.4, volume: 0.08 });
      break;
    case "summon":
    case "flask":
      tone({ freq: 660, endFreq: 990, type: "triangle", duration: 0.2, volume: 0.1 });
      break;
    case "end-turn":
      noiseBurst({ duration: 0.25, volume: 0.07, filterFreq: 700 });
      break;
    case "win":
      [523, 659, 784, 1046].forEach((freq, i) =>
        tone({ freq, duration: 0.3, volume: 0.12, delay: i * 0.12 }));
      break;
    case "lose":
      [392, 330, 262, 196].forEach((freq, i) =>
        tone({ freq, duration: 0.4, volume: 0.12, delay: i * 0.16 }));
      break;
    case "click":
      tone({ freq: 700, duration: 0.05, volume: 0.05 });
      break;
    default: break;
  }
}

export function playEvents(events) {
  const unique = [...new Set(events || [])];
  unique.forEach((name, i) => {
    if (i === 0) playSound(name);
    else setTimeout(() => playSound(name), i * 70);
  });
}
