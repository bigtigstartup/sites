// Repetição espaçada baseada no FSRS-4.5 (Free Spaced Repetition Scheduler), pesos padrão.
// Notas: 1 = Não sabia, 2 = Inseguro, 3 = Sabia, 4 = Fácil.
const W = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755];
const DECAY = -0.5, FACTOR = 19 / 81;
const DAY = 864e5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const NEW = 0, LEARNING = 1, REVIEW = 2;

export function retrievability(elapsedDays, s) {
  return Math.pow(1 + FACTOR * elapsedDays / s, DECAY);
}
function intervalDays(s, retention) {
  return (s / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1);
}
const d0 = g => clamp(W[4] - (g - 3) * W[5], 1, 10);

// Agenda fixa "1-3-7": estuda hoje, revisa 1, 3 e 7 dias depois e depois em intervalos crescentes.
export const LADDER = [1, 3, 7, 14, 30, 60, 120, 240, 365];
function reviewLadder(card, grade, now) {
  const c = { ...card };
  c.k = c.k || 0; c.h = c.h || 0; c.n = c.n || 0;
  if (grade === 1) c.n++; else if (grade === 2) c.h++; else c.k++;
  c.reps = (c.reps || 0) + 1; c.lg = grade;
  const isNew = !c.st || c.step === undefined;
  let step = isNew ? -1 : c.step;
  if (grade === 1) {
    if (!isNew) c.lapses = (c.lapses || 0) + 1;
    c.step = -1; c.st = LEARNING; c.due = now + 10 * 60e3; c.s = 0.5;
  } else {
    if (grade === 2) step = Math.max(0, step);          // inseguro: repete o mesmo degrau
    else if (grade === 3) step = step + 1;              // sabia: sobe um degrau
    else step = Math.min(LADDER.length - 1, step + 2);  // fácil: pula um degrau
    step = Math.min(LADDER.length - 1, Math.max(0, step));
    c.step = step; c.st = REVIEW; c.s = LADDER[step];
    c.due = startOfDay(now) + LADDER[step] * DAY + 4 * 3600e3;
  }
  c.last = now;
  return c;
}

/** Aplica uma nota ao estado do cartão e devolve o novo estado. */
export function review(card, grade, now = Date.now(), retention = 0.9, mode = '137') {
  if (mode === '137') return reviewLadder(card, grade, now);
  const c = { ...card };
  c.k = c.k || 0; c.h = c.h || 0; c.n = c.n || 0;
  if (grade === 1) c.n++; else if (grade === 2) c.h++; else c.k++;
  c.reps = (c.reps || 0) + 1;
  c.lg = grade; // última nota

  const sameDay = c.last && (now - c.last) < 6 * 3600e3 && c.st !== NEW;
  if (!c.s || c.st === NEW || c.st === undefined) {
    c.s = W[grade - 1];
    c.d = d0(grade);
  } else if (!sameDay) {
    const t = Math.max(0, (now - c.last) / DAY);
    const r = retrievability(t, c.s);
    const dNext = c.d - W[6] * (grade - 3);
    c.d = clamp(W[7] * d0(4) + (1 - W[7]) * dNext, 1, 10);
    if (grade === 1) {
      c.lapses = (c.lapses || 0) + 1;
      c.s = Math.min(c.s, W[11] * Math.pow(c.d, -W[12]) * (Math.pow(c.s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
    } else {
      const hard = grade === 2 ? W[15] : 1, easy = grade === 4 ? W[16] : 1;
      c.s = c.s * (1 + Math.exp(W[8]) * (11 - c.d) * Math.pow(c.s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * hard * easy);
    }
  } else if (grade === 1) {
    // errou de novo no mesmo dia: só encurta um pouco
    c.s = Math.max(0.2, c.s * 0.8);
  }
  c.s = clamp(c.s, 0.1, 36500);

  if (grade === 1) {
    c.st = LEARNING;
    c.due = now + 10 * 60e3; // volta em 10 min (e ainda nesta sessão)
  } else {
    c.st = REVIEW;
    let days = Math.round(intervalDays(c.s, retention));
    if (grade === 2) days = Math.max(1, Math.min(days, 3));
    days = clamp(days, 1, 36500);
    if (days > 4) days += Math.round((Math.random() - 0.5) * days * 0.1); // leve variação
    c.due = startOfDay(now) + days * DAY + 4 * 3600e3;
  }
  c.last = now;
  return c;
}

export function startOfDay(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime();
}

/** Classificação visual do cartão. */
export function status(c) {
  if (!c || c.st === undefined || c.st === NEW) return 'new';
  const tot = (c.k || 0) + (c.h || 0) + (c.n || 0);
  const weak = tot ? ((c.n || 0) + (c.h || 0) * 0.6) / tot : 0;
  if (c.lg === 1 || (c.lapses || 0) >= 2 || weak >= 0.5) return 'hard';
  if (c.lg === 2 || weak >= 0.3) return 'shaky';
  if (c.s >= 21) return 'mastered';
  return 'learning';
}
export const STATUS = {
  new: { label: 'Nova', cls: 'n' },
  hard: { label: 'Difícil', cls: 'r' },
  shaky: { label: 'Inseguro', cls: 'h' },
  learning: { label: 'Aprendendo', cls: '' },
  mastered: { label: 'Dominada', cls: 'g' },
};

export function nextLabel(c) {
  if (!c || !c.due) return '';
  const ms = c.due - Date.now();
  if (ms <= 0) return 'agora';
  const min = Math.round(ms / 60e3);
  if (min < 60) return `${min} min`;
  const days = Math.round((c.due - startOfDay()) / DAY);
  if (days <= 1) return 'amanhã';
  if (days < 30) return `${days} dias`;
  if (days < 365) return `${Math.round(days / 30)} meses`;
  return `${(days / 365).toFixed(1)} anos`;
}
