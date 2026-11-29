// Shared helpers: math, randomness, glow sprites and tiny synth sound effects.
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = a => a[(Math.random() * a.length) | 0];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Stable hash of integer coordinates to [0,1): used to scatter forest decorations.
function hsh(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Remove items flagged dead, in place.
function sweep(a) { let j = 0; for (let i = 0; i < a.length; i++) if (!a[i].dead) a[j++] = a[i]; a.length = j; }
// Glyphs for icons; the variation selector keeps them as text instead of colour emoji.
const G = s => s + '︎';

// Cached radial glow sprites: far cheaper on phones than shadowBlur.
const glowCache = {};
function glowSprite(color) {
  let g = glowCache[color];
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = 64;
    const x = g.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, color); gr.addColorStop(0.35, color + '88'); gr.addColorStop(1, color + '00');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glowCache[color] = g;
  }
  return g;
}

// Sound: a few synth blips, throttled so hundreds of hits don't become noise.
const Snd = {
  ac: null, muted: false, last: {},
  init() { if (this.ac) { this.ac.resume && this.ac.resume(); return; } try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; } },
  tone(f, d, type, v, delay = 0, slide = 0) {
    const ac = this.ac, t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
  },
  play(k) {
    if (!this.ac || this.muted) return;
    const now = this.ac.currentTime, thr = { hit: 0.07, gem: 0.045, shoot: 0.1, shard: 0.12, heart: 0.12, bell: 0.25, curse: 0.25, smash: 0.12, boom: 0.09, hurt: 0.25 }[k] || 0;
    if (thr && this.last[k] && now - this.last[k] < thr) return;
    this.last[k] = now;
    switch (k) {
      case 'hit': this.tone(320 + Math.random() * 80, 0.05, 'square', 0.018); break;
      case 'gem': this.tone(1100 + Math.random() * 500, 0.07, 'sine', 0.04, 0, 1.4); break;
      case 'shoot': this.tone(900, 0.06, 'triangle', 0.025, 0, 1.5); break;
      case 'shard': this.tone(1500, 0.08, 'sine', 0.03, 0, 0.7); break;
      case 'heart': this.tone(660, 0.12, 'sine', 0.04, 0, 1.3); break;
      case 'bell': this.tone(1320, 0.3, 'sine', 0.03); this.tone(1980, 0.25, 'sine', 0.015, 0.02); break;
      case 'curse': this.tone(180, 0.3, 'sawtooth', 0.02, 0, 0.6); break;
      case 'smash': this.tone(140, 0.18, 'square', 0.05, 0, 0.4); break;
      case 'boom': this.tone(90, 0.2, 'triangle', 0.06, 0, 0.5); break;
      case 'beam': this.tone(400, 0.6, 'sawtooth', 0.03, 0, 3); break;
      case 'hurt': this.tone(200, 0.12, 'square', 0.04, 0, 0.5); break;
      case 'pick': [784, 1047].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.05, i * 0.07)); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.05, i * 0.07)); break;
      case 'evolve': [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.06, i * 0.09)); this.tone(60, 1.2, 'sawtooth', 0.05, 0.6, 0.5); break;
      case 'boss': [196, 165, 131, 98].forEach((f, i) => this.tone(f, 0.4, 'sawtooth', 0.04, i * 0.18)); break;
      case 'eclipse': this.tone(110, 1.4, 'sine', 0.06, 0, 0.5); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.06, i * 0.14)); break;
    }
  }
};
