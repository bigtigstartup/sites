import { store, CATS, DECKS, dayKey, weakness } from './store.js';
import { review, status, STATUS, nextLabel, startOfDay } from './srs.js';
import { speak, canSpeak, haptic, sound, confetti, ripple, isNative, plugin } from './fx.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = n => n.toLocaleString('pt-BR');
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").trim();
const card = id => store.byId.get(id);
const short = c => c.s[0][1];
const ICON = {
  speak: '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
};

const LISTS = [
  { id: 'priority', name: 'Alta prioridade', desc: 'errou ou ficou inseguro recentemente — revise primeiro', emoji: '🔴', c: 'var(--bad)', empty: 'Nada urgente agora. Mandou bem!' },
  { id: 'errors', name: 'Tudo que eu errei', desc: 'toda carta que já levou “não sabia”', emoji: '❌', c: '#ff8a65', empty: 'Você ainda não errou nenhuma carta.' },
  { id: 'guessed', name: 'Inseguro', desc: 'respondeu sem certeza? reforce aqui', emoji: '🤔', c: 'var(--hard)', empty: 'Nenhuma carta marcada como inseguro ainda.' },
  { id: 'known', name: 'Já sei', desc: 'cartas que você está acertando', emoji: '✅', c: 'var(--good)', empty: 'Quando você marcar “sabia”, as cartas aparecem aqui.' },
];
function listsHTML() {
  return `<div class="lists">${LISTS.map(l => { const n = store.list(l.id).length; return `
    <div class="lst" style="--c:${l.c}"><span class="n">${fmt(n)}</span><b>${l.emoji} ${l.name}</b><span>${l.desc}</span>
      <div class="acts"><button class="btn sm" data-review="${l.id}" ${n ? '' : 'disabled'}>Revisar</button><button class="btn sm ghost" data-view="${l.id}">Ver</button></div></div>`; }).join('')}</div>`;
}

/* ---------------- overlays + história (botão voltar do Android / navegador) ---------------- */
const overlays = [];
function pushOverlay(close) { overlays.push(close); history.pushState({ ov: overlays.length }, ''); }
function popOverlay() { if (overlays.length) history.back(); }
addEventListener('popstate', () => {
  if (overlays.length) { overlays.pop()(); return; }
  route();
});

function toast(msg, ms = 2200) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  $('#toast-root').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

/* ---------------- roteamento das abas ---------------- */
const VIEWS = { home: viewHome, study: viewStudy, explore: viewExplore, stats: viewStats, settings: viewSettings };
const ORDER = Object.keys(VIEWS);
let current = 'home';
function route() {
  const name = (location.hash.slice(1) || 'home');
  render(VIEWS[name] ? name : 'home');
}
function go(name) { if (name === current) return render(name); location.hash = name; }
function render(name) {
  const back = ORDER.indexOf(name) < ORDER.indexOf(current);
  current = name;
  const v = $('#view');
  v.className = 'view'; void v.offsetWidth; v.classList.add(back ? 'enter-back' : 'enter');
  v.innerHTML = '';
  VIEWS[name](v);
  $$('.tab').forEach(t => t.dataset.nav === name ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
  window.scrollTo({ top: 0 });
}

/* ---------------- INÍCIO ---------------- */
function viewHome(v) {
  const due = store.due().length, nl = store.newLeft();
  const L = store.state.log[dayKey()] || { r: 0 };
  const goal = L.r + due + nl, pct = goal ? Math.round(L.r / goal * 100) : 100;
  const streak = store.streak(), diff = store.difficult().length;
  const greet = (h => h < 5 ? 'Boa madrugada' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite')(new Date().getHours());
  const w = wordOfDay();
  v.innerHTML = `
  <div class="top">
    <div><p class="eyebrow">${greet}</p><h1 class="title">Bora <em>revisar</em>?</h1></div>
    <span class="streak" title="Dias seguidos"><span class="fl">🔥</span>${streak}</span>
  </div>
  <div class="stagger">
    <section class="hero">
      <div class="hero-row">
        <div class="ring"><svg viewBox="0 0 100 100"><circle class="bgc" cx="50" cy="50" r="42"/><circle class="fgc" cx="50" cy="50" r="42" stroke-dasharray="264" stroke-dashoffset="264"/></svg><b><span data-count="${pct}">0</span>%<small>hoje</small></b></div>
        <div>
          <h1>${due + nl ? 'Sua revisão de hoje' : 'Tudo em dia! 🎉'}</h1>
          <p>${due ? `<b>${fmt(due)}</b> para revisar` : 'Nada atrasado'} · <b>${nl}</b> novas · ${fmt(L.r)} feitas hoje</p>
        </div>
      </div>
      <button class="btn" data-act="go-flash">${ICON.play}${due + nl ? 'Começar revisão' : 'Estudar +10 novas'}</button>
    </section>

    <h2 class="h2">Modos de revisão</h2>
    <div class="grid2 grid-modes">
      ${modeTile('flash', '🃏', 'Flashcards', 'O principal: vire, avalie e o app agenda a próxima revisão', '#3d8bff', true)}
      ${modeTile('quiz', '🎯', 'Quiz', 'Múltipla escolha', '#8b7cff')}
      ${modeTile('write', '⌨️', 'Escrever', 'Digite em inglês', '#3ddc97')}
      ${modeTile('listen', '🎧', 'Ouvir', 'Escute e entenda', '#5ac8fa')}
      ${modeTile('match', '🔗', 'Combinar', 'Ligue os pares', '#f78fb3')}
      ${modeTile('lightning', '⚡', 'Relâmpago', '60 segundos', '#ffc24b')}
      ${modeTile('feynman', '🧠', 'Explicar (Feynman)', 'Explique com suas palavras', '#a78bfa')}
    </div>

    <h2 class="h2">Suas listas de revisão</h2>
    ${listsHTML()}

    ${w ? `<h2 class="h2">Expressão do dia</h2>
    <section class="panel wotd" data-open="${esc(w.id)}" role="button" tabindex="0">
      <span class="pill" style="color:${CATS[w.c].color}">${CATS[w.c].emoji} ${CATS[w.c].label}</span>
      <div class="term">${esc(w.t)}</div>
      <p>${esc(short(w))}</p>
      ${w.e ? `<p class="ex">${esc(w.e)}</p>` : ''}
    </section>` : ''}

    <h2 class="h2">Seus baralhos <small><a href="#study">editar</a></small></h2>
    <div>${DECKS.filter(d => store.settings.decks.includes(d.id)).map(deckRow).join('') || '<p class="muted">Escolha baralhos na aba Estudar.</p>'}</div>
  </div>`;
  requestAnimationFrame(() => {
    const c = $('.fgc', v); if (c) c.style.strokeDashoffset = 264 - 264 * pct / 100;
    countUp($$('[data-count]', v));
  });
}
function modeTile(id, em, name, sub, color, big) {
  return `<button class="mode${big ? ' big' : ''}" data-mode="${id}" style="--c:${color}"><span class="ic">${em}</span><span><b>${name}</b><br><span>${sub}</span></span></button>`;
}
function deckRow(d, opts = {}) {
  const p = store.deckProgress(d), t = p.total || 1;
  return `<button class="deck" ${opts.toggle ? `aria-pressed="${store.settings.decks.includes(d.id)}" data-toggle="${d.id}"` : `data-deck="${d.id}"`}>
    <span class="em">${d.emoji}</span>
    <span class="info"><b>${d.name}</b><span>${fmt(p.seen)} de ${fmt(p.total)} vistas · ${esc(d.desc)}</span>
      <span class="bar"><i class="g" style="width:${p.g / t * 100}%"></i><i class="h" style="width:${p.h / t * 100}%"></i><i class="r" style="width:${p.r / t * 100}%"></i></span></span>
    ${opts.toggle ? `<span class="check">${ICON.check}</span>` : ''}
  </button>`;
}
function wordOfDay() {
  const pool = store.cards.filter(c => c.k && (c.c === 'expr' || c.c === 'giria' || c.c === 'idiom'));
  if (!pool.length) return null;
  const d = Math.floor(startOfDay() / 864e5);
  return pool[(d * 7919) % pool.length];
}
function countUp(els) {
  els.forEach(el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = 900;
    const step = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ---------------- ESTUDAR (baralhos) ---------------- */
function viewStudy(v) {
  const sel = store.settings.decks;
  v.innerHTML = `
  <div class="top"><div><p class="eyebrow">Baralhos</p><h1 class="title">O que você quer <em>aprender</em>?</h1></div></div>
  <p class="muted small">Marque os baralhos de onde saem as cartas novas de cada dia. As revisões das cartas que você já viu aparecem sempre, de qualquer baralho.</p>
  <h2 class="h2">Suas listas de revisão</h2>${listsHTML()}
  <div class="grid2" style="margin-top:12px">
    <button class="mode" data-review="star" style="--c:var(--hard)"><span class="ic">⭐</span><b>Favoritas</b><span>${store.starred().length} cartas</span></button>
    <button class="mode" data-deck="vocab" style="--c:var(--accent)"><span class="ic">🚀</span><b>Vocabulário</b><span>${fmt(store.deckCount.vocab)} palavras · estudar agora</span></button>
  </div>
  <h2 class="h2">Gírias e expressões <small>${sel.length} ativos</small></h2>
  <div class="stagger">${DECKS.slice(0, 6).map(d => deckRow(d, { toggle: true })).join('')}</div>
  <h2 class="h2">Palavras por frequência</h2>
  <div class="stagger">${DECKS.slice(6, 13).map(d => deckRow(d, { toggle: true })).join('')}</div>
  <h2 class="h2">Dicionário completo</h2>
  <div class="stagger">${DECKS.slice(13).map(d => deckRow(d, { toggle: true })).join('')}</div>
  <p class="footer-note">Toque e segure um baralho para estudar só ele agora.</p>`;
}

/* ---------------- EXPLORAR ---------------- */
const FILTERS = [['all', 'Tudo'], ['expr', '💬 Conversa'], ['giria', '🔥 Gírias'], ['colloc', '🔗 Combinações'], ['phrasal', '🧩 Phrasal verbs'], ['idiom', '🎭 Expressões'], ['abrev', '📱 Abreviações'], ['word', '📖 Palavras'], ['form', '🔁 Flexões'], ['priority', '🔴 Alta prioridade'], ['errors', '❌ Errei'], ['guessed', '🤔 Inseguro'], ['known', '✅ Já sei'], ['star', '⭐ Favoritas'], ['seen', '✓ Estudadas']];
let exState = { q: '', f: 'all' };
function viewExplore(v) {
  v.innerHTML = `
  <div class="search">
    <div class="field">${ICON.search}<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Buscar em ${fmt(store.cards.length)} itens (inglês ou português)" value="${esc(exState.q)}" aria-label="Buscar"></div>
    <div class="chips" role="toolbar" style="margin-top:10px">${FILTERS.map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${exState.f === k}">${l}</button>`).join('')}</div>
  </div>
  <p class="muted small" id="ex-count" style="margin:4px 2px 10px"></p>
  <div class="list" id="ex-list"></div>
  <div id="ex-more" style="height:40px"></div>`;
  const q = $('#q', v); let t;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { exState.q = q.value; runSearch(); }, 160); });
  $$('.chip', v).forEach(b => b.addEventListener('click', () => {
    exState.f = b.dataset.f; $$('.chip', v).forEach(x => x.setAttribute('aria-pressed', x === b)); runSearch();
    b.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
  }));
  runSearch();
}
let exResults = [], exShown = 0, exObs;
function runSearch() {
  const q = norm(exState.q), f = exState.f;
  let pool;
  if (LISTS.some(l => l.id === f) || f === 'star') pool = store.list(f).map(card);
  else if (f === 'seen') pool = store.seen().map(card);
  else pool = f === 'all' ? store.cards : store.cards.filter(c => c.c === f);
  if (q) {
    const a = [], b = [], c2 = [];
    for (const c of pool) {
      if (c.lc === q || c.lc.startsWith(q)) a.push(c);
      else if (c.lc.includes(q)) b.push(c);
      else if (q.length > 2 && c.ml.includes(q)) c2.push(c);
    }
    a.sort((x, y) => (x.lc === q ? -1 : 0) - (y.lc === q ? -1 : 0) || x.t.length - y.t.length);
    pool = a.concat(b, c2);
  }
  exResults = pool; exShown = 0;
  $('#ex-list').innerHTML = '';
  $('#ex-count').textContent = pool.length ? `${fmt(pool.length)} ${pool.length === 1 ? 'resultado' : 'resultados'}` : '';
  if (!pool.length) $('#ex-list').innerHTML = `<div class="empty"><div class="big">🔍</div>${(LISTS.find(l => l.id === f) || {}).empty || (f === 'star' ? 'Toque na ⭐ de uma carta para favoritá-la.' : 'Nada encontrado.')}</div>`;
  moreResults();
  exObs && exObs.disconnect();
  exObs = new IntersectionObserver(e => e[0].isIntersecting && moreResults(), { rootMargin: '400px' });
  exObs.observe($('#ex-more'));
}
function moreResults() {
  if (exShown >= exResults.length) return;
  const slice = exResults.slice(exShown, exShown + 40); exShown += slice.length;
  $('#ex-list').insertAdjacentHTML('beforeend', slice.map(itemRow).join(''));
}
function itemRow(c) {
  const st = store.status(c.id), S = STATUS[st];
  return `<button class="item" data-open="${esc(c.id)}"><span class="dot ${S.cls}" title="${S.label}"></span><span class="tx"><b>${esc(c.t)}</b><span>${esc(c.m)}</span></span><span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].label}</span></button>`;
}

/* ---------------- detalhes da carta (sheet) ---------------- */
function openCard(id) {
  const c = card(id); if (!c) return;
  const root = $('#sheet-root');
  const draw = () => {
    const p = store.prog(id) || {}, st = store.status(id), S = STATUS[st];
    return `<div class="grab"></div>
    <div class="row"><span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].emoji} ${CATS[c.c].label}</span><span class="pill ${S.cls}">${S.label}</span>${c.c === 'word' ? `<span class="pill">#${fmt(c.rank + 1)} mais usada</span>` : ''}</div>
    <div class="row" style="justify-content:space-between;margin-top:12px;flex-wrap:nowrap">
      <h2 class="term">${esc(c.t)}</h2>
      <div class="row" style="flex-wrap:nowrap">${canSpeak() ? `<button class="iconbtn" data-say="${esc(c.t)}" aria-label="Ouvir">${ICON.speak}</button>` : ''}<button class="iconbtn${p.star ? ' on' : ''}" data-star aria-label="Favoritar">${ICON.star}</button></div>
    </div>
    ${sensesHTML(c)}
    ${exampleHTML(c)}
    <div class="meta">
      <div><b style="color:var(--good)">${p.k || 0}</b><span>Sabia</span></div>
      <div><b style="color:var(--hard)">${p.h || 0}</b><span>Inseguro</span></div>
      <div><b style="color:var(--bad)">${p.n || 0}</b><span>Não sabia</span></div>
      <div><b>${p.st ? nextLabel(p) : '—'}</b><span>Próxima</span></div>
    </div>
    <div class="actions">
      <button class="btn" data-studynow>${ICON.play}Estudar agora</button>
      <button class="btn ghost" data-mark>🎯 Marcar difícil</button>
    </div>
    ${p.st ? `<button class="easy" data-reset style="margin-top:14px">Zerar progresso desta carta</button>` : ''}`;
  };
  root.innerHTML = `<div class="scrim"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(c.t)}">${draw()}</div>`;
  const sheet = $('.sheet', root);
  const close = () => {
    sheet.classList.add('out'); $('.scrim', root).classList.add('out');
    setTimeout(() => { root.innerHTML = ''; if (current !== 'explore') render(current); else refreshList(); }, 280);
  };
  pushOverlay(close);
  $('.scrim', root).onclick = popOverlay;
  sheet.addEventListener('click', e => {
    if (e.target.closest('[data-star]')) { const on = store.toggleStar(id); haptic(); toast(on ? '⭐ Adicionada às favoritas' : 'Removida das favoritas'); sheet.innerHTML = draw(); }
    else if (e.target.closest('[data-mark]')) { store.markHard(id); haptic('warning'); toast('🎯 Marcada como difícil — vai aparecer na próxima revisão'); sheet.innerHTML = draw(); }
    else if (e.target.closest('[data-reset]')) { store.reset(id); toast('Progresso zerado'); sheet.innerHTML = draw(); }
    else if (e.target.closest('[data-studynow]')) { popOverlay(); setTimeout(() => startFlash({ ids: [id], title: c.t }), 320); }
  });
  dragToClose(sheet);
  if (store.settings.autoSpeak && canSpeak()) speak(c.t);
}
function refreshList() { const l = $('#ex-list'); if (!l) return; $$('.item', l).forEach(el => { const c = card(el.dataset.open); if (c) el.outerHTML = itemRow(c).replace('class="item"', 'class="item" style="animation:none"'); }); }
function dragToClose(sheet) {
  let y0 = null, dy = 0;
  sheet.addEventListener('touchstart', e => { if (sheet.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; sheet.style.transition = 'none'; }, { passive: true });
  sheet.addEventListener('touchend', () => { if (y0 === null) return; sheet.style.transition = 'transform .3s var(--ease)'; if (dy > 120) popOverlay(); else sheet.style.transform = ''; y0 = null; dy = 0; });
}
function sensesHTML(c) {
  return `<ul class="senses">${c.s.map(([pos, pt, en]) => `<li>${pos ? `<span class="pos">${esc(pos)}</span>` : ''}${esc(pt)}${en ? `<span class="en">${esc(en)}</span>` : ''}</li>`).join('')}</ul>`;
}
function exampleHTML(c) {
  if (!c.e) return '';
  return `<div class="example">${canSpeak() ? `<button class="iconbtn" data-say="${esc(c.e)}" aria-label="Ouvir exemplo">${ICON.speak}</button>` : ''}<p>${esc(c.e)}</p>${c.x ? `<span>${esc(c.x)}</span>` : ''}</div>`;
}

/* ---------------- PROGRESSO ---------------- */
function viewStats(v) {
  const seen = store.seen(), st = { new: 0, hard: 0, shaky: 0, learning: 0, mastered: 0 };
  seen.forEach(id => st[store.status(id)]++);
  const log = store.state.log; let tot = 0, ok = 0;
  Object.values(log).forEach(l => { tot += l.r; ok += l.g; });
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { d, l: log[dayKey(d)] || { r: 0, g: 0, h: 0, b: 0 } }; });
  const max = Math.max(5, ...days.map(x => x.l.r));
  const heat = [...Array(105)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 104 + i); const r = (log[dayKey(d)] || {}).r || 0; return r ? Math.min(4, Math.ceil(r / 15)) : 0; });
  const fc = store.forecast(7), fmax = Math.max(5, ...fc);
  const diff = store.difficult().slice(0, 12);
  const mins = Math.round(Object.values(log).reduce((a, l) => a + (l.ms || 0), 0) / 60000);
  v.innerHTML = `
  <div class="top"><div><p class="eyebrow">Progresso</p><h1 class="title">Seu <em>inglês</em> em números</h1></div></div>
  <div class="grid2 stagger">
    <div class="stat"><b>🔥 <span data-count="${store.streak()}">0</span></b><span>dias seguidos</span></div>
    <div class="stat"><b data-count="${seen.length}">0</b><span>cartas estudadas</span></div>
    <div class="stat g"><b data-count="${st.mastered}">0</b><span>dominadas (21+ dias)</span></div>
    <div class="stat r"><b data-count="${st.hard + st.shaky}">0</b><span>com dificuldade</span></div>
    <div class="stat"><b>${tot ? Math.round(ok / tot * 100) : 0}%</b><span>de “sabia” no total</span></div>
    <div class="stat"><b data-count="${mins}">0</b><span>minutos estudando</span></div>
  </div>

  <h2 class="h2">Últimos 14 dias <small>${fmt(days.reduce((a, x) => a + x.l.r, 0))} revisões</small></h2>
  <div class="panel">
    <div class="chart">${days.map((x, i) => `<div class="col" style="height:${Math.max(3, x.l.r / max * 100)}%;animation-delay:${i * 30}ms" title="${x.l.r} revisões"><i style="flex:${x.l.g || 0};background:var(--good)"></i><i style="flex:${x.l.h || 0};background:var(--hard)"></i><i style="flex:${x.l.b || 0};background:var(--bad)"></i></div>`).join('')}</div>
    <div class="chart-x"><span>${days[0].d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span><span>hoje</span></div>
    <div class="legend"><span><i class="dot g"></i>Sabia</span><span><i class="dot h"></i>Inseguro</span><span><i class="dot r"></i>Não sabia</span></div>
  </div>

  <h2 class="h2">Estado das cartas</h2>
  <div class="panel">
    <div class="bar" style="height:14px;margin:0">${seen.length ? `<i class="g" style="width:${st.mastered / seen.length * 100}%"></i><i style="width:${st.learning / seen.length * 100}%;background:var(--accent2)"></i><i class="h" style="width:${st.shaky / seen.length * 100}%"></i><i class="r" style="width:${st.hard / seen.length * 100}%"></i>` : ''}</div>
    <div class="legend"><span><i class="dot g"></i>Dominadas ${st.mastered}</span><span><i class="dot n"></i>Aprendendo ${st.learning}</span><span><i class="dot h"></i>Inseguro ${st.shaky}</span><span><i class="dot r"></i>Difíceis ${st.hard}</span></div>
  </div>

  <h2 class="h2">Próximos 7 dias <small>revisões agendadas</small></h2>
  <div class="panel">
    <div class="chart" style="height:90px">${fc.map((n, i) => `<div class="col" style="height:${Math.max(3, n / fmax * 100)}%;animation-delay:${i * 40}ms" title="${n}"><i style="flex:1;background:var(--accent2)"></i></div>`).join('')}</div>
    <div class="chart-x">${fc.map((n, i) => `<span>${i === 0 ? 'hoje' : new Date(Date.now() + i * 864e5).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}<br><b>${n}</b></span>`).join('')}</div>
  </div>

  <h2 class="h2">Atividade <small>15 semanas</small></h2>
  <div class="panel"><div class="heat">${heat.map(l => `<i data-l="${l}"></i>`).join('')}</div></div>

  <h2 class="h2">Mais difíceis ${diff.length ? '<small><button class="btn sm ghost" data-review="priority">Revisar</button></small>' : ''}</h2>
  <div class="list">${diff.length ? diff.map(id => itemRow(card(id))).join('') : '<div class="empty"><div class="big">🌱</div>Quando você marcar “não sabia” ou “inseguro”, as cartas aparecem aqui.</div>'}</div>`;
  countUp($$('[data-count]', v));
}

/* ---------------- AJUSTES ---------------- */
function viewSettings(v) {
  const s = store.settings;
  const step = (k, label, sub, min, max, inc) => `<div class="set"><span class="lb">${label}<small>${sub}</small></span><div class="stepper" data-step="${k}" data-min="${min}" data-max="${max}" data-inc="${inc}"><button aria-label="Diminuir">−</button><output>${s[k]}</output><button aria-label="Aumentar">+</button></div></div>`;
  const sw = (k, label, sub) => `<div class="set"><label for="sw-${k}">${label}<small>${sub}</small></label><span class="switch"><input type="checkbox" id="sw-${k}" data-sw="${k}" ${s[k] ? 'checked' : ''}><span></span></span></div>`;
  const sel = (k, label, sub, opts) => `<div class="set"><label for="sel-${k}">${label}<small>${sub}</small></label><select id="sel-${k}" data-sel="${k}">${opts.map(([val, l]) => `<option value="${val}" ${String(s[k]) === String(val) ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  v.innerHTML = `
  <div class="top"><div><p class="eyebrow">Ajustes</p><h1 class="title">Do <em>seu</em> jeito</h1></div></div>
  <h2 class="h2">Estudo</h2>
  <div>${step('newPerDay', 'Cartas novas por dia', 'Quantas palavras inéditas entram por dia', 0, 200, 5)}
  ${step('sessionSize', 'Tamanho da sessão', 'Cartas por rodada de flashcards', 10, 200, 10)}
  ${sel('dir', 'Frente do cartão', 'O que aparece primeiro', [['en', 'Inglês → Português'], ['pt', 'Português → Inglês'], ['mix', 'Misturado']])}
  ${sel('schedule', 'Agenda de revisão', 'Quando cada carta volta depois de “Sabia”', [['137', '1 → 3 → 7 → 14 → 30 dias (padrão)'], ['fsrs', 'Automática (FSRS, se adapta a você)']])}
  ${sel('retention', 'Meta de memória (só na automática)', 'Mais alta = revisões mais frequentes', [[0.85, '85% (menos revisões)'], [0.9, '90% (recomendado)'], [0.95, '95% (mais revisões)']])}</div>
  <h2 class="h2">Áudio e sensações</h2>
  <div>${sw('autoSpeak', 'Pronúncia automática', 'Fala a palavra ao mostrar a carta')}
  ${sel('accent', 'Sotaque', 'Voz da pronúncia', [['en-US', '🇺🇸 Americano'], ['en-GB', '🇬🇧 Britânico'], ['en-AU', '🇦🇺 Australiano']])}
  ${sel('rate', 'Velocidade da voz', '', [[0.7, 'Devagar'], [0.9, 'Normal'], [1.1, 'Rápida']])}
  ${sw('sound', 'Sons', 'Efeitos ao responder')}
  ${sw('haptics', 'Vibração', 'Feedback tátil')}
  <div class="set"><span class="lb">Testar voz<small>${canSpeak() ? 'Toque para ouvir' : 'Seu navegador não tem voz em inglês'}</small></span><button class="iconbtn" data-say="Fair enough, no worries!" aria-label="Testar voz">${ICON.speak}</button></div></div>
  <h2 class="h2">Aparência</h2>
  <div>${sel('theme', 'Tema', '', [['auto', 'Automático'], ['dark', 'Escuro'], ['light', 'Claro']])}</div>
  <h2 class="h2">Seus dados</h2>
  <p class="muted small" style="margin-bottom:10px">Seu progresso fica salvo neste aparelho. Faça backup para levar para outro celular ou navegador.</p>
  <div class="grid2"><button class="btn ghost sm" data-export>⬇️ Exportar backup</button><button class="btn ghost sm" data-import>⬆️ Importar backup</button></div>
  <button class="btn danger sm" data-wipe style="width:100%;margin-top:10px">Apagar todo o progresso</button>
  <input type="file" id="imp" accept="application/json,.json" hidden>
  <p class="footer-note">Sacou? · ${fmt(store.cards.length)} itens · repetição espaçada FSRS<br>Dicionário: Wiktionary/Wikcionário (CC BY-SA 4.0) via @langle/en-pt · frequências: wordfreq · gírias e expressões: curadoria própria.<br>Fontes: Plus Jakarta Sans e Fraunces (OFL).</p>`;
  v.addEventListener('click', e => {
    const b = e.target.closest('.stepper button'); if (!b) return;
    const st = b.parentElement, k = st.dataset.step, inc = +st.dataset.inc * (b === st.firstElementChild ? -1 : 1);
    const val = Math.min(+st.dataset.max, Math.max(+st.dataset.min, store.settings[k] + inc));
    store.set(k, val); $('output', st).textContent = val; haptic();
  });
  v.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.sw) store.set(t.dataset.sw, t.checked);
    if (t.dataset.sel) { const k = t.dataset.sel; store.set(k, ['rate', 'retention'].includes(k) ? +t.value : t.value); if (k === 'theme') applyTheme(); }
    haptic();
  });
  $('[data-export]', v).onclick = exportBackup;
  $('[data-import]', v).onclick = () => $('#imp').click();
  $('#imp', v).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { store.importJSON(await f.text()); toast('✅ Backup importado'); render('settings'); } catch (err) { toast('❌ ' + err.message); }
  };
  $('[data-wipe]', v).onclick = e => {
    const b = e.currentTarget;
    if (b.dataset.armed) { store.wipe(); toast('Progresso apagado'); render('settings'); return; }
    b.dataset.armed = '1'; b.textContent = 'Toque de novo para confirmar (não dá para desfazer)'; haptic('warning');
    setTimeout(() => { if (document.body.contains(b)) { delete b.dataset.armed; b.textContent = 'Apagar todo o progresso'; } }, 4000);
  };
}
async function exportBackup() {
  const data = store.exportJSON(), name = `sacou-backup-${dayKey()}.json`;
  const fs = isNative() && plugin('Filesystem'), share = isNative() && plugin('Share');
  if (fs && share) {
    try {
      const r = await fs.writeFile({ path: name, data, directory: 'CACHE', encoding: 'utf8' });
      await share.share({ title: 'Backup do Sacou?', url: r.uri }); return;
    } catch (e) { console.warn(e); }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Backup baixado');
}
function applyTheme() {
  const t = store.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  $('meta[name=theme-color]').content = bg;
  const sb = isNative() && plugin('StatusBar');
  if (sb) { const dark = matchMedia('(prefers-color-scheme: dark)').matches ? t !== 'light' : t === 'dark'; sb.setStyle({ style: dark ? 'DARK' : 'LIGHT' }).catch(() => {}); sb.setBackgroundColor && sb.setBackgroundColor({ color: bg }).catch(() => {}); }
}

/* ================= SESSÕES ================= */
function openSession(build) {
  const el = document.createElement('div'); el.className = 'session'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  document.body.appendChild(el); $('.tabbar').classList.add('hide');
  let onKey = null;
  const api = {
    el,
    setKeys(fn) { onKey = fn; },
    close() { popOverlay(); },
  };
  const keyH = e => { if (e.key === 'Escape') return api.close(); onKey && onKey(e); };
  addEventListener('keydown', keyH);
  pushOverlay(() => {
    removeEventListener('keydown', keyH);
    el.classList.add('out'); $('.tabbar').classList.remove('hide');
    try { speechSynthesis.cancel(); } catch { }
    setTimeout(() => { el.remove(); render(current); }, 330);
  });
  build(api);
  return api;
}
function topBar(title) {
  return `<div class="s-top"><button class="iconbtn" data-close aria-label="Fechar">${ICON.x}</button><div class="s-prog" role="progressbar" aria-label="${esc(title)}"><i style="width:0%"></i></div><span class="s-count">0/0</span></div>`;
}
function setProg(el, done, total) { $('.s-prog i', el).style.width = (total ? done / total * 100 : 0) + '%'; $('.s-count', el).textContent = `${Math.min(done, total)}/${total}`; }

function buildQueue(opts = {}) {
  if (opts.ids) return [...opts.ids];
  if (opts.source) { const ids = store.list(opts.source); return (opts.source === 'known' || opts.source === 'star' ? shuffle(ids) : ids).slice(0, store.settings.sessionSize); }
  const size = store.settings.sessionSize;
  let due = store.due(), news;
  if (opts.deck) {
    const d = DECKS.find(x => x.id === opts.deck);
    due = due.filter(id => d.f(card(id)));
    news = store.newCards(Math.min(size, Math.max(store.newLeft(), 10)) - Math.min(due.length, size), [d.id]);
  } else {
    due = due.slice(0, size);
    let n = Math.min(store.newLeft(), Math.max(0, size - due.length));
    if (opts.extra) n = Math.max(n, opts.extra);
    news = store.newCards(n);
  }
  due = due.slice(0, size);
  const q = []; let i = 0, j = 0;
  while (i < due.length || j < news.length) { // intercala 3 revisões : 1 nova
    for (let k = 0; k < 3 && i < due.length; k++) q.push(due[i++]);
    if (j < news.length) q.push(news[j++]);
  }
  return q;
}

/* ---------- FLASHCARDS ---------- */
function startFlash(opts = {}) {
  const queue = buildQueue(opts);
  if (!queue.length) { toast(opts.source ? ((LISTS.find(l => l.id === opts.source) || {}).empty || 'Nenhuma favorita ainda') : 'Nada para revisar — escolha mais baralhos'); return; }
  openSession(s => {
    const el = s.el, res = { g: 0, h: 0, b: 0, wrong: new Set(), t0: Date.now() };
    let total = queue.length, done = 0, cur = null, flipped = false, shownAt = 0, requeued = new Map(), undo = null;
    el.innerHTML = `${topBar('Flashcards')}<div class="s-tags"></div><div class="stage"></div><div class="controls"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el), controls = $('.controls', el);

    function next() {
      if (!queue.length) return finish();
      cur = queue.shift(); flipped = false; shownAt = Date.now();
      const c = card(cur), p = store.prog(cur), st = store.status(cur);
      const front = store.settings.dir === 'mix' ? (Math.random() < .5 ? 'en' : 'pt') : store.settings.dir;
      $('.s-tags', el).innerHTML = `<span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].emoji} ${CATS[c.c].label}</span><span class="pill ${STATUS[st].cls}">${STATUS[st].label}</span>${p && p.lapses ? `<span class="pill r">errou ${p.lapses}×</span>` : ''}${undo ? `<button class="pill" data-undo aria-label="Desfazer última resposta">↩ desfazer</button>` : ''}`;
      const ub = $('[data-undo]', el); if (ub) ub.onclick = doUndo;
      stage.innerHTML = `
      <div class="fc in" style="--cat:${CATS[c.c].color}" tabindex="0" aria-label="Carta. Toque para virar">
        <div class="stamp ok">SABIA</div><div class="stamp bad">NÃO SABIA</div><div class="stamp mid">INSEGURO</div>
        <div class="fc-inner">
          <div class="face front">
            <span class="cat">${front === 'en' ? 'O que significa?' : 'Como se diz em inglês?'}</span>
            ${front === 'en' && canSpeak() ? `<button class="iconbtn spk" data-say="${esc(c.t)}" aria-label="Ouvir">${ICON.speak}</button>` : ''}
            <div class="term${front === 'pt' ? ' pt' : ''}">${esc(front === 'en' ? c.t : c.s.slice(0, 2).map(x => x[1]).join(' · '))}</div>
            ${front === 'pt' && c.x ? `<p class="hint" style="font-style:italic">“${esc(c.x)}”</p>` : ''}
            <p class="hint">Toque para ver a resposta <kbd>espaço</kbd></p>
          </div>
          <div class="face back">
            <span class="cat">${CATS[c.c].label}</span>
            ${canSpeak() ? `<button class="iconbtn spk" data-say="${esc(c.t)}" aria-label="Ouvir">${ICON.speak}</button>` : ''}
            <div class="term">${esc(c.t)}</div>
            ${sensesHTML(c)}${exampleHTML(c)}
          </div>
        </div>
      </div>`;
      controls.innerHTML = `<div class="reveal"><button class="btn" data-flip>Mostrar resposta</button></div>`;
      $('[data-flip]', controls).onclick = flip;
      const fc = $('.fc', stage);
      fc.addEventListener('click', e => { if (e.target.closest('[data-say]')) return; if (!flipped) flip(); });
      swipe(fc);
      setProg(el, done, total);
      if (front === 'en' && store.settings.autoSpeak && canSpeak()) speak(c.t);
    }
    function flip() {
      if (flipped) return; flipped = true; haptic();
      $('.fc', stage).classList.add('flipped');
      const c = card(cur), p = store.prog(cur) || { st: 0 }, R = store.settings.retention;
      const pv = g => nextLabel(review(p, g, Date.now(), R, store.settings.schedule));
      controls.innerHTML = `<div class="answer">
        <button class="ans r" data-g="1"><span class="em">😵</span>Não sabia<small>${pv(1)}</small></button>
        <button class="ans h" data-g="2"><span class="em">🤔</span>Inseguro<small>${pv(2)}</small></button>
        <button class="ans g" data-g="3"><span class="em">😎</span>Sabia<small>${pv(3)}</small></button>
      </div><button class="easy" data-g="4">Fácil demais · ${pv(4)}</button>`;
      $$('[data-g]', controls).forEach(b => b.onclick = () => grade(+b.dataset.g));
      if (store.settings.dir !== 'en' && store.settings.autoSpeak && canSpeak()) speak(c.t);
    }
    function grade(g, dir) {
      const prev = store.prog(cur) ? { ...store.prog(cur) } : undefined, id = cur;
      store.grade(cur, g, Date.now() - shownAt);
      undo = { id, prev, g, queueSnap: [...queue], done, total, requeuedSnap: new Map(requeued) };
      if (g === 1) { res.b++; res.wrong.add(cur); } else if (g === 2) { res.h++; res.wrong.add(cur); } else res.g++;
      // reforço na mesma sessão
      const n = requeued.get(cur) || 0;
      if ((g === 1 && n < 3) || (g === 2 && n < 1)) {
        queue.splice(Math.min(queue.length, g === 1 ? 3 : 8), 0, cur); requeued.set(cur, n + 1); total++;
      }
      done++;
      sound(g >= 3 ? 'good' : g === 2 ? 'hard' : 'bad'); haptic(g >= 3 ? 'success' : g === 2 ? 'warning' : 'error');
      const fc = $('.fc', stage);
      const d = dir || (g === 1 ? 'left' : g === 2 ? 'up' : 'right');
      fc.classList.remove('in'); fc.classList.add('fly');
      fc.style.transform = d === 'left' ? 'translateX(-130%) rotate(-22deg)' : d === 'right' ? 'translateX(130%) rotate(22deg)' : 'translateY(-120%) scale(.9)';
      fc.style.opacity = '0';
      controls.innerHTML = '';
      setProg(el, done, total);
      setTimeout(next, 260);
    }
    function doUndo() {
      if (!undo) return;
      if (undo.prev) store.state.p[undo.id] = undo.prev; else delete store.state.p[undo.id];
      const L = store.state.log[dayKey()]; if (L) { L.r--; if (!undo.prev || !undo.prev.st) L.nw--; if (undo.g >= 3) L.g--; else if (undo.g === 2) L.h--; else L.b--; }
      store.save();
      if (undo.g >= 3) res.g--; else if (undo.g === 2) res.h--; else res.b--;
      queue.splice(0, queue.length, undo.id, ...undo.queueSnap);
      done = undo.done; total = undo.total; requeued = undo.requeuedSnap; undo = null;
      toast('↩️ Desfeito'); next();
    }
    function swipe(fc) {
      let x0, y0, dx = 0, dy = 0, active = false;
      fc.addEventListener('pointerdown', e => { if (!flipped || e.target.closest('button')) return; active = true; x0 = e.clientX; y0 = e.clientY; fc.setPointerCapture(e.pointerId); fc.classList.add('drag'); fc.classList.remove('back-to', 'in'); });
      fc.addEventListener('pointermove', e => {
        if (!active) return; dx = e.clientX - x0; dy = e.clientY - y0;
        fc.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 18}deg)`;
        const ok = $('.stamp.ok', fc), bad = $('.stamp.bad', fc), mid = $('.stamp.mid', fc);
        ok.style.opacity = Math.max(0, Math.min(1, dx / 110)); bad.style.opacity = Math.max(0, Math.min(1, -dx / 110));
        mid.style.opacity = Math.abs(dx) < 60 ? Math.max(0, Math.min(1, -dy / 110)) : 0;
      });
      const end = () => {
        if (!active) return; active = false; fc.classList.remove('drag');
        if (dx > 110) grade(3, 'right'); else if (dx < -110) grade(1, 'left'); else if (dy < -110 && Math.abs(dx) < 80) grade(2, 'up');
        else { fc.classList.add('back-to'); fc.style.transform = ''; $$('.stamp', fc).forEach(s => s.style.opacity = 0); }
        dx = dy = 0;
      };
      fc.addEventListener('pointerup', end); fc.addEventListener('pointercancel', end);
    }
    s.setKeys(e => {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipped ? null : flip(); }
      else if (flipped && ['1', '2', '3', '4'].includes(e.key)) grade(+e.key);
      else if (e.key === 'ArrowLeft' && flipped) grade(1); else if (e.key === 'ArrowRight' && flipped) grade(3); else if (e.key === 'ArrowUp' && flipped) grade(2);
      else if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || e.key === 'Backspace') doUndo();
    });
    function finish() {
      sound('done'); haptic('success'); confetti();
      const mins = Math.max(1, Math.round((Date.now() - res.t0) / 60000)), wrong = [...res.wrong];
      $('.s-tags', el).innerHTML = ''; setProg(el, 1, 1); $('.s-count', el).textContent = '✓';
      stage.innerHTML = ''; controls.innerHTML = '';
      el.insertAdjacentHTML('beforeend', '');
      stage.innerHTML = `<div class="done">
        <div class="big">${res.b + res.h === 0 ? '🏆' : res.g >= res.b ? '🎉' : '💪'}</div>
        <h2>${res.b + res.h === 0 ? 'Perfeito!' : 'Sessão concluída!'}</h2>
        <p class="muted">${done} respostas em ${mins} min · as cartas foram reagendadas</p>
        <div class="grid3">
          <div class="stat g"><b>${res.g}</b><span>Sabia</span></div>
          <div class="stat h"><b>${res.h}</b><span>Inseguro</span></div>
          <div class="stat r"><b>${res.b}</b><span>Não sabia</span></div>
        </div>
        ${wrong.length ? `<div class="donelist"><h3 class="h2">Para reforçar</h3><div class="list">${wrong.slice(0, 8).map(id => itemRow(card(id))).join('')}</div></div>
        <button class="btn" data-again>🎯 Revisar só as ${wrong.length} que errei ou fiquei inseguro</button>` : ''}
        <button class="btn ${wrong.length ? 'ghost' : ''}" data-more>Mais 10 cartas novas</button>
        <button class="btn ghost" data-close2>Voltar ao início</button>
      </div>`;
      $('[data-close2]', stage).onclick = s.close;
      $('[data-more]', stage).onclick = () => { s.close(); setTimeout(() => startFlash({ extra: 10 }), 380); };
      const ag = $('[data-again]', stage); if (ag) ag.onclick = () => { s.close(); setTimeout(() => startFlash({ ids: shuffle(wrong), title: 'Reforço' }), 380); };
      $$('[data-open]', stage).forEach(b => b.onclick = () => openCard(b.dataset.open));
    }
    el.addEventListener('click', e => { const sp = e.target.closest('[data-say]'); if (sp) { e.stopPropagation(); speak(sp.dataset.say); } });
    next();
  });
}

/* ---------- pool para jogos ---------- */
function gamePool(n, filter) {
  const seenSet = new Set(); const out = [];
  const add = ids => { for (const id of ids) { if (out.length >= n) break; if (!seenSet.has(id) && card(id) && (!filter || filter(card(id)))) { seenSet.add(id); out.push(id); } } };
  add(store.due()); add(store.difficult()); add(shuffle(store.seen()));
  if (out.length < n) add(store.newCards(n * 2));
  if (out.length < n) add(shuffle(store.cards.filter(c => c.k).map(c => c.id)));
  return shuffle(out.slice(0, n));
}
function distractors(c, k, key = short) {
  const same = store.cards.filter(x => x.c === c.c && x.id !== c.id && Math.abs(x.rank - c.rank) < 400 && key(x) !== key(c));
  const pool = same.length >= k ? same : store.cards.filter(x => x.c === c.c && x.id !== c.id);
  const out = new Map();
  while (out.size < k && pool.length) { const x = pool[Math.random() * pool.length | 0]; if (key(x) !== key(c)) out.set(key(x), x); }
  return [...out.values()];
}

/* ---------- QUIZ / OUVIR ---------- */
function startQuiz(kind = 'quiz') {
  if (kind === 'listen' && !canSpeak()) { toast('Seu navegador não tem voz em inglês. Tente no app Android ou no Chrome.'); return; }
  const ids = gamePool(10);
  openSession(s => {
    const el = s.el; let i = 0, score = 0, guess = false;
    el.innerHTML = `${topBar(kind)}<div class="s-tags"></div><div class="stage" style="align-content:center"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el);
    function q() {
      if (i >= ids.length) return done();
      const c = card(ids[i]); guess = false; const t0 = Date.now();
      const reverse = kind === 'quiz' && (store.settings.dir === 'pt' || (store.settings.dir === 'mix' && Math.random() < .5));
      const key = reverse ? (x => x.t) : short;
      const opts = shuffle([c, ...distractors(c, 3, key)]);
      $('.s-tags', el).innerHTML = `<span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].emoji} ${CATS[c.c].label}</span>`;
      stage.innerHTML = `<div style="width:100%">
        ${kind === 'listen' ? `<div class="q-card"><p class="muted small">Ouça e escolha o significado</p><button class="listen" data-play aria-label="Tocar de novo">${ICON.speak}</button><p class="muted small" style="margin-top:12px">toque para ouvir de novo</p></div>`
          : `<div class="q-card"><p class="muted small">${reverse ? 'Como se diz em inglês?' : 'O que significa?'}</p><div class="term${reverse ? ' pt' : ''}" style="margin-top:8px">${esc(reverse ? c.s.slice(0, 2).map(x => x[1]).join(' · ') : c.t)}</div></div>`}
        <div class="opts">${opts.map((o, k) => `<button class="opt" data-id="${esc(o.id)}"><span class="k">${k + 1}</span><span>${esc(key(o))}</span></button>`).join('')}</div>
        <label class="guess"><span class="switch"><input type="checkbox" id="guess"><span></span></span>Estou inseguro 🤔</label>
      </div>`;
      $('#guess', stage).onchange = e => { guess = e.target.checked; };
      const play = () => { const b = $('[data-play]', stage); b && b.classList.add('play'); speak(c.t).then(() => b && b.classList.remove('play')); };
      if (kind === 'listen') { $('[data-play]', stage).onclick = play; setTimeout(play, 350); }
      const answer = btn => {
        const ok = btn.dataset.id === c.id;
        $$('.opt', stage).forEach(b => { b.disabled = true; if (b.dataset.id === c.id) b.classList.add('right'); });
        if (!ok) btn.classList.add('wrong');
        const g = ok ? (guess ? 2 : 3) : 1;
        store.grade(c.id, g, Date.now() - t0); if (ok) score++;
        sound(ok ? 'good' : 'bad'); haptic(ok ? 'success' : 'error');
        if (kind !== 'listen' && !reverse) { /* fala a resposta para fixar */ }
        if (canSpeak() && store.settings.autoSpeak && kind !== 'listen') speak(c.t);
        i++; setProg(el, i, ids.length);
        setTimeout(q, ok ? 900 : 1900);
      };
      $$('.opt', stage).forEach(b => b.onclick = () => answer(b));
      s.setKeys(e => { const n = +e.key; if (n >= 1 && n <= 4) { const b = $$('.opt', stage)[n - 1]; b && !b.disabled && answer(b); } });
      setProg(el, i, ids.length);
    }
    function done() { endScreen(s, stage, score, ids.length, () => startQuiz(kind)); }
    q();
  });
}
function endScreen(s, stage, score, total, again, extra = '') {
  sound('done'); haptic('success'); if (score / total >= .7) confetti();
  const p = Math.round(score / total * 100);
  $('.s-tags', s.el).innerHTML = ''; $('.s-count', s.el).textContent = '✓';
  stage.innerHTML = `<div class="done"><div class="big">${p >= 90 ? '🏆' : p >= 70 ? '🎉' : p >= 40 ? '💪' : '🌱'}</div><h2>${score} de ${total}</h2><p class="muted">${p}% de acerto${extra}</p>
  <p class="muted small">Erros e respostas inseguras foram para a lista de dificuldades e vão voltar nas próximas revisões.</p>
  <button class="btn" data-again>Jogar de novo</button><button class="btn ghost" data-close2>Voltar</button></div>`;
  $('[data-close2]', stage).onclick = s.close;
  $('[data-again]', stage).onclick = () => { s.close(); setTimeout(again, 380); };
}

/* ---------- ESCREVER ---------- */
function lev(a, b) {
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
const simp = s => norm(s).replace(/[^a-z0-9' ]/g, '').replace(/\s+/g, ' ').trim();
/* ---------- FEYNMAN: explique com suas palavras ---------- */
function startFeynman() {
  const ids = gamePool(8);
  openSession(s => {
    const el = s.el; let i = 0, score = 0;
    el.innerHTML = `${topBar('Feynman')}<div class="s-tags"></div><div class="stage" style="align-content:center"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el);
    function q() {
      if (i >= ids.length) return endScreen(s, stage, score, ids.length, startFeynman, ' · explicadas com suas palavras');
      const c = card(ids[i]), t0 = Date.now();
      $('.s-tags', el).innerHTML = `<span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].emoji} ${CATS[c.c].label}</span>`;
      stage.innerHTML = `<div style="width:100%"><div class="q-card"><p class="muted small">Técnica Feynman: explique como se fosse para uma criança</p>
        <div class="term" style="margin-top:8px">${esc(c.t)}</div>${canSpeak() ? `<button class="iconbtn" data-say="${esc(c.t)}" style="margin:10px auto 0" aria-label="Ouvir">${ICON.speak}</button>` : ''}</div>
        <label class="small muted" for="fy" style="display:block;margin:16px 4px 6px">1. Escreva o que significa e quando você usaria (em português ou inglês):</label>
        <textarea id="fy" class="type-in" style="height:110px;padding:14px;font-size:16px;text-align:left;resize:none" placeholder="Ex.: é quando alguém concorda que algo é justo…"></textarea>
        <button class="btn" data-check style="width:100%;margin-top:10px">2. Comparar com a resposta</button></div>`;
      const ta = $('#fy', stage); setTimeout(() => ta.focus(), 300);
      const sb = $('[data-say]', stage); if (sb) sb.onclick = () => speak(c.t);
      $('[data-check]', stage).onclick = () => {
        const mine = ta.value.trim();
        stage.innerHTML = `<div style="width:100%"><div class="q-card" style="text-align:left"><div class="term" style="text-align:center">${esc(c.t)}</div>
          ${mine ? `<p class="small muted" style="margin-top:14px">Sua explicação</p><p style="font-size:16px;margin-top:4px">${esc(mine)}</p>` : ''}
          <p class="small muted" style="margin-top:14px">Resposta</p>${sensesHTML(c)}${exampleHTML(c)}</div>
          <p class="muted small" style="text-align:center;margin:14px 0 4px">3. Sua explicação estava certa? Onde travou, revise.</p>
          <div class="answer"><button class="ans r" data-g="1"><span class="em">😵</span>Errei</button><button class="ans h" data-g="2"><span class="em">🤔</span>Mais ou menos</button><button class="ans g" data-g="3"><span class="em">😎</span>Acertei</button></div></div>`;
        if (canSpeak() && store.settings.autoSpeak) speak(c.t);
        stage.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
          const g = +b.dataset.g; store.grade(c.id, g, Date.now() - t0); if (g >= 3) score++;
          sound(g >= 3 ? 'good' : g === 2 ? 'hard' : 'bad'); haptic(g >= 3 ? 'success' : 'warning');
          i++; setProg(el, i, ids.length); q();
        });
        stage.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
      };
      setProg(el, i, ids.length);
    }
    q();
  });
}

function startWrite() {
  const ids = gamePool(10);
  openSession(s => {
    const el = s.el; let i = 0, score = 0;
    el.innerHTML = `${topBar('Escrever')}<div class="s-tags"></div><div class="stage" style="align-content:center"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el);
    function q() {
      if (i >= ids.length) return endScreen(s, stage, score, ids.length, startWrite);
      const c = card(ids[i]), t0 = Date.now(); let hints = 0, answered = false;
      $('.s-tags', el).innerHTML = `<span class="pill" style="color:${CATS[c.c].color}">${CATS[c.c].emoji} ${CATS[c.c].label}</span>`;
      stage.innerHTML = `<div style="width:100%"><div class="q-card"><p class="muted small">Escreva em inglês</p><div class="term pt" style="margin-top:8px">${esc(c.s.slice(0, 2).map(x => x[1]).join(' · '))}</div>${c.x ? `<p class="hint" style="justify-content:center;font-style:italic">“${esc(c.x)}”</p>` : ''}</div>
      <form autocomplete="off"><input class="type-in" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Resposta em inglês" placeholder="${'_ '.repeat(Math.min(c.t.length, 14)).trim()}">
      <div class="feedback" aria-live="polite"></div>
      <div class="grid2" style="margin-top:10px"><button type="button" class="btn ghost sm" data-hint>💡 Dica</button><button type="button" class="btn ghost sm" data-skip>Não sei</button></div>
      <button class="btn" style="width:100%;margin-top:10px">Conferir</button></form></div>`;
      const inp = $('.type-in', stage), fb = $('.feedback', stage), form = $('form', stage);
      setTimeout(() => inp.focus(), 300);
      $('[data-hint]', stage).onclick = () => { hints++; inp.value = c.t.slice(0, Math.min(c.t.length - 1, hints * Math.max(1, Math.ceil(c.t.length / 5)))); inp.focus(); };
      const resolve = g => {
        answered = true; store.grade(c.id, g, Date.now() - t0); if (g >= 3) score++;
        sound(g >= 3 ? 'good' : g === 2 ? 'hard' : 'bad'); haptic(g >= 3 ? 'success' : g === 2 ? 'warning' : 'error');
        if (canSpeak()) speak(c.t);
        i++; setProg(el, i, ids.length);
        const btn = $('button:not([type])', form); btn.textContent = 'Continuar →';
        $$('[type=button]', form).forEach(b => b.disabled = true);
        if (g >= 3) setTimeout(() => answered && q(), 1100);
      };
      $('[data-skip]', stage).onclick = () => { inp.classList.add('wrong'); fb.innerHTML = `<span style="color:var(--bad)">A resposta era</span><span class="sol">${esc(c.t)}</span>`; resolve(1); };
      form.onsubmit = e => {
        e.preventDefault();
        if (answered) return q();
        const a = simp(inp.value), b = simp(c.t); if (!a) return;
        const dist = lev(a, b), tol = Math.max(1, Math.floor(b.length / 6));
        if (dist === 0) { inp.classList.add('right'); fb.innerHTML = `<span style="color:var(--good)">${hints ? 'Certo (com dica)' : 'Perfeito!'} 🎉</span>`; resolve(hints ? 2 : 3); }
        else if (dist <= tol) { inp.classList.add('close'); fb.innerHTML = `<span style="color:var(--hard)">Quase! O certo é</span><span class="sol">${esc(c.t)}</span>`; resolve(2); }
        else { inp.classList.add('wrong'); fb.innerHTML = `<span style="color:var(--bad)">Não foi dessa vez. É</span><span class="sol">${esc(c.t)}</span>`; resolve(1); }
      };
      setProg(el, i, ids.length);
    }
    q();
  });
}

/* ---------- COMBINAR ---------- */
function startMatch() {
  const rounds = 3, per = 5, ids = gamePool(rounds * per);
  if (ids.length < per) return toast('Estude algumas cartas primeiro');
  openSession(s => {
    const el = s.el; let r = 0, mistakes = 0; const t0 = Date.now();
    el.innerHTML = `${topBar('Combinar')}<div class="s-tags"></div><div class="stage" style="align-content:center"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el);
    function round() {
      const set = ids.slice(r * per, r * per + per).map(card);
      if (!set.length || r >= rounds) {
        const secs = Math.round((Date.now() - t0) / 1000), total = Math.min(ids.length, rounds * per);
        return endScreen(s, stage, Math.max(0, total - mistakes), total, startMatch, ` · ${secs}s · ${mistakes} erro${mistakes === 1 ? '' : 's'}`);
      }
      $('.s-tags', el).innerHTML = `<span class="pill">Rodada ${r + 1} de ${rounds}</span>`;
      const left = shuffle(set.map(c => ({ id: c.id, txt: c.t, en: 1 }))), right = shuffle(set.map(c => ({ id: c.id, txt: short(c).slice(0, 70) })));
      stage.innerHTML = `<div style="width:100%"><p class="muted small" style="text-align:center;margin-bottom:12px">Toque no inglês e depois no significado</p><div class="match">${left.map((a, k) => `<button class="tile en" data-id="${esc(a.id)}" data-side="l" style="grid-column:1;grid-row:${k + 1};animation-delay:${k * 40}ms">${esc(a.txt)}</button>`).join('')}${right.map((a, k) => `<button class="tile" data-id="${esc(a.id)}" data-side="r" style="grid-column:2;grid-row:${k + 1};animation-delay:${k * 40 + 20}ms">${esc(a.txt)}</button>`).join('')}</div></div>`;
      let sel = null, left2 = set.length;
      $$('.tile', stage).forEach(b => b.onclick = () => {
        if (!sel || sel.dataset.side === b.dataset.side) { $$('.tile.sel', stage).forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); haptic(); if (b.dataset.side === 'l' && canSpeak()) speak(b.textContent); return; }
        if (sel.dataset.id === b.dataset.id) {
          [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('ok'); }); sound('good'); haptic('success');
          store.tally(b.dataset.id, true);
          if (--left2 === 0) { r++; setProg(el, r, rounds); setTimeout(round, 650); }
        } else {
          mistakes++; [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 450); });
          store.tally(sel.dataset.side === 'l' ? sel.dataset.id : b.dataset.id, false); sound('bad'); haptic('error');
        }
        sel = null;
      });
      setProg(el, r, rounds);
    }
    round();
  });
}

/* ---------- RELÂMPAGO ---------- */
function startLightning() {
  const ids = gamePool(80);
  openSession(s => {
    const el = s.el; let score = 0, total = 0, combo = 0, best = 0, left = 60, i = 0, over = false;
    el.innerHTML = `${topBar('Relâmpago')}<div class="s-tags"></div><div class="stage" style="align-content:center"></div>`;
    $('[data-close]', el).onclick = s.close;
    const stage = $('.stage', el);
    stage.innerHTML = `<div style="width:100%"><div class="timer" aria-live="off">60</div><div class="q-card" style="margin-top:10px"><div class="term" id="lt-t"></div><p id="lt-m" style="margin-top:12px;font-size:18px;font-weight:600"></p></div>
      <p class="muted small" style="text-align:center;margin-top:10px">Esse significado está certo?</p>
      <div class="tf"><button class="ans r" data-v="0"><span class="em">✗</span>Errado</button><button class="ans g" data-v="1"><span class="em">✓</span>Certo</button></div></div>`;
    $('.s-count', el).textContent = '0 pts';
    let truth, curId;
    function q() {
      const c = card(ids[i++ % ids.length]); curId = c.id; truth = Math.random() < .5;
      const m = truth ? short(c) : short(distractors(c, 1)[0] || c);
      if (m === short(c)) truth = true;
      $('#lt-t').textContent = c.t; $('#lt-m').textContent = m;
      const qc = $('.q-card', stage); qc.style.animation = 'none'; void qc.offsetWidth; qc.style.animation = '';
    }
    function ans(v) {
      if (over) return; total++;
      const ok = (v === 1) === truth;
      if (ok) { score++; combo++; best = Math.max(best, combo); sound('good'); haptic(); if (combo % 5 === 0) { left += 3; toast(`🔥 Combo ×${combo}! +3s`, 1000); } }
      else { combo = 0; sound('bad'); haptic('error'); store.tally(curId, false); const qc = $('.q-card', stage); qc.style.animation = 'shake .4s'; }
      $('.s-count', el).textContent = `${score} pts`;
      setTimeout(q, ok ? 120 : 380);
    }
    $$('[data-v]', stage).forEach(b => b.onclick = () => ans(+b.dataset.v));
    s.setKeys(e => { if (e.key === 'ArrowLeft') ans(0); if (e.key === 'ArrowRight') ans(1); });
    const timer = $('.timer', stage);
    const iv = setInterval(() => {
      if (!document.body.contains(el)) return clearInterval(iv);
      left--; timer.textContent = left; timer.classList.toggle('low', left <= 10); setProg(el, 60 - left, 60); $('.s-count', el).textContent = `${score} pts`;
      if (left <= 0) {
        clearInterval(iv); over = true;
        const rec = store.settings.bestLightning || 0; if (score > rec) store.set('bestLightning', score);
        endScreen(s, stage, score, Math.max(total, 1), startLightning, ` · combo máx. ${best}${score > rec ? ' · 🏅 novo recorde!' : ` · recorde ${rec}`}`);
      }
    }, 1000);
    q();
  });
}

/* ---------------- eventos globais ---------------- */
const MODES = { feynman: startFeynman, flash: () => startFlash(), quiz: () => startQuiz('quiz'), write: startWrite, listen: () => startQuiz('listen'), match: startMatch, lightning: startLightning };
document.addEventListener('click', e => {
  ripple(e);
  const t = e.target;
  const nav = t.closest('[data-nav]'); if (nav) { haptic(); return go(nav.dataset.nav); }
  const say = t.closest('[data-say]'); if (say && !t.closest('.session')) { e.stopPropagation(); return speak(say.dataset.say); }
  const mode = t.closest('[data-mode]'); if (mode) { haptic('medium'); return MODES[mode.dataset.mode](); }
  const act = t.closest('[data-act]');
  if (act) {
    haptic('medium');
    const a = act.dataset.act;
    if (a === 'go-flash') return startFlash(store.due().length + store.newLeft() ? {} : { extra: 10 });
  }
  const rv = t.closest('[data-review]'); if (rv) { haptic('medium'); return startFlash({ source: rv.dataset.review }); }
  const vw = t.closest('[data-view]'); if (vw) { haptic(); exState = { q: '', f: vw.dataset.view }; return go('explore'); }
  const tog = t.closest('[data-toggle]');
  if (tog && pressT === 'fired') { pressT = null; return; }
  if (tog) {
    const id = tog.dataset.toggle, d = new Set(store.settings.decks);
    d.has(id) ? d.delete(id) : d.add(id);
    store.set('decks', [...d]); tog.setAttribute('aria-pressed', d.has(id)); haptic();
    const h = $('.h2 small'); if (h) h.textContent = `${d.size} ativos`;
    return;
  }
  const dk = t.closest('[data-deck]'); if (dk) { haptic('medium'); return startFlash({ deck: dk.dataset.deck }); }
  const op = t.closest('[data-open]'); if (op && !t.closest('.session')) { haptic(); return openCard(op.dataset.open); }
});
// segurar um baralho (aba Estudar) = estudar só ele
let pressT;
document.addEventListener('pointerdown', e => { const tog = e.target.closest('[data-toggle]'); if (!tog) return; pressT = setTimeout(() => { pressT = 'fired'; haptic('heavy'); startFlash({ deck: tog.dataset.toggle }); }, 550); });
const cancelPress = () => { if (pressT !== 'fired') clearTimeout(pressT); };
document.addEventListener('pointerup', cancelPress); document.addEventListener('pointercancel', cancelPress); addEventListener('scroll', cancelPress, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-open][role=button]')) openCard(e.target.dataset.open); });

/* ---------------- boot ---------------- */
(async function boot() {
  try {
    await store.load();
    applyTheme();
    $('#app').hidden = false;
    if (!location.hash) history.replaceState(null, '', '#home');
    route();
    const b = $('#boot'); b.classList.add('out'); setTimeout(() => b.remove(), 600);
    if ('serviceWorker' in navigator && !isNative() && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  } catch (e) {
    console.error(e);
    $('.boot-text').textContent = 'Não foi possível carregar: ' + e.message;
  }
})();
