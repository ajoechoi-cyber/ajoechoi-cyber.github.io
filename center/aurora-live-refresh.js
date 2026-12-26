/* “更新数据”即时刷新补丁（2026-12-26 修正）：
   1) 点击“更新数据”时并行检查同源最新快照 latest-data.json、已发布页面以及原始数据源，
      选择通过结构与口径校验且生成时间最新的数据；
   2) 页面打开后也会静默检查一次最新数据，发现更新则自动同步；
   3) 校验规则：校正后的 1775/1926/1871 客户规则、逐日键合/CPD键合明细合计与汇总一致、
      数据日期递增且不早于当前页面，避免旧数据或错误数据覆盖页面。 */
(function () {
  'use strict';
  if (window.__HZ_LIVE_REFRESH__) return;
  window.__HZ_LIVE_REFRESH__ = true;

  var SRC_URL = atob('aHR0cHM6Ly9wbGF0aW5nLW1hbnBvd2VyLXNjaGVkdWxlLmFwcC53b3JrYnVkZHkuaG9zdC8/c2hhcmVjb2RlPVVGNk5SSTZTR1kmc2hhcmVJZD1kMzg2ZjU1ZDY3ZWE0MTk2YWU1OTU5ZTYxNzNlOGRiMQ==');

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
  function fetchWithTimeout(url, opts, ms, outerSignal) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var o = Object.assign({}, opts || {});
    if (ctrl) o.signal = ctrl.signal;
    var onOuter = function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } };
    if (outerSignal) {
      if (outerSignal.aborted) onOuter();
      else { try { outerSignal.addEventListener('abort', onOuter, { once: true }); } catch (e) {} }
    }
    var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, ms || 12000);
    function done() {
      clearTimeout(timer);
      if (outerSignal) { try { outerSignal.removeEventListener('abort', onOuter); } catch (e) {} }
    }
    return fetch(url, o).then(function (res) { done(); return res; }, function (err) { done(); throw err; });
  }
  function generatedAtOf(d) { return String((d && d.meta && d.meta.generatedAt) || ''); }
  function latestDateOf(d) {
    var days = (d && d.days) || [];
    return days.length ? String(days[days.length - 1].dataDate || '') : '';
  }
  function validData(d) {
    if (!d || !d.meta || !Array.isArray(d.days) || !d.days.length) return false;
    var gen = generatedAtOf(d);
    if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(gen)) return false;
    if (d.days.length < 10) return false;
    /* 客户归类规则必须为修正后的 1775 / 1926 / 1871 */
    var cm = d.customerMeta || {};
    var rule = String(cm.rule || '');
    var codes = cm.codes || {};
    if (rule.indexOf('1175') >= 0) return false;
    if (rule.indexOf('1775') < 0 || rule.indexOf('1926') < 0 || rule.indexOf('1871') < 0) return false;
    for (var ck in codes) {
      if (Object.prototype.hasOwnProperty.call(codes, ck) && String(codes[ck]) === '1175') return false;
    }
    if (String(codes.GD1926 || '') !== '1775' || String(codes.GD1871 || '') !== '1775') return false;
    /* 数据日递增、无重复；逐日明细合计与汇总一致 */
    var prev = '';
    for (var i = 0; i < d.days.length; i++) {
      var day = d.days[i] || {};
      var dd = String(day.dataDate || '');
      if (!/^\d{4}\/\d{2}\/\d{2}$/.test(dd) || (prev && dd <= prev)) return false;
      prev = dd;
      var bond = Number(day.bondTotal), cpd = Number(day.cpdTotal);
      if (!isFinite(bond) || !isFinite(cpd) || bond < 0 || cpd < 0) return false;
      var raw = Array.isArray(day.raw) ? day.raw : [];
      var sumBond = 0, sumCpd = 0;
      for (var j = 0; j < raw.length; j++) {
        var r = raw[j] || {}, v = Number(r.output) || 0;
        if (r.source === '键合') sumBond += v;
        else if (r.source === 'CPD键合') sumCpd += v;
      }
      if (Math.round(sumBond) !== Math.round(bond) || Math.round(sumCpd) !== Math.round(cpd)) return false;
    }
    return true;
  }
  function curData() {
    try { return (typeof D !== 'undefined' && D) ? D : null; } catch (e) { return null; }
  }
  function curGeneratedAt() { return generatedAtOf(curData()); }
  function curLatestDate() { return latestDateOf(curData()); }
  async function fetchJsonSnapshot(signal) {
    var urls = [];
    try { urls.push(new URL('../latest-data.json?_t=' + Date.now(), location.href).href); } catch (e) {}
    urls.push('/latest-data.json?_t=' + Date.now());
    urls.push('latest-data.json?_t=' + Date.now());
    var lastErr = null;
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetchWithTimeout(urls[i], { cache: 'no-store', credentials: 'omit' }, 12000, signal);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var j = await r.json();
        if (validData(j)) return j;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('latest-data 不可用');
  }
  async function fetchPublishedData(signal) {
    var urls = ['/index.html?_t=' + Date.now()];
    try { urls.push(new URL('../index.html?_t=' + Date.now(), location.href).href); } catch (e) {}
    urls.push('index.html?_t=' + Date.now());
    var lastErr = null;
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await fetchWithTimeout(urls[i], { cache: 'no-store', credentials: 'omit' }, 12000, signal);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return parseAppData(await r.text());
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('页面数据不可用');
  }
  async function fetchSourceData(signal) {
    var r = await fetchWithTimeout(SRC_URL + '&_t=' + Date.now(), { cache: 'no-store', mode: 'cors', credentials: 'omit' }, 12000, signal);
    if (!r.ok) throw new Error('数据源响应 HTTP ' + r.status);
    return parseAppData(await r.text());
  }
  async function fetchBestData(signal) {
    var tasks = [
      { name: 'snapshot', p: fetchJsonSnapshot(signal) },
      { name: 'source', p: fetchSourceData(signal) },
      { name: 'published', p: fetchPublishedData(signal) }
    ];
    var settled = await Promise.all(tasks.map(function (t) {
      return t.p.then(function (d) { return { name: t.name, data: d, err: null }; }, function (e) { return { name: t.name, data: null, err: e }; });
    }));
    var curGen = curGeneratedAt(), curLatest = curLatestDate(), best = null, errors = [];
    settled.forEach(function (s) {
      if (s.err) { errors.push(s.name + ': ' + ((s.err && s.err.message) || s.err)); return; }
      var d = s.data;
      if (!validData(d)) { errors.push(s.name + ': 数据校验未通过'); return; }
      var g = generatedAtOf(d), ld = latestDateOf(d);
      if (curLatest && ld < curLatest) { errors.push(s.name + ': 数据日早于当前页面'); return; }
      if (curGen && g < curGen) { errors.push(s.name + ': 生成时间早于当前页面'); return; }
      if (!best || g > generatedAtOf(best)) best = d;
    });
    if (!best) throw new Error(errors.length ? errors.join('；') : '暂无可用数据');
    return best;
  }
  function applyFreshData(nd) {
    if (typeof window.__applyFresh === 'function') window.__applyFresh(nd);
    else throw new Error('页面刷新函数不可用');
    if (typeof window.enhanceAfterPlating === 'function') {
      try { window.enhanceAfterPlating(); } catch (e) {}
    }
    if (window.auroraApplyPalette) { try { window.auroraApplyPalette(); } catch (e) {} }
  }

  var busyKind = '', runCtrl = null;
  async function runRefresh(manual) {
    var btn = $('btnRefresh');
    if (busyKind) {
      if (!manual) return;
      if (busyKind === 'manual') return;
      /* 用户手动点击优先：中止仍在等待的后台自动同步，立即重新拉取 */
      if (runCtrl) { try { runCtrl.abort(); } catch (e) {} }
      busyKind = '';
      runCtrl = null;
    }
    busyKind = manual ? 'manual' : 'auto';
    var myCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    runCtrl = myCtrl;
    if (manual && btn) btn.disabled = true;
    try {
      if (manual) toastMsg('正在获取最新数据…');
      var nd = await fetchBestData(myCtrl ? myCtrl.signal : null);
      var g = generatedAtOf(nd), old = curGeneratedAt();
      if (!old || g > old) {
        applyFreshData(nd);
        toastMsg((manual ? '数据已更新' : '已自动同步最新数据') + '：更新于 ' + g + ' · 目标出勤日 ' + (nd.meta.targetDate || '') + ' · 共 ' + nd.days.length + ' 个数据日');
      } else if (manual) {
        toastMsg('已是最新数据：更新于 ' + g + ' · 目标出勤日 ' + (nd.meta.targetDate || '') + ' · 共 ' + nd.days.length + ' 个数据日');
      }
    } catch (err) {
      if (manual) toastMsg('更新失败：' + (err && err.message ? err.message : err));
    } finally {
      if (runCtrl === myCtrl || runCtrl === null) {
        if (runCtrl === myCtrl) { runCtrl = null; busyKind = ''; }
      }
      if (manual && btn) btn.disabled = false;
    }
  }
  window.__hzRefreshNow = function () { return runRefresh(true); };

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('#btnRefresh') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    runRefresh(true);
  }, true);

  function autoSync() {
    /* 页面加载后静默同步一次最新数据，避免浏览器缓存页面停留在旧数据 */
    var d = curData();
    if (!d) return;
    runRefresh(false);
  }
  if (document.readyState === 'complete') setTimeout(autoSync, 1200);
  else window.addEventListener('load', function () { setTimeout(autoSync, 1200); });
})();