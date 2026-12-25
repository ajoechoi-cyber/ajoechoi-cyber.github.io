/* “更新数据”即时刷新补丁：
   点击“更新数据”时同时检查原始数据源与已发布页面，优先采用通过产量WIP统计表汇总口径校验且生成时间最新的数据；
   数据源不可用或未同步修正时回退到已发布的静态数据。 */
(function () {
  'use strict';
  if (window.__HZ_LIVE_REFRESH__) return;
  window.__HZ_LIVE_REFRESH__ = true;

  var SRC_URL = atob('aHR0cHM6Ly9wbGF0aW5nLW1hbnBvd2VyLXNjaGVkdWxlLmFwcC53b3JrYnVkZHkuaG9zdC8/c2hhcmVjb2RlPVVGNk5SSTZTR1kmc2hhcmVJZD1kMzg2ZjU1ZDY3ZWE0MTk2YWU1OTU5ZTYxNzNlOGRiMQ==');
  var EXPECTED = {
    '2026/12/20': [40876015, 2582858],
    '2026/12/23': [41075163, 1646972],
    '2026/12/24': [38178565, 2069611]
  };

  function $(id) { return document.getElementById(id); }
  function toastMsg(msg) {
    if (typeof window.toast === 'function') { window.toast(msg); return; }
    var el = $('toast');
    if (el) { el.textContent = msg; el.classList.add('show'); clearTimeout(window.__hzToastT); window.__hzToastT = setTimeout(function () { el.classList.remove('show'); }, 3200); }
  }
  function parseAppData(html) {
    var m = String(html || '').match(/<script id="appData" type="application\/json">([\s\S]*?)<\/script>/);
    if (!m) throw new Error('未找到报表数据');
    return JSON.parse(m[1]);
  }
  function validWipTotals(d) {
    if (!d || !d.meta || !d.days) return false;
    var map = {};
    d.days.forEach(function (x) { if (x && x.dataDate) map[x.dataDate] = x; });
    for (var k in EXPECTED) {
      var x = map[k];
      if (!x) return false;
      if (Number(x.bondTotal) !== EXPECTED[k][0] || Number(x.cpdTotal) !== EXPECTED[k][1]) return false;
    }
    return true;
  }
  async function fetchSourceData() {
    var r = await fetch(SRC_URL + '&_t=' + Date.now(), { cache: 'no-store', mode: 'cors', credentials: 'omit' });
    if (!r.ok) throw new Error('数据源响应 HTTP ' + r.status);
    return parseAppData(await r.text());
  }
  async function fetchPublishedData() {
    var r = await fetch('/index.html?_t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) throw new Error('页面响应 HTTP ' + r.status);
    return parseAppData(await r.text());
  }
  function curGeneratedAt() {
    try { return (typeof D !== 'undefined' && D && D.meta && D.meta.generatedAt) || ''; } catch (e) { return ''; }
  }
  function applyFreshData(nd) {
    if (typeof window.__applyFresh === 'function') window.__applyFresh(nd);
    else throw new Error('页面刷新函数不可用');
    if (typeof window.enhanceAfterPlating === 'function') {
      try { window.enhanceAfterPlating(); } catch (e) {}
    }
    if (window.auroraApplyPalette) { try { window.auroraApplyPalette(); } catch (e) {} }
  }

  document.addEventListener('click', async function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#btnRefresh') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      toastMsg('正在获取最新数据…');
      var published = null, source = null, srcErr = null, pubErr = null;
      try { published = await fetchPublishedData(); } catch (e) { pubErr = e; }
      try { source = await fetchSourceData(); } catch (e) { srcErr = e; }
      var nd = null;
      if (source && validWipTotals(source) && (!published || !published.meta || String(source.meta.generatedAt || '') >= String(published.meta.generatedAt || ''))) {
        nd = source;
      } else if (published) {
        nd = published;
      } else if (source) {
        nd = source;
      }
      if (!nd || !nd.meta || !nd.days) throw new Error('数据格式异常');
      var g = nd.meta.generatedAt || '';
      var old = curGeneratedAt();
      if (g === old) {
        toastMsg('已是最新数据：更新于 ' + g + ' · 目标出勤日 ' + (nd.meta.targetDate || ''));
        return;
      }
      applyFreshData(nd);
      toastMsg('数据已更新：更新于 ' + g + ' · 目标出勤日 ' + (nd.meta.targetDate || '') + ' · 共 ' + nd.days.length + ' 个数据日');
    } catch (err) {
      toastMsg('更新失败：' + (err && err.message ? err.message : err));
    } finally {
      btn.disabled = false;
    }
  }, true);
})();
