/** صداهای ساده با Web Audio (بدون فایل خارجی) + خواندن راهنما با speechSynthesis. */
let context = null;
let muted = false;
try {
  muted = localStorage.getItem('dr-kids-muted') === '1';
} catch {
  /* ignore */
}

const SEQUENCES = {
  click: [520],
  tap: [440],
  success: [523, 659, 784],
  error: [240, 190],
  levelup: [523, 659, 784, 1046]
};

function ensureContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!context) context = new Ctx();
  if (context.state === 'suspended') context.resume();
  return context;
}

export function playSound(kind) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const notes = SEQUENCES[kind] || SEQUENCES.click;
  const now = ctx.currentTime;
  notes.forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    const at = now + index * 0.09;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.32);
  });
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem('dr-kids-muted', muted ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (!muted) playSound('click');
  return muted;
}

/** خواندن متن راهنما به فارسی، اگر مرورگر پشتیبانی کند. */
export function speak(text) {
  if (!('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fa-IR';
    utterance.rate = 0.95;
    utterance.pitch = 1.1;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
