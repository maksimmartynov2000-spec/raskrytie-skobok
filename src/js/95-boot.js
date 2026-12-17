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
// Показывается при каждом запуске (она есть в разметке, ещё до скрипта). Держится не меньше 6 секунд от начала загрузки
// страницы и до тех пор, пока не загрузилось всё: шрифты, значки, первый экран. Потом плавно исчезает.
const SPLASH_MS = 6000;

// Пример на заставке: раскладка по настоящим ширинам знаков и анимация по шагам (Web Animations).
// Шаги (секунды от старта): пример 0–0.6 → стрелка к x 0.9–1.9 → «= 3·x» 2.0 → стрелка к 4 2.5–3.5 → «+ 3·4» 3.6 →
// итог «= 3x + 12» 4.2–4.6 → название 4.9, подпись 5.2. При «уменьшении движения» — сразу последний кадр.
function splashRun() {
  const svg = document.getElementById('spEx');
  if (!svg || svg.childNodes.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; };
  // ряд: [текст, класс, зазор слева]; y — базовая линия
  const row = (items, y) => {
    const els = items.map(([t, c]) => { const e = mk('text', { class: c || '' }); e.textContent = t; return e; });
    const ws = els.map((e) => e.getComputedTextLength());
    let w = 0; items.forEach((it, i) => { w += (i ? it[2] || 0 : 0) + ws[i]; });
    return { items, els, ws, w, y, pos: [] };
  };
  const place = (r, x0) => {
    let x = x0;
    r.els.forEach((e, i) => {
      if (i) x += r.items[i][2] || 0;
      e.setAttribute('x', x.toFixed(1));
      e.setAttribute('y', r.y - (/op/.test(r.items[i][1]) ? 3 : 0));
      r.pos[i] = { x, c: x + r.ws[i] / 2, r: x + r.ws[i] };
      x += r.ws[i];
    });
  };
  const G = 12; // зазор вокруг «+» и «=»
  const r1 = row([['3', ''], ['(', 'par', 2], ['x', 'v', 3], ['+', 'op', G], ['4', '', G], [')', 'par', 3]], 112);
  const r2 = row([['=', 'op'], ['3', 'c1', G], ['·', 'op c1', 1], ['x', 'v c1', 1], ['+', 'op', G], ['3', 'c2', G], ['·', 'op c2', 1], ['4', 'c2', 1]], 192);
  const r3 = row([['=', 'op'], ['3', 'c1', G], ['x', 'v c1', 2], ['+', 'op', G], ['12', 'c2', G]], 270);
  const eq = r2.ws[0] + G, wmax = Math.max(r1.w + eq, r2.w, r3.w), x0 = 170 - wmax / 2;
  place(r1, x0 + eq); place(r2, x0); place(r3, x0);
  // стрелка из тройки: плавная дуга (кубическая кривая) и наконечник по касательной в конце
  const arrow = (x2, h, cls) => {
    const x1 = r1.pos[0].c + 2, y = r1.y - 44, d = x2 - x1;
    const c1x = x1 + d * 0.12, c2x = x2 - d * 0.12, cy = y - h;
    const line = mk('path', { class: cls, d: `M${x1} ${y - 2} C${c1x} ${cy} ${c2x} ${cy} ${x2} ${y}` });
    const ang = Math.atan2(y - cy, x2 - c2x), L = 11, sp = 0.5;
    const p = (a) => `${(x2 - L * Math.cos(a)).toFixed(1)} ${(y - L * Math.sin(a)).toFixed(1)}`;
    const head = mk('path', { class: cls, d: `M${p(ang - sp)} L${x2} ${y} L${p(ang + sp)}` });
    return { line, head };
  };
  const a1 = arrow(r1.pos[2].c + 1, 40, 'c1'), a2 = arrow(r1.pos[4].c, 70, 'c2');
  const title = document.getElementById('spTitle'), sub = document.getElementById('spSub');
  if (reduce || typeof svg.animate !== 'function') return;
  const ease = 'cubic-bezier(.45,.05,.35,1)';
  const fade = (els, at, dy) => els.forEach((e, k) => e.animate([{ opacity: 0, transform: `translateY(${dy === undefined ? 8 : dy}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 450, delay: (at + k * 0.08) * 1000, easing: 'ease-out', fill: 'both' }));
  const draw = (a, at, dur) => {
    const L = a.line.getTotalLength(), H = a.head.getTotalLength();
    a.line.style.strokeDasharray = L + ' ' + L; a.head.style.strokeDasharray = H + ' ' + H;
    a.line.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur * 1000, delay: at * 1000, easing: ease, fill: 'both' });
    a.head.animate([{ strokeDashoffset: H }, { strokeDashoffset: 0 }], { duration: 220, delay: (at + dur) * 1000, easing: 'ease-out', fill: 'both' });
  };
  fade(r1.els, 0, 6);
  draw(a1, 0.9, 1.0);
  fade(r2.els.slice(0, 4), 2.0);
  draw(a2, 2.5, 1.0);
  fade(r2.els.slice(4), 3.6);
  fade(r3.els, 4.2);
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
function splashHide() {
  const el = document.getElementById('splash');
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const icon = new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192.png'; }); // значок — в кэш браузера
  const minTime = new Promise((r) => setTimeout(r, Math.max(0, SPLASH_MS - performance.now())));
  const finish = () => {
    if (splashGone) return;
    splashGone = true;
    if (el) {
      el.classList.add('loaded');
      const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), reduce ? 0 : 500); }, reduce ? 0 : 200);
    }
    splashWaiters.splice(0).forEach((fn) => fn());
  };
  Promise.all([loaded, fonts, icon, minTime]).then(finish, finish);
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
window.__app = { get build() { return BUILD; }, get on() { return UPD_ON; }, get found() { return updNew; }, check: () => updCheck(true), busy: isBusy, splashGone: () => splashGone, ui: UI, me, db: () => DB, seed: (n) => seedRnd(n) };
window.__upd = window.__app;
boot();
