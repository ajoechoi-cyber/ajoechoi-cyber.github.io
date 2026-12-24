/* 电镀月度数据 & 图表补丁（极光翡翠）
   1) 补齐 2026/12/01 - 2026/12/10 电镀产出/WIP 历史数据，使“起始数据日”覆盖本月全部数据日；
   2) “日产出趋势 · 软胶 / 锡化”展示本月每日数据（不受 10 天窗口限制）；
   3) 新增“本月日产出累计 · 软胶 / 锡化”图表，并调整为：日产出通栏 + 累计/WIP 双列布局。 */
(function () {
  'use strict';
  if (window.__HZ_PLT_MONTH__) return;
  window.__HZ_PLT_MONTH__ = true;

  var HISTORY = [{"dataDate":"2026/12/01","scheduleDate":"2026/12/03","partial":false,"plating":{"output":{"CPD-软胶(颗)":2061059.0,"CPD-软胶(条)":21785,"CPD-锡化(颗)":767550.0,"CPD-锡化(条)":15644,"CPC-软胶(颗)":32523355.0,"CPC-软胶(条)":46092,"CPC-锡化(颗)":31615798.0,"CPC-锡化(条)":46916},"wip":{}}},{"dataDate":"2026/12/02","scheduleDate":"2026/12/04","partial":false,"plating":{"output":{"CPD-软胶(颗)":2208210.0,"CPD-软胶(条)":29172,"CPD-锡化(颗)":3215597.0,"CPD-锡化(条)":33869,"CPC-锡化(颗)":25720429.0,"CPC-锡化(条)":38393,"CPC-软胶(颗)":27876792.0,"CPC-软胶(条)":46163},"wip":{}}},{"dataDate":"2026/12/03","scheduleDate":"2026/12/05","partial":false,"plating":{"output":{"CPC-软胶(颗)":30550795.0,"CPC-软胶(条)":39395,"CPC-锡化(颗)":31744537.0,"CPC-锡化(条)":46874,"CPD-软胶(颗)":2667235.0,"CPD-软胶(条)":27686,"CPD-锡化(颗)":2239965.0,"CPD-锡化(条)":24116},"wip":{}}},{"dataDate":"2026/12/04","scheduleDate":"2026/12/06","partial":false,"plating":{"output":{"CPC-锡化(颗)":37018157.0,"CPC-锡化(条)":44408,"CPC-软胶(颗)":42599413.0,"CPC-软胶(条)":58942,"CPD-软胶(颗)":2965815.0,"CPD-软胶(条)":23455,"CPD-锡化(颗)":2740767.0,"CPD-锡化(条)":22698},"wip":{"CPD-软胶(颗)":5022043.0,"CPD-软胶(条)":47643,"CPC-软胶(颗)":40287951.0,"CPC-软胶(条)":66116,"CPD-锡化(颗)":21758229.0,"CPD-锡化(条)":233129,"CPC-锡化(颗)":197252207.0,"CPC-锡化(条)":315295}}},{"dataDate":"2026/12/05","scheduleDate":"2026/12/07","partial":false,"plating":{"output":{"CPD-软胶(颗)":1928000.0,"CPD-软胶(条)":21525,"CPD-锡化(颗)":1916231.0,"CPD-锡化(条)":22807,"CPC-软胶(颗)":28418180.0,"CPC-软胶(条)":51200,"CPC-锡化(颗)":30352526.0,"CPC-锡化(条)":56018},"wip":{}}},{"dataDate":"2026/12/06","scheduleDate":"2026/12/08","partial":false,"plating":{"output":{"CPC-软胶(颗)":38795439.0,"CPC-软胶(条)":65873,"CPC-锡化(颗)":39868962.0,"CPC-锡化(条)":61532,"CPD-软胶(颗)":2799207.0,"CPD-软胶(条)":23249,"CPD-锡化(颗)":3306668.0,"CPD-锡化(条)":24738},"wip":{}}},{"dataDate":"2026/12/07","scheduleDate":"2026/12/09","partial":false,"plating":{"output":{"CPC-软胶(颗)":31836901.0,"CPC-软胶(条)":47356,"CPC-锡化(颗)":38517610.0,"CPC-锡化(条)":66633,"CPD-软胶(颗)":1788276.0,"CPD-软胶(条)":18304,"CPD-锡化(颗)":2223911.0,"CPD-锡化(条)":20970},"wip":{"CPD-软胶(颗)":4507869.0,"CPD-软胶(条)":45101,"CPC-软胶(颗)":40233576.0,"CPC-软胶(条)":67938,"CPD-锡化(颗)":20791724.0,"CPD-锡化(条)":229615,"CPC-锡化(颗)":193678286.0,"CPC-锡化(条)":326090}}},{"dataDate":"2026/12/08","scheduleDate":"2026/12/10","partial":false,"plating":{"output":{"CPC-软胶(颗)":40915457.0,"CPC-软胶(条)":55688,"CPC-锡化(颗)":37473423.0,"CPC-锡化(条)":48998,"CPD-锡化(颗)":1375215.0,"CPD-锡化(条)":6163,"CPD-软胶(颗)":1505895.0,"CPD-软胶(条)":3488},"wip":{"CPD-软胶(颗)":4118455.0,"CPD-软胶(条)":39557,"CPC-软胶(颗)":48193562.0,"CPC-软胶(条)":77030,"CPD-锡化(颗)":19779516.0,"CPD-锡化(条)":219409,"CPC-锡化(颗)":192069051.0,"CPC-锡化(条)":308940}}},{"dataDate":"2026/12/09","scheduleDate":"2026/12/11","partial":false,"plating":{"output":{"CPD-锡化(颗)":1155609.0,"CPD-锡化(条)":2204,"CPC-锡化(颗)":23027666.0,"CPC-锡化(条)":44995,"CPC-软胶(颗)":25944798.0,"CPC-软胶(条)":51148,"CPD-软胶(颗)":1171213.0,"CPD-软胶(条)":2056},"wip":{"CPD-软胶(颗)":145225.0,"CPD-软胶(条)":1710,"CPC-软胶(颗)":4216970.0,"CPC-软胶(条)":5592,"CPD-锡化(颗)":13906981.0,"CPD-锡化(条)":161491,"CPC-锡化(颗)":127325730.0,"CPC-锡化(条)":206410}}},{"dataDate":"2026/12/10","scheduleDate":"2026/12/12","partial":false,"plating":{"output":{"CPC-软胶(颗)":32759403.0,"CPC-软胶(条)":52776,"CPC-锡化(颗)":33937385.0,"CPC-锡化(条)":57823,"CPD-锡化(颗)":822272.0,"CPD-锡化(条)":2261,"CPD-软胶(颗)":1097113.0,"CPD-软胶(条)":2263},"wip":{"CPD-软胶(颗)":267598.0,"CPD-软胶(条)":2124,"CPC-软胶(颗)":8129151.0,"CPC-软胶(条)":11526,"CPD-锡化(颗)":13565482.0,"CPD-锡化(条)":160876,"CPC-锡化(颗)":128945465.0,"CPC-锡化(条)":204930}}}];
  var WINDOW = 10;
  var P = {
    soft: '#1f9a72', tin: '#8a5fd0', total: '#d0781e',
    softWip: '#1f9a72', tinWip: '#d05f7a', totalWip: '#d0781e'
  };

  function $(id) { return document.getElementById(id); }
  function escH(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m];
    });
  }
  function fmt(v, dec) {
    if (v == null || isNaN(v)) return '—';
    dec = dec == null ? 0 : dec;
    return Number(v).toLocaleString('zh-CN', { maximumFractionDigits: dec });
  }
  function compact(v) {
    var n = Math.abs(Number(v) || 0);
    if (n >= 1e8) return (v / 1e8).toFixed(1) + '亿';
    if (n >= 1e4) return (v / 1e4).toFixed(n >= 1e6 ? 0 : 1) + '万';
    return String(Math.round(v));
  }
  function cssVar(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (e) { return fallback; }
  }
  function alpha(color, a) {
    if (!color) return 'rgba(31,154,114,' + a + ')';
    var c = String(color).trim();
    if (c.charAt(0) === '#') {
      if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
      var n = parseInt(c.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    return c;
  }
  function palette() {
    return {
      accent: cssVar('--accent', '#0f7355'),
      accent2: cssVar('--accent2', '#6a45b8'),
      text: cssVar('--text', '#14332a'),
      sub: cssVar('--sub', '#2d5447'),
      muted: cssVar('--muted', '#527568'),
      panel: cssVar('--panel', '#ffffff'),
      line: cssVar('--line', '#d0e9dd'),
      grid: alpha(cssVar('--line', '#d0e9dd'), 0.75)
    };
  }
  function legendOpts(c) {
    return {
      position: 'top', align: 'end',
      labels: {
        color: c.sub, boxWidth: 9, boxHeight: 9, padding: 10,
        usePointStyle: true, pointStyle: 'rectRounded', font: { size: 10.5 }
      }
    };
  }
  function tooltipTheme(c) {
    return {
      backgroundColor: 'rgba(255,255,255,.99)',
      titleColor: c.text, bodyColor: c.sub, footerColor: c.muted,
      borderColor: c.line, borderWidth: 1, padding: 10, cornerRadius: 8,
      displayColors: true, boxWidth: 9, boxPadding: 4,
      titleFont: { size: 11.5, weight: '700' }, bodyFont: { size: 11.5 }
    };
  }

  /* 产出/WIP 取值：CPC + CPD 同工序同单位合计 */
  function xv(day, kind, proc, unit) {
    var src = ((day && day.plating && day.plating[kind]) || {});
    var a = src['CPC-' + proc + '(' + unit + ')'];
    var b = src['CPD-' + proc + '(' + unit + ')'];
    if (a == null && b == null) return null;
    return (Number(a) || 0) + (Number(b) || 0);
  }
  function hasKeys(o) { return !!(o && Object.keys(o).length); }

  /* 合并：历史 12/01-12/10 + 页面 DAYS（同日期以 DAYS 为准） */
  function getAllDays() {
    var map = {};
    HISTORY.forEach(function (d) { if (d && d.dataDate) map[d.dataDate] = d; });
    try {
      if (typeof DAYS !== 'undefined' && Array.isArray(DAYS)) {
        DAYS.forEach(function (d) { if (d && d.dataDate) map[d.dataDate] = d; });
      }
    } catch (e) {}
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }
  function getMonthDays() {
    var all = getAllDays();
    if (!all.length) return [];
    var prefix = all[all.length - 1].dataDate.slice(0, 7);
    return all.filter(function (d) { return d.dataDate.slice(0, 7) === prefix; });
  }
  function syncDatesGlobal() {
    var all = getAllDays();
    window.__HZ_PLT_MONTH_DATES__ = all.map(function (d) { return d.dataDate; });
  }
  function dateRanges(dts) {
    if (!dts.length) return '—';
    var out = [], s = dts[0], prev = dts[0];
    for (var i = 1; i < dts.length; i++) {
      var cur = dts[i];
      var p = prev.split('/').map(Number), q = cur.split('/').map(Number);
      var prevD = new Date(p[0], p[1] - 1, p[2]);
      var curD = new Date(q[0], q[1] - 1, q[2]);
      if (Math.round((curD - prevD) / 86400000) === 1) { prev = cur; continue; }
      out.push(s === prev ? s.slice(5) : s.slice(5) + '~' + prev.slice(5));
      s = prev = cur;
    }
    out.push(s === prev ? s.slice(5) : s.slice(5) + '~' + prev.slice(5));
    return out.join('、');
  }

  /* ---------- 1) 汇总表：起始数据日支持本月全部数据日 ---------- */
  function renderPlating() {
    var days = getAllDays();
    syncDatesGlobal();
    var has = days.some(function (d) {
      return d.plating && (hasKeys(d.plating.output) || hasKeys(d.plating.wip));
    });
    if (!has) {
      $('pltTable').innerHTML = '<tr><td class="left" style="color:var(--muted)">暂无电镀产出/WIP数据（惠州电镀 · 计件信息 / 在线WIP）</td></tr>';
      $('pltNote').textContent = '';
      return;
    }
    var dtsAll = days.map(function (d) { return d.dataDate; });
    var inp = $('pltStart');
    var defStart = dtsAll[Math.max(0, dtsAll.length - WINDOW)];
    var dv = defStart.replace(/\//g, '-');
    if (inp) {
      inp.min = dtsAll[0].replace(/\//g, '-');
      inp.max = dtsAll[dtsAll.length - 1].replace(/\//g, '-');
      if (document.activeElement !== inp && inp.value !== dv && !pltStartDate) inp.value = dv;
    }
    var start = (typeof pltStartDate !== 'undefined' && pltStartDate && dtsAll.indexOf(pltStartDate) >= 0) ? pltStartDate : null;
    if (!start && inp && inp.value) {
      var v = inp.value.replace(/-/g, '/');
      if (/^\d{4}\/\d{2}\/\d{2}$/.test(v) && dtsAll.indexOf(v) >= 0) { start = v; pltStartDate = v; }
      else { start = defStart; }
    }
    if (!start) start = defStart;
    var si = dtsAll.indexOf(start);
    if (si < 0) si = Math.max(0, dtsAll.length - WINDOW);
    var dts = dtsAll.slice(si, si + WINDOW);
    try { pltDts = dts; } catch (e) { window.pltDts = dts; }

    var monthDays = getMonthDays();
    var wipDates = monthDays.filter(function (d) { return d.plating && hasKeys(d.plating.wip); })
      .map(function (d) { return d.dataDate; });

    var h = '<thead><tr><th colspan="4" style="text-align:left">项目 \\ 数据日</th>' + dts.map(function (dt) { return '<th>' + dt.slice(5) + '</th>'; }).join('') + '</tr></thead><tbody>';
    PLT_SECTIONS.forEach(function (sec) {
      var nRows = sec.grps.reduce(function (s, g) { return s + g.rows.length; }, 0);
      sec.grps.forEach(function (g, gi) {
        var gSpan = g.rows.length;
        g.rows.forEach(function (rw, ri) {
          var isSum = !!rw[2];
          h += '<tr' + (isSum ? ' class="plt-sum"' : '') + '>';
          if (gi === 0 && ri === 0) h += '<td rowspan="' + nRows + '" style="font-weight:700;background:var(--accent2);color:#fff;text-align:center;vertical-align:middle">' + escH(sec.sec) + '</td>';
          if (ri === 0) h += '<td rowspan="' + gSpan + '" style="font-weight:700;text-align:center;vertical-align:middle">' + escH(g.grp) + '</td>';
          h += '<td style="text-align:center">' + escH(rw[0]) + '</td><td style="text-align:center">' + escH(rw[1]) + '</td>';
          h += dts.map(function (dt) {
            var d = days.find(function (x) { return x.dataDate === dt; }) || {};
            var src = (d.plating || {})[sec.sec === '产出' ? 'output' : 'wip'] || {};
            var v;
            if (sec.sec === '产出') {
              v = rw[2] === 2 ? pltCross(src, rw[0].split('-')[1], rw[1], dt) : pltVal(src, g.grp, rw[0], rw[1], dt);
            } else {
              v = rw[2] === 2 ? pltCross(src, rw[0].split('-')[1], rw[1], dt) : pltVal(src, g.grp, rw[0], rw[1], dt);
            }
            return '<td>' + (v == null ? '—' : fmt(v)) + '</td>';
          }).join('');
          h += '</tr>';
        });
      });
    });
    h += '</tbody>';
    $('pltTable').innerHTML = h;

    var note = '<b>注：</b><br>① 产出 D 日 = D 日 08:00 ~ D+1 日 08:00（计件信息），总计-软胶/总计-锡化 = CPC + CPD 同工序合计（产出与 WIP 的总计口径相同）；<br>② WIP 取自在线WIP报表，按"工序"（软胶/锡化）分别查询、按 CPC/CPD 定义分类（MES工艺流程：先软胶、再锡化）。<b>软胶WIP</b> = 当日 08:00 时所有已进入软胶工序、但未完成软胶工序的在制批次数量与条数（= "工序=软胶"查询的当前在制）；<b>锡化WIP</b> = 当日 08:00 时所有已完成软胶工序、但未完成锡化工序的在制批次数量与条数（= "工序=锡化"查询的当前在制）。数量(颗)与条数均取报表原始值；每日 09:00 自动捕捉当日值并冻结；该报表为实时列表、无时间参数，历史时点无法回查，故更早日期的 WIP 不显示；<br>③ 条数统一取整数：产出条=颗数÷每条颗数（按"1 封装外型及批次信息"逐封装外型精准匹配），未匹配型号只计颗数不计条数；WIP 条数取报表自带"数量(条数)"列。<br>④ 数据范围：产出已补齐本月 ' + monthDays[0].dataDate.slice(5) + ' ~ ' + monthDays[monthDays.length - 1].dataDate.slice(5) + ' 共 ' + monthDays.length + ' 个数据日；WIP 有历史记录的日期：' + dateRanges(wipDates) + '（更早日期系统未保存历史时点，显示"—"）。';
    $('pltNote').innerHTML = note;
    if (typeof window.enhanceAfterPlating === 'function') window.enhanceAfterPlating();
  }

  /* ---------- 2) 本月每日产出趋势 ---------- */
  function drawOutputMonth() {
    var el = $('chartPltOutput');
    if (!el || typeof Chart !== 'function') return;
    var old = Chart.getChart && Chart.getChart(el);
    if (old) { try { old.destroy(); } catch (e) {} }
    var days = getMonthDays();
    if (!days.length) return;
    var c = palette();
    var labels = days.map(function (d) { return d.dataDate.slice(5); });
    var soft = days.map(function (d) { var v = xv(d, 'output', '软胶', '条'); return v == null ? 0 : Math.round(v); });
    var tin = days.map(function (d) { var v = xv(d, 'output', '锡化', '条'); return v == null ? 0 : Math.round(v); });
    var pcs = days.map(function (d) {
      var a = xv(d, 'output', '软胶', '颗') || 0;
      var b = xv(d, 'output', '锡化', '颗') || 0;
      return Math.round((a + b) / 10000 * 10) / 10;
    });
    try {
      new Chart(el, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            { type: 'bar', label: '软胶产出（条）', data: soft, backgroundColor: alpha(P.soft, .82), borderColor: P.soft,
              borderWidth: 1, borderRadius: 3, maxBarThickness: 14, barPercentage: 0.8, categoryPercentage: 0.76 },
            { type: 'bar', label: '锡化产出（条）', data: tin, backgroundColor: alpha(P.tin, .82), borderColor: P.tin,
              borderWidth: 1, borderRadius: 3, maxBarThickness: 14, barPercentage: 0.8, categoryPercentage: 0.76 },
            { type: 'line', label: '总产出（万颗）', data: pcs, yAxisID: 'y1', borderColor: P.total,
              backgroundColor: alpha(P.total, .12), fill: false, tension: .35, borderWidth: 2.2,
              pointRadius: 2.6, pointHoverRadius: 5, pointBackgroundColor: P.total,
              pointBorderColor: c.panel, pointBorderWidth: 1.4 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: legendOpts(c),
            tooltip: Object.assign(tooltipTheme(c), {
              callbacks: {
                title: function (items) { return '数据日 ' + days[items[0].dataIndex].dataDate; },
                label: function (ctx) {
                  if (ctx.dataset.yAxisID === 'y1') return ctx.dataset.label + '：' + fmt(ctx.parsed.y, 1) + ' 万颗';
                  return ctx.dataset.label + '：' + fmt(ctx.parsed.y, 0) + ' 条';
                },
                footer: function () { return '本月每日 · 软胶、锡化分两个柱子显示（不叠加）'; }
              }
            })
          },
          scales: {
            x: {
              stacked: false, grid: { display: false },
              ticks: { color: c.muted, font: { size: 9.5 }, autoSkip: false, maxRotation: 45, minRotation: 0 }
            },
            y: {
              stacked: false, beginAtZero: true, position: 'left', grid: { color: c.grid },
              ticks: { color: c.muted, callback: function (v) { return compact(v); } },
              title: { display: true, text: '产出条数（条）', color: c.muted, font: { size: 10 } }
            },
            y1: {
              beginAtZero: true, position: 'right', grid: { display: false },
              ticks: { color: c.muted, callback: function (v) { return compact(v) + '万'; } },
              title: { display: true, text: '总产出（万颗）', color: c.muted, font: { size: 10 } }
            }
          }
        }
      });
    } catch (e) { console.error('chartPltOutput month render failed', e); }
  }

  /* ---------- 3) 本月日产出累计 ---------- */
  function drawCumulativeMonth() {
    var el = $('chartPltCum');
    if (!el || typeof Chart !== 'function') return;
    var old = Chart.getChart && Chart.getChart(el);
    if (old) { try { old.destroy(); } catch (e) {} }
    var days = getMonthDays();
    if (!days.length) return;
    var c = palette();
    var labels = days.map(function (d) { return d.dataDate.slice(5); });
    var softDaily = [], tinDaily = [], softCum = [], tinCum = [], cs = 0, ct = 0;
    days.forEach(function (d) {
      var s = xv(d, 'output', '软胶', '条'); s = s == null ? 0 : Math.round(s);
      var t = xv(d, 'output', '锡化', '条'); t = t == null ? 0 : Math.round(t);
      softDaily.push(s); tinDaily.push(t);
      cs += s; ct += t;
      softCum.push(Math.round(cs)); tinCum.push(Math.round(ct));
    });
    try {
      new Chart(el, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [
            { label: '软胶累计（条）', data: softCum, borderColor: P.soft, backgroundColor: alpha(P.soft, .14),
              fill: true, tension: .3, borderWidth: 2.4, pointRadius: 2.2, pointHoverRadius: 4,
              pointBackgroundColor: P.soft, pointBorderColor: c.panel, pointBorderWidth: 1.2 },
            { label: '锡化累计（条）', data: tinCum, borderColor: P.tin, backgroundColor: alpha(P.tin, .12),
              fill: true, tension: .3, borderWidth: 2.4, borderDash: [6, 4], pointRadius: 2.2, pointHoverRadius: 4,
              pointBackgroundColor: P.tin, pointBorderColor: c.panel, pointBorderWidth: 1.2 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: legendOpts(c),
            tooltip: Object.assign(tooltipTheme(c), {
              callbacks: {
                title: function (items) { return '数据日 ' + days[items[0].dataIndex].dataDate + ' · 本月累计'; },
                label: function (ctx) { return ctx.dataset.label + '：' + fmt(ctx.parsed.y, 0) + ' 条'; },
                footer: function (items) {
                  var i = items[0].dataIndex;
                  return '当日：软胶 ' + fmt(softDaily[i], 0) + ' 条 · 锡化 ' + fmt(tinDaily[i], 0) + ' 条';
                }
              }
            })
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: c.muted, font: { size: 9.5 }, autoSkip: false, maxRotation: 45, minRotation: 0 }
            },
            y: {
              beginAtZero: true, grid: { color: c.grid },
              ticks: { color: c.muted, callback: function (v) { return compact(v); } },
              title: { display: true, text: '本月累计（条）', color: c.muted, font: { size: 10 } }
            }
          }
        }
      });
    } catch (e) { console.error('chartPltCum render failed', e); }
  }

  /* ---------- 4) WIP 趋势（保持所选 10 天窗口） ---------- */
  function drawWipWindow() {
    var el = $('chartPltWip');
    if (!el || typeof Chart !== 'function') return;
    var old = Chart.getChart && Chart.getChart(el);
    if (old) { try { old.destroy(); } catch (e) {} }
    var all = getAllDays();
    if (!all.length) return;
    var dts = (typeof pltDts !== 'undefined' && pltDts && pltDts.length) ? pltDts : all.slice(-WINDOW).map(function (d) { return d.dataDate; });
    var days = dts.map(function (dt) { return all.find(function (d) { return d.dataDate === dt; }) || {}; });
    var c = palette();
    var labels = dts.map(function (dt) { return dt.slice(5); });
    var soft = days.map(function (d) { var v = xv(d, 'wip', '软胶', '条'); return v == null ? 0 : Math.round(v); });
    var tin = days.map(function (d) { var v = xv(d, 'wip', '锡化', '条'); return v == null ? 0 : Math.round(v); });
    var total = soft.map(function (v, i) { return v + tin[i]; });
    try {
      new Chart(el, {
        type: 'bar',
        data: {
          labels: labels,
          datasets: [
            { type: 'bar', label: '软胶 WIP（条）', data: soft, backgroundColor: alpha(P.softWip, .78), borderColor: P.softWip,
              borderWidth: 1, stack: 'wip', borderRadius: 4, maxBarThickness: 28 },
            { type: 'bar', label: '锡化 WIP（条）', data: tin, backgroundColor: alpha(P.tinWip, .78), borderColor: P.tinWip,
              borderWidth: 1, stack: 'wip', borderRadius: 4, maxBarThickness: 28 },
            { type: 'line', label: 'WIP 合计（条）', data: total, borderColor: P.totalWip, backgroundColor: alpha(P.totalWip, .10),
              fill: false, tension: .32, borderWidth: 2.2, pointRadius: 2.8, pointHoverRadius: 5,
              pointBackgroundColor: P.totalWip, pointBorderColor: c.panel, pointBorderWidth: 1.4, borderDash: [5, 3] }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: legendOpts(c),
            tooltip: Object.assign(tooltipTheme(c), {
              callbacks: {
                title: function (items) { return '数据日 ' + dts[items[0].dataIndex]; },
                label: function (ctx) { return ctx.dataset.label + '：' + fmt(ctx.parsed.y, 0) + ' 条'; }
              }
            })
          },
          scales: {
            x: { stacked: true, grid: { display: false }, ticks: { color: c.muted, font: { size: 10 } } },
            y: {
              stacked: true, beginAtZero: true, grid: { color: c.grid },
              ticks: { color: c.muted, callback: function (v) { return compact(v); } },
              title: { display: true, text: '在制 WIP（条）', color: c.muted, font: { size: 10 } }
            }
          }
        }
      });
    } catch (e) { console.error('chartPltWip render failed', e); }
  }

  /* ---------- 布局：日产出通栏 + 累计/WIP 双列 ---------- */
  function injectStyle() {
    if ($('hz-plt-month-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-plt-month-style';
    st.textContent = ''
      + '#pltTrends .trend-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:12px}'
      + '#pltTrends .trend-card.hz-plt-main{grid-column:1/-1}'
      + '#pltTrends .trend-card.hz-plt-main .chart-box{height:320px}'
      + '#pltTrends .trend-card.hz-plt-cum .chart-box,#pltTrends .trend-card.hz-plt-wip .chart-box{height:260px}'
      + '#pltTrends .trend-card{min-width:0}'
      + '@media(max-width:860px){#pltTrends .trend-grid{grid-template-columns:1fr!important}#pltTrends .trend-card.hz-plt-main{grid-column:auto}#pltTrends .trend-card.hz-plt-main .chart-box{height:280px}}';
    (document.head || document.documentElement).appendChild(st);
  }
  function ensureLayout() {
    injectStyle();
    var block = $('pltTrends');
    if (!block) return;
    var grid = block.querySelector('.trend-grid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.trend-card');
    var main = cards[0];
    var wip = grid.querySelector('.trend-card.hz-plt-wip') || Array.prototype.find.call(cards, function (c) {
      return !c.classList.contains('hz-plt-cum') && c !== main;
    });
    if (main) {
      main.classList.add('hz-plt-main');
      var h4 = main.querySelector('h4');
      if (h4) h4.innerHTML = '<i style="background:var(--cyan)"></i>日产出趋势 · 软胶 / 锡化（本月每日）';
      var sub = main.querySelector('.trend-sub');
      if (sub) sub.textContent = '本月每日分组双柱：软胶产出（条）与锡化产出（条）分别显示，不叠加 · 折线：总产出（万颗）';
    }
    if (wip) {
      wip.classList.add('hz-plt-wip');
      var wh4 = wip.querySelector('h4');
      if (wh4) wh4.innerHTML = '<i style="background:var(--warn)"></i>WIP 在制趋势 · 所选 10 天';
      var wsub = wip.querySelector('.trend-sub');
      if (wsub) wsub.textContent = '按起始数据日所选的 10 天窗口：堆叠柱 软胶 WIP + 锡化 WIP（条） · 虚线 WIP 合计（条）';
    }
    var cum = $('cardPltCum');
    if (!cum) {
      cum = document.createElement('div');
      cum.className = 'trend-card hz-plt-cum';
      cum.id = 'cardPltCum';
      cum.innerHTML = '<h4><i style="background:var(--accent2)"></i>本月日产出累计 · 软胶 / 锡化</h4>'
        + '<div class="trend-sub hz-note">从本月首个数据日起累计：软胶累计（条）与锡化累计（条） · 阴影为累计量</div>'
        + '<div class="chart-box"><canvas id="chartPltCum"></canvas></div>';
      if (wip && wip.parentNode) wip.parentNode.insertBefore(cum, wip);
      else grid.appendChild(cum);
    }
  }

  function enhanceAfterPlating() {
    var block = $('pltTrends');
    if (!block) return;
    var days = getAllDays();
    if (!days.length) { block.style.display = 'none'; return; }
    var hasPlating = days.some(function (d) {
      return d.plating && (hasKeys(d.plating.output) || hasKeys(d.plating.wip));
    });
    if (!hasPlating) { block.style.display = 'none'; return; }
    block.style.display = '';
    ensureLayout();
    var monthDays = getMonthDays();
    var scope = $('pltTrendScope');
    if (scope && monthDays.length) {
      scope.textContent = '本月 ' + monthDays.length + ' 个数据日 · ' + monthDays[0].dataDate.slice(5) + ' ~ ' + monthDays[monthDays.length - 1].dataDate.slice(5);
    }
    drawOutputMonth();
    drawCumulativeMonth();
    drawWipWindow();
  }

  /* ---------- 导出：使用合并后的整月数据 ---------- */
  function exportPlating() {
    try {
      if (typeof XLSX === 'undefined') { if (typeof toast === 'function') toast('导出组件未加载，请刷新页面重试'); return; }
      var all = getAllDays();
      var dts = (typeof pltDts !== 'undefined' && pltDts && pltDts.length) ? pltDts : all.slice(-WINDOW).map(function (d) { return d.dataDate; });
      var a = [['电镀日产出&WIP Summary　（产出 D日=D日 08:00~D+1日 08:00；软胶WIP=当日08:00已进入软胶但未完成软胶的在制批次数量与条数；锡化WIP=当日08:00已完成软胶但未完成锡化的在制批次数量与条数；每日09:00自动捕捉当日值并冻结）'], [],
        ['项目', '分组', '工序', '单位'].concat(dts.map(function (dt) { return dt.slice(5); }))];
      PLT_SECTIONS.forEach(function (sec) {
        sec.grps.forEach(function (g) {
          g.rows.forEach(function (rw) {
            var isSum = rw[2] === 2;
            var row = [sec.sec, g.grp, rw[0], rw[1]];
            dts.forEach(function (dt) {
              var d = all.find(function (x) { return x.dataDate === dt; }) || {};
              var src = (d.plating || {})[sec.sec === '产出' ? 'output' : 'wip'] || {};
              var v = isSum ? pltCross(src, rw[0].split('-')[1], rw[1], dt) : pltVal(src, g.grp, rw[0], rw[1], dt);
              if (v != null && rw[1] === '条') v = Math.round(v);
              row.push(v == null ? '—' : v);
            });
            a.push(row);
          });
        });
      });
      var wb = XLSX.utils.book_new();
      var ws = XLSX.utils.aoa_to_sheet(a);
      ws['!cols'] = [7, 7, 10, 6].map(function (w) { return { wch: w }; }).concat(dts.map(function () { return { wch: 12 }; }));
      XLSX.utils.book_append_sheet(wb, ws, '电镀产出&WIP');
      XLSX.writeFile(wb, '电镀日产出&WIPSummary_' + (dts[0] || '').replace(/\//g, '-') + '_' + (dts[dts.length - 1] || '').replace(/\//g, '-') + '.xlsx');
      if (typeof toast === 'function') toast('已导出电镀日产出&WIP Summary（' + dts[0].slice(5) + ' ~ ' + dts[dts.length - 1].slice(5) + '，' + dts.length + '个数据日）');
    } catch (e) {
      if (typeof toast === 'function') toast('导出失败：' + e.message);
      console.error(e);
    }
  }

  var installed = false;
  function install() {
    if (installed) return;
    if (typeof window.renderPlating !== 'function' || typeof window.enhanceAfterPlating !== 'function') return;
    installed = true;
    window.__HZ_PLT_MONTH_INSTALLED__ = true;
    window.renderPlating = renderPlating;
    window.enhanceAfterPlating = enhanceAfterPlating;
    window.exportPlating = exportPlating;
    var btn = $('btnPltExcel');
    if (btn && !btn.dataset.hzMonthExport) {
      btn.dataset.hzMonthExport = '1';
      btn.addEventListener('click', function (e) {
        e.stopImmediatePropagation();
        e.preventDefault();
        exportPlating();
      }, true);
    }
    try {
      var html = document.documentElement;
      if (window.MutationObserver && !window.__HZ_PLT_THEME_OBS__) {
        window.__HZ_PLT_THEME_OBS__ = true;
        new MutationObserver(function () {
          setTimeout(function () { try { enhanceAfterPlating(); } catch (e) {} }, 70);
        }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
      }
    } catch (e) {}
    try { renderPlating(); } catch (e) { console.error('hz plating month init failed', e); }
  }

  function boot() {
    syncDatesGlobal();
    /* 等主脚本 init() 先画完原始图表，再接管并替换为月度图表，避免 Canvas 复用冲突 */
    setTimeout(function () {
      syncDatesGlobal();
      install();
      if (!installed) {
        var tries = 0;
        var t = setInterval(function () {
          install();
          if (installed || ++tries > 80) clearInterval(t);
        }, 50);
      }
    }, 90);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('load', function () { setTimeout(boot, 120); });
  setTimeout(boot, 300);
})();