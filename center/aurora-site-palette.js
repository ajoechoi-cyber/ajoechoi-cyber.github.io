/* Palette v3 preview patch: 极光翡翠 (aurora-emerald) */
(function () {
  'use strict';
  if (window.__HZ_PALETTE_KIT_V3_STYLE__) return;
  window.__HZ_PALETTE_KIT_V3_STYLE__ = true;
  var P = {"chart":{"softOut":"#1f9a72","tinOut":"#8a5fd0","totalOut":"#d0781e","softWip":"#1f9a72","tinWip":"#d05f7a","totalWip":"#d0781e","people":"#167a5b","hours":"#7a54c0","partialBar":"#d9a02e","proc":["#0b5540","#167a5b","#1f9a72","#5cb89a","#6a45b8","#8a5fd0","#d0781e"]}}.chart;
  var CSS = "/* ===== 配色方案：极光翡翠 ===== */\nhtml[data-theme=\"light\"], html[data-theme=\"lighttech\"]{\n  --bg:#f2fbf6;\n  --bg-grad:radial-gradient(1000px 380px at 88% -8%, rgba(15,115,85,0.12), transparent 62%), radial-gradient(760px 340px at 4% 0%, rgba(106,69,184,0.09), transparent 60%), linear-gradient(180deg,#f4fcf8 0%,#f9fdfb 350px,#fefefe 100%);\n  --panel:#ffffff; --panel-2:#f9fdfb; --line:#d0e9dd;\n  --text:#14332a; --muted:#527568; --sub:#2d5447;\n  --accent:#0f7355; --accent-2:#6a45b8; --accent2:#6a45b8; --brand:#0f7355; --brand-2:#6a45b8;\n  --brand-grad:linear-gradient(135deg,#0f7355,#6a45b8);\n  --green:#1f7a58; --red:#c0444a; --amber:#a86a0d; --warn:#c17f1c; --danger:#c0444a; --ok:#1f7a58; --cyan:#147f8f;\n  --head:#0b5540; --th-text:#ffffff;\n  --input-bg:#ffffff; --row-alt:#fafefc; --row-hover:#e0f0e9; --row-focus:#d2e8df;\n  --row-partial:#fff2d6; --row-partial-text:#7a4803; --row-sum:#ffe7b0; --row-sum-text:#6e4000;\n  --shadow:0 8px 26px rgba(11,85,64,0.12); --on-green:#ffffff; --hero-text:#14332a;\n  --hero-h1:#14332a; --hero-sub:#2d5447; --hero-card-bg:rgba(255,255,255,.88); --hero-card-border:rgba(15,115,85,0.22); --hero-card-text:#2d5447; --hero-card-strong:#0e6a4e; --hero-dot:#6a45b8;\n}\nhtml[data-theme=\"light\"] .hero, html[data-theme=\"lighttech\"] .hero{\n  background:linear-gradient(120deg,#daf4e8 0%,#f8fdfb 52%,#eee7ff 100%); border-color:#cfe3dd;\n  --hero-shadow:0 12px 32px rgba(11,85,64,0.13); --hero-orb:rgba(106,69,184,0.14); --hero-orb2:rgba(15,115,85,0.14);\n}\nhtml[data-theme=\"light\"] .topbar, html[data-theme=\"lighttech\"] .topbar{box-shadow:0 4px 18px rgba(11,85,64,0.08)}\nhtml[data-theme=\"light\"] .panel, html[data-theme=\"lighttech\"] .panel{border-color:#d0e9dd;box-shadow:0 6px 22px rgba(11,85,64,0.075)}\nhtml[data-theme=\"light\"] th, html[data-theme=\"lighttech\"] th{background:linear-gradient(180deg,#2d6d5b,#0b5540);border-color:#0b5540;color:#fff}\nhtml[data-theme=\"light\"] .trend-block, html[data-theme=\"lighttech\"] .trend-block{border-top-color:#d0e9dd}\nhtml[data-theme=\"light\"] .trend-card, html[data-theme=\"lighttech\"] .trend-card{background:#ffffff;border-color:#d0e9dd;box-shadow:0 3px 12px rgba(11,85,64,0.055)}\nhtml[data-theme=\"light\"] .trend-head h3, html[data-theme=\"lighttech\"] .trend-head h3{color:#14332a}\nhtml[data-theme=\"light\"] .trend-card h4, html[data-theme=\"lighttech\"] .trend-card h4{color:#2d5447}\nhtml[data-theme=\"light\"] .trend-sub, html[data-theme=\"lighttech\"] .trend-sub{color:#527568}\nhtml[data-theme=\"light\"] .trend-scope, html[data-theme=\"lighttech\"] .trend-scope{background:#f9fdfb;border-color:#d0e9dd;color:#527568}\nhtml[data-theme=\"light\"] .kpi, html[data-theme=\"lighttech\"] .kpi{border-color:#d0e9dd;box-shadow:0 5px 16px rgba(11,85,64,0.055)}\nhtml[data-theme=\"light\"] .note, html[data-theme=\"lighttech\"] .note{background:#f9fdfb;border-color:#d0e9dd;color:#2d5447}\nhtml[data-theme=\"light\"] .day.on, html[data-theme=\"lighttech\"] .day.on, html[data-theme=\"light\"] .tab.active, html[data-theme=\"lighttech\"] .tab.active{background:linear-gradient(135deg,#0f7355,#6a45b8);color:#fff}\nhtml[data-theme=\"light\"] .day, html[data-theme=\"lighttech\"] .day{background:#f9fdfb;border-color:#d0e9dd}\nhtml[data-theme=\"light\"] .day:hover, html[data-theme=\"lighttech\"] .day:hover{background:#e0f0e9;border-color:#0f7355}\nhtml[data-theme=\"light\"] .btn.primary, html[data-theme=\"lighttech\"] .btn.primary{background:linear-gradient(135deg,#0f7355,#6a45b8);box-shadow:0 5px 14px rgba(15,115,85,0.22)}\nhtml[data-theme=\"light\"] .btn.green, html[data-theme=\"lighttech\"] .btn.green{background:linear-gradient(135deg,#1f7a58,#6a45b8);box-shadow:0 4px 12px rgba(15,115,85,0.22)}\nhtml[data-theme=\"light\"] .plt-sum td, html[data-theme=\"lighttech\"] .plt-sum td{background:#ffe7b0!important;color:#6e4000!important;border-top-color:#c17f1c}\nhtml[data-theme=\"light\"] .hz-note-btn:hover, html[data-theme=\"lighttech\"] .hz-note-btn:hover{color:#0f7355;border-color:#0f7355}\nhtml[data-theme=\"light\"] #wipEntryPanel, html[data-theme=\"lighttech\"] #wipEntryPanel{border-color:color-mix(in srgb,#6a45b8 34%,#d0e9dd)!important}\nhtml[data-theme=\"light\"] #dataMgmtPanel, html[data-theme=\"lighttech\"] #dataMgmtPanel{border-color:color-mix(in srgb,#0f7355 30%,#d0e9dd)!important}\nhtml[data-theme=\"light\"] #vipPanel, html[data-theme=\"lighttech\"] #vipPanel{border-color:color-mix(in srgb,#c17f1c 32%,#d0e9dd)!important}\nhtml[data-theme=\"light\"] #dataPanel, html[data-theme=\"lighttech\"] #dataPanel{border-color:color-mix(in srgb,#6a45b8 30%,#d0e9dd)!important}";
  function injectStyle() {
    if (document.getElementById('hz-palette-kit-v3-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-palette-kit-v3-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  injectStyle();
  function isDarkTheme() {
    var t = document.documentElement.getAttribute('data-theme') || 'light';
    return t === 'dark' || t === 'tech' || t === 'warmtech' || t === 'warmrose';
  }
  function hexToRgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function setBar(ds, col, alpha) {
    ds.backgroundColor = hexToRgba(col, alpha == null ? 0.84 : alpha);
    ds.borderColor = col;
    ds.borderWidth = 1;
  }
  function setLine(ds, col) {
    ds.borderColor = col;
    ds.backgroundColor = hexToRgba(col, 0.10);
    ds.pointBackgroundColor = col;
    ds.pointHoverBackgroundColor = col;
    ds.borderWidth = 2.4;
  }
  function parseAlpha(s) {
    var m = String(s).match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/);
    return m ? parseFloat(m[1]) : 1;
  }
  function stylePeopleBars(ds) {
    var orig = ds.backgroundColor;
    if (!Array.isArray(orig)) return;
    var kinds = orig.map(function (c) {
      var s = String(c);
      if (s.charAt(0) === '#') return 'target';
      return parseAlpha(s) >= 0.65 ? 'partial' : 'ref';
    });
    ds.backgroundColor = kinds.map(function (k) {
      if (k === 'target') return P.people;
      if (k === 'partial') return hexToRgba(P.partialBar, 0.80);
      return hexToRgba(P.people, 0.50);
    });
    ds.borderColor = kinds.map(function (k) {
      if (k === 'partial') return P.partialBar;
      return P.people;
    });
    ds.borderWidth = 1;
  }
  function tooltipStyle() {
    return {
      backgroundColor: 'rgba(255,255,255,.99)',
      titleColor: "#14332a",
      bodyColor: "#2d5447",
      footerColor: "#527568",
      borderColor: "#d0e9dd",
      borderWidth: 1, padding: 10, cornerRadius: 8,
      displayColors: true, boxWidth: 9, boxPadding: 4,
      titleFont: { size: 11.5, weight: '700' }, bodyFont: { size: 11.5 }
    };
  }
  function transformConfig(cfg) {
    if (!cfg || !cfg.data || !Array.isArray(cfg.data.datasets) || isDarkTheme()) return;
    var dsets = cfg.data.datasets;
    var isProc = dsets.length > 1 && dsets.every(function (d) { return d && d.stack === 'proc'; });
    dsets.forEach(function (ds, idx) {
      if (!ds) return;
      var lab = String(ds.label || '');
      if (isProc) {
        var col = P.proc[idx % P.proc.length];
        ds.backgroundColor = hexToRgba(col, 0.88);
        ds.borderColor = col;
        ds.borderWidth = 1;
        return;
      }
      if (lab.indexOf('软胶产出') >= 0) setBar(ds, P.softOut);
      else if (lab.indexOf('锡化产出') >= 0) setBar(ds, P.tinOut);
      else if (lab.indexOf('总产出') >= 0) setLine(ds, P.totalOut);
      else if (lab.indexOf('软胶 WIP') >= 0) setBar(ds, P.softWip);
      else if (lab.indexOf('锡化 WIP') >= 0) setBar(ds, P.tinWip);
      else if (lab.indexOf('WIP 合计') >= 0) setLine(ds, P.totalWip);
      else if (lab.indexOf('出勤工时') >= 0) setLine(ds, P.hours);
      else if (lab.indexOf('出勤人数') >= 0) stylePeopleBars(ds);
    });
    try {
      if (cfg.options && cfg.options.plugins && cfg.options.plugins.tooltip) {
        Object.assign(cfg.options.plugins.tooltip, tooltipStyle());
      }
    } catch (e) {}
  }
  function wrapChart() {
    if (window.__HZ_PALETTE_KIT_V3_WRAPPED__ || typeof window.Chart !== 'function') return;
    var OrigChart = window.Chart;
    var Wrapped = new Proxy(OrigChart, {
      construct: function (target, args) {
        try { transformConfig(args[1]); } catch (e) {}
        return Reflect.construct(target, args);
      },
      apply: function (target, thisArg, args) {
        try { if (args && args[1]) transformConfig(args[1]); } catch (e) {}
        return Reflect.apply(target, thisArg, args);
      }
    });
    try { window.Chart = Wrapped; window.__HZ_PALETTE_KIT_V3_WRAPPED__ = true; } catch (e) {}
  }
  wrapChart();
  var tries = 0;
  var timer = setInterval(function () {
    wrapChart();
    if (window.__HZ_PALETTE_KIT_V3_WRAPPED__ || ++tries > 200) clearInterval(timer);
  }, 20);
})();
