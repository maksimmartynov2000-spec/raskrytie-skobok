// ===================== Генераторы заданий =====================
// Тема — тип задания одного уровня и одного раздела (kind: 'c' — приведение подобных, 'e' — раскрытие скобок,
// 'f' — разложение на множители). Генератор возвращает задание:
//   { q: формулировка (по-английски), x: выражение (html), opts: [6 вариантов {h, ok, …}], chk: данные для теста }
// Все варианты проверяются точной алгеброй (00-math.js): верный ровно один, остальные не равны ни ему, ни друг другу
// (кроме «Factorise completely»: там среди неверных бывают равные, но разложенные не до конца — это и есть ошибка).
//
// Ограничения ученика со слабой подготовкой (решения владельца от 08.12.2026):
//   нет дробей (ни десятичных, ни обыкновенных), нет корней; переменная x (и y — только в подобных с двумя буквами);
//   уровень 1 — без отрицательных чисел (только вычитание) и без степеней, в вариантах тоже;
//   уровень 2 — изредка минус внутри скобки, x² только там, где он получается сам (x·x), ничего не начинается с минуса;
//   уровень 3 — минус перед скобкой и две скобки.

// ---------- случайные числа ----------
let RND = Math.random;
function seedRnd(seed) { // mulberry32 — для тестов и для примеров в списке тем
  let a = seed >>> 0;
  RND = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ri = (a, b) => a + Math.floor(RND() * (b - a + 1));
const pick = (arr) => arr[Math.floor(RND() * arr.length)];
const chance = (p) => RND() < p;
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(RND() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sgn = () => (chance(0.5) ? 1 : -1);

// ---------- строительные блоки ----------
const P = A.p;
const C = (n) => pconst(n);
const X = (c, e) => mono(c, { x: e || 1 });
const Yv = (c) => mono(c, { y: 1 });
const XY = (c) => mono(c, { x: 1, y: 1 });
const sum = (...ps) => ps.reduce((a, b) => padd(a, b), new Map());
// запись «как написано»: слагаемые не приводятся (3x + 2 + 5x + 4)
const written = (terms) => A.add(...terms.map(([s, p]) => [s, P(p)]));
const prod = (m, br) => A.mul(P(m), P(br));
const coefOf = (p, e) => { for (const t of pterms(p)) if (mkey(t.e, 1) === mkey(e, 1)) return t.c.n / t.c.d; return 0; };

// ---------- что допустимо на уровне ----------
// многочлены узла: для произведения — каждый множитель
const partsOf = (node) => (node.k === 'p' ? [node.p] : node.k === 'mul' ? node.it.map((x) => (x.k === 'p' ? x.p : evp(x))) : [evp(node)]);
function allowed(node, lv) {
  let parts;
  try { parts = partsOf(node); } catch (e) { return false; }
  for (const p of parts) {
    if (pzero(p)) return false;
    for (const t of pterms(p)) {
      if (t.c.d !== 1 || t.r !== 1 || Math.abs(t.c.n) > 150) return false;
      if (lv === 1 && (t.c.n < 0 || pdeg(t) > 1)) return false;
      if (pdeg(t) > 2) return false;
    }
  }
  if (lv <= 2) {
    if (render(node).startsWith(MINUS)) return false;
    if (node.k === 'mul' && pterms(parts[0])[0].c.n < 0) return false;
  }
  if (node.k === 'mul' && parts.some((p) => { const n = pnum(p); return n && Math.abs(n.n) === 1 && n.d === 1; })) return false; // 1(x + 5)
  return true;
}

// разложено до конца: одночлен × скобка, в скобке нет общего множителя (ни числа, ни буквы)
function isComplete(node) {
  if (node.k !== 'mul' || node.it.length !== 2 || node.it.some((x) => x.k !== 'p')) return false;
  const [m, br] = node.it.map((x) => x.p);
  if (m.size !== 1 || br.size < 2) return false;
  const ts = pterms(br);
  if (ts.reduce((g, t) => gcd(g, t.c.n), 0) !== 1) return false;
  for (const v of pvars(br)) if (ts.every((t) => t.e[v])) return false;
  return true;
}

// ---------- выбор шести вариантов ----------
// same(a, b) — одинаковы ли варианты по смыслу; cands — типичные ошибки (берутся первыми), fill() — запасные варианты
function sixOptions(correct, cands, fill, same) {
  const opts = [correct];
  const hs = new Set([render(correct.n)]);
  const tryAdd = (c) => {
    if (opts.length >= 6 || !c || !c.n) return;
    let h;
    try { h = render(c.n); if (hs.has(h) || opts.some((o) => same(o, c))) return; } catch (e) { return; }
    hs.add(h); opts.push(c);
  };
  shuffle(cands.filter(Boolean)).forEach(tryAdd);
  for (let i = 0; opts.length < 6 && i < 400; i++) { let c = null; try { c = fill(); } catch (e) { c = null; } tryAdd(c); }
  if (opts.length < 6) throw new Error('не набралось шести вариантов');
  correct.ok = true;
  return shuffle(opts).map((o) => Object.assign(o, { h: render(o.n), ok: !!o.ok }));
}
const sameExpr = (a, b) => { try { return req(ev(a.n), ev(b.n)); } catch (e) { return true; } };
// «разложите до конца»: равные условию, но разложенные не до конца — разные варианты (это и есть типичная ошибка)
const sameFact = (a, b) => sameExpr(a, b) && (isComplete(a.n) || a.ok) && (isComplete(b.n) || b.ok);
const opt = (n) => ({ n });

// form: 'poly' — ответ многочлен (приведён); 'factor' — разложение до конца, остальные варианты не равны условию;
//       'complete' — разложение до конца, среди неверных бывают разложенные не до конца
function mkTask(q, src, correct, cands, fill, form, lv) {
  if (!allowed(correct, lv)) throw new Error('ответ не подходит уровню');
  const ok = (c) => c && c.k && allowed(c, lv);
  const all = cands.filter(ok).map(opt);
  const f2 = () => { const c = fill(); return ok(c) ? opt(c) : null; };
  const opts = sixOptions(opt(correct), all, f2, form === 'complete' ? sameFact : sameExpr);
  return { q, x: render(src), opts, chk: { t: 'eqv', src, form, lv } };
}

// ---------- типичные ошибки при раскрытии скобок ----------
// Вычисление выражения «с ошибкой ученика»:
//   first — множитель перед скобкой умножил только первое слагаемое: 3(x + 4) = 3x + 4
//   last — только второе: 3(x + 4) = x + 12
//   minus1 — минус перед скобкой поменял знак только у первого слагаемого: −2(x + 3) = −2x + 6
//   nosign — минус перед скобкой потерялся: 5x − 2(x + 1) = 5x + 2x + 2
//   x2 — x · x = 2x
//   fl — в двух скобках перемножены только первые и последние: (x + 2)(x + 3) = x² + 6
//   flsum — последние сложены, а не перемножены: (x + 2)(x + 3) = x² + 5x + 5
const ERRS = ['first', 'last', 'minus1', 'nosign', 'x2', 'fl', 'flsum'];
function mulMono(a, b, mode) { // одночлены; x2: x · x = 2x
  const r = pmul(a, b);
  if (mode !== 'x2') return r;
  const t = pterms(r)[0];
  if (!t || (t.e.x || 0) !== 2 || !pterms(a)[0].e.x || !pterms(b)[0].e.x) return r;
  const e = Object.assign({}, t.e, { x: 1 });
  return pfrom([{ c: qmul(t.c, Q(2)), e, r: 1 }]);
}
function mulErr(a, b, mode) {
  const A1 = psorted(a), B1 = psorted(b);
  const mm = (s, t) => mulMono(pfrom([s]), pfrom([t]), mode);
  if (A1.length === 1 && B1.length > 1) {
    const m = A1[0];
    if (mode === 'first') return padd(mm(m, B1[0]), pfrom(B1.slice(1)));
    if (mode === 'last') return padd(pfrom(B1.slice(0, -1)), mm(m, B1[B1.length - 1]));
    if (mode === 'minus1' && m.c.n < 0) {
      const ts = B1.map((t) => mm({ c: qneg(m.c), e: m.e, r: 1 }, t));
      return padd(pneg(ts[0]), sum(...ts.slice(1)));
    }
    if (mode === 'nosign' && m.c.n < 0) return sum(...B1.map((t) => mm({ c: qneg(m.c), e: m.e, r: 1 }, t)));
    return sum(...B1.map((t) => mm(m, t)));
  }
  if (A1.length === 2 && B1.length === 2) {
    if (mode === 'fl') return padd(mm(A1[0], B1[0]), mm(A1[1], B1[1]));
    if (mode === 'flsum') return sum(mm(A1[0], B1[0]), mm(A1[0], B1[1]), mm(A1[1], B1[0]), pfrom([A1[1]]), pfrom([B1[1]]));
  }
  let out = new Map();
  for (const s of A1) for (const t of B1) out = padd(out, mm(s, t));
  return out;
}
function evErr(node, mode) {
  switch (node.k) {
    case 'p': return node.p;
    case 'mul': return node.it.map((x) => evErr(x, mode)).reduce((acc, p) => mulErr(acc, p, mode));
    case 'add': return node.it.reduce((acc, [s, x]) => {
      const v = evErr(x, mode);
      if (s > 0) return padd(acc, v);
      const isBracket = x.k === 'mul' || (x.k === 'p' && x.p.size > 1);
      if (isBracket && mode === 'nosign') return padd(acc, v);
      if (isBracket && mode === 'minus1') { const ts = psorted(v); return padd(acc, padd(pneg(pfrom([ts[0]])), pfrom(ts.slice(1)))); }
      return psub(acc, v);
    }, new Map());
  }
  throw new Error('evErr: ' + node.k);
}
const errPolys = (src) => ERRS.map((m) => { try { return P(evErr(src, m)); } catch (e) { return null; } });

// запасной вариант: немного изменить один коэффициент
function nudge(p, lo) {
  const ts = psorted(p);
  const i = Math.floor(RND() * ts.length), t = ts[i];
  const d = pick([1, -1, 2, -2, 1, -1, 3]);
  let c = qadd(t.c, Q(d));
  if (lo !== undefined && c.n / c.d < lo) c = qadd(t.c, Q(Math.abs(d)));
  return pfrom(ts.map((s, j) => (j === i ? { c, e: s.e, r: 1 } : s)));
}
const nudgeProd = (m, br, lo) => (chance(0.3) ? prod(nudge(m, 1), br) : prod(m, nudge(br, lo)));

// ---------- 1. Подобные слагаемые: 3x + 5x, 7x − 2x + x ----------
function genLike1() {
  let cs, ss, r;
  for (;;) {
    const n = pick([2, 2, 3, 3]);
    cs = Array.from({ length: n }, () => ri(1, 9));
    ss = [1].concat(Array.from({ length: n - 1 }, () => (chance(0.35) ? -1 : 1)));
    r = cs.reduce((a, c, i) => a + ss[i] * c, 0);
    if (r >= 1 && cs.filter((c) => c === 1).length <= 1 && !(n === 2 && ss[1] < 0 && r === 1)) break;
  }
  const src = written(cs.map((c, i) => [ss[i], X(c)]));
  const all = cs.reduce((a, b) => a + b, 0);
  const cands = [P(C(r)), P(X(all)), P(X(cs.reduce((a, b) => a * b, 1))), P(X(r + 1)), P(X(r + 2)), P(X(r - 1)), P(C(all))];
  // минус «съел» всё, что после него: 7x − 2x + x = 7x − 3x
  if (cs.length === 3 && ss[1] < 0 && ss[2] > 0) cands.push(P(X(cs[0] - cs[1] - cs[2])));
  if (cs.length === 3 && ss[2] < 0) cands.push(P(X(cs[0] + cs[1] + cs[2] - 2 * cs[1])));
  const fill = () => (chance(0.75) ? P(X(ri(1, all + 6))) : P(C(ri(2, all + 6))));
  return mkTask('Simplify', src, P(X(r)), cands, fill, 'poly', 1);
}

// ---------- 2. Подобные и числа: 3x + 2 + 5x + 4 ----------
function genLike2() {
  let a, b, c, d, sc, sd, three, A1, B1;
  for (;;) {
    a = ri(1, 9); b = ri(1, 9); c = ri(1, 9); d = ri(1, 9);
    three = chance(0.25);
    sc = chance(0.3) ? -1 : 1; sd = chance(0.3) ? -1 : 1;
    A1 = a + sc * c; B1 = three ? b : b + sd * d;
    if (A1 >= 1 && B1 >= 1 && !(a === 1 && c === 1)) break;
  }
  const xs = [[1, X(a)], [sc, X(c)]], ns = three ? [[1, C(b)]] : [[1, C(b)], [sd, C(d)]];
  let order;
  if (three) order = pick([[xs[0], ns[0], xs[1]], [ns[0], xs[0], xs[1]]]);
  else order = pick([[xs[0], ns[0], xs[1], ns[1]], [xs[0], ns[0], xs[1], ns[1]], [ns[0], xs[0], ns[1], xs[1]], [xs[0], xs[1], ns[0], ns[1]]]);
  if (order[0][0] < 0) order = [xs[0], ns[0], xs[1]].concat(ns.slice(1)); // первым не может идти вычитаемое
  const src = written(order);
  const correct = P(padd(X(A1), C(B1)));
  const cands = [P(X(A1 + B1)), P(C(A1 + B1)), P(padd(X(B1), C(A1))), P(padd(X(A1), C(b))), P(padd(X(a), C(B1))),
    P(padd(X(a + c), C(three ? b : b + d))), P(padd(X(A1), C(B1 + 1))), P(padd(X(A1 + 1), C(B1)))];
  const fill = () => P(padd(X(ri(1, A1 + 5)), C(ri(1, B1 + 6))));
  return mkTask('Simplify', src, correct, cands, fill, 'poly', 1);
}

// ---------- 3. Раскрыть скобку: 3(x + 4), 2(3x + 1) ----------
function genExp1() {
  const k = ri(2, 9), m = chance(0.6) ? 1 : ri(2, 5), n = ri(1, 9);
  const br = padd(X(m), C(n));
  const src = prod(C(k), br);
  const correct = P(evp(src));
  const cands = errPolys(src).concat([P(padd(X(k * m), C(k + n))), P(padd(X(k + m), C(k * n))), P(X(k * m + k * n)), P(padd(X(k * m), C(k * n + k)))]);
  const fill = () => P(nudge(evp(src), 1));
  return mkTask('Expand', src, correct, cands, fill, 'poly', 1);
}

// ---------- 4. Вынести число за скобку: 6x + 9 = 3(2x + 3) ----------
function genFac1() {
  let k, m, n;
  do { k = ri(2, 9); m = chance(0.5) ? 1 : ri(2, 5); n = ri(1, 9); } while (gcd(m, n) !== 1 || k * n > 60);
  const src = P(padd(X(k * m), C(k * n)));
  const correct = prod(C(k), padd(X(m), C(n)));
  const cands = [prod(C(k), padd(X(m), C(k * n))), prod(C(k), padd(X(k * m), C(n))), prod(C(k), padd(X(n), C(m))),
    m > 1 ? prod(C(k * m), padd(X(1), C(n))) : prod(C(k), padd(X(k), C(n))), prod(C(k), padd(X(m), C(n + 1))),
    prod(C(n > 1 ? n : k + 1), padd(X(m), C(k))), prod(C(k + 1), padd(X(m), C(n)))];
  const fill = () => nudgeProd(C(k), padd(X(m), C(n)), 1);
  return mkTask('Factorise', src, correct, cands, fill, 'factor', 1);
}

// ---------- 5. Подобные с x и y: 2x + 3y + x + 4y ----------
function genLike3() {
  let a, b, c, d, sc, sd, A1, B1;
  for (;;) {
    a = ri(1, 9); b = ri(1, 9); c = ri(1, 9); d = ri(1, 9);
    sc = chance(0.3) ? -1 : 1; sd = chance(0.3) ? -1 : 1;
    A1 = a + sc * c; B1 = b + sd * d;
    if (A1 >= 1 && B1 >= 1 && !(a === 1 && c === 1 && b === 1)) break;
  }
  const x1 = [1, X(a)], y1 = [1, Yv(b)], x2 = [sc, X(c)], y2 = [sd, Yv(d)];
  const order = pick([[x1, y1, x2, y2], [x1, y1, y2, x2], [y1, x1, x2, y2], [x1, y1, x2, y2], [y1, x1, y2, x2]]);
  const src = written(order);
  const correct = P(padd(X(A1), Yv(B1)));
  const cands = [P(XY(A1 + B1)), P(X(A1 + B1)), P(padd(X(B1), Yv(A1))), P(padd(X(a + c), Yv(b + d))), P(padd(X(A1), Yv(b))),
    P(padd(X(a), Yv(B1))), P(padd(X(A1), Yv(B1 + 1))), P(padd(X(A1 + 1), Yv(B1))), P(padd(XY(A1), C(B1)))];
  const fill = () => P(padd(X(ri(1, A1 + 5)), Yv(ri(1, B1 + 5))));
  return mkTask('Simplify', src, correct, cands, fill, 'poly', 2);
}

// ---------- 6. Буква перед скобкой: x(x + 3), 2x(x + 4), x(x − 2) ----------
function genExp2() {
  const f = pick(['x', 'x', 'x', 'xm', 'kx', 'kx']);
  const k = f === 'kx' ? ri(2, 6) : 1, m = f === 'xm' ? ri(2, 6) : 1, n = ri(1, 10), s = chance(0.25) ? -1 : 1;
  const out = X(k), br = padd(X(m), C(s * n));
  const src = prod(out, br);
  const correct = P(evp(src));
  const cands = errPolys(src).concat([P(padd(X(k * m, 2), X(-s * k * n))), P(padd(X(k * m, 2), C(s * k * n))), P(padd(X(k * m), C(s * n))),
    P(padd(X(k * m + 1, 2), X(s * k * n))), P(padd(X(k * m, 2), X(s * (k * n + 1))))]);
  const fill = () => P(nudge(evp(src)));
  return mkTask('Expand', src, correct, cands, fill, 'poly', 2);
}

// ---------- 7. Вынести x за скобку: x² + 5x = x(x + 5) ----------
function genFac2() {
  let m, n;
  do { m = chance(0.5) ? 1 : ri(2, 6); n = ri(1, 12); } while (gcd(m, n) !== 1);
  const s = chance(0.25) ? -1 : 1;
  const br = padd(X(m), C(s * n));
  const src = P(evp(prod(X(1), br)));
  const correct = prod(X(1), br);
  const cands = [prod(X(1), padd(X(m, 2), C(s * n))), prod(X(1, 2), br), prod(X(1), padd(X(m), C(-s * n))),
    prod(X(1), padd(X(n), C(s * m))), prod(X(n), padd(X(m), C(s))), prod(X(1), padd(X(m), C(s * (n + 1)))),
    prod(X(2), br), prod(C(m), padd(X(1, 2), X(s * n)))];
  const fill = () => nudgeProd(X(1), br);
  return mkTask('Factorise', src, correct, cands, fill, 'factor', 2);
}

// ---------- 8. Раскрыть и упростить: 2(x + 3) + 4(x + 1) ----------
function genExp3() {
  const f = pick(['kk', 'kk', 'kc', 'kx', 'xk', 'mi']);
  const k = ri(2, 6), m = ri(2, 6), a = ri(1, 6), b = ri(1, 6), c = ri(1, 9);
  const B = (s, n) => padd(X(1), C(s * n));
  let src;
  switch (f) {
    case 'kk': src = A.add([1, prod(C(k), B(1, a))], [1, prod(C(m), B(1, b))]); break;
    case 'kc': src = A.add([1, prod(C(k), B(1, a))], [1, P(C(c))]); break;
    case 'kx': src = A.add([1, prod(C(k), B(1, a))], [1, P(X(m))]); break;
    case 'xk': src = A.add([1, P(X(m))], [1, prod(C(k), B(1, a))]); break;
    default: src = A.add([1, prod(C(k), B(-1, a))], [1, P(X(m))]); // 3(x − 2) + 4x
  }
  const correct = P(evp(src));
  const v = evp(src), cx = coefOf(v, { x: 1 }), c0 = coefOf(v, {});
  const cands = errPolys(src).concat([P(X(cx + c0)), P(padd(X(c0), C(cx))), P(padd(X(cx), C(c0 + 1))), P(padd(X(cx + 1), C(c0)))]);
  const fill = () => P(nudge(v));
  return mkTask('Expand and simplify', src, correct, cands, fill, 'poly', 2);
}

// ---------- 9. Две скобки: (x + 2)(x + 3) ----------
function genExp4() {
  const a = ri(1, 9), b = ri(1, 9);
  const r = RND();
  const sa = r < 0.12 ? -1 : 1, sb = r < 0.42 ? -1 : 1;
  const b1 = padd(X(1), C(sa * a)), b2 = padd(X(1), C(sb * b));
  const src = chance(0.5) ? A.mul(P(b1), P(b2)) : A.mul(P(b2), P(b1));
  const v = evp(src);
  const cands = errPolys(src).concat([P(sum(X(1, 2), X(a + b), C(a * b))), P(sum(X(1, 2), X(a * b), C(a + b))), P(sum(X(1, 2), X(sa * a + sb * b), C(-sa * sb * a * b))),
    P(sum(X(1, 2), X(-(sa * a + sb * b)), C(sa * sb * a * b))), P(sum(X(2), C(sa * a + sb * b)))]);
  const fill = () => P(nudge(v));
  return mkTask('Expand and simplify', src, P(v), cands, fill, 'poly', 3);
}

// ---------- 10. Минус перед скобкой: −2(x + 3), 5x − 2(x + 1), 3x + 7 − (x + 2) ----------
function genExp5() {
  const f = pick(['neg', 'px', 'px', 'one', 'kk']);
  const k = ri(2, 6), a = ri(1, 9);
  let src, q = 'Expand and simplify';
  if (f === 'neg') { src = prod(C(-k), padd(X(1), C((chance(0.25) ? -1 : 1) * a))); q = 'Expand'; }
  else if (f === 'px') { const p = ri(k + 1, 9); src = A.add([1, P(X(p))], [-1, prod(C(k), padd(X(1), C(a)))]); }
  else if (f === 'one') {
    const p = ri(2, 9), c = ri(a + 1, 15);
    src = A.add([1, P(X(p))], [1, P(C(c))], [-1, P(padd(X(1), C(a)))]);
  } else { const m = ri(2, k + 3), kk = m + ri(1, 3), b = ri(1, 6); src = A.add([1, prod(C(kk), padd(X(1), C(a)))], [-1, prod(C(m), padd(X(1), C(b)))]); }
  const v = evp(src);
  const cands = errPolys(src).concat([P(pneg(v)), P(padd(X(coefOf(v, { x: 1 })), C(-coefOf(v, {}))))]);
  const fill = () => P(nudge(v));
  return mkTask(q, src, P(v), cands, fill, 'poly', 3);
}

// ---------- 11. Вынести всё общее: 6x² + 9x = 3x(2x + 3), 12x + 18 = 6(2x + 3) ----------
function genFac3() {
  const divs = (g) => { const out = []; for (let d = 2; d < g; d++) if (g % d === 0) out.push(d); return out; };
  let g, m, n;
  const withX = chance(0.6);
  do {
    g = withX ? ri(2, 6) : pick([4, 6, 8, 9, 10, 12]);
    m = withX ? ri(1, 4) : ri(1, 5); n = ri(1, 9);
  } while (gcd(m, n) !== 1 || g * m > 30 || g * n > 60 || m === n);
  const s = withX && chance(0.2) ? -1 : 1;
  const out = withX ? X(g) : C(g);
  const br = withX ? padd(X(m), C(s * n)) : padd(X(m), C(n));
  const src = P(evp(prod(out, br)));
  const correct = prod(out, br);
  const cands = [];
  for (const d of divs(g)) cands.push(prod(withX ? X(d) : C(d), pscale(br, g / d))); // разложено не до конца
  if (withX) {
    cands.push(prod(C(g), padd(X(m, 2), X(s * n))), prod(X(1), padd(X(g * m), C(s * g * n))), // вынесли только число / только x
      prod(X(g), padd(X(m), C(s * g * n))), prod(X(g), padd(X(g * m), C(s * n))), prod(X(g), padd(X(n), C(s * m))), prod(X(g), padd(X(m), C(-s * n))));
  } else {
    cands.push(prod(C(g), padd(X(m), C(g * n))), prod(C(g), padd(X(g * m), C(n))), prod(C(g), padd(X(n), C(m))), prod(C(g), padd(X(m), C(n + 1))));
  }
  const fill = () => nudgeProd(out, br, 1);
  return mkTask('Factorise completely', src, correct, cands, fill, 'complete', 3);
}

// ---------- темы ----------
// id — постоянный номер (по нему в коде прогресса узнаётся тема): только дописывать, не менять.
const LEVELS = [
  { lv: 1, name: 'Уровень 1 · Основы', sub: 'Без отрицательных чисел и без степеней' },
  { lv: 2, name: 'Уровень 2 · Шаг вперёд', sub: 'Две буквы, x перед скобкой, раскрыть и упростить' },
  { lv: 3, name: 'Уровень 3 · Посложнее', sub: 'Две скобки, минус перед скобкой, вынести всё общее' },
];
const KINDS = [
  { k: 'c', name: 'Приведение подобных', en: 'Simplify' },
  { k: 'e', name: 'Раскрытие скобок', en: 'Expand' },
  { k: 'f', name: 'Разложение на множители', en: 'Factorise' },
];
const TOPICS = [
  { id: 1, lv: 1, k: 'c', t: 'Подобные слагаемые', d: 'Simplify · одна буква', g: genLike1 },
  { id: 2, lv: 1, k: 'c', t: 'Подобные и числа', d: 'Simplify · буквы и числа отдельно', g: genLike2 },
  { id: 3, lv: 1, k: 'e', t: 'Раскрыть скобку', d: 'Expand · число перед скобкой', g: genExp1 },
  { id: 4, lv: 1, k: 'f', t: 'Вынести число за скобку', d: 'Factorise · общий множитель — число', g: genFac1 },
  { id: 5, lv: 2, k: 'c', t: 'Подобные с x и y', d: 'Simplify · две буквы', g: genLike3 },
  { id: 6, lv: 2, k: 'e', t: 'x перед скобкой', d: 'Expand · x · x = x²', g: genExp2 },
  { id: 7, lv: 2, k: 'f', t: 'Вынести x за скобку', d: 'Factorise · общий множитель — x', g: genFac2 },
  { id: 8, lv: 2, k: 'e', t: 'Раскрыть и упростить', d: 'Expand and simplify', g: genExp3 },
  { id: 9, lv: 3, k: 'e', t: 'Две скобки', d: 'Expand and simplify · (x + a)(x + b)', g: genExp4 },
  { id: 10, lv: 3, k: 'e', t: 'Минус перед скобкой', d: 'Expand and simplify · знаки в скобке', g: genExp5 },
  { id: 11, lv: 3, k: 'f', t: 'Вынести всё общее', d: 'Factorise completely · число и x', g: genFac3 },
];
const TOPIC = {}; TOPICS.forEach((t) => { TOPIC[t.id] = t; });

// какие темы доступны при выборе разделов o = {k: ['c','e','f']}
const topicOn = (topic, o) => !o || !o.k || o.k.includes(topic.k);

// одно задание по теме; recent — тексты последних заданий, чтобы не повторяться
function genTask(topicId, o, recent) {
  const topic = TOPIC[topicId];
  let task = null;
  for (let i = 0; i < 40; i++) {
    try { task = topic.g(); } catch (e) { if (i === 39) throw e; continue; }
    task.key = task.q + '|' + task.x;
    if (!recent || !recent.includes(task.key)) break;
  }
  task.topic = topicId;
  task.wide = task.opts.some((x) => plain(x.h).length > 12);
  return task;
}
