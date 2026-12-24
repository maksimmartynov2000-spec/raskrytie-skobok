// Проверка заданий: каждая тема, тысячи случайных заданий. Для каждого задания независимо от генератора
// пересчитывается точной алгеброй:
//   ровно один верный вариант; он равен условию и записан в нужной форме (приведён / разложен до конца);
//   остальные варианты неверны: не равны условию (или, в «Factorise completely», разложены не до конца) и не повторяются;
//   ограничения уровня: нет дробей и корней; уровень 1 — без отрицательных чисел и степеней (и в вариантах);
//   уровень 2 — ничего не начинается с минуса; везде степень не выше 2, числа небольшие;
//   запись без мусора («+ −», «1x», «x¹», «undefined»…).
// Запуск: node tests/gen.js [число заданий на тему, по умолчанию 3000]   --show — показать примеры
const { load } = require('./load');
const G = load();
const N = +(process.argv.filter((a) => /^\d+$/.test(a))[0] || 3000);
let fails = 0, total = 0;
const bad = (msg) => { fails++; if (fails <= 40) console.log('  ✗ ' + msg); };

function checkText(h, where) {
  const t = G.plain(h);
  if (/undefined|NaN|null|object|Infinity/.test(t)) return where + ': мусор в записи «' + t + '»';
  if (/[+−-]\s*[+−-]/.test(t)) return where + ': два знака подряд «' + t + '»';
  if (/(^|[^0-9])1[a-z(]/.test(t)) return where + ': коэффициент 1 «' + t + '»';
  if (/(^|[^0-9])0[a-z(]/.test(t)) return where + ': коэффициент 0 «' + t + '»';
  if (/\^1(?!\d)/.test(t)) return where + ': степень 1 «' + t + '»';
  if (/\(\s*\)/.test(t)) return where + ': пустые скобки';
  if (/[\/\[,√.]/.test(t)) return where + ': дробь или корень «' + t + '»';
  if (/\^[3-9]/.test(t)) return where + ': степень выше 2 «' + t + '»';
  return null;
}
// многочлены, из которых состоит вариант: многочлен или произведение многочленов
const parts = (n) => (n.k === 'p' ? [n.p] : n.k === 'mul' ? n.it.map((x) => G.rpoly(G.ev(x))) : null);
// разложено до конца — независимая проверка: одночлен × скобка, у скобки НОД коэффициентов 1 и нет общей буквы
function complete(n) {
  if (n.k !== 'mul' || n.it.length !== 2) return false;
  const [m, br] = parts(n);
  if (!m || !br || G.pterms(m).length !== 1 || G.pterms(br).length < 2) return false;
  const ts = G.pterms(br);
  let g = 0; const gg = (a, b) => (b ? gg(b, a % b) : Math.abs(a));
  for (const t of ts) g = gg(g, t.c.n);
  if (g !== 1) return false;
  return !['x', 'y'].some((v) => ts.every((t) => t.e[v]));
}

function verify(task, label, lv) {
  const o = task.opts;
  if (!o || o.length !== 6) return bad(label + ': вариантов ' + (o && o.length));
  const oks = o.filter((x) => x.ok);
  if (oks.length !== 1) return bad(label + ': верных вариантов ' + oks.length);
  const ok = oks[0];
  if (new Set(o.map((x) => x.h)).size !== 6) return bad(label + ': одинаковая запись вариантов');
  const show = () => G.plain(task.x) + ' → ' + o.map((x) => (x.ok ? '[' : '') + G.plain(x.h) + (x.ok ? ']' : '')).join(' ; ');
  for (const h of [task.x].concat(o.map((x) => x.h))) { const e = checkText(h, label); if (e) return bad(e + ' | ' + show()); }
  if (!/^(Simplify|Expand|Expand and simplify|Factorise|Factorise completely)$/.test(task.q)) return bad(label + ': формулировка «' + task.q + '»');
  const c = task.chk, cv = G.ev(c.src);
  const eq = (x) => G.req(G.ev(x.n), cv);
  // верный вариант
  if (!eq(ok)) return bad(label + ': верный вариант не равен условию: ' + show());
  if (G.plain(ok.h) === G.plain(task.x)) return bad(label + ': ответ совпадает с условием: ' + show());
  if (c.form === 'poly' && ok.n.k !== 'p') return bad(label + ': ответ не приведён: ' + show());
  if ((c.form === 'factor' || c.form === 'complete') && !complete(ok.n)) return bad(label + ': ответ разложен не до конца: ' + show());
  // неверные варианты
  for (const x of o) {
    if (x.ok) continue;
    if (c.form === 'complete') { if (eq(x) && complete(x.n)) return bad(label + ': второй верный вариант: ' + show()); }
    else if (eq(x)) return bad(label + ': неверный вариант равен условию: ' + show());
  }
  if (c.form !== 'complete') for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (G.req(G.ev(o[i].n), G.ev(o[j].n))) return bad(label + ': два варианта равны: ' + show());
  // ограничения уровня
  for (const x of o) {
    const ps = parts(x.n);
    if (!ps || ps.some((p) => !p)) return bad(label + ': вариант не многочлен и не произведение: ' + show());
    for (const p of ps) for (const t of G.pterms(p)) {
      if (t.c.d !== 1 || t.r !== 1) return bad(label + ': дробь или корень: ' + show());
      if (Math.abs(t.c.n) > 150) return bad(label + ': большое число: ' + show());
      if (G.pdeg(t) > 2) return bad(label + ': степень выше 2: ' + show());
      if (lv === 1 && (t.c.n < 0 || G.pdeg(t) > 1)) return bad(label + ': на уровне 1 минус или степень в варианте: ' + show());
    }
    if (lv <= 2 && G.plain(x.h).startsWith('−')) return bad(label + ': вариант начинается с минуса: ' + show());
  }
  const xt = G.plain(task.x);
  if (lv === 1 && (/\^/.test(xt) || xt.startsWith('−') || /\(−/.test(xt))) return bad(label + ': на уровне 1 степень или отрицательное число в условии: ' + show());
  if (lv === 2 && (xt.startsWith('−') || /\)\s*−\s*\d*\(/.test(xt))) return bad(label + ': на уровне 2 минус перед скобкой: ' + show());
  const v = G.rpoly(cv);
  if (!v || G.pvars(v).some((x) => x !== 'x' && x !== 'y')) return bad(label + ': переменные: ' + show());
  total++;
}

let seed = 1;
const examples = [];
for (const t of G.TOPICS) {
  const n0 = total;
  for (let i = 0; i < N; i++) {
    G.seedRnd(seed++);
    let task;
    try { task = G.genTask(t.id, null, null); } catch (e) { bad(`тема ${t.id}: ${e.message}`); continue; }
    verify(task, `тема ${t.id}`, t.lv);
    if (i < 4) examples.push(`${t.id}. ${task.q}: ${G.plain(task.x)} → ${task.opts.map((x) => (x.ok ? '[' : '') + G.plain(x.h) + (x.ok ? ']' : '')).join(' ; ')}`);
  }
  console.log(`  тема ${String(t.id).padStart(2)} ${G.L10N.dict.ru['t' + t.id]}: ${total - n0} заданий`);
}
// разнообразие: в каждой теме мало повторов
for (const t of G.TOPICS) {
  const keys = new Set();
  G.seedRnd(777 + t.id);
  for (let i = 0; i < 200; i++) keys.add(G.genTask(t.id, null, null).key);
  if (keys.size < ([6, 7].includes(t.id) ? 60 : 90)) bad(`тема ${t.id}: мало разных заданий (${keys.size} из 200)`);
}
// темы: номера не повторяются, у каждой — уровень и раздел
const ids = G.TOPICS.map((t) => t.id);
if (new Set(ids).size !== ids.length) bad('номера тем повторяются');
for (const t of G.TOPICS) if (![1, 2, 3].includes(t.lv) || !['c', 'e', 'f'].includes(t.k)) bad(`тема ${t.id}: уровень или раздел`);
if (process.argv.includes('--show')) console.log(examples.join('\n'));
console.log(fails ? `\nНе прошло: ${fails} (проверено ${total})` : `\nВсё прошло: проверено ${total} заданий`);
process.exit(fails ? 1 : 0);
