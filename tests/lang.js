// Проверка языков без браузера: словари полны, чужих букв нет, общий файл ничего не знает про алгебру,
// формулировка каждого задания есть на каждом языке и однозначна: где среди вариантов есть равный верному — сказано «всё». Запуск: node tests/lang.js
const fs = require('fs');
const path = require('path');
const { load } = require('./load');
const G = load(['taskQ', 'topicName', 'topicSub', 'LANG', 'U', 'T', 'RU'], true);
const L = G.L10N, IDS = L.ids;
let fails = 0;
const ok = (cond, what) => { if (!cond) fails++; console.log((cond ? '  ✓ ' : '  ✗ ') + what); };
const list = (a) => (a.length ? ' — ' + a.slice(0, 8).join('; ') : '');
const SRC = path.join(__dirname, '..', 'src', 'js');
const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');
const forms = (v) => (typeof v === 'string' ? [v] : Object.values(v));
const holes = (v) => [...new Set(forms(v).join(' ').match(/\{\w+\}|\[(?:share|plus|dotsv?)\]/g) || [])].sort().join(' ');

// ---------- словари ----------
const ru = L.dict.ru, keys = Object.keys(ru), bad = { miss: [], holes: [], forms: [], alien: [], marks: [] };
for (const id of IDS) {
  const d = L.dict[id];
  for (const k of keys) {
    if (d[k] === undefined) { bad.miss.push(id + ' ' + k); continue; }
    if (holes(d[k]) !== holes(ru[k])) bad.holes.push(`${id} ${k}: ${holes(d[k])} вместо ${holes(ru[k])}`);
    if (typeof d[k] !== 'string') for (const n of [0, 1, 2, 5, 11, 21, 22, 100]) if (d[k][L.rules[id].plural(n)] === undefined) bad.forms.push(`${id} ${k} (${n})`);
    if (typeof d[k] !== typeof ru[k]) bad.forms.push(id + ' ' + k);
    const text = forms(d[k]).join(' ');
    if ((id !== 'ru' && /[а-яё]/i.test(text)) || (id !== 'zh' && /[\u3400-\u9fff]/.test(text)) || (id === 'zh' && !/[\u3400-\u9fff]/.test(text) && !/^[{}\w%/：\s=²()+]*$/.test(text))) bad.alien.push(id + ' ' + k);
    if (/'|"/.test(text.replace(/<[^>]*>/g, '')) || (id === 'fr' && / [:;?!»]/.test(text)) || /\s\s|^\s|\s$/.test(text)) bad.marks.push(id + ' ' + k);
  }
  for (const k of Object.keys(d)) if (ru[k] === undefined) bad.miss.push('ru ' + k);
}
ok(keys.length > 200 && !bad.miss.length, `все фразы (${keys.length}) есть на всех ${IDS.length} языках` + list(bad.miss));
ok(!bad.holes.length, 'подстановки и значки те же, что в русском' + list(bad.holes));
ok(!bad.forms.length, 'формы слова по числу есть для любого числа' + list(bad.forms));
ok(!bad.alien.length, 'кириллица только в русском, иероглифы только в китайском' + list(bad.alien));
ok(!bad.marks.length, 'кавычки и апострофы типографские, во французском пробелы перед знаками неразрывные' + list(bad.marks));

// среди вариантов бывает равный верному, но вынесенный не до конца (30x + 36 = 2(15x + 18)): условие обязано сказать «всё»
const ALL = { ru: /\bвсе\b|(^|\s)все\s/, 'en-GB': /completely/, 'en-US': /completely/, de: /so weit wie möglich/, fr: /au maximum/, es: /todos/, zh: /全部/ };
const half = IDS.filter((id) => !ALL[id].test(L.dict[id].qFully) || ALL[id].test(L.dict[id].qFactor) || L.dict[id].qFully === L.dict[id].qFactor);
ok(!half.length, '«вынести всё общее» отличается от «вынести общий множитель» на каждом языке' + list(half));

// каждый ключ из кода есть в словаре, каждая фраза где-то нужна
const code = fs.readdirSync(SRC).filter((f) => !/^0[2-5]/.test(f)).map(read).join('\n');
const used = [...code.matchAll(/\b(?:U|T|RU|accSay)\('(\w+)'/g)].map((m) => m[1]).filter((k) => !/^(ls|lv|t|d|k|acc)$/.test(k));
ok(!used.filter((k) => ru[k] === undefined).length, 'все ключи из кода есть в словаре' + list(used.filter((k) => ru[k] === undefined)));
// общий файл 04-words-shared.js не меняем: его фразы нужны и тренажёрам, где окна ещё прежние
const keysOf = (f) => { const x = { ids: IDS, dict: {}, add: (id, d) => { x.dict[id] = Object.assign(x.dict[id] || {}, d); } }; new Function('window', read(f))({ L10N: x }); return Object.keys(x.dict.ru); };
const K = { shared: keysOf('04-words-shared.js'), acc: keysOf('04-words-accounts.js'), own: keysOf('05-words.js') };
const dead = K.acc.concat(K.own).filter((k) => !/^((ls|lv|t|d|acc)\d+|k[cef])$/.test(k) && !code.includes("'" + k + "'"));
ok(!dead.length, 'лишних фраз в словаре нет' + list(dead));
const twice = K.acc.filter((k) => K.shared.includes(k) || K.own.includes(k)).concat(K.own.filter((k) => K.shared.includes(k)));
ok(!twice.length && K.acc.every((k) => /^(acc|en|me|set|whyMove)/.test(k)), 'ни один ключ не записан в двух файлах, у фраз аккаунтов и окон свои приставки' + list(twice));

// общие файлы тренажёров
const shared = read('04-words-accounts.js').split('(function (L) {')[1] + read('04-words-shared.js').split('(function (L) {')[1] + read('02-l10n.js').split('window.L10N =')[1];
ok(!/algebra|exponent|fraction|скобк|множител|klammer|parenthès|paréntesis|括号|ALG1|EXP1|FRC1|averages/i.test(shared), 'в общих файлах нет ни слова про скобки и нет названия приложения');

// ---------- язык устройства ----------
const det = [[['ru-RU'], 'ru'], [['en-AU'], 'en-GB'], [['en-US'], 'en-US'], [['de-CH'], 'de'], [['fr-CA'], 'fr'], [['es-419'], 'es'], [['zh-TW'], 'zh'], [['id-ID', 'en-US'], 'en-US'], [['id-ID'], 'en-GB'], [[], 'en-GB']];
ok(det.every(([a, b]) => L.detect(a) === b), 'язык устройства определяется, незнакомый — English (UK)');

// ---------- задания ----------
// Условия и варианты на всех языках одни и те же. Это верно, пока в них нет знаков × ÷, десятичных чисел и чисел с разрядами.
const N = +(process.argv[2] || 300), wrong = [], seen = {}, same = {};
let n = 0;
for (const t of G.TOPICS) for (let i = 0; i < N; i++) {
  G.seedRnd(1000 * t.id + i);
  const task = G.genTask(t.id, null, null), all = [task.x, ...task.opts.map((o) => o.h)].map(G.plain);
  for (const s of all) if (/[×÷·:.,/]|\d{4}/.test(s)) wrong.push(`тема ${t.id}: запись зависит от языка: ${s}`);
  if (task.x2) wrong.push(`тема ${t.id}: вторая строка условия не переводится`);
  // равен ли неверный вариант верному: считаем обе записи в трёх точках
  const val = (s, x, y) => Function('x', 'y', 'return ' + s.replace(/−/g, '-').replace(/²|\^2/g, '**2').replace(/(\d|[xy)])(?=[xy(])/g, '$1*').replace(/(\*\*2)(?=[xy(])/g, '$1*'))(x, y);
  const at = (s) => [[2, 3], [5, 7], [11, 13]].map(([x, y]) => val(s, x, y)).join();
  const right = at(all[1 + task.opts.findIndex((o) => o.ok)]), twins = task.opts.filter((o, k) => !o.ok && at(all[1 + k]) === right).length;
  if (at(all[0]) !== right) wrong.push(`тема ${t.id}: верный вариант не равен условию: ${all[0]}`);
  if (twins) same[task.q] = (same[task.q] || 0) + 1;
  for (const id of IDS) {
    G.LANG.task = id;
    const q = G.taskQ(task.q, task.x);
    (seen[id] = seen[id] || new Set()).add(q); n++;
    if (/[[\]{}]/.test(q) || (!/^en/.test(id) && q === task.q && q !== 'Factorise' /* по-французски пишется так же */)) wrong.push(`${id}: не переведено «${q}»`);
    if (id === 'en-GB' && q !== task.q) wrong.push(`en-GB: «${q}» — не как в версии 8`);
    const two = /\)\s*\(/.test(all[0]);
    if (two !== (t.id === 9) || (two && q !== L.dict[id].qTwo)) wrong.push(`${id} тема ${t.id}: «${q}» для ${all[0]}`);
  }
}
ok(!wrong.length, `задания на всех языках: ${n} формулировок, условия и варианты от языка не зависят` + list([...new Set(wrong)]));
ok(Object.keys(same).join() === 'Factorise completely', `равный верному вариант бывает только там, где сказано «всё» (${JSON.stringify(same)})`);
ok(IDS.every((id) => seen[id].size >= 5), 'формулировок на каждом языке не меньше пяти');

// ---------- темы: 49 пар ----------
const tb = [];
for (const ui of IDS) for (const task of IDS) {
  G.LANG.ui = ui; G.LANG.task = task;
  const dot = L.rules[task].mul !== '×';
  for (const t of G.TOPICS) for (const s of [G.topicName(t.id), G.topicSub(t.id)]) if (!s || /[[\]{}]/.test(s) || (dot && /[×÷]/.test(s))) tb.push(`${ui}/${task} ${t.id}: ${s}`);
}
ok(!tb.length, 'названия тем во всех 49 парах: без дыр, знаки — как в заданиях' + list(tb));
ok(!L.missing.length, 'ни одна фраза не потерялась' + list([...L.missing]));

// ---------- таблица фраз ----------
const P = require('../tools/phrases');
ok(fs.existsSync(P.FILE) && fs.readFileSync(P.FILE, 'utf8') === P.table(), 'docs/phrases.md свежая (обновить: node tools/phrases.js)');

console.log(fails ? `\nНе прошло: ${fails}` : '\nВсё прошло');
process.exit(fails ? 1 : 0);
