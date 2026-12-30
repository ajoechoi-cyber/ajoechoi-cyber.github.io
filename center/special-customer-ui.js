/* 根站 · 特殊客户卡片体验修正（2026-12-30）
   1) 卡片底部「按客户明细规则分步计算」不再整行显示，改为与页面一致的「ⓘ 说明」，
      悬停 / 聚焦 / 点击显示说明（复用 aurora-site-ux.js 的说明气泡）；
   2) 三张特殊客户卡片的客户代码区预留两行高度、工序块统一最小高度、
      卡片底部说明按钮对齐，保证三部分的位置及高度一致。
   仅调整 DOM 呈现与样式，不改变客户明细数据与人力计算逻辑。 */
(function () {
  'use strict';
  if (window.__HZ_VIP_UI_PATCH__) return;
  window.__HZ_VIP_UI_PATCH__ = true;

  var RULE_TEXT = '按客户明细规则分步计算';
  var css = ''
    + '#vipGrid{align-items:stretch}'
    + '#vipGrid .vip-card{display:flex;flex-direction:column}'
    + '#vipGrid .vip-card .kv{min-height:115px;align-content:start}'
    + '#vipGrid .vip-card .kv > div:last-child{min-height:38px;line-height:1.5;display:flex;align-items:flex-start;flex-wrap:wrap}'
    + '#vipGrid .vip-card .vip-procs{min-height:65px;align-content:start}'
    + '#vipGrid .vip-card .bar.vip-bar{margin-top:auto;min-height:31px;padding-top:8px;display:flex;align-items:center;justify-content:flex-end;gap:8px;text-align:right}'
    + '#vipGrid .vip-card .bar.vip-bar .vip-rule-chip{height:21px;padding:0 9px;font-size:10.5px;cursor:help}'
    + '#vipGrid .vip-card .vip-rule-note{display:none!important}'
    + '@media (max-width:640px){#vipGrid .vip-card .kv{min-height:0}#vipGrid .vip-card .kv > div:last-child{min-height:38px}#vipGrid .vip-card .vip-procs{min-height:0}}';

  function injectStyle() {
    if (document.getElementById('hz-vip-ui-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-vip-ui-style';
    st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  }

  function patchCard(card) {
    if (!card || card.nodeType !== 1) return;
    var bar = card.querySelector('.bar');
    if (!bar) return;
    bar.classList.add('vip-bar');

    if (bar.getAttribute('data-hz-vip-patched') === '1') {
      var oldChip = bar.querySelector('.vip-rule-chip');
      if (oldChip && !oldChip._hzScope) oldChip._hzScope = card;
      return;
    }
    var txt = (bar.textContent || '').replace(/\s+/g, '');
    if (txt !== RULE_TEXT) return; // 待同步/无产出等状态提示保持可见

    bar.setAttribute('data-hz-vip-patched', '1');
    bar.innerHTML = '';
    var note = document.createElement('span');
    note.className = 'hz-note vip-rule-note';
    note.textContent = RULE_TEXT;
    bar.appendChild(note);

    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hz-note-chip vip-rule-chip';
    chip.textContent = 'ⓘ 说明';
    chip.setAttribute('aria-label', '查看特殊客户人力安排计算说明');
    chip._hzScope = card;
    bar.appendChild(chip);
  }

  function equalizeCards(cards) {
    if (!cards || cards.length < 2) return;
    var firstTop = Math.round(cards[0].getBoundingClientRect().top);
    var sameRow = true;
    for (var i = 1; i < cards.length; i++) {
      if (Math.abs(Math.round(cards[i].getBoundingClientRect().top) - firstTop) > 2) { sameRow = false; break; }
    }
    for (var k = 0; k < cards.length; k++) {
      var kv0 = cards[k].querySelector('.kv');
      var p0 = cards[k].querySelector('.vip-procs');
      if (kv0) kv0.style.minHeight = '';
      if (p0) p0.style.minHeight = '';
    }
    if (!sameRow) return;
    var maxKv = 0, maxProcs = 0;
    for (var j = 0; j < cards.length; j++) {
      var kv = cards[j].querySelector('.kv');
      var procs = cards[j].querySelector('.vip-procs');
      if (kv) maxKv = Math.max(maxKv, Math.ceil(kv.getBoundingClientRect().height));
      if (procs) maxProcs = Math.max(maxProcs, Math.ceil(procs.getBoundingClientRect().height));
    }
    for (var m = 0; m < cards.length; m++) {
      var kv2 = cards[m].querySelector('.kv');
      var procs2 = cards[m].querySelector('.vip-procs');
      if (kv2 && maxKv) kv2.style.minHeight = maxKv + 'px';
      if (procs2 && maxProcs) procs2.style.minHeight = maxProcs + 'px';
    }
  }

  function patchAll() {
    var grid = document.getElementById('vipGrid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.vip-card');
    for (var i = 0; i < cards.length; i++) patchCard(cards[i]);
    equalizeCards(cards);
  }

  function wrapRender() {
    if (typeof window.renderVip !== 'function') return false;
    if (window.renderVip.__hzVipUiWrapped) return true;
    var orig = window.renderVip;
    var wrapped = function () {
      var ret = orig.apply(this, arguments);
      try { patchAll(); } catch (e) {}
      return ret;
    };
    wrapped.__hzVipUiWrapped = true;
    try { window.renderVip = wrapped; } catch (e) {}
    return true;
  }

  function tick() {
    injectStyle();
    wrapRender();
    patchAll();
  }

  injectStyle();
  tick();
  var tries = 0;
  var timer = setInterval(function () {
    tick();
    if (++tries > 300) clearInterval(timer);
  }, 100);
  setInterval(tick, 1200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
  window.addEventListener('load', tick);
  window.addEventListener('resize', function () { try { patchAll(); } catch (e) {} });
})();
