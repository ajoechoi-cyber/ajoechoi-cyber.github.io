/* 站点交互与权限补丁：
   1) “录入 WIP”默认折叠，点击标题展开完整操作栏位；
   2) “更新产出数据”上传明细与粘贴表格两栏等高、协调排版；
   3) “数据资料”的上传/应用/恢复仅管理员(admin)与运营专员(editor)可用。 */
(function () {
  'use strict';
  if (window.__HZ_SITE_OPS__) return;
  window.__HZ_SITE_OPS__ = true;

  var API_BASE = 'https://mcn8ayyxljm5.doubaoapps.com/app/app_17mfyy9zq64/extapi';
  var TOKEN_KEY = 'hzcpc_cloud_token_v1';
  var role = '';
  var roleKnown = false;

  function $(id) { return document.getElementById(id); }
  function getToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function roleName(r) {
    if (r === 'admin') return '管理员';
    if (r === 'editor') return '运营专员';
    if (r === 'viewer') return '只读访客';
    return '访客只读';
  }
  function allowed() { return role === 'admin' || role === 'editor'; }

  function injectStyle() {
    if ($('hz-site-ops-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-site-ops-style';
    st.textContent = ''
      /* 录入 WIP 折叠 */
      + '#wipEntryPanel.hz-wip-collapsed > :not(h2){display:none!important}'
      + '#wipEntryPanel.hz-wip-collapsed{padding-bottom:15px}'
      + '#wipEntryPanel>h2{cursor:pointer;user-select:none;align-items:center}'
      + '#wipEntryPanel>h2 .hz-note-btn{order:2;margin-left:auto!important}'
      + '#wipEntryPanel.hz-wip-collapsed>h2 .hz-note-btn{display:none!important}'
      + '#wipEntryPanel h2 .hz-wip-toggle{order:1;margin-left:8px;flex:0 0 auto;border:1px solid var(--line);background:var(--panel);color:var(--accent);'
      + 'border-radius:999px;padding:2px 11px;font-size:11.5px;line-height:1.7;cursor:pointer;font-family:inherit;font-weight:600;transition:all .15s}'
      + '#wipEntryPanel h2 .hz-wip-toggle:hover{background:var(--accent);color:#fff;border-color:var(--accent)}'
      /* 上传明细两栏协调 */
      + '#dataMgmtPanel .impx{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:14px!important;align-items:stretch!important}'
      + '#dataMgmtPanel .impx>.impcol{display:flex;flex-direction:column;min-width:0}'
      + '#dataMgmtPanel .impx>.impcol:first-child>.impdrop{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:188px;padding:18px 20px;margin:0}'
      + '#dataMgmtPanel .impx>.impcol:first-child>.imphint{margin-top:8px}'
      + '#dataMgmtPanel .impx>.impcol:last-child{padding:14px 16px;border:1.5px solid var(--line);border-radius:10px;background:var(--panel);justify-content:flex-start}'
      + '#dataMgmtPanel .impx>.impcol:last-child #impPaste{flex:1 1 auto;height:auto!important;min-height:118px}'
      + '#dataMgmtPanel .impx .impdrop b{font-size:14px;margin-bottom:6px}'
      + '#dataMgmtPanel .impx .impdrop p{margin-bottom:12px}'
      + '@media(max-width:900px){#dataMgmtPanel .impx{grid-template-columns:1fr!important}}'
      /* 数据资料权限 */
      + '#dataPanel .hz-upload-lock{margin:2px 0 4px;padding:10px 12px;border:1px dashed var(--line);border-radius:8px;background:var(--panel-2,#f9fdfb);'
      + 'color:var(--muted);font-size:12px;line-height:1.65}'
      + '#dataPanel .hz-upload-lock b{color:var(--accent)}'
      + '#dataPanel.hz-no-upload .hz-upload-set{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 1) 录入 WIP 默认折叠 ---------- */
  function setupWipCollapse() {
    var panel = $('wipEntryPanel');
    if (!panel || panel.dataset.hzWipBound === '1') return;
    var h2 = panel.querySelector('h2');
    if (!h2) return;
    panel.dataset.hzWipBound = '1';
    panel.classList.add('hz-wip-collapsed');

    var btn = h2.querySelector('.hz-wip-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hz-wip-toggle';
      btn.textContent = '展开 ▾';
      btn.setAttribute('aria-expanded', 'false');
      btn.title = '点击展开 / 收起录入 WIP 操作栏位';
      h2.appendChild(btn);
    }
    function setOpen(open) {
      panel.classList.toggle('hz-wip-collapsed', !open);
      btn.textContent = open ? '收起 ▴' : '展开 ▾';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    h2.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.hz-note-btn')) return;
      if (e.target.closest && e.target.closest('.hz-wip-toggle')) return;
      setOpen(panel.classList.contains('hz-wip-collapsed'));
    });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(panel.classList.contains('hz-wip-collapsed'));
    });
  }

  /* ---------- 2) 数据资料上传权限 ---------- */
  function uploadControls() {
    return ['upPkg', 'upUph', 'effDate', 'btnApply', 'btnReset'].map($).filter(Boolean);
  }
  function applyPermission() {
    var panel = $('dataPanel');
    if (!panel) return;
    var ctrl = panel.querySelector('.ctrl');
    if (ctrl) ctrl.classList.add('hz-upload-set');
    var lock = panel.querySelector('.hz-upload-lock');
    if (!lock) {
      lock = document.createElement('div');
      lock.className = 'hz-upload-lock';
      if (ctrl && ctrl.parentNode) ctrl.parentNode.insertBefore(lock, ctrl);
      else panel.appendChild(lock);
    }
    var ok = allowed();
    panel.classList.toggle('hz-no-upload', !ok);
    if (ok) {
      lock.style.display = 'none';
      lock.innerHTML = '';
    } else {
      lock.style.display = '';
      var who = roleKnown ? roleName(role) : '访客只读';
      lock.innerHTML = '🔒 上传设置仅限 <b>管理员</b> / <b>运营专员</b> 使用（当前身份：' + who + '）';
    }
    uploadControls().forEach(function (el) {
      if (el.tagName === 'INPUT' || el.tagName === 'BUTTON') el.disabled = !ok;
      else el.setAttribute('aria-disabled', ok ? 'false' : 'true');
    });
  }
  function guardEvents() {
    uploadControls().forEach(function (el) {
      if (el.dataset.hzPermGuard === '1') return;
      el.dataset.hzPermGuard = '1';
      function guard(e) {
        if (allowed()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (typeof toast === 'function') toast('仅管理员 / 运营专员可上传或应用数据资料');
      }
      el.addEventListener('click', guard, true);
      el.addEventListener('change', guard, true);
    });
  }
  function refreshRole() {
    var token = getToken();
    if (!token) {
      role = '';
      roleKnown = true;
      applyPermission();
      return;
    }
    try {
      fetch(API_BASE + '/auth/me', {
        method: 'GET', cache: 'no-store',
        headers: { 'X-App-Auth-Token': 'Bearer ' + token }
      }).then(function (r) {
        if (r.status === 401) { role = ''; roleKnown = true; applyPermission(); return null; }
        return r.ok ? r.json() : null;
      }).then(function (me) {
        if (me && me.user && me.user.role) role = me.user.role;
        else role = '';
        roleKnown = true;
        applyPermission();
      }).catch(function () {
        role = '';
        roleKnown = true;
        applyPermission();
      });
    } catch (e) {
      role = '';
      roleKnown = true;
      applyPermission();
    }
  }
  function setupPermission() {
    var panel = $('dataPanel');
    if (!panel) return;
    if (panel.dataset.hzPermBound === '1') {
      applyPermission();
      return;
    }
    var ctrl = panel.querySelector('.ctrl');
    if (ctrl) ctrl.classList.add('hz-upload-set');
    /* 默认先按无权限隐藏，核验成功后仅 admin/editor 显示 */
    panel.dataset.hzPermBound = '1';
    panel.classList.add('hz-no-upload');
    guardEvents();
    window.addEventListener('storage', function (e) {
      if (!e || e.key === TOKEN_KEY) refreshRole();
    });
    applyPermission();
    refreshRole();
  }

  function init() {
    injectStyle();
    setupWipCollapse();
    setupPermission();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 140); });
  } else {
    setTimeout(init, 140);
  }
  window.addEventListener('load', function () { setTimeout(init, 220); });
  setTimeout(init, 500);
})();