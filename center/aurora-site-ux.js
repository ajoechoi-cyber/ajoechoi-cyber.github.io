/* 极光翡翠 · 页面体验修正（起始数据日联动 10 天 + 备注类说明默认收起） */
(function () {
  'use strict';
  if (window.__HZ_ROOT_UX_PATCH__) return;
  window.__HZ_ROOT_UX_PATCH__ = true;

  var css = ''
    + '.hz-note-btn{margin-left:auto;flex:0 0 auto;border:1px solid var(--line);background:var(--card,#fff);color:var(--muted);'
    + 'border-radius:999px;padding:2px 10px;font-size:11px;line-height:1.6;cursor:pointer;font-family:inherit;transition:all .15s}'
    + '.hz-note-btn:hover{color:var(--accent);border-color:var(--accent);background:var(--accent-soft,rgba(15,115,85,.08))}'
    + '.hz-notes-scope:not(.hz-notes-open) .hz-note{display:none!important}'
    + '.hz-notes-scope.hz-notes-open h2{flex-wrap:wrap}'
    + '.hz-notes-scope.hz-notes-open h2>small{flex:1 1 100%;order:5;margin-left:12px;margin-top:2px;line-height:1.65}'
    + '.hz-notes-scope .hz-note{padding-top:2px}'
    + '.hz-plt-hint{font-size:11.5px;color:var(--muted);white-space:nowrap}'
    + '.hz-hero-note-btn{border:1px solid currentColor;background:transparent;color:inherit;opacity:.72;border-radius:999px;'
    + 'padding:2px 10px;font-size:11px;line-height:1.6;cursor:pointer;font-family:inherit;margin-top:4px;transition:opacity .15s}'
    + '.hz-hero-note-btn:hover{opacity:1}'
    + '.hero:not(.hz-hero-open) .hz-hero-note{display:none!important}'
    + '.hero.hz-hero-open .hz-hero-note{display:block;margin-top:6px}';

  function injectStyle() {
    if (document.getElementById('hz-root-ux-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-root-ux-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function getDataDates() {
    try {
      if (Array.isArray(window.__HZ_PLT_MONTH_DATES__) && window.__HZ_PLT_MONTH_DATES__.length) {
        return window.__HZ_PLT_MONTH_DATES__.slice().sort();
      }
      if (typeof DAYS !== 'undefined' && Array.isArray(DAYS) && DAYS.length) {
        return DAYS.map(function (d) { return d.dataDate; }).filter(Boolean).slice().sort();
      }
    } catch (e) {}
    return [];
  }

  function toDash(d) { return String(d || '').replace(/\//g, '-'); }

  /* ---------- 1) 备注类说明：默认收起，按需展开 ---------- */
  function markNotes(scope, selectorList) {
    if (!scope) return;
    selectorList.forEach(function (sel) {
      scope.querySelectorAll(sel).forEach(function (el) { el.classList.add('hz-note'); });
    });
    scope.classList.add('hz-notes-scope');
    var h2 = scope.querySelector('h2');
    if (!h2 || h2.querySelector('.hz-note-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hz-note-btn';
    btn.textContent = '说明 ▾';
    btn.setAttribute('aria-expanded', 'false');
    btn.title = '展开 / 收起本区块说明';
    btn.addEventListener('click', function () {
      var open = scope.classList.toggle('hz-notes-open');
      btn.textContent = open ? '收起 ▴' : '说明 ▾';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    h2.appendChild(btn);
  }

  function setupHeroNotes() {
    var hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.hz-hero-note-btn')) return;
    var subs = Array.prototype.slice.call(hero.querySelectorAll('.sub'));
    var target = null;
    for (var i = 0; i < subs.length; i++) {
      if ((subs[i].textContent || '').indexOf('基于报表系统') >= 0) { target = subs[i]; break; }
    }
    if (!target) return;
    target.classList.add('hz-hero-note');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hz-hero-note-btn';
    btn.textContent = '系统说明 ▾';
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', function () {
      var open = hero.classList.toggle('hz-hero-open');
      btn.textContent = open ? '收起 ▴' : '系统说明 ▾';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    if (target.parentNode) target.parentNode.insertBefore(btn, target.nextSibling);
  }

  function setupNotes() {
    setupHeroNotes();
    var ov = document.getElementById('overviewPanel');
    markNotes(ov, ['h2 > small', 'h2 + .scroll + p', '.trend-sub']);
    var pl = document.getElementById('platingPanel');
    markNotes(pl, ['h2 > small', '.trend-sub', '#pltNote']);
    if (pl) {
      var ctrl = pl.querySelector('.ctrl');
      if (ctrl) {
        ctrl.querySelectorAll('span').forEach(function (sp) {
          if ((sp.textContent || '').indexOf('默认展示最近 10 个数据日') >= 0) sp.classList.add('hz-note');
        });
      }
    }

    var wip = document.getElementById('wipEntryPanel');
    markNotes(wip, ['h2 > small']);
    if (wip) {
      wip.querySelectorAll('span').forEach(function (sp) {
        if ((sp.textContent || '').indexOf('颗、条都可只填一项') >= 0) sp.classList.add('hz-note');
      });
    }

    var dm = document.getElementById('dataMgmtPanel');
    markNotes(dm, ['h2 > small', '#dmStamp', '#dmFresh', '.impdrop p', '.impcol .imphint']);

    var vip = document.getElementById('vipPanel');
    markNotes(vip, ['#vipNote']);

    var notePanel = document.getElementById('notePanel');
    markNotes(notePanel, ['h2 > small', '#topnote']);

    var dataPanel = document.getElementById('dataPanel');
    markNotes(dataPanel, ['h2 > small', 'h2 + p']);
  }

  /* ---------- 2) 起始数据日：联动 10 天窗口 ---------- */
  var hintTimer = null, holdMsg = '', holdUntil = 0;
  function setupStartDate() {
    var inp = document.getElementById('pltStart');
    if (!inp || inp.dataset.hzStartBound === '1') return;
    inp.dataset.hzStartBound = '1';

    var hint = document.getElementById('hzPltHint');
    if (!hint && inp.parentNode) {
      hint = document.createElement('span');
      hint.id = 'hzPltHint';
      hint.className = 'hz-plt-hint';
      inp.parentNode.insertBefore(hint, inp.nextSibling);
    }

    function updateAttrs() {
      var dates = getDataDates();
      if (!dates.length) return dates;
      inp.min = toDash(dates[0]);
      inp.max = toDash(dates[dates.length - 1]);
      return dates;
    }

    function syncHint() {
      if (!hint) return;
      var dates = updateAttrs();
      var dts = [];
      try { if (typeof pltDts !== 'undefined' && pltDts && pltDts.length) dts = pltDts; } catch (e) {}
      var txt = '';
      if (dts.length) txt = '显示 ' + dts[0].slice(5) + ' ~ ' + dts[dts.length - 1].slice(5) + ' · ' + dts.length + ' 天';
      var extra = (holdMsg && Date.now() < holdUntil) ? holdMsg : '';
      if (extra) txt = extra + (txt ? '（' + txt + '）' : '');
      if (!txt && dates.length) txt = '可选 ' + dates[0].slice(5) + ' ~ ' + dates[dates.length - 1].slice(5) + ' · ' + dates.length + ' 天';
      hint.textContent = txt;
      if (dates.length) hint.title = '可用数据日：' + dates[0] + ' ~ ' + dates[dates.length - 1] + '（共 ' + dates.length + ' 天）';
    }

    function syncSoon() {
      setTimeout(syncHint, 0);
    }

    function holdHint(msg, ms) {
      holdMsg = msg;
      holdUntil = Date.now() + ms;
      if (hintTimer) clearTimeout(hintTimer);
      setTimeout(syncHint, 0);
      hintTimer = setTimeout(function () { holdMsg = ''; holdUntil = 0; syncHint(); }, ms);
    }

    /* 捕获阶段先于页面原 change 逻辑执行：把越界/无数据的日期定位到最近可用数据日 */
    inp.addEventListener('change', function () {
      var dates = getDataDates();
      if (!dates.length) return;
      var raw = (inp.value || '').replace(/-/g, '/');
      if (!raw) { syncSoon(); return; }
      if (dates.indexOf(raw) >= 0) { syncSoon(); return; }
      var snapped = raw;
      if (raw < dates[0]) snapped = dates[0];
      else if (raw > dates[dates.length - 1]) snapped = dates[dates.length - 1];
      else {
        for (var i = 0; i < dates.length; i++) {
          if (dates[i] >= raw) { snapped = dates[i]; break; }
        }
      }
      inp.value = toDash(snapped);
      holdHint('所选日期无数据，已定位到 ' + snapped.slice(5), 4200);
    }, true);

    var tbl = document.getElementById('pltTable');
    if (tbl && window.MutationObserver) {
      new MutationObserver(function () { syncSoon(); }).observe(tbl, { childList: true, subtree: true });
    }
    syncSoon();
  }

  function init() {
    injectStyle();
    setupNotes();
    setupStartDate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', function () { setTimeout(init, 80); });
  setTimeout(init, 350);
})();
