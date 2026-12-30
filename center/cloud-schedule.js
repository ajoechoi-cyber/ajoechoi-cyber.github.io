/* 人力出勤页 · 云端同步适配层（12/22 17:00 版面保持原样，只增加共享同步）
   1) 登录后进入页面时从服务端拉取共享的排班参数/WIP/产出导入三份配置并预填到 localStorage；
   2) 拦截这三份配置的 localStorage 写入/删除，写透到服务端 /extapi/kv；
   3) 未登录或只读账号可正常查看页面，但修改仅留在本机、不会同步给其他人。 */
(function () {
  'use strict';
  var API_BASE = 'https://mcn8ayyxljm5.doubaoapps.com/app/app_17mfyyz9q64/extapi';
  var TOKEN_KEY = 'hzcpc_cloud_token_v1';
  var ALLOWED = ['platingCustomParams_v1', 'wbWipOverlay_v1', 'wbOutputImport_v1'];
  var token = '';
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { token = ''; }
  var role = '';
  var prefilled = false;
  var warnedReadonly = false;

  function syncXhr(method, path, body) {
    try {
      var xhr = new XMLHttpRequest();
      xhr.open(method, API_BASE + path, false);
      if (token) xhr.setRequestHeader('X-App-Auth-Token', 'Bearer ' + token);
      if (body !== undefined) xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(body !== undefined ? body : null);
      return { status: xhr.status, text: xhr.responseText };
    } catch (e) {
      return { status: 0, text: '' };
    }
  }

  var nativeSet = Storage.prototype.setItem;
  var nativeRemove = Storage.prototype.removeItem;

  if (token) {
    var meRes = syncXhr('GET', '/auth/me');
    if (meRes.status === 200) {
      try {
        var me = JSON.parse(meRes.text);
        role = (me && me.user && me.user.role) || '';
      } catch (e) { role = ''; }
    } else if (meRes.status === 401) {
      token = '';
      try { nativeRemove.call(localStorage, TOKEN_KEY); } catch (e) {}
    }
  }

  /* 无论是否登录都读取服务端共享配置：未登录/访客为公开只读，登录人员按角色读写 */
  var kvRes = syncXhr('GET', '/kv');
  if (kvRes.status === 200) {
    try {
      var items = (JSON.parse(kvRes.text) || {}).items || {};
      ALLOWED.forEach(function (k) {
        if (items[k] && items[k].value !== undefined) {
          nativeSet.call(localStorage, k, JSON.stringify(items[k].value));
        } else {
          /* 云端没有该配置时，清掉旧版本留在本机的个性化配置，保证所有人的基线一致 */
          nativeRemove.call(localStorage, k);
        }
      });
    } catch (e) {}
  }
  prefilled = true;

  var canEdit = role === 'admin' || role === 'editor';

  function writeThrough(key, value) {
    if (!token) {
      if (!warnedReadonly && window.console) console.warn('当前未登录，排班调整仅保存在本机浏览器，登录后修改才会共享。');
      warnedReadonly = true;
      return;
    }
    if (!canEdit) {
      if (!warnedReadonly) alert('当前账号为只读访客，排班调整仅在本机临时显示，不会同步到云端。');
      warnedReadonly = true;
      return;
    }
    var url = API_BASE + '/kv/' + encodeURIComponent(key);
    if (value === null) {
      fetch(url, {
        method: 'DELETE',
        credentials: 'omit',
        headers: { 'X-App-Auth-Token': 'Bearer ' + token },
        keepalive: true
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
        .catch(function (e) { alert('云端同步失败：' + (e.message || '网络异常')); });
      return;
    }
    var payload;
    try { payload = { value: JSON.parse(value) }; } catch (e) { return; }
    fetch(url, {
      method: 'PUT',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'X-App-Auth-Token': 'Bearer ' + token },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
      .catch(function (e) { alert('云端同步失败：' + (e.message || '网络异常')); });
  }

  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    origSet.apply(this, arguments);
    if (!prefilled || this !== window.localStorage) return;
    if (ALLOWED.indexOf(String(key)) < 0) return;
    writeThrough(String(key), String(value));
  };
  var origRemove = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (key) {
    origRemove.apply(this, arguments);
    if (!prefilled || this !== window.localStorage) return;
    if (ALLOWED.indexOf(String(key)) < 0) return;
    writeThrough(String(key), null);
  };
})();
/* 品牌文案：惠州气派科技 产出&人力安排 + HZCPC Output&Manpower（根站与运营中心排班 iframe 共用） */
(function(){'use strict';var TITLE='惠州气派科技     产出&人力安排';function replaceText(root){try{var walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null,false),nodes=[];while(walker.nextNode()){var n=walker.currentNode,p=n.parentNode,tag=p&&p.tagName;if(tag==='SCRIPT'||tag==='STYLE'||tag==='NOSCRIPT')continue;nodes.push(n)}nodes.forEach(function(n){var t=n.nodeValue;if(t&&t.indexOf('惠州气派科技运营系统')>=0){n.nodeValue=t.split('惠州气派科技运营系统').join(TITLE);var el=n.parentElement;if(el&&(el.tagName==='H1'||(el.closest&&el.closest('.brand'))))el.style.whiteSpace='pre-wrap'}})}catch(e){}}function addSub(){var h=document.querySelector('.hero h1')||document.querySelector('h1');if(!h)return;h.style.whiteSpace='pre-wrap';if(document.getElementById('hzcpcOutputManpowerSub'))return;var d=document.createElement('div');d.id='hzcpcOutputManpowerSub';d.className='sub';d.textContent='HZCPC Output&Manpower';d.style.fontWeight='800';d.style.letterSpacing='.3px';d.style.marginBottom='4px';if(h.parentNode)h.parentNode.insertBefore(d,h.nextSibling)}function applyBrand(){if(document.title&&document.title.indexOf('惠州气派科技运营系统')>=0)document.title='惠州气派科技　　产出&人力安排';if(document.body)replaceText(document.body);addSub()}var timer=setInterval(applyBrand,400);setTimeout(function(){clearInterval(timer)},6000);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyBrand);else applyBrand();window.addEventListener('load',applyBrand)})();
/* ===== Aurora Emerald runtime patch loader ===== */
;(function(){var cs=document.currentScript;var base=(cs&&cs.src)?cs.src:location.href;function load(name){var u=new URL(name,base).href;document.write('<script src="'+u+'"><\/script>');}load('aurora-site-palette.js');load('aurora-site-ux.js?v=20261224d');load('plating-history-extra.js?v=20261229a');load('aurora-plating-month.js?v=20261229a');load('aurora-site-ops.js?v=20261224c');load('aurora-site-ops-1225g.js?v=20261225g');load('aurora-live-refresh.js?v=20261226b');load('plating-summary-colors.js?v=' + Date.now());load('plating-output-correct.js?v=20261229b');load('plating-output-dec13.js?v=20261229a');})();
