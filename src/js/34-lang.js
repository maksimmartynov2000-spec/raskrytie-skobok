// ===================== Языки на этом устройстве =====================
// Язык интерфейса и язык заданий выбираются отдельно, выбор общий для устройства (не для профиля):
//   alg:langUi, alg:langTask — выбранные языки; alg:setup — 'new' → 'done' (экраны первого запуска пройдены).
// Тренажёр без языков (APP.langs = false в 29-app.js): всё по-русски, задания — English (UK), ключей не заводим, выбора нет.
// U(ключ) — фраза на языке интерфейса, T(ключ) — на языке заданий, RU(ключ) — всегда по-русски (отчёт для репетитора).
//
// Задание внутри приложения всегда записано одинаково, как в версии 8: «Expand and simplify». В таком виде оно лежит в хранилище
// и в appScreen, его же проверяет tests/gen.js. На язык заданий переводится только показ формулировки: taskQ.
// Условия и варианты одинаковы на всех языках: в них нет ни × и ÷, ни дробей, ни чисел с разрядами (за этим следит tests/lang.js).
const LANG = (() => {
  if (!APP.langs) return { device: 'ru', first: false, ui: 'ru', task: 'en-GB', choose() {}, save() {}, done() {} };
  const L = window.L10N, nav = typeof navigator === 'undefined' ? {} : navigator;
  const dev = L.detect(nav.languages && nav.languages.length ? nav.languages : [nav.language || '']);
  let setup = store.get('setup', null);
  if (setup === null) {
    // До версии 9 этих ключей не было. Есть любой другой ключ приложения или страница открылась после обновления в фоне —
    // человек уже занимался: интерфейс русский, задания English (UK), экранов первого запуска нет.
    // Проверяется до заставки: она сама пишет ключи.
    let old = false;
    try { for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i).startsWith(APP.key)) old = true; } catch (e) { /* нет хранилища */ }
    if (old || window.appUpdated) { setup = 'done'; store.set('langUi', 'ru'); store.set('langTask', 'en-GB'); } else setup = 'new';
    store.set('setup', setup);
  }
  const saved = (k) => { const id = store.get(k, null); return L.has(id) ? id : dev; };
  const S = {
    device: dev, first: setup !== 'done', ui: saved('langUi'), task: saved('langTask'),
    choose(which, id) { S[which] = id; if (!S.first) S.save(); },
    save() { store.set('langUi', S.ui); store.set('langTask', S.task); },
    done() { S.first = false; S.save(); store.set('setup', 'done'); },
  };
  return S;
})();

const sayIn = (ui, task, key, p) => window.L10N.say(ui, task, key, Object.assign({ app: APP.name, code: CODE_PREFIX, m: MASTER_N }, p));
const U = (key, p) => sayIn(LANG.ui, LANG.task, key, p);
const T = (key, p) => sayIn(LANG.task, LANG.task, key, p);
const RU = (key, p) => sayIn('ru', 'en-GB', key, p);
const taskLang = () => window.L10N.html(LANG.task);

// ---------- уровни и темы ----------
const topicName = (id) => U('t' + id);
const topicRu = (id) => RU('t' + id);
const levelTitle = (lv) => U('levelLine', { n: lv, t: U('lv' + lv) });
// Пояснение к теме. Задания по-английски — с командой впереди, как в версии 8: «Simplify · одна буква». На других языках команда
// длинная и стоит строкой ниже, в примере, — остаётся только пояснение, с большой буквы.
const TOPIC_CMD = { 1: 'Simplify', 2: 'Simplify', 3: 'Expand', 4: 'Factorise', 5: 'Simplify', 6: 'Expand', 7: 'Factorise', 8: 'Expand and simplify', 9: 'Expand and simplify', 10: 'Expand and simplify', 11: 'Factorise completely' };
function topicSub(id) {
  // «x · x» по-русски при заданиях English (UK) — как в версии 8; иначе знак — как в языке заданий
  const mul = LANG.ui === 'ru' && LANG.task === 'en-GB' ? '·' : window.L10N.rules[LANG.task].mul;
  const d = U('d' + id, { mul });
  if (!/^en/.test(LANG.task)) return /^x\b/.test(d) ? d : window.L10N.cap(d);
  return taskQ(TOPIC_CMD[id]) + (id === 8 ? '' : ' · ' + d);
}

// ---------- задание на языке заданий ----------
const TASK_Q = { 'Simplify': 'qSimplify', 'Expand': 'qExpand', 'Expand and simplify': 'qExpSimp', 'Factorise': 'qFactor', 'Factorise completely': 'qFully' };
// Скобка на скобку — (x + 2)(x + 3): во многих странах это «умножить», а не «раскрыть скобки»
function taskQ(q, x) {
  const key = q === 'Expand and simplify' && /\)\s*\(/.test(String(x || '').replace(/<[^>]*>/g, '')) ? 'qTwo' : TASK_Q[q];
  return key ? T(key) : q; // незнакомое (задание сохранила другая версия) — как есть
}

// ---------- даты и проценты ----------
const dateText = (d, opt) => new Date(d).toLocaleString(LANG.ui === 'ru' ? 'ru-RU' : window.L10N.html(LANG.ui), opt);
const whenText = (ms) => dateText(ms, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const pctText = (a, b) => U('pct', { n: pct(a, b) });
const sentences = (...a) => a.filter(Boolean).join(LANG.ui === 'zh' ? '' : ' ');
