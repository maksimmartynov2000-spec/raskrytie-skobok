// ===================== Фразы Algebra Basics =====================
// Только то, чего нет в других тренажёрах: уровни, разделы микса, темы, формулировки заданий, подпись заставки, своя фраза про запасной код.
//   lv1–3, ls1–3 — уровень и пояснение; kc, ke, kf — разделы микса; t1–11, d1–11 — тема и пояснение (номер — id темы из 10-gen.js).
//   d… — с маленькой буквы, если так принято в языке: при английских заданиях перед пояснением стоит команда (topicSub, 34-lang.js);
//   {mul} в d6 — знак умножения языка заданий.
//   q…, sample, splash — на языке заданий: формулировки учебников страны, спорное — в CLAUDE.md, «Языки».
//   qTwo — «раскрыть и упростить», когда скобка умножается на скобку; qFully — вынести всё общее: среди неверных вариантов
//   есть равные верному, но вынесенные не до конца, поэтому слово «все / полностью» в этой фразе обязательно на каждом языке.
(function (L) {
  'use strict';
  L.add('ru', {
    lead: 'Тренажёр: приведение подобных, раскрытие скобок, разложение на множители',
    lv1: 'Основы', ls1: 'Без отрицательных чисел и без степеней',
    lv2: 'Шаг вперёд', ls2: 'Две буквы, x перед скобкой, раскрыть и упростить',
    lv3: 'Посложнее', ls3: 'Две скобки, минус перед скобкой, вынести всё общее',
    kinds: 'Разделы', kc: 'Приведение подобных', ke: 'Раскрытие скобок', kf: 'Разложение на множители',
    pickBoth: 'Выберите хотя бы один раздел и один уровень.', pickMore: 'Для такого выбора нет заданий: включите ещё раздел или уровень.',
    t1: 'Подобные слагаемые', d1: 'одна буква',
    t2: 'Подобные и числа', d2: 'буквы и числа отдельно',
    t3: 'Раскрыть скобку', d3: 'число перед скобкой',
    t4: 'Вынести число за скобку', d4: 'общий множитель — число',
    t5: 'Подобные с x и y', d5: 'две буквы',
    t6: 'x перед скобкой', d6: 'x {mul} x = x²',
    t7: 'Вынести x за скобку', d7: 'общий множитель — x',
    t8: 'Раскрыть и упростить', d8: 'сначала скобка, потом подобные',
    t9: 'Две скобки', d9: '(x + a)(x + b)',
    t10: 'Минус перед скобкой', d10: 'знаки в скобке',
    t11: 'Вынести всё общее', d11: 'число и x',
    qSimplify: 'Приведите подобные слагаемые', qExpand: 'Раскройте скобки', qExpSimp: 'Раскройте скобки и приведите подобные слагаемые', qTwo: 'Раскройте скобки и приведите подобные слагаемые',
    qFactor: 'Вынесите общий множитель за скобки', qFully: 'Вынесите за скобки все общие множители',
    sample: '{q}:', splash: 'Подобные\u00a0· Скобки\u00a0· Множители',
    codeNoteCloud: 'Прогресс и так сохраняется в облаке. Код пригодится, если облако недоступно или репетитор попросит отчёт.'
  });

  var gb = {
    lead: 'Practise algebra: collecting like terms, expanding brackets, factorising',
    lv1: 'The basics', ls1: 'No negative numbers and no powers',
    lv2: 'One step further', ls2: 'Two letters, x in front of a bracket, expand and simplify',
    lv3: 'A bit harder', ls3: 'Two brackets, a minus in front of a bracket, factorise completely',
    kinds: 'Sections', kc: 'Collecting like terms', ke: 'Expanding brackets', kf: 'Factorising',
    pickBoth: 'Choose at least one section and one level.', pickMore: 'There are no questions for this choice. Add another section or level.',
    t1: 'Like terms', d1: 'one letter',
    t2: 'Like terms and numbers', d2: 'letters and numbers separately',
    t3: 'Expanding a bracket', d3: 'a number in front of the bracket',
    t4: 'Taking out a number', d4: 'the common factor is a number',
    t5: 'Like terms with x and y', d5: 'two letters',
    t6: 'x in front of a bracket', d6: 'x {mul} x = x²',
    t7: 'Taking out x', d7: 'the common factor is x',
    t8: 'Brackets and like terms', d8: 'the bracket first, then like terms',
    t9: 'Two brackets', d9: '(x + a)(x + b)',
    t10: 'Minus in front of a bracket', d10: 'signs in the bracket',
    t11: 'Taking out all common factors', d11: 'a number and x',
    qSimplify: 'Simplify', qExpand: 'Expand', qExpSimp: 'Expand and simplify', qTwo: 'Expand and simplify',
    qFactor: 'Factorise', qFully: 'Factorise completely',
    sample: '{q}:', splash: 'Simplify · Expand · Factorise',
    codeNoteCloud: 'Your progress is already saved in the cloud. The code is useful if the cloud isn’t available or your tutor asks for a report.'
  };
  L.add('en-GB', gb);
  L.add('en-US', gb);
  L.add('en-US', {
    lead: 'Practice algebra: combining like terms, expanding expressions, factoring',
    ls1: 'No negative numbers and no exponents',
    ls2: 'Two variables, x in front of parentheses, expand and simplify',
    ls3: 'Two binomials, a minus sign in front of parentheses, factor completely',
    kc: 'Combining like terms', ke: 'Expanding expressions', kf: 'Factoring',
    d1: 'one variable', d2: 'variables and numbers separately',
    t3: 'Distributing a number', d3: 'a number in front of the parentheses',
    t4: 'Factoring out a number', d5: 'two variables',
    t6: 'x in front of parentheses', t7: 'Factoring out x',
    t8: 'Parentheses and like terms', d8: 'parentheses first, then like terms',
    t9: 'Multiplying two binomials',
    t10: 'Minus sign in front of parentheses', d10: 'signs in the parentheses',
    t11: 'Factoring out all common factors',
    qFactor: 'Factor', qFully: 'Factor completely', splash: 'Simplify · Expand · Factor'
  });

  L.add('de', {
    lead: 'Terme üben: zusammenfassen, Klammern auflösen, ausklammern',
    lv1: 'Grundlagen', ls1: 'Ohne negative Zahlen und ohne Potenzen',
    lv2: 'Ein Schritt weiter', ls2: 'Zwei Variablen, x vor der Klammer, Klammer auflösen und zusammenfassen',
    lv3: 'Etwas schwieriger', ls3: 'Zwei Klammern, Minus vor der Klammer, so weit wie möglich ausklammern',
    kinds: 'Bereiche', kc: 'Terme zusammenfassen', ke: 'Klammern auflösen', kf: 'Ausklammern',
    pickBoth: 'Wähle mindestens einen Bereich und ein Level.', pickMore: 'Für diese Auswahl gibt es keine Aufgaben. Nimm einen Bereich oder ein Level dazu.',
    t1: 'Gleichartige Terme', d1: 'eine Variable',
    t2: 'Gleichartige Terme und Zahlen', d2: 'Variablen und Zahlen getrennt',
    t3: 'Klammer ausmultiplizieren', d3: 'eine Zahl vor der Klammer',
    t4: 'Zahl ausklammern', d4: 'der gemeinsame Faktor ist eine Zahl',
    t5: 'Terme mit x und y', d5: 'zwei Variablen',
    t6: 'x vor der Klammer', d6: 'x {mul} x = x²',
    t7: 'x ausklammern', d7: 'der gemeinsame Faktor ist x',
    t8: 'Auflösen und zusammenfassen', d8: 'zuerst die Klammer, dann gleichartige Terme',
    t9: 'Zwei Klammern', d9: '(x + a)(x + b)',
    t10: 'Minus vor der Klammer', d10: 'Vorzeichen in der Klammer',
    t11: 'So weit wie möglich ausklammern', d11: 'eine Zahl und x',
    qSimplify: 'Fasse zusammen', qExpand: 'Multipliziere aus', qExpSimp: 'Löse die Klammer auf und fasse zusammen', qTwo: 'Multipliziere aus und fasse zusammen',
    qFactor: 'Klammere den gemeinsamen Faktor aus', qFully: 'Klammere so weit wie möglich aus',
    sample: '{q}:', splash: 'Zusammenfassen\u00a0· Ausmultiplizieren\u00a0· Ausklammern',
    codeNoteCloud: 'Dein Fortschritt wird schon in der Cloud gespeichert. Den Code brauchst du nur, wenn die Cloud nicht erreichbar ist oder deine Lehrkraft einen Bericht möchte.'
  });

  L.add('fr', {
    lead: 'Entraîne-toi au calcul littéral : réduire, développer, factoriser',
    lv1: 'Les bases', ls1: 'Sans nombres négatifs et sans puissances',
    lv2: 'Un pas de plus', ls2: 'Deux lettres, x devant la parenthèse, développer et réduire',
    lv3: 'Un peu plus difficile', ls3: 'Deux parenthèses, signe moins devant la parenthèse, factoriser au maximum',
    kinds: 'Parties', kc: 'Réduire', ke: 'Développer', kf: 'Factoriser',
    pickBoth: 'Choisis au moins une partie et un niveau.', pickMore: 'Il n’y a pas d’exercices pour ce choix. Ajoute une partie ou un niveau.',
    t1: 'Termes semblables', d1: 'une seule lettre',
    t2: 'Termes semblables et nombres', d2: 'les lettres d’un côté, les nombres de l’autre',
    t3: 'Développer une parenthèse', d3: 'un nombre devant la parenthèse',
    t4: 'Mettre un nombre en facteur', d4: 'le facteur commun est un nombre',
    t5: 'Termes en x et en y', d5: 'deux lettres',
    t6: 'x devant la parenthèse', d6: 'x {mul} x = x²',
    t7: 'Mettre x en facteur', d7: 'le facteur commun est x',
    t8: 'Développer et réduire', d8: 'd’abord la parenthèse, puis les termes semblables',
    t9: 'Deux parenthèses', d9: '(x + a)(x + b)',
    t10: 'Signe moins devant la parenthèse', d10: 'les signes dans la parenthèse',
    t11: 'Factoriser au maximum', d11: 'un nombre et x',
    qSimplify: 'Réduis', qExpand: 'Développe', qExpSimp: 'Développe et réduis', qTwo: 'Développe et réduis',
    qFactor: 'Factorise', qFully: 'Factorise au maximum',
    sample: '{q} :', splash: 'Réduire\u00a0· Développer\u00a0· Factoriser',
    codeNoteCloud: 'Ta progression est déjà enregistrée dans le cloud. Le code sert si le cloud n’est pas disponible ou si ton prof te demande un bilan.'
  });

  L.add('es', {
    lead: 'Practica álgebra: reducir términos semejantes, quitar paréntesis, sacar factor común',
    lv1: 'Lo básico', ls1: 'Sin números negativos y sin potencias',
    lv2: 'Un paso más', ls2: 'Dos letras, x delante del paréntesis, quitar paréntesis y reducir',
    lv3: 'Algo más difícil', ls3: 'Dos paréntesis, signo menos delante del paréntesis, sacar todos los factores comunes',
    kinds: 'Apartados', kc: 'Reducir términos semejantes', ke: 'Quitar paréntesis', kf: 'Sacar factor común',
    pickBoth: 'Elige al menos un apartado y un nivel.', pickMore: 'No hay ejercicios para esta selección. Añade otro apartado u otro nivel.',
    t1: 'Términos semejantes', d1: 'una sola letra',
    t2: 'Términos semejantes y números', d2: 'las letras por un lado, los números por otro',
    t3: 'Quitar un paréntesis', d3: 'un número delante del paréntesis',
    t4: 'Sacar un número como factor común', d4: 'el factor común es un número',
    t5: 'Términos con x e y', d5: 'dos letras',
    t6: 'x delante del paréntesis', d6: 'x {mul} x = x²',
    t7: 'Sacar x como factor común', d7: 'el factor común es x',
    t8: 'Quitar paréntesis y reducir', d8: 'primero el paréntesis, luego los términos semejantes',
    t9: 'Dos paréntesis', d9: '(x + a)(x + b)',
    t10: 'Signo menos delante del paréntesis', d10: 'los signos del paréntesis',
    t11: 'Sacar todos los factores comunes', d11: 'un número y x',
    qSimplify: 'Reduce los términos semejantes', qExpand: 'Quita los paréntesis', qExpSimp: 'Quita los paréntesis y reduce', qTwo: 'Multiplica y reduce',
    qFactor: 'Saca factor común', qFully: 'Saca todos los factores comunes',
    sample: '{q}:', splash: 'Reducir\u00a0· Quitar\u00a0paréntesis\u00a0· Sacar\u00a0factor\u00a0común',
    codeNoteCloud: 'Tu progreso ya se guarda en la nube. El código sirve si la nube no está disponible o si tu profe te pide un informe.'
  });

  L.add('zh', {
    lead: '代数式练习：合并同类项、去括号、提公因式',
    lv1: '基础', ls1: '没有负数，也没有乘方',
    lv2: '更进一步', ls2: '两个字母、括号前是 x、去括号后合并同类项',
    lv3: '稍难一些', ls3: '两个括号相乘、括号前是负号、提出全部公因式',
    kinds: '内容', kc: '合并同类项', ke: '去括号', kf: '提公因式',
    pickBoth: '请至少选择一项内容和一个级别。', pickMore: '这样选没有题目。请再选一项内容或一个级别。',
    t1: '同类项', d1: '一个字母',
    t2: '同类项和常数项', d2: '字母和数分别合并',
    t3: '去括号', d3: '括号前是一个数',
    t4: '提出公因数', d4: '公因式是一个数',
    t5: '含 x 和 y 的同类项', d5: '两个字母',
    t6: '括号前是 x', d6: 'x {mul} x = x²',
    t7: '提出 x', d7: '公因式是 x',
    t8: '去括号并合并同类项', d8: '先去括号，再合并同类项',
    t9: '两个括号相乘', d9: '(x + a)(x + b)',
    t10: '括号前是负号', d10: '注意括号里各项的符号',
    t11: '提出全部公因式', d11: '公因式含有数和 x',
    qSimplify: '合并同类项', qExpand: '去括号', qExpSimp: '去括号，并合并同类项', qTwo: '计算，并合并同类项',
    qFactor: '提出公因式', qFully: '提出全部公因式',
    sample: '{q}：', splash: '合并同类项 · 去括号 · 提公因式',
    codeNoteCloud: '进度已经保存在云端。云端无法使用，或者老师需要报告时，可以用这个代码。'
  });
})(window.L10N);
