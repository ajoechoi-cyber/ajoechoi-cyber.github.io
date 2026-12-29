/* 惠州气派科技 · 2026-12 电镀产出修正（计件信息口径）
   数据源：厂内「气派科技报表系统 → 惠州电镀 → 计件信息」2026-12-01 08:00 ~ 2026-12-29 08:00 全量导出。
   规则：数据日 D = D 日 08:00 ~ D+1 日 08:00；产出（条）= 计件信息「完工数」按封装形式汇总；产出（颗）=「批次数量」。
   CPC/CPD 拆分沿用根站分类；WIP 不改；本脚本只修正根站与 /center/schedule.html 的电镀产出展示（含趋势、累计图、汇总表与导出）。 */
(function () {
  'use strict';
  var FIX = {"2026/12/01":{"CPD-软胶(颗)":2034571,"CPD-软胶(条)":18564,"CPD-锡化(颗)":703996,"CPD-锡化(条)":10351,"CPC-软胶(颗)":32549843,"CPC-软胶(条)":49581,"CPC-锡化(颗)":31679352,"CPC-锡化(条)":52474},"2026/12/02":{"CPD-软胶(颗)":2147738,"CPD-软胶(条)":24143,"CPD-锡化(颗)":3176350,"CPD-锡化(条)":29590,"CPC-软胶(颗)":27937264,"CPC-软胶(条)":51540,"CPC-锡化(颗)":25759676,"CPC-锡化(条)":42979},"2026/12/03":{"CPD-软胶(颗)":2598524,"CPD-软胶(条)":19637,"CPD-锡化(颗)":2171417,"CPD-锡化(条)":18417,"CPC-软胶(颗)":30619506,"CPC-软胶(条)":47760,"CPC-锡化(颗)":31813085,"CPC-锡化(条)":52930},"2026/12/04":{"CPD-软胶(颗)":2920895,"CPD-软胶(条)":19724,"CPD-锡化(颗)":2691366,"CPD-锡化(条)":16253,"CPC-软胶(颗)":42644333,"CPC-软胶(条)":63259,"CPC-锡化(颗)":37067558,"CPC-锡化(条)":51381},"2026/12/05":{"CPD-软胶(颗)":1913279,"CPD-软胶(条)":18758,"CPD-锡化(颗)":1909120,"CPD-锡化(条)":20863,"CPC-软胶(颗)":28432901,"CPC-软胶(条)":54286,"CPC-锡化(颗)":30359637,"CPC-锡化(条)":58272},"2026/12/06":{"CPD-软胶(颗)":2902791,"CPD-软胶(条)":20000,"CPD-锡化(颗)":3403362,"CPD-锡化(条)":20349,"CPC-软胶(颗)":38691855,"CPC-软胶(条)":69639,"CPC-锡化(颗)":39772268,"CPC-锡化(条)":66441},"2026/12/07":{"CPD-软胶(颗)":1811771,"CPD-软胶(条)":9175,"CPD-锡化(颗)":2266325,"CPD-锡化(条)":13985,"CPC-软胶(颗)":31813406,"CPC-软胶(条)":56874,"CPC-锡化(颗)":38475196,"CPC-锡化(条)":74037},"2026/12/08":{"CPD-软胶(颗)":1550505,"CPD-软胶(条)":2204,"CPD-锡化(颗)":1389788,"CPD-锡化(条)":2377,"CPC-软胶(颗)":40870847,"CPC-软胶(条)":57142,"CPC-锡化(颗)":37458850,"CPC-锡化(条)":52940},"2026/12/09":{"CPD-软胶(颗)":1161661,"CPD-软胶(条)":2046,"CPD-锡化(颗)":1152409,"CPD-锡化(条)":2133,"CPC-软胶(颗)":25954350,"CPC-软胶(条)":51335,"CPC-锡化(颗)":23030866,"CPC-锡化(条)":45217},"2026/12/10":{"CPD-软胶(颗)":1097113,"CPD-软胶(条)":2271,"CPD-锡化(颗)":798839,"CPD-锡化(条)":1866,"CPC-软胶(颗)":32759403,"CPC-软胶(条)":53028,"CPC-锡化(颗)":33960818,"CPC-锡化(条)":58531},"2026/12/11":{"CPD-软胶(颗)":620566,"CPD-软胶(条)":1514,"CPD-锡化(颗)":1120233,"CPD-锡化(条)":2230,"CPC-软胶(颗)":29707019,"CPC-软胶(条)":47925,"CPC-锡化(颗)":29322260,"CPC-锡化(条)":46774},"2026/12/12":{"CPD-软胶(颗)":717345,"CPD-软胶(条)":2997,"CPD-锡化(颗)":640396,"CPD-锡化(条)":1831,"CPC-软胶(颗)":36499542,"CPC-软胶(条)":52797,"CPC-锡化(颗)":32531839,"CPC-锡化(条)":47267},"2026/12/13":{"CPD-软胶(颗)":1379710,"CPD-软胶(条)":7283,"CPD-锡化(颗)":908782,"CPD-锡化(条)":6231,"CPC-软胶(颗)":12970220,"CPC-软胶(条)":20798,"CPC-锡化(颗)":15322638,"CPC-锡化(条)":21166},"2026/12/14":{"CPD-软胶(颗)":1801831,"CPD-软胶(条)":11063,"CPD-锡化(颗)":1737596,"CPD-锡化(条)":10770,"CPC-软胶(颗)":38603682,"CPC-软胶(条)":55121,"CPC-锡化(颗)":39262582,"CPC-锡化(条)":54451},"2026/12/15":{"CPD-软胶(颗)":2000878,"CPD-软胶(条)":9914,"CPD-锡化(颗)":1908377,"CPD-锡化(条)":9427,"CPC-软胶(颗)":28447891,"CPC-软胶(条)":48356,"CPC-锡化(颗)":30926409,"CPC-锡化(条)":53528},"2026/12/16":{"CPD-软胶(颗)":1662657,"CPD-软胶(条)":10818,"CPD-锡化(颗)":2265897,"CPD-锡化(条)":11313,"CPC-软胶(颗)":31891952,"CPC-软胶(条)":48761,"CPC-锡化(颗)":30259365,"CPC-锡化(条)":45944},"2026/12/17":{"CPD-软胶(颗)":1276869,"CPD-软胶(条)":6555,"CPD-锡化(颗)":1321616,"CPD-锡化(条)":8114,"CPC-软胶(颗)":33448338,"CPC-软胶(条)":53905,"CPC-锡化(颗)":29348092,"CPC-锡化(条)":44924},"2026/12/18":{"CPD-软胶(颗)":2811147,"CPD-软胶(条)":14898,"CPD-锡化(颗)":2270258,"CPD-锡化(条)":10150,"CPC-软胶(颗)":28840589,"CPC-软胶(条)":44640,"CPC-锡化(颗)":29888870,"CPC-锡化(条)":53049},"2026/12/19":{"CPD-软胶(颗)":1700734,"CPD-软胶(条)":9082,"CPD-锡化(颗)":1971994,"CPD-锡化(条)":11477,"CPC-软胶(颗)":30613194,"CPC-软胶(条)":45558,"CPC-锡化(颗)":29833947,"CPC-锡化(条)":39968},"2026/12/20":{"CPD-软胶(颗)":1804084,"CPD-软胶(条)":10098,"CPD-锡化(颗)":1921299,"CPD-锡化(条)":10444,"CPC-软胶(颗)":31174196,"CPC-软胶(条)":45174,"CPC-锡化(颗)":30419111,"CPC-锡化(条)":46414},"2026/12/21":{"CPD-软胶(颗)":1722365,"CPD-软胶(条)":11120,"CPD-锡化(颗)":1647517,"CPD-锡化(条)":10760,"CPC-软胶(颗)":32340807,"CPC-软胶(条)":44253,"CPC-锡化(颗)":30027355,"CPC-锡化(条)":43116},"2026/12/22":{"CPD-软胶(颗)":2051824,"CPD-软胶(条)":10408,"CPD-锡化(颗)":1816389,"CPD-锡化(条)":8425,"CPC-软胶(颗)":29777985,"CPC-软胶(条)":47308,"CPC-锡化(颗)":30076026,"CPC-锡化(条)":45604},"2026/12/23":{"CPD-软胶(颗)":1648020,"CPD-软胶(条)":7030,"CPD-锡化(颗)":1735167,"CPD-锡化(条)":7168,"CPC-软胶(颗)":35465621,"CPC-软胶(条)":47834,"CPC-锡化(颗)":31868401,"CPC-锡化(条)":43714},"2026/12/24":{"CPD-软胶(颗)":2003161,"CPD-软胶(条)":4808,"CPD-锡化(颗)":1958287,"CPD-锡化(条)":4428,"CPC-软胶(颗)":31157914,"CPC-软胶(条)":53570,"CPC-锡化(颗)":25476759,"CPC-锡化(条)":40938},"2026/12/25":{"CPD-软胶(颗)":1418152,"CPD-软胶(条)":6024,"CPD-锡化(颗)":1424646,"CPD-锡化(条)":6257,"CPC-软胶(颗)":23518367,"CPC-软胶(条)":38877,"CPC-锡化(颗)":24904460,"CPC-锡化(条)":41744},"2026/12/26":{"CPD-软胶(颗)":3402503,"CPD-软胶(条)":11212,"CPD-锡化(颗)":3364040,"CPD-锡化(条)":11259,"CPC-软胶(颗)":29829879,"CPC-软胶(条)":44370,"CPC-锡化(颗)":30995975,"CPC-锡化(条)":45699},"2026/12/27":{"CPD-软胶(颗)":2266274,"CPD-软胶(条)":9960,"CPD-锡化(颗)":2306140,"CPD-锡化(条)":10926,"CPC-软胶(颗)":35677934,"CPC-软胶(条)":46114,"CPC-锡化(颗)":36141299,"CPC-锡化(条)":48970},"2026/12/28":{"CPD-软胶(颗)":3336071,"CPD-软胶(条)":11447,"CPD-锡化(颗)":3023099,"CPD-锡化(条)":9442,"CPC-软胶(颗)":22158333,"CPC-软胶(条)":36826,"CPC-锡化(颗)":24596456,"CPC-锡化(条)":38489}};
  window.__HZ_PLT_OUTPUT_CORRECT__ = FIX;
  function applyOutput(d) {
    if (!d || !d.plating || !FIX[d.dataDate]) return false;
    var f = FIX[d.dataDate], old = d.plating.output || {}, changed = false;
    Object.keys(f).forEach(function (k) { if (Number(old[k]) !== Number(f[k])) changed = true; });
    if (!changed) return false;
    d.plating.output = Object.assign({}, old, f);
    return true;
  }
  function patchExtra() {
    var extra = window.__HZ_PLT_HISTORY_EXTRA__;
    if (!Array.isArray(extra)) { extra = []; window.__HZ_PLT_HISTORY_EXTRA__ = extra; }
    var map = {};
    extra.forEach(function (d) { if (d && d.dataDate) map[d.dataDate] = d; });
    var added = false;
    Object.keys(FIX).sort().forEach(function (ds) {
      if (ds <= '2026/12/17' && !map[ds]) {
        extra.push({ dataDate: ds, partial: false, plating: { output: Object.assign({}, FIX[ds]), wip: {} } });
        added = true;
      } else if (map[ds]) {
        applyOutput(map[ds]);
      }
    });
    return added;
  }
  function patchDays() {
    try {
      if (typeof DAYS === 'undefined' || !Array.isArray(DAYS)) return false;
      var changed = false;
      DAYS.forEach(function (d) { if (applyOutput(d)) changed = true; });
      return changed;
    } catch (e) { return false; }
  }
  function patchNote() {
    try {
      var el = document.getElementById('pltNote');
      if (!el) return;
      var html = el.innerHTML;
      if (html.indexOf('条数统一取整数') >= 0) {
        html = html.replace('③ 条数统一取整数：产出条=颗数÷每条颗数（按"1 封装外型及批次信息"逐封装外型精准匹配），未匹配型号只计颗数不计条数；WIP 条数取报表自带"数量(条数)"列。', '③ 产出条数取计件信息「完工数」按封装形式汇总（D 日 08:00 ~ D+1 日 08:00），产出颗数取计件信息「批次数量」；不再按名义每条颗数折算，未匹配型号也已计入条数；WIP 条数取报表自带"数量(条数)"列。');
        el.innerHTML = html;
      }
    } catch (e) {}
  }
  var wrapped = false;
  function ensureWrap() {
    if (wrapped || !window.__HZ_PLT_MONTH_INSTALLED__) return;
    wrapped = true;
    ['renderPlating', 'enhanceAfterPlating'].forEach(function (name) {
      var orig = window[name];
      if (typeof orig !== 'function' || orig.__hzcpcFixWrap) return;
      var fn = function () {
        patchExtra(); patchDays(); patchNote();
        var r = orig.apply(this, arguments);
        patchNote();
        return r;
      };
      fn.__hzcpcFixWrap = true;
      window[name] = fn;
    });
  }
  var initialRenderDone = false;
  function tick() {
    patchExtra();
    var changed = patchDays();
    ensureWrap();
    patchNote();
    if (!initialRenderDone) {
      try {
        if (typeof DAYS !== 'undefined' && Array.isArray(DAYS) && DAYS.length) {
          initialRenderDone = true;
          if (typeof window.renderPlating === 'function') window.renderPlating();
          if (typeof window.enhanceAfterPlating === 'function') window.enhanceAfterPlating();
          patchNote();
        }
      } catch (e) {}
    } else if (changed) {
      try { if (typeof window.enhanceAfterPlating === 'function') window.enhanceAfterPlating(); } catch (e) {}
      patchNote();
    }
  }
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    tick();
    if (tries > 200 && initialRenderDone) { clearInterval(timer); }
  }, 50);
  setInterval(function () { patchExtra(); patchDays(); ensureWrap(); patchNote(); }, 1200);
})();
