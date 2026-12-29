/* ============================================================
   惠州气派科技 · 电镀日产出&WIP Summary 分类底色（2026-12-29）
   产出 / WIP 标签：蒂芙尼蓝 #09BBB5
   总计 区块：桃粉 #FEDAD4（深紫文字保证浅底可读）
   仅调整展示颜色，不改变数据、计算逻辑与表格结构。
   由 cloud-schedule.js 在根站与运营中心产出&出勤页共用加载。
   ============================================================ */
(function () {
  'use strict';
  var STYLE_ID = 'hz-plating-summary-colors-1229';
  if (document.getElementById(STYLE_ID)) return;

  var style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = [
    '#platingPanel #pltTable td.hz-plt-sec {',
    '  background: #09BBB5 !important;',
    '  background-image: none !important;',
    '  color: #FFFFFF !important;',
    '  font-weight: 700 !important;',
    '  text-shadow: none !important;',
    '  border-color: rgba(255,255,255,.18) !important;',
    '}',
    '#platingPanel #pltTable tr.plt-sum td,',
    '#platingPanel #pltTable td.hz-plt-sum {',
    '  background: #FEDAD4 !important;',
    '  background-image: none !important;',
    '  color: #4A1D4A !important;',
    '  font-weight: 700 !important;',
    '  text-shadow: none !important;',
    '  border-color: rgba(106,69,184,.24) !important;',
    '}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);

  function paint() {
    var table = document.getElementById('pltTable');
    if (!table) return;
    var cells = table.querySelectorAll('td');
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var text = (cell.textContent || '').replace(/\s+/g, '');
      if (text === '产出' || text === 'WIP') {
        cell.classList.add('hz-plt-sec');
      } else if (text === '总计' && cell.rowSpan > 1) {
        cell.classList.add('hz-plt-sum');
      }
    }
  }

  function bind() {
    paint();
    var table = document.getElementById('pltTable');
    if (table && window.MutationObserver && !table.__hzPltColorObs) {
      table.__hzPltColorObs = true;
      new MutationObserver(paint).observe(table, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
  window.addEventListener('load', bind);
})();
