/* ============================================================
   惠州气派科技 · 「未来出勤日排班总览」与出勤趋势 当月全量补丁
   数据：2026/12/01 ~ 2026/12/31（31 个出勤日，对应数据日 11/29 ~ 12/29）
   仅扩展总览表与两张出勤趋势图的展示范围，不改变原单日详情数据逻辑。
   由 center/plating-summary-colors.js 在根站与 /center/schedule.html 共用加载。
   ============================================================ */
(function () {
  'use strict';
  if (window.__HZ_SCHED_FULL_MONTH__) return;
  window.__HZ_SCHED_FULL_MONTH__ = true;

  var cs = document.currentScript;
  var base = (cs && cs.src) ? cs.src.replace(/[^/]*$/, '') : 'center/';

  function boot() {
    if (!window.Chart || typeof window.enhanceAfterOverview !== 'function' || typeof window.selectDay !== 'function') {
      return setTimeout(boot, 120);
    }
    fetch(base + 'schedule-full-month.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(apply)
      .catch(function (e) { if (window.console) console.warn('[sched-full-month] load failed', e); });
  }

  function apply(data) {
    var pNames = (data && data.procs) || ['1-打标', '2-插篮', '3-软胶', '4a-吹干', '4b-甩干', '5-锡化线', '6-备料'];
    var FULL = ((data && data.days) || []).map(function (row) {
      if (!Array.isArray(row)) return row;
      var procHeads = row[9] || [];
      return {
        dataDate: row[0], scheduleDate: row[1], partial: !!row[2],
        bondTotal: row[3], cpdTotal: row[4], strips: row[5], batches: row[6],
        attendance: {
          totalHeads: row[7], totalManhours: row[8],
          rows: pNames.map(function (n, i) { return { name: n, heads: procHeads[i] || 0 }; })
        }
      };
    });
    if (FULL.length < 2) return;

    var origEnhance = window.enhanceAfterOverview;
    var origToast = (typeof window.toast === 'function') ? window.toast : null;

    function findRealIdx(d) {
      try {
        if (typeof DAYS === 'undefined' || !Array.isArray(DAYS)) return -1;
        for (var i = 0; i < DAYS.length; i++) if (DAYS[i] && DAYS[i].dataDate === d.dataDate) return i;
      } catch (e) {}
      return -1;
    }
    function sameAsReal(d, ri) {
      try {
        var r = DAYS[ri];
        if (!r || !r.attendance) return false;
        return Math.abs((Number(r.attendance.totalManhours) || 0) - (Number(d.attendance.totalManhours) || 0)) < 1e-6;
      } catch (e) { return false; }
    }
    function isClickable(d) {
      var ri = findRealIdx(d);
      return ri >= 0 && sameAsReal(d, ri);
    }
    function toastMsg(msg) {
      try {
        if (typeof window.toast === 'function') window.toast(msg);
        else if (origToast) origToast(msg);
      } catch (e) {}
    }

    /* ---------- 总览表：12/01 ~ 12/31 共 31 行 ---------- */
    function renderOverviewFull() {
      var procs = (typeof PROCS !== 'undefined' && PROCS) ? PROCS : ['1-打标', '2-插篮', '3-软胶', '4a-吹干', '4b-甩干', '5-锡化线', '6-备料'];
      var target = (typeof TARGET !== 'undefined' && TARGET) || '';
      var h = '<thead><tr><th>数据日</th><th>CPC产出</th><th>CPD产出</th><th>条数</th><th>批次</th><th>出勤日</th>';
      procs.forEach(function (p) { h += '<th>' + p.replace('-', '<br>') + '</th>'; });
      h += '<th>合计人数</th><th>状态</th></tr></thead><tbody>';
      FULL.forEach(function (d, i) {
        var cls = d.scheduleDate === target ? 'focus' : (d.partial ? 'partial' : '');
        var clickable = isClickable(d);
        h += '<tr class="' + cls + '" data-i="' + i + '" style="cursor:' + (clickable ? 'pointer' : 'default') + '">';
        h += '<td>' + d.dataDate + '</td><td>' + f(d.bondTotal) + '</td><td>' + f(d.cpdTotal) + '</td>';
        h += '<td>' + f(Math.round(d.strips)) + '</td><td>' + f(Math.round(d.batches)) + '</td><td><b>' + d.scheduleDate + '</b></td>';
        procs.forEach(function (p) {
          var row = null, rows = (d.attendance && d.attendance.rows) || [];
          for (var j = 0; j < rows.length; j++) if (rows[j].name === p) { row = rows[j]; break; }
          h += '<td>' + (row ? hd(row.heads) : '0') + '</td>';
        });
        var st = d.scheduleDate === target ? '<span class="tag hl">正式排班</span>'
          : (d.partial ? '<span class="tag cpd">部分数据·预览</span>' : '<span class="tag off">参考</span>');
        h += '<td><span class="tag hl">' + d.attendance.totalHeads + '</span></td><td>' + st + '</td></tr>';
      });
      var tbl = document.getElementById('overview');
      if (!tbl) return;
      tbl.innerHTML = h + '</tbody>';
      tbl.querySelectorAll('tr[data-i]').forEach(function (tr) {
        tr.addEventListener('click', function () {
          var idx = +tr.dataset.i, d = FULL[idx];
          if (!d) return;
          var ri = findRealIdx(d);
          if (ri >= 0 && sameAsReal(d, ri)) {
            try { window.selectDay(ri); } catch (e) {}
          } else {
            toastMsg('历史日期 ' + d.scheduleDate + ' 仅用于月度总览与趋势图（单日详情仅保留当前数据日）');
          }
        });
      });
      if (typeof window.enhanceAfterOverview === 'function') window.enhanceAfterOverview();
    }

    /* ---------- 两张出勤趋势图：使用 31 天数据 ---------- */
    function patchChartClick() {
      if (!window.Chart || typeof window.Chart.getChart !== 'function') return;
      ['chartSchedPeople', 'chartSchedProcess'].forEach(function (id) {
        var ch = window.Chart.getChart(id);
        if (!ch) return;
        ch.options.onClick = function (e, els) {
          if (!els || !els.length) return;
          var d = FULL[els[0].index];
          if (!d) return;
          var ri = findRealIdx(d);
          if (ri >= 0 && sameAsReal(d, ri)) {
            try { window.selectDay(ri, true); } catch (err) {}
          } else {
            toastMsg('历史日期 ' + d.scheduleDate + ' 仅用于月度总览与趋势图');
          }
        };
      });
    }

    function applyFullCharts() {
      var saved = DAYS;
      var tbl = document.getElementById('overview');
      var wrap = tbl && tbl.closest ? tbl.closest('.scroll') : null;
      var keepTop = wrap ? wrap.scrollTop : 0;
      var first = !window.__HZ_FULL_MONTH_READY__;
      try {
        DAYS = FULL;                 // 让原图表绘制函数读取完整 31 天
        origEnhance();
      } catch (e) {
        if (window.console) console.warn('[sched-full-month] redraw failed', e);
      } finally {
        DAYS = saved;
      }
      var scope = document.getElementById('schedTrendScope');
      if (scope) scope.textContent = '2026/12/01–12/31 · ' + FULL.length + ' 个出勤日 · 点击图表可切换单日';
      patchChartClick();
      if (wrap) wrap.scrollTop = first ? 0 : keepTop;
      window.__HZ_FULL_MONTH_READY__ = true;
    }

    window.renderOverview = renderOverviewFull;
    window.enhanceAfterOverview = applyFullCharts;

    /* 选择当前数据日时，按数据日对应到 31 天表的正确行 */
    window.syncOverviewSelection = function () {
      var tbl = document.getElementById('overview');
      if (!tbl || typeof cur === 'undefined' || !DAYS[cur]) return;
      var dt = DAYS[cur].dataDate, idx = -1;
      for (var i = 0; i < FULL.length; i++) if (FULL[i].dataDate === dt) { idx = i; break; }
      if (idx < 0) return;
      var wrap = tbl.closest('.scroll');
      var row = tbl.querySelector('tr[data-i="' + idx + '"]');
      if (!wrap || !row) return;
      var thead = tbl.querySelector('thead');
      var hh = thead ? thead.getBoundingClientRect().height : 0;
      var wr = wrap.getBoundingClientRect(), rr = row.getBoundingClientRect();
      if (rr.top < wr.top + hh + 1 || rr.bottom > wr.bottom - 1) {
        wrap.scrollTop += rr.top - (wr.top + hh) - 2;
      }
    };

    /* 导出「排班总览」也使用完整 31 天 */
    window.overviewAoa = function () {
      var procs = (typeof PROCS !== 'undefined' && PROCS) ? PROCS : ['1-打标', '2-插篮', '3-软胶', '4a-吹干', '4b-甩干', '5-锡化线', '6-备料'];
      var target = (typeof TARGET !== 'undefined' && TARGET) || '';
      var gen = (typeof D !== 'undefined' && D.meta && D.meta.generatedAt) || '';
      var a = [['电镀人力出勤排班总览　目标出勤日 ' + target + '　生成时间 ' + gen + '　范围 2026/12/01-12/31'], [],
        ['数据日', 'CPC产出', 'CPD产出', '条数', '批次', '出勤日'].concat(procs.map(function (p) { return p.replace('-', ' '); }), ['合计人数', '状态'])];
      FULL.forEach(function (d) {
        var rows = (d.attendance && d.attendance.rows) || [];
        a.push([d.dataDate, d.bondTotal, d.cpdTotal, Math.round(d.strips), Math.round(d.batches), d.scheduleDate]
          .concat(procs.map(function (p) {
            for (var i = 0; i < rows.length; i++) if (rows[i].name === p) return rows[i].heads;
            return 0;
          }), [d.attendance.totalHeads, d.scheduleDate === target ? '正式排班' : (d.partial ? '部分数据·仅预览' : '参考')]));
      });
      return { a: a, cols: [12, 16, 16, 12, 10, 12].concat(procs.map(function () { return 9; }), [11, 18]) };
    };

    /* 首次渲染 + 主题切换后保持 31 天图表 */
    try { renderOverviewFull(); } catch (e) { if (window.console) console.warn(e); }
    try {
      new MutationObserver(function () {
        requestAnimationFrame(function () {
          try { applyFullCharts(); } catch (e) {}
        });
      }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    } catch (e) {}
  }

  if (document.readyState === 'complete') setTimeout(boot, 0);
  else window.addEventListener('load', function () { setTimeout(boot, 0); });
})();