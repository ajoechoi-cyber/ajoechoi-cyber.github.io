/* 极光翡翠 · 页面体验修正（起始数据日联动 10 天 + 说明类文字统一为“ⓘ 说明”悬停显示） */
(function () {
  'use strict';
  if (window.__HZ_ROOT_UX_PATCH__) return;
  window.__HZ_ROOT_UX_PATCH__ = true;

  var css = ''
    + '.hz-note{display:none!important}'
    + '.hz-note-chip{display:inline-flex;align-items:center;justify-content:center;gap:3px;flex:0 0 auto;height:20px;padding:0 8px;'
    + 'border:1px solid var(--line,#cfe3da);border-radius:999px;background:var(--panel,#fff);color:var(--muted,#527568);'
    + 'font-size:10.5px;line-height:1;font-weight:500;cursor:help;white-space:nowrap;vertical-align:middle;font-family:inherit;'
    + 'user-select:none;transition:all .15s;outline:none}'
    + '.hz-note-chip:hover,.hz-note-chip:focus-visible{background:var(--accent-soft,rgba(15,115,85,.08));border-color:var(--accent,#0f7355);color:var(--accent,#0f7355)}'
    + '.hz-note-btn{margin-left:auto}'
    + '.hz-hero-note-btn{margin-top:6px;background:transparent;color:inherit;border-color:currentColor;opacity:.78}'
    + '.hz-hero-note-btn:hover,.hz-hero-note-btn:focus-visible{background:rgba(255,255,255,.14);border-color:currentColor;color:inherit;opacity:1}'
    + '#hz-root-note-tip{position:fixed;left:0;top:0;z-index:100000;display:none;max-width:460px;padding:10px 12px;border:1px solid var(--line,#cfe3da);'
    + 'border-radius:10px;background:var(--panel,#fff);color:var(--text,#14332a);font-size:12px;line-height:1.7;font-weight:400;'
    + 'box-shadow:0 10px 28px rgba(15,60,45,.18);pointer-events:none;white-space:pre-line;word-break:break-word;text-align:left}'
    + '.hz-plt-hint{font-size:11.5px;color:var(--muted);white-space:nowrap}';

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

  /* ---------- 0) 统一说明提示：ⓘ 说明 悬停 / 聚焦 / 点击显示 ---------- */
  var tipEl = null;
  var activeChip = null;
  var pinned = false;

  function ensureTip() {
    if (tipEl && tipEl.parentNode) return tipEl;
    tipEl = document.createElement('div');
    tipEl.id = 'hz-root-note-tip';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    return tipEl;
  }

  function cleanText(el) {
    if (!el) return '';
    var t = (el.textContent || '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' ').trim();
    return t;
  }

  function collectText(chip) {
    if (!chip) return '';
    if (chip._hzTextEl) return cleanText(chip._hzTextEl);
    var scope = chip._hzScope;
    if (!scope) return '';
    var out = [], seen = {};
    var nodes = scope.querySelectorAll('.hz-note');
    for (var i = 0; i < nodes.length; i++) {
      var t = cleanText(nodes[i]);
      if (!t || seen[t]) continue;
      seen[t] = 1;
      out.push(t);
    }
    return out.join('\n\n');
  }

  function positionTip(chip) {
    var tip = ensureTip();
    var r = chip.getBoundingClientRect();
    var tw = tip.offsetWidth || 320;
    var th = tip.offsetHeight || 60;
    var left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - tw - 8));
    var top = r.bottom + 8;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 8);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function showTip(chip) {
    var text = collectText(chip);
    if (!text) return;
    var tip = ensureTip();
    activeChip = chip;
    tip.textContent = text;
    tip.style.display = 'block';
    positionTip(chip);
  }

  function hideTip() {
    pinned = false;
    activeChip = null;
    if (tipEl) tipEl.style.display = 'none';
  }

  function bindTipEvents() {
    if (document.__hzRootTipBound) return;
    document.__hzRootTipBound = true;
    var SEL = '.hz-note-chip';
    document.addEventListener('mouseover', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (chip && !pinned) showTip(chip);
    });
    document.addEventListener('mouseout', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (chip && !pinned) hideTip();
    });
    document.addEventListener('focusin', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (chip) showTip(chip);
    });
    document.addEventListener('focusout', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (chip && !pinned) hideTip();
    });
    document.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (chip) {
        e.preventDefault();
        e.stopPropagation();
        if (pinned && activeChip === chip) { hideTip(); return; }
        activeChip = chip;
        pinned = true;
        showTip(chip);
        pinned = true;
        return;
      }
      if (pinned) hideTip();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') hideTip();
    });
    window.addEventListener('scroll', function () { if (!pinned) hideTip(); }, true);
    window.addEventListener('resize', function () { hideTip(); });
  }

  function makeChip(className, scope, textEl) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hz-note-chip ' + className;
    chip.textContent = 'ⓘ 说明';
    chip.setAttribute('aria-label', '查看说明');
    if (scope) chip._hzScope = scope;
    if (textEl) chip._hzTextEl = textEl;
    return chip;
  }

  /* ---------- 1) 说明类文字：默认隐藏为“ⓘ 说明”，悬停显示 ---------- */
  function markNotes(scope, selectorList) {
    if (!scope) return;
    selectorList.forEach(function (sel) {
      try {
        scope.querySelectorAll(sel).forEach(function (el) { el.classList.add('hz-note'); });
      } catch (e) {}
    });
    var h2 = scope.querySelector('h2');
    if (!h2 || h2.querySelector('.hz-note-btn')) return;
    var btn = makeChip('hz-note-btn', scope);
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
    if (!target && subs.length) target = subs[0];
    if (!target) return;
    target.classList.add('hz-note', 'hz-hero-note');
    var btn = makeChip('hz-hero-note-btn', hero, target);
    if (target.parentNode) target.parentNode.insertBefore(btn, target.nextSibling);
  }

  function setupStandaloneNotes() {
    var custNote = document.getElementById('custNote');
    if (custNote && !custNote.classList.contains('hz-note')) {
      custNote.classList.add('hz-note');
      if (!custNote.parentNode.querySelector('.hz-cust-note-chip')) {
        var c1 = makeChip('hz-cust-note-chip', null, custNote);
        custNote.parentNode.insertBefore(c1, custNote);
      }
    }
    var rawP = document.querySelector('#pane-raw > p');
    if (rawP && rawP.textContent && rawP.textContent.indexOf('条数与批次') >= 0 && !rawP.classList.contains('hz-note')) {
      rawP.classList.add('hz-note');
      if (!rawP.parentNode.querySelector('.hz-raw-note-chip')) {
        var c2 = makeChip('hz-raw-note-chip', null, rawP);
        rawP.parentNode.insertBefore(c2, rawP);
      }
    }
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
    setupStandaloneNotes();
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
    ensureTip();
    bindTipEvents();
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