/* ============================================================
惠州气派科技 · 两站标签胶囊化 & 悬停高亮（2026-12-28）
仅新增展示样式：不改变业务数据、计算逻辑、权限与既有布局骨架。
覆盖：根站 / 运营中心 / 运营中心产出&出勤页
============================================================ */
(function () {
'use strict';
if (window.__HZ_CAPSULE_HOVER_1228__) return;
window.__HZ_CAPSULE_HOVER_1228__ = true;

var STYLE_ID = 'hz-capsule-hover-1228';
var GRAD = 'linear-gradient(135deg,#0F7355 0%,#0B7C5B 55%,#6A45B8 140%)';

function injectCss() {
  if (document.getElementById(STYLE_ID)) return;
  var style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
/* ---------- 胶囊标签公共过渡 ---------- */
html[data-theme] :is(
  .panel > h2 > .hz-h-title,
  .trend-head > h3,
  .trend-card > h4,
  .trend-scope,
  .wipbox > .hd > .hz-cap-main,
  .wrap .panel .ctrl b:not(.hz-datebar-label),
  .kpi .lab,
  .vip-ref > span:first-child,
  .vip-card .hd > b,
  .vip-ptag,
  .hz-note-chip,
  .section-hd > h3 > .hz-cap-main,
  .card-hd > h3 > .hz-cap-main,
  .pn-hd > h4,
  .pn-badge,
  .kpi .k-label,
  .kpi .k-month,
  .cell-hd > .hz-cap-main,
  .an-l,
  .ms-l,
  .ms-month,
  .board-tile .t-l,
  .dt-head th > .hz-cap-main,
  .module-head h2,
  .module-letter,
  .page-title > h2 > .hz-cap-main,
  .hs-head h2,
  .m-l,
  .tag,
  .hz-note-chip,
  .tabs .tab,
  .wrap .btn
){
  position:relative;
  z-index:1;
  transform-origin:left center;
  transition:transform .22s cubic-bezier(.34,1.42,.52,1),
             background-color .18s ease, color .18s ease,
             border-color .18s ease, box-shadow .22s ease, filter .18s ease;
  will-change:transform;
}

/* ---------- 柔光胶囊基底（标题 / 标签 / 指标名） ---------- */
html[data-theme] :is(
  .panel > h2 > .hz-h-title,
  .trend-head > h3,
  .trend-card > h4,
  .trend-scope,
  .wipbox > .hd > .hz-cap-main,
  .wrap .panel .ctrl b:not(.hz-datebar-label),
  .kpi .lab,
  .vip-ref > span:first-child,
  .vip-card .hd > b,
  .vip-ptag,
  .section-hd > h3 > .hz-cap-main,
  .card-hd > h3 > .hz-cap-main,
  .pn-hd > h4,
  .pn-badge,
  .kpi .k-label,
  .kpi .k-month,
  .cell-hd > .hz-cap-main,
  .an-l,
  .ms-l,
  .ms-month,
  .board-tile .t-l,
  .dt-head th > .hz-cap-main,
  .module-head h2,
  .module-letter,
  .page-title > h2 > .hz-cap-main,
  .hs-head h2,
  .m-l
){
  display:var(--hz-display,inline-flex) !important;
  align-items:center;
  gap:7px;
  width:var(--hz-w,fit-content) !important;
  max-width:100%;
  padding:var(--hz-pad,3px 12px) !important;
  border-radius:999px !important;
  border:1px solid color-mix(in srgb,#0F7355 22%,var(--line,var(--border,#dfe8e4))) !important;
  background:color-mix(in srgb,#0F7355 6%,var(--panel,#fff)) !important;
  color:var(--text,#15324b) !important;
  line-height:1.35 !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(15,60,45,.035);
  --hz-scale:1.07;
}
html[data-theme] :is(
  .panel > h2 > .hz-h-title,
  .trend-head > h3,
  .trend-card > h4,
  .section-hd > h3 > .hz-cap-main,
  .card-hd > h3 > .hz-cap-main,
  .pn-hd > h4,
  .page-title > h2 > .hz-cap-main,
  .hs-head h2,
  .module-head h2,
  .wipbox > .hd > .hz-cap-main
){ --hz-scale:1.055; }
html[data-theme] :is(
  .trend-scope,
  .wrap .panel .ctrl b:not(.hz-datebar-label),
  .kpi .lab,
  .vip-ref > span:first-child,
  .vip-card .hd > b,
  .vip-ptag,
  .pn-badge,
  .kpi .k-label,
  .kpi .k-month,
  .cell-hd > .hz-cap-main,
  .an-l,
  .ms-l,
  .ms-month,
  .board-tile .t-l,
  .dt-head th > .hz-cap-main,
  .m-l
){ --hz-scale:1.14; }
html[data-theme] :is(.an-l,.ms-l,.board-tile .t-l){
  --hz-display:inline-block;
  --hz-pad:2px 9px;
}
html[data-theme] .module-letter{
  --hz-display:grid;
  --hz-pad:0;
  --hz-w:52px;
  justify-content:center;
  align-items:center;
  place-items:center;
}
html[data-theme] .vip-ptag{ --hz-pad:3px 7px; }
html[data-theme] .dt-head th > .hz-cap-main{ gap:0; --hz-pad:2px 8px; --hz-display:inline-flex; }
html[data-theme] .dt-head th{ padding:8px 8px !important; }
html[data-theme] .dt-head th > .hz-cap-main .cdot{ margin-right:6px !important; }

/* 已有分类配色的胶囊：保留原色，只增强胶囊形态与悬停反馈 */
html[data-theme] .tag{
  display:inline-flex !important;
  align-items:center;
  justify-content:center;
  padding:3px 10px !important;
  border-radius:999px !important;
  line-height:1.25 !important;
  white-space:nowrap;
  --hz-scale:1.15;
}
html[data-theme] .month-badge,
html[data-theme] .live-tag,
html[data-theme] .hs-chip,
html[data-theme] .role-tag,
html[data-theme] .tag-pill,
html[data-theme] .pn-badge{
  border-radius:999px !important;
  transition:transform .22s cubic-bezier(.34,1.42,.52,1),
             background-color .18s ease, color .18s ease,
             border-color .18s ease, box-shadow .22s ease, filter .18s ease;
  transform-origin:center;
  position:relative;
  z-index:1;
  will-change:transform;
}
html[data-theme] .month-badge,
html[data-theme] .live-tag{ --hz-scale:1.12; }
html[data-theme] .hs-chip,
html[data-theme] .role-tag,
html[data-theme] .tag-pill{ --hz-scale:1.14; }

/* 日期条分类胶囊：不改变数据日/间隔天数/出勤日的既有分类配色 */
html[data-theme] #dayDetailPanel .hz-datebar :is(.hz-date-cat > label, .hz-cat-unit){
  transition:transform .22s cubic-bezier(.34,1.42,.52,1), box-shadow .22s ease, filter .18s ease;
  will-change:transform;
  position:relative;
  z-index:1;
}
html[data-theme] #dayDetailPanel .hz-datebar .hz-datebar-label{
  transition:transform .22s cubic-bezier(.34,1.42,.52,1), box-shadow .22s ease, filter .18s ease;
  will-change:transform;
  position:relative;
  z-index:1;
}

/* 操作按钮：统一胶囊，悬停高饱和放大 */
html[data-theme] .wrap .btn{
  border-radius:999px !important;
  transform-origin:center;
  --hz-scale:1.06;
}

/* ---------- 悬停：高饱和放大 + 光晕 ---------- */
@media (hover:hover) {
  html[data-theme] :is(
    .panel > h2 > .hz-h-title,
    .trend-head > h3,
    .trend-card > h4,
    .trend-scope,
    .wipbox > .hd > .hz-cap-main,
    .wrap .panel .ctrl b:not(.hz-datebar-label),
    .kpi .lab,
    .vip-ref > span:first-child,
    .vip-card .hd > b,
    .vip-ptag,
    .hz-note-chip,
    .section-hd > h3 > .hz-cap-main,
    .card-hd > h3 > .hz-cap-main,
    .pn-hd > h4,
    .pn-badge,
    .kpi .k-label,
    .kpi .k-month,
    .cell-hd > .hz-cap-main,
    .an-l,
    .ms-l,
    .ms-month,
    .board-tile .t-l,
    .dt-head th > .hz-cap-main,
    .module-head h2,
    .module-letter,
    .page-title > h2 > .hz-cap-main,
    .hs-head h2,
    .m-l
  ):hover{
    transform:translateY(-1px) scale(var(--hz-scale,1.07)) !important;
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 8px 20px rgba(15,115,85,.34),0 0 0 3px rgba(106,69,184,.14),inset 0 1px 0 rgba(255,255,255,.25) !important;
    filter:saturate(1.12);
    z-index:40 !important;
  }
  html[data-theme] :is(
    .panel > h2 > .hz-h-title,
    .trend-head > h3,
    .trend-card > h4,
    .trend-scope,
    .wipbox > .hd > .hz-cap-main,
    .wrap .panel .ctrl b:not(.hz-datebar-label),
    .kpi .lab,
    .vip-ref > span:first-child,
    .vip-card .hd > b,
    .vip-ptag,
    .hz-note-chip,
    .section-hd > h3 > .hz-cap-main,
    .card-hd > h3 > .hz-cap-main,
    .pn-hd > h4,
    .pn-badge,
    .kpi .k-label,
    .kpi .k-month,
    .cell-hd > .hz-cap-main,
    .an-l,
    .ms-l,
    .ms-month,
    .board-tile .t-l,
    .dt-head th > .hz-cap-main,
    .module-head h2,
    .module-letter,
    .page-title > h2 > .hz-cap-main,
    .hs-head h2,
    .m-l
  ):hover :is(b,em,span,i,small,strong,.bar,.cdot,.cal){
    color:#fff !important;
    background-color:transparent !important;
  }
  html[data-theme] :is(.trend-head > h3, .trend-card > h4, .section-hd > h3 > .hz-cap-main, .card-hd > h3 > .hz-cap-main, .hs-head h2):hover :is(.bar,i,.live){ background:#fff !important; box-shadow:none !important; }
  html[data-theme] .dt-head th > .hz-cap-main:hover .cdot{ background:#fff !important; }

  html[data-theme] .tag:hover{
    transform:translateY(-1px) scale(1.15);
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 6px 16px rgba(15,115,85,.34),0 0 0 3px rgba(15,115,85,.12) !important;
    filter:saturate(1.22);
    z-index:40;
  }
  html[data-theme] .tag.ok:hover{ background:linear-gradient(135deg,#0F7355,#1F9A72) !important; box-shadow:0 6px 16px rgba(15,115,85,.34),0 0 0 3px rgba(31,154,114,.14) !important; }
  html[data-theme] .tag.cpd:hover{ background:linear-gradient(135deg,#A8650C,#D9901E) !important; box-shadow:0 6px 16px rgba(180,106,22,.32),0 0 0 3px rgba(180,106,22,.12) !important; }
  html[data-theme] .tag.hl:hover{ background:linear-gradient(135deg,#B8324D,#DD4562) !important; box-shadow:0 6px 16px rgba(221,69,98,.32),0 0 0 3px rgba(221,69,98,.12) !important; }
  html[data-theme] .tag.off:hover{ background:linear-gradient(135deg,#4B5563,#6B7280) !important; color:#fff !important; box-shadow:0 6px 16px rgba(75,85,99,.28),0 0 0 3px rgba(75,85,99,.10) !important; }

  html[data-theme] .month-badge:hover,
  html[data-theme] .live-tag:hover,
  html[data-theme] .pn-badge:hover{
    transform:translateY(-1px) scale(1.12);
    filter:saturate(1.22) brightness(1.04);
    box-shadow:0 8px 18px rgba(15,115,85,.34),0 0 0 3px rgba(106,69,184,.14) !important;
    z-index:40;
  }
  html[data-theme] .pn-badge:hover{ background:${GRAD} !important; color:#fff !important; border-color:transparent !important; }
  html[data-theme] .live-tag:hover{ background:${GRAD} !important; color:#fff !important; }
  html[data-theme] .hs-chip:hover,
  html[data-theme] .role-tag:hover,
  html[data-theme] .tag-pill:hover{
    transform:translateY(-1px) scale(1.14);
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 6px 16px rgba(15,115,85,.32),0 0 0 3px rgba(106,69,184,.12) !important;
    filter:saturate(1.18);
    z-index:40;
  }
  html[data-theme] .hs-chip.active:hover{ filter:saturate(1.25) brightness(1.06); }

  html[data-theme] .hz-note-chip:hover{
    transform:translateY(-1px) scale(1.14);
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 6px 16px rgba(15,115,85,.3),0 0 0 3px rgba(15,115,85,.12) !important;
    z-index:40;
  }

  html[data-theme] .tabs .tab:hover{
    transform:translateY(-1px) scale(1.07);
    box-shadow:0 5px 14px rgba(15,115,85,.22),0 0 0 3px rgba(15,115,85,.08) !important;
    filter:saturate(1.12);
    z-index:30;
  }

  html[data-theme] .wrap .btn:hover{
    transform:translateY(-1px) scale(1.06) !important;
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 8px 18px rgba(15,115,85,.32),0 0 0 3px rgba(15,115,85,.12) !important;
    filter:saturate(1.15);
    z-index:40;
  }

  html[data-theme] #dayDetailPanel .hz-datebar :is(.hz-date-cat > label, .hz-cat-unit):hover{
    transform:translateY(-1px) scale(1.12) !important;
    filter:saturate(1.38) brightness(1.03);
    box-shadow:0 6px 16px var(--hz-cat-glow,rgba(15,115,85,.22)),0 0 0 3px color-mix(in srgb,var(--hz-cat-line-strong,#0F7355) 16%,transparent) !important;
    z-index:40;
  }
  html[data-theme] #dayDetailPanel .hz-datebar .hz-datebar-label:hover{
    transform:translateY(-1px) scale(1.08);
    color:#0b5f47;
    text-shadow:0 2px 8px rgba(15,115,85,.16);
  }
}

/* 触摸端：点按同样有放大高亮反馈 */
@media (hover:none) {
  html[data-theme] :is(
    .panel > h2 > .hz-h-title,
    .trend-head > h3,
    .trend-card > h4,
    .trend-scope,
    .wipbox > .hd > .hz-cap-main,
    .wrap .panel .ctrl b:not(.hz-datebar-label),
    .kpi .lab,
    .vip-ref > span:first-child,
    .vip-card .hd > b,
    .vip-ptag,
    .hz-note-chip,
    .section-hd > h3 > .hz-cap-main,
    .card-hd > h3 > .hz-cap-main,
    .pn-hd > h4,
    .pn-badge,
    .kpi .k-label,
    .kpi .k-month,
    .cell-hd > .hz-cap-main,
    .an-l,
    .ms-l,
    .ms-month,
    .board-tile .t-l,
    .dt-head th > .hz-cap-main,
    .module-head h2,
    .module-letter,
    .page-title > h2 > .hz-cap-main,
    .hs-head h2,
    .m-l,
    .tag
  ):active{
    transform:scale(calc(var(--hz-scale,1.07) - .03)) !important;
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 6px 15px rgba(15,115,85,.28),0 0 0 3px rgba(106,69,184,.10) !important;
    z-index:40;
  }
  html[data-theme] .month-badge:active,
  html[data-theme] .live-tag:active{ transform:scale(1.08); filter:saturate(1.25) brightness(1.04); }
  html[data-theme] .wrap .btn:active{ transform:scale(1.04) !important; }
}

/* ---------- 窄屏：缩小胶囊留白与放大倍数，避免挤压移动端排版 ---------- */
@media (max-width:820px) {
  html[data-theme] :is(
    .panel > h2 > .hz-h-title,
    .trend-head > h3,
    .trend-card > h4,
    .trend-scope,
    .wipbox > .hd > .hz-cap-main,
    .wrap .panel .ctrl b:not(.hz-datebar-label),
    .kpi .lab,
    .vip-ref > span:first-child,
    .vip-card .hd > b,
    .vip-ptag,
    .hz-note-chip,
    .section-hd > h3 > .hz-cap-main,
    .card-hd > h3 > .hz-cap-main,
    .pn-hd > h4,
    .pn-badge,
    .kpi .k-label,
    .kpi .k-month,
    .cell-hd > .hz-cap-main,
    .an-l,
    .ms-l,
    .ms-month,
    .board-tile .t-l,
    .dt-head th > .hz-cap-main,
    .module-head h2,
    .module-letter,
    .page-title > h2 > .hz-cap-main,
    .hs-head h2,
    .m-l
  ){
    --hz-pad:2px 9px;
    gap:5px;
  }
  html[data-theme] :is(.an-l,.ms-l,.board-tile .t-l){ --hz-pad:2px 7px; }
  html[data-theme] .dt-head th{ padding:6px 5px !important; }
  html[data-theme] .dt-head th > .hz-cap-main{ --hz-pad:2px 6px; }
  html[data-theme] .tag{ padding:2px 8px !important; }
  html[data-theme] .module-letter{ --hz-pad:0; --hz-w:42px; }
  @media (hover:hover) {
    html[data-theme] :is(
      .panel > h2 > .hz-h-title,
      .trend-head > h3,
      .trend-card > h4,
      .trend-scope,
      .wipbox > .hd > .hz-cap-main,
      .wrap .panel .ctrl b:not(.hz-datebar-label),
      .kpi .lab,
      .vip-ref > span:first-child,
      .vip-card .hd > b,
      .vip-ptag,
      .hz-note-chip,
      .section-hd > h3 > .hz-cap-main,
      .card-hd > h3 > .hz-cap-main,
      .pn-hd > h4,
      .pn-badge,
      .kpi .k-label,
      .kpi .k-month,
      .cell-hd > .hz-cap-main,
      .an-l,
      .ms-l,
      .ms-month,
      .board-tile .t-l,
      .dt-head th > .hz-cap-main,
      .module-head h2,
      .module-letter,
      .page-title > h2 > .hz-cap-main,
      .hs-head h2,
      .m-l
    ):hover{
      transform:translateY(0) scale(calc(var(--hz-scale,1.07) - .03)) !important;
    }
    html[data-theme] .tag:hover{ transform:scale(1.1); }
    html[data-theme] .hz-note-chip:hover{ transform:scale(1.1); }
    html[data-theme] .wrap .btn:hover{ transform:scale(1.04) !important; }
    html[data-theme] #dayDetailPanel .hz-datebar :is(.hz-date-cat > label, .hz-cat-unit):hover{ transform:scale(1.07) !important; }
  }
}

/* ---------- 年度分组小标题 & 看板月份徽标（seed 补丁节点） ---------- */
html[data-theme] .an-group-hd > b{
  display:inline-flex !important;
  align-items:center;
  width:fit-content;
  max-width:100%;
  padding:3px 12px !important;
  border-radius:999px !important;
  border:1px solid color-mix(in srgb,#0F7355 22%,var(--line,var(--border,#dfe8e4))) !important;
  background:color-mix(in srgb,#0F7355 6%,var(--panel,#fff)) !important;
  color:var(--text,#15324b) !important;
  line-height:1.35 !important;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.6),0 1px 2px rgba(15,60,45,.035);
  position:relative;
  z-index:1;
  transform-origin:left center;
  transition:transform .22s cubic-bezier(.34,1.42,.52,1),background-color .18s ease,color .18s ease,border-color .18s ease,box-shadow .22s ease,filter .18s ease;
  will-change:transform;
}
html[data-theme] .board-tile .t-m{
  border-radius:999px !important;
  transition:transform .22s cubic-bezier(.34,1.42,.52,1),background-color .18s ease,color .18s ease,border-color .18s ease,box-shadow .22s ease,filter .18s ease;
  transform-origin:center;
  position:relative;
  z-index:1;
  will-change:transform;
}
@media (hover:hover){
  html[data-theme] .an-group-hd > b:hover{
    transform:translateY(-1px) scale(1.055) !important;
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 8px 20px rgba(15,115,85,.34),0 0 0 3px rgba(106,69,184,.14),inset 0 1px 0 rgba(255,255,255,.25) !important;
    filter:saturate(1.12);
    z-index:40;
  }
  html[data-theme] .board-tile .t-m:hover{
    transform:translateY(-1px) scale(1.14) !important;
    background:${GRAD} !important;
    color:#fff !important;
    border-color:transparent !important;
    box-shadow:0 6px 16px rgba(15,115,85,.34),0 0 0 3px rgba(106,69,184,.14) !important;
    filter:saturate(1.18);
    z-index:40;
  }
}
@media (hover:none){
  html[data-theme] .an-group-hd > b:active{ transform:scale(1.03) !important; background:${GRAD} !important; color:#fff !important; border-color:transparent !important; }
  html[data-theme] .board-tile .t-m:active{ transform:scale(1.08) !important; background:${GRAD} !important; color:#fff !important; border-color:transparent !important; }
}
@media (max-width:820px){
  html[data-theme] .an-group-hd > b{ padding:2px 9px !important; }
  @media (hover:hover){
    html[data-theme] .an-group-hd > b:hover{ transform:translateY(0) scale(1.025) !important; }
  }
}

@media (prefers-reduced-motion:reduce) {
  html[data-theme] :is(.panel > h2 > .hz-h-title,.trend-head > h3,.trend-card > h4,.trend-scope,.hz-cap-main,.tag,.hz-note-chip,.month-badge,.live-tag,.pn-badge,.hs-chip,.role-tag,.tag-pill,.wrap .btn,.module-letter,.tabs .tab){
    transition:none !important;
  }
  html[data-theme] :is(.panel > h2 > .hz-h-title,.trend-head > h3,.trend-card > h4,.trend-scope,.hz-cap-main,.tag,.hz-note-chip,.month-badge,.live-tag,.pn-badge,.hs-chip,.role-tag,.tag-pill,.wrap .btn,.module-letter,.tabs .tab){ transform:none !important; }
}
`;
  (document.body || document.head || document.documentElement).appendChild(style);
}

/* 把标题的主文本（以及前置色条）包进一个胶囊 wrapper，保留英文副标题在胶囊之外 */
function wrapNodes(el, stopSelector, cls) {
  if (!el || el.querySelector(':scope > .' + cls)) return;
  var nodes = [];
  var stop = null;
  for (var n = el.firstChild; n; n = n.nextSibling) {
    if (stopSelector && n.nodeType === 1 && n.matches && n.matches(stopSelector)) {
      stop = n;
      break;
    }
    nodes.push(n);
  }
  if (!nodes.length) return;
  var hasContent = nodes.some(function (x) {
    return (x.nodeType === 1) || (x.nodeType === 3 && x.nodeValue && x.nodeValue.trim());
  });
  if (!hasContent) return;
  var span = document.createElement('span');
  span.className = cls;
  for (var i = 0; i < nodes.length; i++) span.appendChild(nodes[i]);
  el.insertBefore(span, stop);
}

function applyWraps() {
  var list;
  list = document.querySelectorAll('.section-hd > h3');
  for (var i = 0; i < list.length; i++) wrapNodes(list[i], '.sec-en, .sub', 'hz-cap-main');
  list = document.querySelectorAll('.card-hd > h3');
  for (var j = 0; j < list.length; j++) wrapNodes(list[j], '.sub', 'hz-cap-main');
  list = document.querySelectorAll('.cell-hd');
  for (var k = 0; k < list.length; k++) wrapNodes(list[k], 'span', 'hz-cap-main');
  list = document.querySelectorAll('.wipbox > .hd');
  for (var m = 0; m < list.length; m++) wrapNodes(list[m], 'em', 'hz-cap-main');
  list = document.querySelectorAll('.dt-head th');
  for (var q = 0; q < list.length; q++) wrapNodes(list[q], null, 'hz-cap-main');
}

var queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(function () {
    queued = false;
    applyWraps();
  });
}

function init() {
  injectCss();
  applyWraps();
  if (window.MutationObserver && document.body) {
    var mo = new MutationObserver(function () { schedule(); });
    mo.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', schedule);
  window.addEventListener('load', schedule, { once: true });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
})();
