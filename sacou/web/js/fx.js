// Voz, vibração, sons e confete. Usa plugins nativos no app Android (Capacitor) e APIs web no navegador.
import { store } from './store.js';

const Cap = () => window.Capacitor;
const isNative = () => !!(Cap() && Cap().isNativePlatform && Cap().isNativePlatform());
const plugin = name => (Cap() && Cap().Plugins && Cap().Plugins[name]) || null;

let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices(); } catch { voices = []; } }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

export function canSpeak() {
  return (isNative() && !!plugin('TextToSpeech')) || 'speechSynthesis' in window;
}

export async function speak(text, { rate } = {}) {
  const lang = store.settings.accent || 'en-US';
  rate = rate || store.settings.rate || 0.9;
  const tts = isNative() && plugin('TextToSpeech');
  if (tts) {
    try { await tts.stop(); await tts.speak({ text, lang, rate, pitch: 1, volume: 1, category: 'playback' }); return; }
    catch (e) { console.warn('TTS nativo falhou', e); }
  }
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = rate;
    const v = voices.find(v => v.lang === lang && /google|natural|premium|enhanced/i.test(v.name)) || voices.find(v => v.lang === lang) || voices.find(v => v.lang && v.lang.startsWith('en'));
    if (v) u.voice = v;
    return new Promise(res => { u.onend = u.onerror = res; speechSynthesis.speak(u); });
  } catch { /* sem voz disponível */ }
}

export function haptic(kind = 'light') {
  if (!store.settings.haptics) return;
  const h = isNative() && plugin('Haptics');
  try {
    if (h) {
      if (kind === 'success' || kind === 'error' || kind === 'warning') h.notification({ type: kind.toUpperCase() });
      else h.impact({ style: kind === 'heavy' ? 'HEAVY' : kind === 'medium' ? 'MEDIUM' : 'LIGHT' });
    } else if (navigator.vibrate) {
      navigator.vibrate(kind === 'error' ? [30, 40, 30] : kind === 'success' ? [12, 30, 18] : 10);
    }
  } catch { /* ignore */ }
}

let ctx;
export function sound(kind) {
  if (!store.settings.sound) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { good: [660, 880], hard: [520, 600], bad: [300, 220], done: [523, 659, 784, 1047], tap: [900] }[kind] || [600];
    const t0 = ctx.currentTime;
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === 'bad' ? 'triangle' : 'sine'; o.frequency.value = f;
      const t = t0 + i * 0.07;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.2);
    });
  } catch { /* sem áudio */ }
}

export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.getElementById('confetti'), c = cv.getContext('2d');
  const dpr = devicePixelRatio || 1; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; c.scale(dpr, dpr);
  const cols = ['#ff6b4a', '#8b7cff', '#3ddc97', '#ffc24b', '#5ac8fa', '#f78fb3'];
  const P = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .35,
    vx: (Math.random() - .5) * 13, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4,
    a: Math.random() * 6, va: (Math.random() - .5) * .4, col: cols[Math.random() * cols.length | 0], sh: Math.random() < .5,
  }));
  let f = 0;
  (function tick() {
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of P) {
      p.vy += .35; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col; c.globalAlpha = Math.max(0, 1 - f / 140);
      if (p.sh) c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else { c.beginPath(); c.arc(0, 0, p.r / 2.4, 0, 7); c.fill(); }
      c.restore();
    }
    if (++f < 150) requestAnimationFrame(tick); else c.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

export function ripple(e) {
  const b = e.target.closest('.btn'); if (!b) return;
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
  const i = document.createElement('span'); i.className = 'ripple';
  i.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  b.appendChild(i); setTimeout(() => i.remove(), 600);
}

export { isNative, plugin };
