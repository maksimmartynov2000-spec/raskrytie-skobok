const APP = {
  key: 'alg:',               // начало ключей в localStorage; менять нельзя — прогресс у людей пропадёт
  id: 'alg',                 // имя приложения на сервере прогресса; менять нельзя
  code: 'ALG1.',             // начало кода прогресса (32-code.js)
  name: 'Algebra Basics',
  langs: true,               // false — тренажёр без языков: всё по-русски, экранов языка и установки нет (34-lang.js, 42-setup.js)
  lead: () => U('lead'),
  master: 7,                 // верных подряд до «освоено»
  dbv: 1,
  topics: () => TOPICS.length,
  demo: () => {              // примеры на экране входа
    const ex = [
      ['Simplify', A.add([1, P(X(3))], [1, P(X(5))])],
      ['Expand', prod(C(3), padd(X(1), C(4)))],
      ['Factorise', P(padd(X(6), C(9)))],
    ].map(([q, x]) => [taskQ(q, render(x)), render(x)]);
    // длинные формулировки — над примером, а не рядом
    return '<div class="exs' + (ex.some(([q]) => q.length > 18) ? ' col' : '') + '">' + ex.map(([q, x]) => '<div><span class="label" lang="' + taskLang() + '">' + q + '</span><span class="mx">' + x + '</span></div>').join('') + '</div>';
  },
};
