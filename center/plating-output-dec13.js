/* 2026/12/13 锡化产出按手动台账修正：48,301 条（计件信息当日仅 27,397，存在缺录）；
   颗数按 12/13 同型号单条颗数折算；仅覆盖 2026/12/13 锡化条目，不改动软胶、WIP 及其他日期。 */
(function () {
  'use strict';
  function apply() {
    var F = window.__HZ_PLT_OUTPUT_CORRECT__;
    if (!F || !F['2026/12/13']) return false;
    var d = F['2026/12/13'];
    d['CPC-锡化(颗)'] = 27264673;
    d['CPC-锡化(条)'] = 40317;
    d['CPD-锡化(颗)'] = 1402642;
    d['CPD-锡化(条)'] = 7984;
    return true;
  }
  apply();
  var tries = 0;
  var timer = setInterval(function () { apply(); if (++tries > 200) clearInterval(timer); }, 50);
  setInterval(apply, 1200);
})();
