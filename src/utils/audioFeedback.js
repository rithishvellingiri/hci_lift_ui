// Synthesizes gentle UI chimes via Web Audio API and speaks accessibility alerts via SpeechSynthesis

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(type = 'select', enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq, startOffset, duration, gainVal = 0.08, wave = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (type === 'select') {
    playTone(660, 0, 0.12, 0.06, 'sine');
  } else if (type === 'confirm') {
    playTone(523.25, 0, 0.12, 0.07, 'sine');
    playTone(659.25, 0.09, 0.16, 0.07, 'sine');
  } else if (type === 'arrive') {
    // Classic warm elevator ding-dong
    playTone(880, 0, 0.28, 0.09, 'triangle');
    playTone(659.25, 0.22, 0.42, 0.08, 'triangle');
  } else if (type === 'door') {
    playTone(440, 0, 0.14, 0.04, 'sine');
  } else if (type === 'warning') {
    playTone(340, 0, 0.16, 0.08, 'sawtooth');
    playTone(280, 0.18, 0.2, 0.08, 'sawtooth');
  } else if (type === 'emergency') {
    playTone(780, 0, 0.15, 0.1, 'square');
    playTone(520, 0.16, 0.18, 0.1, 'square');
  }
}

export function speakAnnouncement(message, enabled = false, lang = 'en') {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(message);
    utter.rate = 1.0;
    utter.pitch = 1.0;
    utter.volume = 0.9;
    utter.lang = lang === 'ta' ? 'ta-IN' : lang === 'hi' ? 'hi-IN' : 'en-US';
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on restricted browsers
  }
}
