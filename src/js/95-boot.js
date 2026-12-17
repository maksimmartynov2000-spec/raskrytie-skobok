// ===================== Запуск, тема, самообновление, офлайн =====================
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
}

// ---------- самообновление ----------
// В начале index.html лежит метка сборки <meta name="app-build">, её ставит tools/stamp.py.
// При открытии, при возврате в приложение и раз в 10 минут скачиваем начало свежего index.html и сравниваем метки.
// Новая сборка: ученик ничем не занят — перезагружаемся сразу; занят (см. isBusy) — плашка «Обновить».
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
const UPD_ON = !!BUILD && BUILD !== 'dev' && /^https?:$/.test(location.protocol);
const UPD_KEY = APP.key + 'upd';
let updNew = null, updAt = 0, updBusy = false, updGoing = false;

// «Занят»: курсор в поле ввода, открыто окно или ученик решает задание (ещё не ответил)
window.appBusy = () => !!UI.sheet || ((UI.view === 'topic' || UI.view === 'mixrun') && !!UI.task && !UI.answered && Date.now() - UI.shownAt < 15 * 60000);
function isBusy() {
  const a = document.activeElement;
  if (a && (a.matches('input, textarea, select') || a.isContentEditable)) return true;
  try { return !!window.appBusy(); } catch (e) { return false; }
}
const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); } catch (e) { /* нет хранилища */ } };

async function updCheck(force) {
  if (!UPD_ON || updBusy || updGoing || (!force && Date.now() - updAt < 60000) || navigator.onLine === false) return null;
  updBusy = true; updAt = Date.now();
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const tm = setTimeout(() => ctl && ctl.abort(), 9000);
  let found = null;
  try {
    const r = await fetch(location.pathname + '?upd=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' }, signal: ctl ? ctl.signal : undefined });
    let txt = '';
    if (r.body && r.body.getReader && typeof TextDecoder === 'function') {
      const rd = r.body.getReader(), dec = new TextDecoder();
      while (txt.length < 16384) {
        const x = await rd.read();
        if (x.done) break;
        txt += dec.decode(x.value, { stream: true });
        if (/name="app-build" content="[^"]*"/.test(txt)) break;
      }
      try { rd.cancel(); } catch (e) { /* уже закрыт */ }
    } else txt = (await r.text()).slice(0, 16384);
    const m = (r.ok || r.status === 206) && txt.match(/name="app-build" content="([^"]+)"/);
    if (m && m[1] !== BUILD && m[1] !== 'dev') { found = updNew = m[1]; updTick(); }
  } catch (e) { /* нет связи — проверим в следующий раз */ }
  clearTimeout(tm); updBusy = false;
  return found;
}
function updTick() {
  if (!updNew || updGoing) return;
  const tried = updGet();
  const looping = tried && tried.to === updNew && tried.n >= 2 && Date.now() - tried.at < 600000;
  if (isBusy() || looping) updBar(true); else updGo();
}
function updGo() {
  if (!updNew || updGoing) return;
  updGoing = true;
  const tried = updGet();
  updPut({ to: updNew, at: Date.now(), n: tried && tried.to === updNew ? (tried.n || 0) + 1 : 1 });
  toast('Обновляю приложение…', 2000);
  setTimeout(() => location.replace(location.pathname + '?v=' + encodeURIComponent(updNew) + location.hash), 600);
}
function updBar(on) {
  let el = document.getElementById('updbar');
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement('div');
  el.id = 'updbar';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span><b>Вышла новая версия</b><small>Прогресс сохранится</small></span>'
    + '<button type="button" class="btn primary" data-upd="go">Обновить</button>'
    + '<button type="button" class="x" data-upd="x" aria-label="Позже">✕</button>';
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-upd]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.upd === 'go') updGo(); else { el.remove(); updNew = null; }
  });
  document.body.appendChild(el);
}

// ---------- заставка ----------
// Показывается при каждом запуске (она есть в разметке, ещё до скрипта). Держится не меньше 10 секунд от начала загрузки
// страницы и до тех пор, пока не загрузилось всё: шрифты, значки, первый экран. Потом плавно исчезает.
const SPLASH_MS = 10000;
// Сцены расписаны в секундах для 6-секундной заставки; при 10 секундах всё идёт медленнее в том же порядке (TS = 10/6).
const SPLASH_TS = SPLASH_MS / 6000;

// Сцены заставки: при каждом запуске — одна из шести, случайная, но не та же, что в прошлый раз (номер — в alg:splash).
// Сцена — три строки решения, как в тетради, и стрелки, которые «рисует рука». Умножение — крестиком ×.
// Строка — знаки через пробел; у знака может быть приписка через «/»: c1 — янтарный, c2 — синий (цвет стрелки, откуда он взялся),
// c3 — фиолетовый: член собран из янтарного и синего (5x = 3x + 2x). ys — высоты строк, если стрелкам между строками нужно больше места.
// Стрелка: [откуда, куда, высота изгиба, цвет, начало (с), длительность (с)]; точка — [строка, номер знака, 't' сверху | 'b' снизу].
// steps — когда появляются знаки: [строка, с какого знака, по какой, время (с)]. Название и подпись — всегда в 4,9 и 5,2 с.
const SCENES = [
  { name: 'expand', // 3(x + 4) = 3×x + 3×4 = 3x + 12
    rows: ['3 ( x + 4 )', '= 3/c1 ×/c1 x/c1 + 3/c2 ×/c2 4/c2', '= 3/c1 x/c1 + 12/c2'],
    arrows: [[[0, 0, 't'], [0, 2, 't'], 40, 'c1', 0.9, 1.0], [[0, 0, 't'], [0, 4, 't'], 70, 'c2', 2.5, 1.0]],
    steps: [[0, 0, 5, 0], [1, 0, 3, 2.0], [1, 4, 7, 3.6], [2, 0, 4, 4.2]] },
  { name: 'factor', // 6x + 9 = 3×2x + 3×3 = 3(2x + 3): общий множитель 3 из обоих членов уходит за скобку
    rows: ['6 x + 9', '= 3/c1 × 2 x + 3/c2 × 3', '= 3/c1 ( 2 x + 3 )'], ys: [112, 192, 290],
    arrows: [[[1, 1, 'b'], [2, 1, 't'], 22, 'c1', 3.0, 0.9], [[1, 6, 'b'], [2, 1, 't'], 26, 'c2', 3.3, 1.0]],
    steps: [[0, 0, 3, 0], [1, 0, 4, 0.9], [1, 5, 8, 1.9], [2, 0, 1, 4.3], [2, 2, 7, 4.6]] },
  { name: 'like', // 3x + 2 + 5x + 4 = 3x + 5x + 2 + 4 = 8x + 6
    rows: ['3/c1 x/c1 + 2/c2 + 5/c1 x/c1 + 4/c2', '= 3/c1 x/c1 + 5/c1 x/c1 + 2/c2 + 4/c2', '= 8/c1 x/c1 + 6/c2'], ys: [112, 212, 290],
    arrows: [[[0, 1, 't'], [0, 6, 't'], 46, 'c1', 0.9, 1.0], [[0, 3, 'b'], [0, 8, 'b'], 26, 'c2', 2.3, 1.0]],
    steps: [[0, 0, 9, 0], [1, 0, 5, 1.9], [1, 6, 9, 3.3], [2, 0, 2, 4.0], [2, 3, 4, 4.4]] },
  { name: 'brackets', // (x + 2)(x + 3) = x² + 3x + 2x + 6 = x² + 5x + 6
    rows: ['( x + 2 ) ( x + 3 )', '= x/c1 ²/c1 + 3/c1 x/c1 + 2/c2 x/c2 + 6/c2', '= x/c1 ²/c1 + 5/c3 x/c3 + 6/c2'], ys: [112, 212, 290],
    arrows: [[[0, 1, 't'], [0, 6, 't'], 28, 'c1', 0.7, 0.8], [[0, 1, 't'], [0, 8, 't'], 74, 'c1', 1.5, 0.8],
      [[0, 3, 'b'], [0, 6, 'b'], 12, 'c2', 2.5, 0.8], [[0, 3, 'b'], [0, 8, 'b'], 40, 'c2', 3.2, 0.8]],
    steps: [[0, 0, 9, 0], [1, 0, 5, 2.3], [1, 6, 11, 4.0], [2, 0, 7, 4.5]] },
  { name: 'takex', // x² + 5x = x×x + x×5 = x(x + 5)
    rows: ['x ² + 5 x', '= x/c1 × x + x/c2 × 5', '= x/c1 ( x + 5 )'], ys: [112, 192, 290],
    arrows: [[[1, 1, 'b'], [2, 1, 't'], 22, 'c1', 3.0, 0.9], [[1, 5, 'b'], [2, 1, 't'], 26, 'c2', 3.3, 1.0]],
    steps: [[0, 0, 4, 0], [1, 0, 3, 0.9], [1, 4, 7, 1.9], [2, 0, 1, 4.3], [2, 2, 6, 4.6]] },
  { name: 'minus', // 5x − (x + 2) = 5x − x − 2 = 4x − 2: минус перед скобкой меняет знак у каждого члена
    rows: ['5 x − ( x + 2 )', '= 5 x −/c1 x/c1 −/c2 2/c2', '= 4 x − 2'],
    arrows: [[[0, 2, 't'], [0, 4, 't'], 38, 'c1', 0.9, 1.0], [[0, 2, 't'], [0, 6, 't'], 64, 'c2', 2.5, 1.0]],
    steps: [[0, 0, 7, 0], [1, 0, 2, 0.5], [1, 3, 4, 2.0], [1, 5, 6, 3.6], [2, 0, 4, 4.3]] },
];
function splashPick() {
  const forced = +(new URLSearchParams(location.search).get('scene') || 0); // для проверок: ?scene=1…6
  if (forced >= 1 && forced <= SCENES.length) return forced - 1;
  const last = store.get('splash', -1);
  let i = Math.floor(Math.random() * (SCENES.length - 1));
  if (i >= last && last >= 0) i++;
  store.set('splash', i);
  return i;
}

// Раскладка по настоящим ширинам знаков и анимация по шагам (Web Animations). При «уменьшении движения» — сразу последний кадр.
function splashRun() {
  const svg = document.getElementById('spEx');
  if (!svg || svg.childNodes.length) return;
  const sc = SCENES[splashPick()];
  svg.dataset.scene = sc.name;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const g = document.createElementNS(NS, 'g'); svg.appendChild(g);
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); g.appendChild(e); return e; };
  // степень — обычная 2, поднятая и уменьшенная (знак ² в шрифте слишком мелкий)
  const kind = (t) => (t === 'x' ? 'v' : /^[+−=]$/.test(t) ? 'op' : t === '×' ? 'op mul' : /^[()]$/.test(t) ? 'par' : t === '²' ? 'sq' : '');
  const gap = (a, b) => {
    if (/op/.test(a.k) && !/mul/.test(a.k) || /op/.test(b.k) && !/mul/.test(b.k)) return 12;
    if (/mul/.test(a.k) || /mul/.test(b.k)) return 4;
    if (b.k === 'sq') return 1;
    if (a.k === 'par' && b.k === 'v' || a.k === 'v' && b.k === 'par') return 4;
    if (a.k === 'par' || b.k === 'par') return 2;
    return 2;
  };
  const YS = sc.ys || [112, 192, 270];
  const rows = sc.rows.map((src, ri) => {
    const toks = src.split(' ').map((s) => { const [t, c] = s.split('/'); return { t, k: kind(t), c: c || '' }; });
    toks.forEach((o) => { o.el = mk('text', { class: (o.k + ' ' + o.c).trim() }); o.el.textContent = o.k === 'sq' ? '2' : o.t; o.w = o.el.getComputedTextLength(); });
    let w = 0; toks.forEach((o, i) => { w += (i ? gap(toks[i - 1], o) : 0) + o.w; });
    return { toks, w, y: YS[ri] };
  });
  const place = (r, x0) => {
    let x = x0;
    r.toks.forEach((o, i) => {
      if (i) x += gap(r.toks[i - 1], o);
      o.x = x; o.c2 = x + o.w / 2;
      o.el.setAttribute('x', x.toFixed(1));
      o.el.setAttribute('y', r.y - (o.k.startsWith('op') ? 3 : o.k === 'sq' ? 24 : 0));
      x += o.w;
    });
  };
  // первая строка — после колонки «=», как в тетради; все «=» — в одну колонку
  const eqw = rows[1].toks[0].w + 12;
  const wmax = Math.max(rows[0].w + eqw, rows[1].w, rows[2].w);
  const x0 = 170 - wmax / 2;
  place(rows[0], x0 + eqw); place(rows[1], x0); place(rows[2], x0);
  if (wmax > 310) g.setAttribute('transform', `translate(170 160) scale(${(310 / wmax).toFixed(3)}) translate(-170 -160)`);
  // стрелки: плавная кривая и наконечник по касательной в конце
  const pt = ([ri, ti, side]) => { const o = rows[ri].toks[ti]; return { x: o.c2 + (o.k === 'v' ? 2 : 0), y: side === 't' ? rows[ri].y - (o.k === 'sq' ? 55 : 44) : rows[ri].y + 15, side }; };
  const arrows = sc.arrows.map(([a, b, h, cls, at, dur]) => {
    const p = pt(a), q = pt(b);
    const dy1 = p.side === 't' ? -h : h, dy2 = q.side === 't' ? -h : h;
    const c1 = { x: p.x + (q.x - p.x) * 0.12, y: p.y + dy1 }, c2 = { x: q.x - (q.x - p.x) * 0.12, y: q.y + dy2 };
    const line = mk('path', { class: cls, d: `M${p.x.toFixed(1)} ${p.y.toFixed(1)} C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}` });
    const ang = Math.atan2(q.y - c2.y, q.x - c2.x), L = 11, sp = 0.5;
    const e = (k) => `${(q.x - L * Math.cos(ang + k)).toFixed(1)} ${(q.y - L * Math.sin(ang + k)).toFixed(1)}`;
    const head = mk('path', { class: cls, d: `M${e(-sp)} L${q.x.toFixed(1)} ${q.y.toFixed(1)} L${e(sp)}` });
    return { line, head, at, dur };
  });
  // высота рисунка — по содержимому (стрелки уже в рисунке, пока скрытые), ширина постоянная — один масштаб у всех сцен
  const bb = svg.getBBox();
  svg.setAttribute('viewBox', `0 ${(bb.y - 6).toFixed(1)} 340 ${(bb.height + 12).toFixed(1)}`);
  const title = document.getElementById('spTitle'), sub = document.getElementById('spSub');
  if (reduce || typeof svg.animate !== 'function') return;
  const T = (sec) => sec * SPLASH_TS * 1000;
  const fade = (els, at, dy) => els.forEach((el, k) => el.animate([{ opacity: 0, transform: `translateY(${dy === undefined ? 8 : dy}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 600, delay: T(at + k * 0.07), easing: 'ease-out', fill: 'both' }));
  for (const a of arrows) {
    const L = a.line.getTotalLength(), H = a.head.getTotalLength();
    // промежуток длиннее линии: иначе следующий штрих нулевой длины с круглым концом виден точкой в конце стрелки (Safari)
    a.line.style.strokeDasharray = L + ' ' + (L + 20); a.head.style.strokeDasharray = H + ' ' + (H + 20);
    // и до своего начала стрелка совсем скрыта
    a.line.style.opacity = a.head.style.opacity = '0';
    a.line.animate([{ strokeDashoffset: L, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: T(a.dur), delay: T(a.at), easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    a.head.animate([{ strokeDashoffset: H, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 300, delay: T(a.at + a.dur), easing: 'ease-out', fill: 'forwards' });
  }
  for (const [ri, i, j, at] of sc.steps) fade(rows[ri].toks.slice(i, j + 1).map((o) => o.el), at, ri ? 8 : 6);
  fade([title], 4.9); fade([sub], 5.2);
}
function splashStart() {
  const go = () => { try { splashRun(); } catch (e) { /* без примера заставка всё равно работает */ } };
  // ширины знаков меряются после загрузки шрифта (он встроен — это доли секунды); не дольше 800 мс
  if (document.fonts && document.fonts.load) {
    Promise.race([document.fonts.load('600 50px "Lora B"'), new Promise((r) => setTimeout(r, 800))]).then(go, go);
  } else go();
}
let splashGone = false;
const splashWaiters = [];
const afterSplash = (fn) => { if (splashGone) fn(); else splashWaiters.push(fn); };
const SPLASH_TAP_MS = 5000; // с этого момента (и после загрузки) — «Коснитесь, чтобы начать»
function splashHide() {
  const el = document.getElementById('splash');
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const icon = new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192.png'; }); // значок — в кэш браузера
  const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms - performance.now())));
  const ready = Promise.all([loaded, fonts, icon]);
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let canTap = false;
  const finish = () => {
    if (splashGone) return;
    splashGone = true;
    if (el) {
      el.classList.add('loaded');
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), reduce ? 0 : 500); }, reduce ? 0 : 200);
    }
    splashWaiters.splice(0).forEach((fn) => fn());
  };
  // до подсказки касание ничего не делает; после — сразу открывает приложение
  if (el) el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (canTap) finish(); });
  Promise.all([ready, wait(SPLASH_TAP_MS)]).then(() => {
    if (splashGone) return;
    canTap = true;
    if (el) el.classList.add('tap');
  });
  Promise.all([ready, wait(SPLASH_MS)]).then(finish, finish);
  setTimeout(finish, 15000); // что бы ни случилось, заставка не останется навсегда
}

// ---------- запуск ----------
function boot() {
  splashStart();
  splashHide();
  applyTheme(store.get('theme', 'auto'));
  loadDb();
  dailyBackup();
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  $('#veil').addEventListener('click', closeSheet);
  window.addEventListener('scroll', () => $('#appbar').classList.toggle('sc', window.scrollY > 4), { passive: true });
  // незаконченный микс: открываем раздел «Микс», там кнопка «Продолжить»
  const p = me();
  if (p && p.run) UI.tab = 'mix';
  show();
  if (UPD_ON) {
    const was = updGet();
    if (was && was.to === BUILD) { updPut(null); afterSplash(() => setTimeout(() => toast('Приложение обновлено'), 300)); }
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updCheck(true); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
  }
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { /* без офлайна */ }); });
  }
  if (saveFail) afterSplash(() => toast('Не получается сохранять прогресс: возможно, включён частный режим браузера', 6000));
}
// для проверок (tools/check.js)
window.__app = { get build() { return BUILD; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: () => updCheck(true), busy: isBusy, splashGone: () => splashGone, splashTap: () => !!document.querySelector('#splash.tap'), ui: UI, me, db: () => DB, seed: (n) => seedRnd(n) };
window.__upd = window.__app;
boot();
