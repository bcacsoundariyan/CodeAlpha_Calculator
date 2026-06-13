'use strict';

/* ─────────────────────────────────────────────────
   State
───────────────────────────────────────────────── */
const state = {
  display: '0',       // what's shown in the big number
  stored: null,       // left-hand number (float)
  op: null,           // pending operator string: + - * /
  waitNext: false,    // true = next digit starts a fresh number
};

/* ─────────────────────────────────────────────────
   DOM
───────────────────────────────────────────────── */
const currentEl    = document.getElementById('current');
const expressionEl = document.getElementById('expression');

/* ─────────────────────────────────────────────────
   Display helpers
───────────────────────────────────────────────── */
function formatNumber(val) {
  if (val === 'Error') return 'Error';
  // Remove trailing zeros after decimal, but keep at least one digit
  const s = String(val);
  if (s.length <= 12) return s;
  // Too long → use toPrecision
  const n = parseFloat(val);
  if (!isFinite(n)) return 'Error';
  return parseFloat(n.toPrecision(9)).toString();
}

const OP_SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function render() {
  const text = formatNumber(state.display);
  currentEl.textContent = text;

  // Font-size scaling
  currentEl.className = 'current';
  if (text === 'Error') currentEl.classList.add('error');
  else if (text.length > 12) currentEl.classList.add('small');
  else if (text.length > 9)  currentEl.classList.add('medium');

  // Expression line
  if (state.stored !== null && state.op) {
    expressionEl.textContent = formatNumber(String(state.stored)) + ' ' + OP_SYMBOL[state.op];
  } else {
    expressionEl.textContent = '';
  }

  // Operator highlight
  document.querySelectorAll('.btn.op').forEach(btn => {
    const active = btn.dataset.op === state.op && state.waitNext;
    btn.classList.toggle('active', active);
  });
}

/* ─────────────────────────────────────────────────
   Core logic
───────────────────────────────────────────────── */
function compute(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/':
      if (b === 0) return 'Error';
      return a / b;
  }
}

function safeFloat(s) {
  if (s === 'Error') return NaN;
  return parseFloat(s);
}

/* ─────────────────────────────────────────────────
   Actions
───────────────────────────────────────────────── */
function inputDigit(d) {
  if (state.display === 'Error') {
    state.display = d; state.waitNext = false; return;
  }
  if (state.waitNext) {
    state.display = d; state.waitNext = false;
  } else {
    if (state.display === '0') state.display = d;
    else if (state.display.replace('-','').length < 12) state.display += d;
  }
}

function inputDot() {
  if (state.display === 'Error') { state.display = '0.'; state.waitNext = false; return; }
  if (state.waitNext) { state.display = '0.'; state.waitNext = false; return; }
  if (!state.display.includes('.')) state.display += '.';
}

function inputOperator(op) {
  if (state.display === 'Error') return;

  // If there's already a pending op and we have fresh input, evaluate first
  if (state.op && !state.waitNext) {
    const result = compute(state.stored, state.op, safeFloat(state.display));
    if (result === 'Error' || !isFinite(result)) {
      state.display = 'Error'; state.stored = null; state.op = null; state.waitNext = true;
      render(); return;
    }
    state.display = parseFloat(result.toPrecision(10)).toString();
    state.stored  = parseFloat(state.display);
  } else {
    state.stored = safeFloat(state.display);
  }

  state.op       = op;
  state.waitNext = true;
}

function inputEquals() {
  if (state.op === null || state.stored === null) return;
  if (state.display === 'Error') return;

  const result = compute(state.stored, state.op, safeFloat(state.display));

  if (result === 'Error' || !isFinite(result)) {
    state.display = 'Error';
  } else {
    state.display = parseFloat(result.toPrecision(10)).toString();
  }
  state.stored   = null;
  state.op       = null;
  state.waitNext = true;
}

function inputClear() {
  state.display  = '0';
  state.stored   = null;
  state.op       = null;
  state.waitNext = false;
}

function inputSign() {
  if (state.display === '0' || state.display === 'Error') return;
  if (state.display.startsWith('-')) state.display = state.display.slice(1);
  else state.display = '-' + state.display;
}

function inputPercent() {
  if (state.display === 'Error') return;
  const n = safeFloat(state.display);
  state.display  = parseFloat((n / 100).toPrecision(10)).toString();
  state.waitNext = false;
}

/* ─────────────────────────────────────────────────
   Button wiring
───────────────────────────────────────────────── */
function flash(el) {
  if (!el) return;
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 130);
}

document.querySelectorAll('.btn.num').forEach(btn => {
  btn.addEventListener('click', () => {
    inputDigit(btn.dataset.num);
    render();
  });
});

document.querySelectorAll('.btn.op').forEach(btn => {
  btn.addEventListener('click', () => {
    inputOperator(btn.dataset.op);
    render();
  });
});

document.getElementById('btn-ac').addEventListener('click', () => { inputClear();   render(); });
document.getElementById('btn-sign').addEventListener('click', () => { inputSign();    render(); });
document.getElementById('btn-pct').addEventListener('click', () => { inputPercent(); render(); });
document.getElementById('btn-dot').addEventListener('click', () => { inputDot();     render(); });
document.getElementById('btn-eq').addEventListener('click',  () => { inputEquals();  render(); });

/* ─────────────────────────────────────────────────
   Keyboard support
───────────────────────────────────────────────── */
const KEY_MAP = {
  '0':'0','1':'1','2':'2','3':'3','4':'4',
  '5':'5','6':'6','7':'7','8':'8','9':'9',
};
const OP_KEYS = { '+':'+', '-':'-', '*':'*', '/':'/' };

document.addEventListener('keydown', e => {
  // Digits
  if (KEY_MAP[e.key] !== undefined) {
    e.preventDefault();
    inputDigit(e.key);
    flash(document.querySelector(`.btn.num[data-num="${e.key}"]`));
    render(); return;
  }
  // Operators
  if (OP_KEYS[e.key]) {
    e.preventDefault();
    inputOperator(e.key);
    flash(document.querySelector(`.btn.op[data-op="${e.key}"]`));
    render(); return;
  }
  // Specials
  switch (e.key) {
    case '.': case ',':
      e.preventDefault(); inputDot();     flash(document.getElementById('btn-dot')); render(); break;
    case 'Enter': case '=':
      e.preventDefault(); inputEquals();  flash(document.getElementById('btn-eq'));  render(); break;
    case 'Backspace':
      e.preventDefault();
      if (state.display !== 'Error' && !state.waitNext) {
        state.display = state.display.length > 1 ? state.display.slice(0,-1) : '0';
        render();
      }
      break;
    case 'Escape': case 'Delete':
      e.preventDefault(); inputClear(); render(); break;
  }
});

/* ── Init ── */
render();
