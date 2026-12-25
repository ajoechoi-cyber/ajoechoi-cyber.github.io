/* 产出&出勤页 · 2026-12-25 交互补充
   1) “更新产出数据”操作区（刷新按钮、上传 / 粘贴、导入消息）默认收起，保留上方 KPI 概览；
      标题旁提供与“录入 WIP”一致的「展开 ▾ / 收起 ▴」切换；
   2) “数据资料”三处上传说明与底部数据状态文字默认隐藏，改为「ⓘ 说明 / ⓘ 数据状态」
      悬停、聚焦或点击显示（复用 aurora-site-ux.js 的提示框与 .hz-note-chip 机制）。 */
(function () {
  'use strict';
  if (window.__HZ_OPS_1225G__) return;
  window.__HZ_OPS_1225G__ = true;

  function $(id) { return document.getElementById(id); }

  function injectStyle() {
    if ($('hz-ops-1225g-style')) return;
    var st = document.createElement('style');
    st.id = 'hz-ops-1225g-style';
    st.textContent = ''
      /* 更新产出数据：仅折叠 KPI 卡以下的操作区 */
      + '#dataMgmtPanel.hz-dm-collapsed > :not(h2):not(#dmStats){display:none!important}'
      + '#dataMgmtPanel.hz-dm-collapsed{padding-bottom:15px}'
      + '#dataMgmtPanel.hz-dm-collapsed #dmStats{margin-bottom:0!important}'
      + '#dataMgmtPanel>h2{cursor:pointer;user-select:none;align-items:center}'
      + '#dataMgmtPanel>h2 .hz-note-btn{order:2;margin-left:auto!important}'
      + '#dataMgmtPanel.hz-dm-collapsed>h2 .hz-note-btn{display:none!important}'
      + '#dataMgmtPanel h2 .hz-dm-toggle{order:1;margin-left:8px;flex:0 0 auto;border:1px solid var(--line);'
      + 'background:var(--panel);color:var(--accent);border-radius:999px;padding:2px 11px;font-size:11.5px;'
      + 'line-height:1.7;cursor:pointer;font-family:inherit;font-weight:600;transition:all .15s}'
      + '#dataMgmtPanel h2 .hz-dm-toggle:hover{background:var(--accent);color:#fff;border-color:var(--accent)}'
      /* 数据资料：行内说明按钮 + 底部数据状态按钮 */
      + '#dataPanel .hz-inline-note-btn{margin-left:4px!important;height:18px!important;padding:0 6px!important;'
      + 'font-size:10px!important;vertical-align:middle}'
      + '#dataPanel .hz-datastatus-chip{margin-top:10px;display:inline-flex!important}'
      + '.hz-br-note{display:none!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 1) 更新产出数据默认收起 ---------- */
  function setupDmCollapse() {
    var panel = $('dataMgmtPanel');
    if (!panel || panel.dataset.hzDmBound === '1') return;
    var h2 = panel.querySelector(':scope > h2');
    if (!h2) return;
    panel.dataset.hzDmBound = '1';
    panel.classList.add('hz-dm-collapsed');

    var btn = h2.querySelector('.hz-dm-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hz-dm-toggle';
      btn.textContent = '展开 ▾';
      btn.setAttribute('aria-expanded', 'false');
      btn.title = '点击展开 / 收起更新产出数据操作区';
      h2.appendChild(btn);
    }
    function setOpen(open) {
      panel.classList.toggle('hz-dm-collapsed', !open);
      btn.textContent = open ? '收起 ▴' : '展开 ▾';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    h2.addEventListener('click', function (e) {
      if (e.target.closest && (e.target.closest('.hz-note-btn') || e.target.closest('.hz-dm-toggle'))) return;
      setOpen(panel.classList.contains('hz-dm-collapsed'));
    });
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(panel.classList.contains('hz-dm-collapsed'));
    });
  }

  /* ---------- 2) 数据资料说明 / 状态文字改为悬停显示 ---------- */
  var HELPER_SPECS = [
    { text: '仅核对文件名与内容可读取', chip: 'ⓘ 说明' },
    { text: '仅核对文件名与工作表名', chip: 'ⓘ 说明' },
    { text: '此日期及之后的数据日按新数据计算', chip: 'ⓘ 说明' }
  ];

  function makeInlineChip(textEl, label) {
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hz-note-chip hz-inline-note-btn';
    chip.textContent = 'ⓘ 说明';
    chip.setAttribute('aria-label', '查看说明：' + label);
    chip._hzTextEl = textEl;   // aurora-site-ux.js 的提示框会读取该属性
    return chip;
  }

  function setupDataNotes() {
    var panel = $('dataPanel');
    if (!panel) return;

    var spans = panel.querySelectorAll('.ctrl span');
    HELPER_SPECS.forEach(function (spec) {
      for (var i = 0; i < spans.length; i++) {
        var sp = spans[i];
        if (sp.dataset.hzNoteBound === '1') continue;
        if ((sp.textContent || '').indexOf(spec.text) < 0) continue;
        sp.dataset.hzNoteBound = '1';
        sp.classList.add('hz-note');
        var label = sp.parentNode;
        var br = sp.previousElementSibling;
        if (br && br.tagName === 'BR') br.classList.add('hz-br-note');
        if (label && !label.querySelector('.hz-inline-note-btn')) {
          var b = label.querySelector('b');
          var chip = makeInlineChip(sp, spec.text);
          if (b && b.parentNode === label) b.insertAdjacentElement('afterend', chip);
          else label.insertBefore(chip, sp);
        }
        break;
      }
    });

    var status = $('custStatus');
    if (status && status.dataset.hzStatusBound !== '1') {
      status.dataset.hzStatusBound = '1';
      status.classList.add('hz-note');
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'hz-note-chip hz-datastatus-chip';
      chip.textContent = 'ⓘ 数据状态';
      chip.setAttribute('aria-label', '查看当前数据状态');
      chip._hzTextEl = status;
      if (status.parentNode) status.parentNode.insertBefore(chip, status);
    }
  }

  function init() {
    injectStyle();
    setupDmCollapse();
    setupDataNotes();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 120); });
  } else {
    setTimeout(init, 120);
  }
  window.addEventListener('load', function () { setTimeout(init, 220); });
  setTimeout(init, 600);
})();