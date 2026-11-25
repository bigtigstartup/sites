// Dados (baralho) e progresso do usuário (salvo no aparelho).
import { review, status, startOfDay, NEW } from './srs.js';

const KEY = 'sacou:v1';
export const CATS = {
  expr:   { label: 'Conversa', long: 'Expressões do dia a dia', emoji: '💬', color: '#8b7cff' },
  giria:  { label: 'Gíria', long: 'Gírias', emoji: '🔥', color: '#ff6b4a' },
  phrasal:{ label: 'Phrasal verb', long: 'Phrasal verbs', emoji: '🧩', color: '#3ddc97' },
  idiom:  { label: 'Expressão', long: 'Expressões idiomáticas', emoji: '🎭', color: '#ffc24b' },
  abrev:  { label: 'Abreviação', long: 'Abreviações da internet', emoji: '📱', color: '#5ac8fa' },
  colloc: { label: 'Combinação', long: 'Combinações (make a decision…)', emoji: '🔗', color: '#5eead4' },
  form:   { label: 'Flexão', long: 'Plurais e formas verbais', emoji: '🔁', color: '#93c5fd' },
  word:   { label: 'Palavra', long: 'Palavras', emoji: '📖', color: '#f78fb3' },
};

export const DECKS = [
  { id: 'expr', name: 'Conversa do dia a dia', desc: 'fair enough, my bad, no worries…', emoji: '💬', f: c => c.c === 'expr' },
  { id: 'giria', name: 'Gírias', desc: 'no cap, lowkey, salty, rizz…', emoji: '🔥', f: c => c.c === 'giria' },
  { id: 'colloc', name: 'Combinações essenciais', desc: 'make a decision, take a shower, get ready…', emoji: '🔗', f: c => c.c === 'colloc' },
  { id: 'abrev', name: 'Abreviações da internet', desc: 'tbh, idk, smh, ngl…', emoji: '📱', f: c => c.c === 'abrev' },
  { id: 'phr-core', name: 'Phrasal verbs essenciais', desc: 'give up, figure out, hang out…', emoji: '🧩', f: c => c.c === 'phrasal' && c.k },
  { id: 'idm-core', name: 'Idioms essenciais', desc: 'piece of cake, break a leg…', emoji: '🎭', f: c => c.c === 'idiom' && c.k },
  { id: 'vocab', name: 'Vocabulário completo', desc: 'todas as palavras, da mais usada à mais rara', emoji: '🚀', w: 2, f: c => c.c === 'word' },
  { id: 'w100', name: 'Top 100 palavras', desc: 'as mais usadas do inglês', emoji: '🥇', f: c => c.c === 'word' && c.rank < 100 },
  { id: 'w1000', name: 'Palavras 101–1.000', desc: 'base para 80% das conversas', emoji: '📖', f: c => c.c === 'word' && c.rank >= 100 && c.rank < 1000 },
  { id: 'w3000', name: 'Palavras 1.001–3.000', desc: 'nível intermediário', emoji: '📗', f: c => c.c === 'word' && c.rank >= 1000 && c.rank < 3000 },
  { id: 'w6000', name: 'Palavras 3.001–6.000', desc: 'intermediário avançado', emoji: '📘', f: c => c.c === 'word' && c.rank >= 3000 && c.rank < 6000 },
  { id: 'w10000', name: 'Palavras 6.001–10.000', desc: 'avançado', emoji: '📙', f: c => c.c === 'word' && c.rank >= 6000 && c.rank < 10000 },
  { id: 'wall', name: 'Palavras 10.001+', desc: 'vocabulário raro e técnico', emoji: '📚', f: c => c.c === 'word' && c.rank >= 10000 },
  { id: 'phr-all', name: 'Todos os phrasal verbs', desc: 'dicionário completo', emoji: '🧱', f: c => c.c === 'phrasal' && !c.k },
  { id: 'forms', name: 'Plurais e formas verbais', desc: 'years, doing, decided… ligadas à palavra base', emoji: '🔁', f: c => c.c === 'form' },
  { id: 'idm-all', name: 'Todas as expressões', desc: '10 mil expressões e locuções', emoji: '🗂️', f: c => c.c === 'idiom' && !c.k },
];

export const DEFAULTS = {
  newPerDay: 25, sessionSize: 30, dir: 'en', autoSpeak: true, rate: 0.9, accent: 'en-US',
  haptics: true, theme: 'dark', decks: ['vocab', 'expr', 'giria', 'colloc', 'phr-core'], retention: 0.9, sound: true, schedule: '137', sv: 4,
};

export const store = {
  cards: [], byId: new Map(), deckCount: {},
  state: { settings: { ...DEFAULTS }, p: {}, log: {}, order: {} },

  async load(onProgress) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        this.state = { ...this.state, ...s, settings: { ...DEFAULTS, ...(s.settings || {}) } };
        const st = this.state.settings;
        if (((s.settings || {}).sv || 0) < 2) { // migração v1 -> v2: visual azul-marinho e baralho de vocabulário
          st.theme = 'dark';
          st.decks = [...new Set(['vocab', ...st.decks.filter(d => d !== 'w100' && d !== 'w1000')])];
          if (st.newPerDay < 25) st.newPerDay = 25;
        }
        if (((s.settings || {}).sv || 0) < 3) st.schedule = '137'; // v3: agenda 1-3-7 como padrão
        if (((s.settings || {}).sv || 0) < 4 && !st.decks.includes('colloc')) st.decks.push('colloc'); // v4: combinações
        st.sv = 4;
      }
    } catch { /* armazenamento indisponível: segue só na memória */ }
    const res = await fetch('data/deck.json');
    if (!res.ok) throw new Error('Falha ao carregar o baralho (' + res.status + ')');
    const json = await res.json();
    onProgress && onProgress();
    let wordRank = 0; const catIdx = {};
    this.cards = json.cards.map(([t, c, z, s, e, x]) => {
      const card = { id: c + ':' + t, t, c, z, s, e, x, k: !!e };
      card.rank = c === 'word' ? wordRank++ : (catIdx[c] = (catIdx[c] || 0) + 1) - 1;
      card.lc = t.toLowerCase();
      card.m = s.map(v => v[1]).join(' · ');
      card.ml = card.m.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      return card;
    });
    this.cards.forEach(c => this.byId.set(c.id, c));
    for (const d of DECKS) this.deckCount[d.id] = this.cards.filter(d.f).length;
  },

  save() {
    clearTimeout(this._t);
    this._t = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) { console.warn('save failed', e); }
    }, 150);
  },
  get settings() { return this.state.settings; },
  set(key, val) { this.state.settings[key] = val; this.save(); },

  prog(id) { return this.state.p[id]; },
  status(id) { return status(this.state.p[id]); },

  grade(id, g, ms = 0) {
    const prev = this.state.p[id] || { st: NEW };
    const wasNew = prev.st === undefined || prev.st === NEW;
    const next = review(prev, g, Date.now(), this.settings.retention, this.settings.schedule);
    next.star = prev.star;
    this.state.p[id] = next;
    const day = dayKey();
    const L = this.state.log[day] || (this.state.log[day] = { r: 0, nw: 0, g: 0, h: 0, b: 0, ms: 0 });
    L.r++; if (wasNew) L.nw++;
    if (g >= 3) L.g++; else if (g === 2) L.h++; else L.b++;
    L.ms += Math.min(ms, 60000);
    this.save();
    return next;
  },
  // erro/acerto em jogos que não reagendam (combinar, relâmpago)
  tally(id, ok) {
    const p = this.state.p[id]; if (!p) return;
    if (ok) p.k = (p.k || 0) + 1; else { p.n = (p.n || 0) + 1; p.lg = 1; }
    this.save();
  },
  toggleStar(id) {
    const p = this.state.p[id] || (this.state.p[id] = { st: NEW });
    p.star = !p.star; this.save(); return p.star;
  },
  markHard(id) {
    const p = this.state.p[id];
    const n = review(p || { st: NEW }, 1, Date.now(), this.settings.retention, this.settings.schedule);
    n.star = p && p.star; n.due = Date.now();
    this.state.p[id] = n; this.save();
  },
  reset(id) { delete this.state.p[id]; this.save(); },

  // ---- filas ----
  due(now = Date.now()) {
    const out = [];
    for (const [id, p] of Object.entries(this.state.p)) {
      if (p.st && p.due && p.due <= now && this.byId.has(id)) out.push(id);
    }
    return out.sort((a, b) => this.state.p[a].due - this.state.p[b].due);
  },
  newToday() { return (this.state.log[dayKey()] || {}).nw || 0; },
  newLeft() { return Math.max(0, this.settings.newPerDay - this.newToday()); },
  newCards(n, deckIds = this.settings.decks) {
    const ds = DECKS.filter(d => deckIds.includes(d.id));
    if (!ds.length || n <= 0) return [];
    // intercala os baralhos escolhidos; o vocabulário tem peso maior
    const order = ds.flatMap(d => Array(d.w || 1).fill(d));
    const pools = new Map(ds.map(d => [d, this.cards.filter(c => d.f(c) && !this.isSeen(c.id))]));
    const out = [], taken = new Set(); let i = 0;
    while (out.length < n && [...pools.values()].some(p => p.length)) {
      const p = pools.get(order[i++ % order.length]);
      while (p.length) { const id = p.shift().id; if (!taken.has(id)) { taken.add(id); out.push(id); break; } }
    }
    return out;
  },
  // listas de revisão
  list(name) {
    const P = this.state.p, seen = this.seen();
    const byWeak = ids => ids.sort((a, b) => weakness(P[b]) - weakness(P[a]));
    if (name === 'priority') return this.difficult();
    if (name === 'errors') return byWeak(seen.filter(id => (P[id].n || 0) > 0));
    if (name === 'guessed') return byWeak(seen.filter(id => (P[id].h || 0) > 0));
    if (name === 'known') return seen.filter(id => ['learning', 'mastered'].includes(status(P[id])) && (P[id].lg || 0) >= 3).sort((a, b) => (P[b].s || 0) - (P[a].s || 0));
    if (name === 'star') return this.starred();
    return [];
  },
  isSeen(id) { const p = this.state.p[id]; return !!(p && p.st); },
  seen() { return Object.keys(this.state.p).filter(id => this.isSeen(id) && this.byId.has(id)); },
  byStatus(st) { return this.seen().filter(id => status(this.state.p[id]) === st); },
  starred() { return Object.keys(this.state.p).filter(id => this.state.p[id].star && this.byId.has(id)); },
  difficult() {
    return this.seen().filter(id => ['hard', 'shaky'].includes(status(this.state.p[id])))
      .sort((a, b) => weakness(this.state.p[b]) - weakness(this.state.p[a]));
  },
  deckProgress(deck) {
    const ids = this.cards.filter(deck.f).map(c => c.id);
    let g = 0, h = 0, r = 0, seen = 0;
    for (const id of ids) {
      const p = this.state.p[id]; if (!p || !p.st) continue;
      seen++; const s = status(p);
      if (s === 'mastered' || s === 'learning') g++; else if (s === 'shaky') h++; else r++;
    }
    return { total: ids.length, seen, g, h, r };
  },
  streak() {
    let n = 0; const d = new Date();
    if (!this.state.log[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (this.state.log[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  },
  forecast(days = 7) {
    const out = Array(days).fill(0); const sod = startOfDay();
    for (const p of Object.values(this.state.p)) {
      if (!p.st || !p.due) continue;
      const i = Math.max(0, Math.floor((p.due - sod) / 864e5));
      if (i < days) out[i]++;
    }
    return out;
  },

  exportJSON() { return JSON.stringify({ app: 'sacou', v: 1, at: new Date().toISOString(), ...this.state }); },
  importJSON(txt) {
    const s = JSON.parse(txt);
    if (s.app !== 'sacou' || typeof s.p !== 'object') throw new Error('Arquivo de backup inválido');
    this.state = { settings: { ...DEFAULTS, ...s.settings }, p: s.p || {}, log: s.log || {}, order: {} };
    this.save();
  },
  wipe() { this.state = { settings: { ...this.state.settings }, p: {}, log: {}, order: {} }; this.save(); },
};

export function weakness(p) {
  if (!p) return 0;
  const tot = (p.k || 0) + (p.h || 0) + (p.n || 0) || 1;
  return ((p.n || 0) * 2 + (p.h || 0)) / tot + (p.lapses || 0) * 0.3 + (p.lg === 1 ? 1 : 0);
}
export function dayKey(d = new Date()) {
  d = new Date(d); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
