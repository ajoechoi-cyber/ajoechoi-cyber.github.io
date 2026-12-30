/* 运营中心说明文字折叠补丁：
   1) 将页面说明类文字默认折叠为“说明”小标签，悬停 / 聚焦 / 点击显示完整说明；
   2) 修正日度趋势副标题，使其与实际组合图（柱：日销售收入 / 日人力成本；折线：每日销售收入 ÷ 人力成本）一致。 */
(function () {
  'use strict';
  if (window.__HZ_NOTES_FOLD__) return;
  window.__HZ_NOTES_FOLD__ = true;

  var DAILY_SUB_FIX = '柱：日销售收入 / 日人力成本　折线：每日销售收入 ÷ 人力成本（元/元）';
  var SELECTORS = [
    '.ob-desc',
    '.pn-sub',
    '.section-hd > .note',
    '.card-hd > .sub',
    '.ds-head > span',
    '.hs-desc',
    '.an-group-hd > span'
  ].join(',');

  function injectStyle() {
    if (document.getElementById('hz-notes-fold-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-notes-fold-style';
    st.textContent = ''
      + '.hz-folded{display:inline-flex!important;align-items:center;position:relative;max-width:none!important;'
      + 'margin:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;'
      + 'font-size:0!important;line-height:0!important;color:transparent!important;overflow:visible!important;max-height:none!important}'
      + '#dashBanner .ob-desc.hz-folded{margin-top:8px!important}'
      + '.chart-panel .pn-sub.hz-folded{margin-bottom:8px!important}'
      + '.hz-fold-chip{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 8px;border:1px solid var(--line,#cfe3da);'
      + 'border-radius:999px;background:var(--panel,#fff);color:var(--muted,#527568);font-size:10.5px;line-height:1;font-weight:500;'
      + 'cursor:help;white-space:nowrap;vertical-align:middle;font-family:inherit;user-select:none;transition:all .15s;outline:none}'
      + '.hz-fold-chip:hover,.hz-fold-chip:focus-visible{background:var(--bg-soft,#f2fbf6);border-color:var(--accent,#0f7355);color:var(--accent,#0f7355)}'
      + '#hz-fold-tip{position:fixed;left:0;top:0;z-index:99999;display:none;max-width:420px;padding:10px 12px;border:1px solid var(--line,#cfe3da);'
      + 'border-radius:10px;background:#fff;color:var(--text,#14332a);font-size:12px;line-height:1.7;font-weight:400;'
      + 'box-shadow:0 10px 28px rgba(15,60,45,.16);pointer-events:none;white-space:normal;word-break:break-word;text-align:left}'
      + '#hz-fold-tip b{color:var(--accent,#0f7355)}';
    (document.head || document.documentElement).appendChild(st);
  }

  var tipEl = null;
  var activeChip = null;
  var pinned = false;

  function ensureTip() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div');
    tipEl.id = 'hz-fold-tip';
    tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function positionTip(chip) {
    var tip = ensureTip();
    var r = chip.getBoundingClientRect();
    var tw = tip.offsetWidth || 280;
    var th = tip.offsetHeight || 60;
    var left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - tw - 8));
    var top = r.bottom + 8;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 8);
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }
  function showTip(chip) {
    var host = chip && chip.parentNode && chip.parentNode.classList && chip.parentNode.classList.contains('hz-folded') ? chip.parentNode : null;
    if (!host) return;
    var text = host.getAttribute('data-hz-tip') || '';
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
    if (document.__hzFoldTipBound) return;
    document.__hzFoldTipBound = true;
    document.addEventListener('mouseover', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.hz-fold-chip') : null;
      if (chip && !pinned) showTip(chip);
    });
    document.addEventListener('mouseout', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.hz-fold-chip') : null;
      if (chip && !pinned) hideTip();
    });
    document.addEventListener('focusin', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.hz-fold-chip') : null;
      if (chip) showTip(chip);
    });
    document.addEventListener('focusout', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.hz-fold-chip') : null;
      if (chip && !pinned) hideTip();
    });
    document.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.hz-fold-chip') : null;
      if (chip) {
        e.preventDefault();
        e.stopPropagation();
        if (pinned && activeChip === chip) { hideTip(); return; }
        pinned = true;
        showTip(chip);
        pinned = true;
        return;
      }
      if (pinned) hideTip();
    }, true);
    window.addEventListener('scroll', function () { if (!pinned) hideTip(); }, true);
    window.addEventListener('resize', function () { hideTip(); });
  }

  function normalize(el, text) {
    if (el.id === 'heroDailySub') {
      /* 修正与实际图表不符的旧说明：“左图…右图…” → 实际为柱状 + 折线组合图 */
      if (/左图：/.test(text)) {
        text = text.replace(/左图：[\s\S]*$/, DAILY_SUB_FIX);
      }
    }
    return text;
  }

  function foldOne(el) {
    if (!el || el.closest('#hz-fold-tip')) return;
    if (el.classList.contains('hz-folded') && el.querySelector(':scope > .hz-fold-chip')) return;
    var raw = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    /* 年度分月分组头里只有带“点击/查看”的才是说明，短英文维度标签保持原样 */
    if (el.matches('.an-group-hd > span') && !/点击|查看|大图表/.test(raw)) return;
    var text = normalize(el, raw);
    el.classList.add('hz-folded');
    el.setAttribute('data-hz-tip', text);
    el.setAttribute('aria-label', text);
    el.innerHTML = '<span class="hz-fold-chip" tabindex="0" role="button" aria-label="查看说明">ⓘ 说明</span>';
  }

  function foldAll() {
    var nodes = document.querySelectorAll(SELECTORS);
    for (var i = 0; i < nodes.length; i++) {
      try { foldOne(nodes[i]); } catch (e) {}
    }
  }

  var scheduled = false;
  function scheduleFold() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; foldAll(); }, 60);
  }

  function init() {
    injectStyle();
    ensureTip();
    bindTipEvents();
    foldAll();
    if (window.MutationObserver) {
      var mo = new MutationObserver(scheduleFold);
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
    setTimeout(foldAll, 200);
    setTimeout(foldAll, 800);
    setTimeout(foldAll, 1600);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('load', function () { setTimeout(scheduleFold, 100); });
})();

/* ===== HZCPC B 锡化产出口径补丁加载器 ===== */
;(function(){try{document.write('<script src="btin-patch.js?v=' + Date.now() + '"><\/script>');}catch(e){var s=document.createElement('script');s.src='btin-patch.js?v=' + Date.now();(document.head||document.documentElement).appendChild(s);}})();
