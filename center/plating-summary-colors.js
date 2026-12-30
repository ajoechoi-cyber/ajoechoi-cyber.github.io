/* ============================================================
   惠州气派科技 · 电镀日产出&WIP Summary 分类底色（2026-12-30）
   产出 / WIP 标签：蒂芙尼蓝 #09BBB5
   总计 区块：浅樱粉 #F6D8E3（深玫棕文字加粗，低饱和、与蒂芙尼蓝区分）
   仅调整展示颜色，不改变数据、计算逻辑与表格结构。
   由 cloud-schedule.js 在根站与运营中心产出&出勤页共用加载。
   ============================================================ */
(function () {
  'use strict';
  var STYLE_ID = 'hz-plating-summary-colors-1230e';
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
    '  background: #F6D8E3 !important;',
    '  background-image: none !important;',
    '  color: #5B2638 !important;',
    '  font-weight: 700 !important;',
    '  text-shadow: none !important;',
    '  border-color: rgba(91,38,56,.16) !important;',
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


/* ===== 特殊客户卡片 UI 补丁加载器 ===== */
;(function(){if(window.__HZ_VIP_UI_LOADER__)return;window.__HZ_VIP_UI_LOADER__=true;var cs=document.currentScript;var base=(cs&&cs.src)?cs.src.replace(/[^/]*$/,''):'';var s=document.createElement('script');s.src=(base||'center/')+'special-customer-ui.js?v='+Date.now();(document.head||document.documentElement).appendChild(s);})();

/* ===== 当月全量排班总览 & 出勤趋势补丁加载器（2026-12-30） ===== */
;(function(){if(window.__HZ_SCHED_FULL_MONTH_LOADER__)return;window.__HZ_SCHED_FULL_MONTH_LOADER__=true;var cs=document.currentScript;var base=(cs&&cs.src)?cs.src.replace(/[^/]*$/,''):'';var s=document.createElement('script');s.src=(base||'center/')+'sched-full-month.js?v='+Date.now();(document.head||document.documentElement).appendChild(s);})();
