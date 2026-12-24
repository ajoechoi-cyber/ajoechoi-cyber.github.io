/* 极光翡翠（Aurora Emerald）运营中心配色补丁
   仅作用于运营中心浅色 / 浅色科技风主题；覆盖页面变量、卡片、表格高亮与图表字段 / 柱子配色。 */
(function () {
  'use strict';
  if (window.__HZ_CENTER_AURORA_EMERALD__) return;
  window.__HZ_CENTER_AURORA_EMERALD__ = true;

  var css = ''
    + 'html[data-theme="light"],html[data-theme="lighttech"]{'
    + '--bg:#f2fbf6;--panel:#ffffff;--panel-2:#f7fdfa;--border:#d0e9dd;--text:#14332a;--muted:#527568;--sub:#2d5447;'
    + '--brand:#0f7355;--brand-2:#6a45b8;--brand-grad:linear-gradient(135deg,#0f7355,#6a45b8);'
    + '--ok:#1f7a58;--warn:#c17f1c;--danger:#c0444a;--cyan:#6a45b8;'
    + '--shadow:0 10px 32px rgba(11,85,64,.11),0 2px 10px rgba(106,69,184,.05);'
    + '--shadow-sm:0 3px 14px rgba(11,85,64,.08)}'
    + 'html[data-theme="light"] body,html[data-theme="lighttech"] body{'
    + 'background-color:#f2fbf6;'
    + 'background-image:linear-gradient(rgba(15,115,85,.045) 1px,transparent 1px),'
    + 'linear-gradient(90deg,rgba(15,115,85,.045) 1px,transparent 1px),'
    + 'radial-gradient(1000px 560px at 8% -8%,rgba(15,115,85,.13),transparent 62%),'
    + 'radial-gradient(880px 520px at 94% 96%,rgba(106,69,184,.10),transparent 62%);'
    + 'background-size:26px 26px,26px 26px,auto,auto}'
    + 'html[data-theme="light"] #loginView,html[data-theme="lighttech"] #loginView{'
    + 'background-color:#f2fbf6;'
    + 'background-image:radial-gradient(1200px 600px at 20% 10%,rgba(15,115,85,.16),transparent 60%),'
    + 'radial-gradient(900px 500px at 85% 85%,rgba(106,69,184,.13),transparent 60%)}'
    + 'html[data-theme="light"] .login-card,html[data-theme="lighttech"] .login-card{'
    + 'border-color:#cfe3dd;box-shadow:0 18px 50px rgba(11,85,64,.15),0 0 0 1px rgba(15,115,85,.05) inset}'
    + 'html[data-theme="light"] .btn-primary,html[data-theme="lighttech"] .btn-primary{box-shadow:0 4px 14px rgba(15,115,85,.24)}'
    + 'html[data-theme="light"] .field input:focus,html[data-theme="lighttech"] .field input:focus{box-shadow:0 0 0 3px rgba(15,115,85,.14)}'
    + 'html[data-theme="light"] .hero-summary,html[data-theme="lighttech"] .hero-summary,'
    + 'html[data-theme="light"] .integ,html[data-theme="lighttech"] .integ{'
    + 'background:linear-gradient(135deg,rgba(15,115,85,.09),rgba(106,69,184,.06)),var(--panel);border-color:#cfe3dd}'
    + 'html[data-theme="light"] .ob-banner,html[data-theme="lighttech"] .ob-banner{'
    + 'border-color:#cfe3dd;'
    + 'background:linear-gradient(120deg,rgba(15,115,85,.13),rgba(106,69,184,.08) 58%,transparent 100%),'
    + 'linear-gradient(rgba(15,115,85,.04) 1px,transparent 1px),'
    + 'linear-gradient(90deg,rgba(15,115,85,.04) 1px,transparent 1px),var(--panel);'
    + 'background-size:auto,22px 22px,22px 22px,auto}'
    + 'html[data-theme="light"] .ob-banner::after,html[data-theme="lighttech"] .ob-banner::after{background:#0f7355;opacity:.07}'
    + 'html[data-theme="light"] .kpi,html[data-theme="lighttech"] .kpi,'
    + 'html[data-theme="light"] .ms-item,html[data-theme="lighttech"] .ms-item,'
    + 'html[data-theme="light"] .an-card,html[data-theme="lighttech"] .an-card{border-color:#d8ebe2}'
    + 'html[data-theme="light"] .kpi:hover,html[data-theme="lighttech"] .kpi:hover{box-shadow:0 12px 30px rgba(15,115,85,.14)}'
    + 'html[data-theme="light"] .nav-item.active,html[data-theme="lighttech"] .nav-item.active,'
    + 'html[data-theme="light"] .month-badge,html[data-theme="lighttech"] .month-badge,'
    + 'html[data-theme="light"] .an-m.on,html[data-theme="lighttech"] .an-m.on{box-shadow:0 6px 18px rgba(15,115,85,.24)}'
    + 'html[data-theme="light"] .nav-indicator,html[data-theme="lighttech"] .nav-indicator{box-shadow:0 5px 16px rgba(15,115,85,.26)}'
    + 'html[data-theme="light"] tbody tr.row-active,html[data-theme="lighttech"] tbody tr.row-active{background:rgba(15,115,85,.08)}'
    + 'html[data-theme="light"] .panel .pn-badge,html[data-theme="lighttech"] .panel .pn-badge{border-color:#cfe3dd;background:var(--panel-2)}'
    + 'html[data-theme="light"] .hs-daily.annual,html[data-theme="lighttech"] .hs-daily.annual{box-shadow:0 0 0 2px rgba(15,115,85,.10)}'
    + 'html[data-theme="light"] .hs-chip.active,html[data-theme="lighttech"] .hs-chip.active{box-shadow:0 3px 10px rgba(15,115,85,.24)}'
    + 'html[data-theme="light"] .role-tag.admin,html[data-theme="lighttech"] .role-tag.admin{background:rgba(15,115,85,.13);color:var(--brand)}'
    + 'html[data-theme="light"] .tag-pill.b,html[data-theme="lighttech"] .tag-pill.b{background:rgba(15,115,85,.11);color:var(--brand)}'
    + 'html[data-theme="light"] .board-tile.on,html[data-theme="lighttech"] .board-tile.on{box-shadow:0 0 0 2px rgba(15,115,85,.15)}'
    + 'html[data-theme="light"] .module-letter,html[data-theme="lighttech"] .module-letter{box-shadow:0 6px 18px rgba(15,115,85,.25)}'
    + 'html[data-theme="light"] .upload-zone:hover,html[data-theme="light"] .upload-zone.drag,'
    + 'html[data-theme="lighttech"] .upload-zone:hover,html[data-theme="lighttech"] .upload-zone.drag{border-color:var(--brand);background:rgba(15,115,85,.05)}'
    + 'html[data-theme="light"] .annual-table tr.cur,html[data-theme="lighttech"] .annual-table tr.cur{background:rgba(15,115,85,.075)}'
    + 'html[data-theme="light"] .live-tag,html[data-theme="lighttech"] .live-tag{background:linear-gradient(135deg,#0f7355,#6a45b8)}'
    + 'html[data-theme="light"] .t5-rank.r1,html[data-theme="lighttech"] .t5-rank.r1{background:linear-gradient(135deg,#0b5540,#1f9a72)}'
    + 'html[data-theme="light"] .t5-rank.r2,html[data-theme="lighttech"] .t5-rank.r2{background:linear-gradient(135deg,#1f9a72,#147f8f)}'
    + 'html[data-theme="light"] .t5-rank.r3,html[data-theme="lighttech"] .t5-rank.r3{background:linear-gradient(135deg,#0f7355,#6a45b8)}'
    + 'html[data-theme="light"] .t5-rank.r4,html[data-theme="lighttech"] .t5-rank.r4{background:linear-gradient(135deg,#c17f1c,#d9a02e)}'
    + 'html[data-theme="light"] .t5-rank.r5,html[data-theme="lighttech"] .t5-rank.r5{background:linear-gradient(135deg,#c0444a,#d0781e)}'
    + 'html[data-theme="light"] .brand-copy .bc-main,html[data-theme="lighttech"] .brand-copy .bc-main{color:#14332a}';

  function injectStyle() {
    if (document.getElementById('hz-center-aurora-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-center-aurora-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function isAuroraTheme() {
    var t = document.documentElement.getAttribute('data-theme') || 'lighttech';
    return t === 'light' || t === 'lighttech';
  }

  var origChartColors = window.chartColors;
  window.chartColors = function () {
    if (isAuroraTheme()) {
      return {
        grid: '#d0e9dd', text: '#527568',
        brand: '#0f7355', cyan: '#6a45b8',
        ok: '#1f7a58', warn: '#c17f1c', danger: '#c0444a'
      };
    }
    return origChartColors ? origChartColors() : {
      grid: '#eef1f8', text: '#7a829c',
      brand: '#5b7cff', cyan: '#12b8c6', ok: '#1aa874', warn: '#f5a623', danger: '#e14b5b'
    };
  };

  function patchBoardCols() {
    if (!Array.isArray(window.BOARD_COLS)) return;
    var map = {
      revenue: '#0f7355', labor: '#6a45b8', ratio: '#c0444a',
      energy: '#147f8f', material: '#c17f1c', rent: '#1f7a58',
      admin: '#8a5fd0', total: '#c0444a', qty: '#147f8f'
    };
    window.BOARD_COLS.forEach(function (d) {
      if (d && map[d.k]) d.c = map[d.k];
    });
  }

  function hexToRgba(hex, a) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function setBar(ds, color) {
    ds.backgroundColor = hexToRgba(color, 0.86);
    ds.borderColor = color;
    ds.borderWidth = 1;
  }
  function setLine(ds, color) {
    ds.borderColor = color;
    ds.backgroundColor = hexToRgba(color, 0.10);
    ds.pointBackgroundColor = color;
    ds.pointBorderColor = '#ffffff';
  }

  function transformConfig(cfg) {
    if (!cfg || !cfg.data || !Array.isArray(cfg.data.datasets) || !isAuroraTheme()) return;
    var labels = Array.isArray(cfg.data.labels) ? cfg.data.labels.map(String) : [];

    if (cfg.type === 'doughnut' && cfg.data.datasets.length === 1 && labels.indexOf('人力成本') >= 0) {
      cfg.data.datasets[0].backgroundColor = ['#6a45b8', '#147f8f', '#c17f1c', '#1f7a58', '#c0444a'];
      cfg.data.datasets[0].borderColor = '#ffffff';
      cfg.data.datasets[0].borderWidth = 2;
    }

    var energyOrder = ['自来水', '再生水', '电', '蒸汽'];
    var energyColors = ['#0f7355', '#1f9a72', '#6a45b8', '#c17f1c'];

    cfg.data.datasets.forEach(function (ds) {
      var lab = String(ds.label || '');
      var isLine = ds.type === 'line' || cfg.type === 'line';

      if (energyOrder.indexOf(lab) >= 0) {
        setBar(ds, energyColors[energyOrder.indexOf(lab)]);
        return;
      }
      if (lab === '人力成本' || lab === '人力成本（万元）' || lab === '日人力成本' || lab.indexOf('人力成本（') === 0) {
        if (lab.indexOf('人力成本VS') >= 0) return;
        if (isLine) setLine(ds, '#6a45b8'); else setBar(ds, '#6a45b8');
        return;
      }
      if (lab.indexOf('销售收入') >= 0 || lab === '日销售收入') {
        if (lab.indexOf('÷') >= 0 || lab.indexOf('VS') >= 0) {
          if (isLine) setLine(ds, '#c0444a'); else setBar(ds, '#c0444a');
        } else {
          if (isLine) setLine(ds, '#0b5540'); else setBar(ds, '#0f7355');
        }
        return;
      }
      if (lab.indexOf('销售收入 ÷ 人力成本') >= 0 || lab.indexOf('收入/人力') >= 0) {
        if (isLine) setLine(ds, '#c0444a'); else setBar(ds, '#c0444a');
        return;
      }
      if (lab === '能耗' || lab === '能耗（万元）') { if (isLine) setLine(ds, '#147f8f'); else setBar(ds, '#147f8f'); return; }
      if (lab === '物料' || lab.indexOf('物料') >= 0) { if (isLine) setLine(ds, '#c17f1c'); else setBar(ds, '#c17f1c'); return; }
      if (lab === '租金' || lab.indexOf('租金') >= 0) { if (isLine) setLine(ds, '#1f7a58'); else setBar(ds, '#1f7a58'); return; }
      if (lab === '管理费用' || lab.indexOf('管理费用') >= 0) {
        if (isLine) setLine(ds, '#8a5fd0'); else setBar(ds, '#8a5fd0');
        return;
      }
      if (lab === 'HZCPC运营成本' || lab.indexOf('运营成本') >= 0) { if (isLine) setLine(ds, '#c0444a'); else setBar(ds, '#c0444a'); return; }
      if (lab.indexOf('产出数量') >= 0 || lab.indexOf('月产出') >= 0) { if (isLine) setLine(ds, '#147f8f'); else setBar(ds, '#147f8f'); return; }
    });

    try {
      if (cfg.options && cfg.options.plugins && cfg.options.plugins.tooltip) {
        Object.assign(cfg.options.plugins.tooltip, {
          backgroundColor: '#ffffff',
          titleColor: '#0b5540',
          bodyColor: '#14332a',
          footerColor: '#527568',
          borderColor: '#d0e9dd',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          displayColors: true
        });
      }
    } catch (e) {}
  }

  var origChart = window.Chart;
  if (typeof origChart === 'function') {
    var wrapped = new Proxy(origChart, {
      construct: function (target, args) {
        try { transformConfig(args[1]); } catch (e) {}
        return Reflect.construct(target, args);
      },
      apply: function (target, thisArg, args) {
        try { if (args && args[1]) transformConfig(args[1]); } catch (e) {}
        return Reflect.apply(target, thisArg, args);
      }
    });
    try { window.Chart = wrapped; window.__HZ_CENTER_AURORA_CHART__ = true; } catch (e) {}
  }

  injectStyle();
  patchBoardCols();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { injectStyle(); patchBoardCols(); });
  } else {
    setTimeout(function () { injectStyle(); patchBoardCols(); }, 80);
  }
})();
