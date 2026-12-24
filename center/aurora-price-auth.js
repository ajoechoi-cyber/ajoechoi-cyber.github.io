/* 销售单价(A)查看与上传权限补丁：
   仅管理员(admin)与运营专员(editor)可查看销售单价入口/数据状态行并上传；
   访客与只读访客隐藏侧边栏 A 销售单价、数据更新状态中的 A 行，并拦截 A 模块访问与上传。 */
(function () {
  'use strict';
  if (window.__HZ_PRICE_AUTH__) return;
  window.__HZ_PRICE_AUTH__ = true;

  function allowed() {
    try { return typeof window.canEdit === 'function' && !!window.canEdit(); } catch (e) { return false; }
  }
  function monthText() {
    var t = (document.getElementById('dataStatusTitle') || {}).textContent || '';
    var m = t.match(/\d{4}年\d{1,2}月/);
    return m ? m[0] : '';
  }
  function msg(txt) {
    try { if (typeof window.toast === 'function') window.toast(txt, 'error'); } catch (e) {}
  }
  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }
  function setSpanText(span, text) {
    if (!span) return;
    if (span.classList.contains('hz-folded')) {
      if (span.getAttribute('data-hz-tip') !== text) {
        span.setAttribute('data-hz-tip', text);
        span.setAttribute('aria-label', text);
      }
    } else {
      setText(span, text);
    }
  }
  function apply() {
    var ok = allowed();
    var navItems = document.querySelectorAll('.nav-item[data-page="A"]');
    for (var i = 0; i < navItems.length; i++) navItems[i].style.display = ok ? '' : 'none';

    var wrap = document.getElementById('dataStatus');
    if (wrap) {
      var items = wrap.querySelectorAll('.ds-item');
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        var letter = ((item.querySelector('.ds-letter') || {}).textContent || '').trim();
        if (letter === 'A') item.style.display = ok ? '' : 'none';
      }
      var head = wrap.querySelector('.ds-head');
      if (head) {
        var b = head.querySelector('b');
        var span = head.querySelector('span');
        if (!head.getAttribute('data-hz-orig-b') && b) head.setAttribute('data-hz-orig-b', b.textContent);
        if (!head.getAttribute('data-hz-orig-span') && span) {
          head.setAttribute('data-hz-orig-span', span.classList.contains('hz-folded') ? (span.getAttribute('data-hz-tip') || '') : span.textContent);
        }
        if (ok) {
          if (b && head.getAttribute('data-hz-orig-b')) setText(b, head.getAttribute('data-hz-orig-b'));
          if (span && head.getAttribute('data-hz-orig-span')) setSpanText(span, head.getAttribute('data-hz-orig-span'));
        } else {
          var visible = [];
          for (var k = 0; k < items.length; k++) {
            if (items[k].style.display !== 'none') visible.push(items[k]);
          }
          var done = 0;
          for (var n = 0; n < visible.length; n++) {
            var flag = ((visible[n].querySelector('.ds-flag') || {}).textContent || '');
            if (flag.indexOf('已更新') >= 0) done++;
          }
          if (b) setText(b, done + ' / ' + visible.length);
          if (span) {
            var mt = monthText();
            var txt = 'B–G 为 ' + (mt ? mt + ' ' : '') + '当月数据';
            setSpanText(span, txt);
          }
        }
      }
    }

    if (!ok && typeof state !== 'undefined' && state && state.page === 'A') {
      try { if (typeof origNav === 'function') origNav('dashboard'); } catch (e) {}
    }
  }

  var origNav = null;
  function bindGuards() {
    if (!origNav && typeof window.nav === 'function') {
      origNav = window.nav;
      window.nav = function (page) {
        if (page === 'A' && !allowed()) {
          msg('仅管理员 / 运营专员可查看销售单价');
          return origNav.call(this, 'dashboard');
        }
        return origNav.apply(this, arguments);
      };
    }
    if (!window.__HZ_PRICE_UPLOAD_GUARD__ && typeof window.triggerUpload === 'function') {
      window.__HZ_PRICE_UPLOAD_GUARD__ = true;
      var origTrigger = window.triggerUpload;
      window.triggerUpload = function (key) {
        if (key === 'A' && !allowed()) {
          msg('仅管理员 / 运营专员可上传销售单价');
          return;
        }
        return origTrigger.apply(this, arguments);
      };
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; bindGuards(); apply(); }, 50);
  }
  function init() {
    bindGuards();
    apply();
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
    setTimeout(function () { bindGuards(); apply(); }, 250);
    setTimeout(function () { bindGuards(); apply(); }, 800);
    setTimeout(function () { bindGuards(); apply(); }, 1600);
    setInterval(function () { bindGuards(); apply(); }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.addEventListener('load', function () { setTimeout(schedule, 100); });
})();