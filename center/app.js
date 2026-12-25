/* ============================================================
   HZCPC Operation Center  —  应用主逻辑
   数据存储：服务端共享数据库（/extapi），版面与交互保持 12/22 17:00 版
   ============================================================ */
'use strict';

/* ---------- 常量 ---------- */
/* 角色定义：admin 拥有全部权限（含账号管理）；editor 可上传/录入/更新；viewer 仅查看/导出 */
var ROLES = {
  admin:  { label:'管理员',       desc:'拥有所有权限（含账号管理）',   upload:true,  edit:true,  export:true,  manage:true  },
  editor: { label:'运营专员',     desc:'可上传、录入、更新',           upload:true,  edit:true,  export:true,  manage:false },
  viewer: { label:'只读访客',     desc:'仅查看、导出',                 upload:false, edit:false, export:true,  manage:false }
};
/* 云端共享后端（隐藏网络地址）：数据、账号、登录校验统一走服务端 */
var CLOUD_API = 'https://mcn8ayyxljm5.doubaoapps.com/app/app_17mfyy9zq64/extapi';
var CLOUD = { version: 0, users: [], saving: false };
var TOKEN_KEY = 'hzcpc_cloud_token_v1';
function getToken(){ try{ return localStorage.getItem(TOKEN_KEY) || ''; }catch(e){ return ''; } }
function setToken(t){ try{ if(t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }catch(e){} }
function api(path, options){
  options = options || {};
  var headers = options.headers || {};
  var token = getToken();
  var fetchOpts = { method: options.method || 'GET', credentials: 'omit', headers: headers };
  if(token) fetchOpts.headers['X-App-Auth-Token'] = 'Bearer ' + token;
  if(options.body !== undefined){
    fetchOpts.headers['Content-Type'] = 'application/json';
    fetchOpts.body = JSON.stringify(options.body);
  }
  return fetch(CLOUD_API + path, fetchOpts).then(function(res){
    var ct = res.headers.get('content-type') || '';
    var parse = ct.indexOf('application/json') >= 0 ? res.json() : res.text();
    return parse.then(function(payload){
      if(res.ok) return payload;
      var code = '', msg = '';
      if(payload && payload.error){
        if(typeof payload.error === 'string') msg = payload.error;
        else { code = payload.error.code || ''; msg = payload.error.message || ''; }
      }
      if(payload && payload.code && !code) code = payload.code;
      if(!msg) msg = '请求失败（HTTP ' + res.status + '）';
      if(res.status === 401 && !options.silent401){
        state.user = null; setToken('');
        var appEl = $('app'), loginEl = $('loginView');
        if(appEl) appEl.style.display = 'none';
        if(loginEl) loginEl.style.display = 'flex';
        var le = $('loginErr'); if(le) le.textContent = '登录已失效，请重新登录';
      }
      var err = new Error(msg); err.status = res.status; err.code = code; throw err;
    });
  });
}
function cacheDataForSchedule(){
  try{ if(state.data) localStorage.setItem(LS.data, JSON.stringify(state.data)); }catch(e){}
}
async function loadDataFromServer(){
  var r = await api('/data', { silent401: true });
  state.data = r.data || defaultData();
  state.data.updatedAt = state.data.updatedAt || {};
  CLOUD.version = r.version || 0;
  cacheDataForSchedule();
}
async function reloadDataFromServer(){
  await loadDataFromServer();
  Object.keys(state.charts).forEach(function(k){ try{state.charts[k].destroy();}catch(e){} });
  state.charts = {};
  state.pending = {};
  render();
}

var MODULES = {
  A:{ letter:'A', name:'销售单价',   desc:'型号 → 含税单价主数据表（非每日更新）', icon:'¥' },
  B:{ letter:'B', name:'日产出',     name2:'每日产出', desc:'上传后自动匹配 A 表单价，汇总销售收入', icon:'▤' },
  C:{ letter:'C', name:'员工出勤',   desc:'出勤工时 × 单位小时成本 = 人力成本', icon:'♧' },
  D:{ letter:'D', name:'月能耗',     desc:'自来水 / 再生水 / 电 / 蒸汽 月度费用', icon:'⚡' },
  E:{ letter:'E', name:'月物料用量', desc:'月度物料成本金额（单价 × 用量汇总）', icon:'⬡' },
  F:{ letter:'F', name:'月租金',     desc:'每月固定租金金额', icon:'▣' },
  G:{ letter:'G', name:'月管理费用', desc:'辅助人力成本 + 管理费用', icon:'▥' }
};

var LS = {
  data:'hzcpc_data_v1', user:'hzcpc_user_v1', theme:'hzcpc_theme_v2', accounts:'hzcpc_accounts_v1',
  sbWidth:'hzcpc_sb_width_v1', sbCollapsed:'hzcpc_sb_collapsed_v1', sbOrder:'hzcpc_sb_order_v1', sbAG:'hzcpc_sb_ag_v1'
};

// 模块字母 → 数据字段名
var DATA_KEY = { A:'prices', B:'output', C:'attendance', D:'energy', E:'material', F:'rent', G:'admin' };
function dk(key){ return DATA_KEY[key]; }

/* ---------- 全局状态 ---------- */
var state = {
  data: null,
  user: null,
  page: 'dashboard',   // 默认首页：运营总览大屏
  charts: {},
  pending: {},   // 各模块待更新的临时数据
  activeMonth: null,  // 大屏交互：当前选中月份
  boardMetric: null   // 彩色看板点击后展开的年度大图表指标（null=日度趋势）
};

/* ---------- 工具函数 ---------- */
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function fmt(n,dec){ if(n==null||isNaN(n))return '-'; dec=dec==null?2:dec; return Number(n).toLocaleString('zh-CN',{minimumFractionDigits:dec,maximumFractionDigits:dec}); }
function fmtInt(n){ if(n==null||isNaN(n))return '-'; return Math.round(n).toLocaleString('zh-CN'); }
function pad2(n){ n=String(n); return n.length<2?'0'+n:n; }
/** 统一日期：支持 2026-9-1 / 2026/9/1 / 2026.9.1 / 2026年9月1日 / 20260901 / Excel 序列号 → YYYY-MM-DD */
function normDayValue(v){
  if(v==null||v==='') return '';
  if(v instanceof Date && !isNaN(v.getTime())) return v.getFullYear()+'-'+pad2(v.getMonth()+1)+'-'+pad2(v.getDate());
  var raw=String(v).trim();
  if(typeof v==='number'||/^\d+(\.\d+)?$/.test(raw)){
    var num=Number(raw);
    if(num>=30000&&num<=60000){
      var d=new Date(Date.UTC(1899,11,30)+Math.floor(num)*86400000);
      return d.toISOString().slice(0,10);
    }
  }
  var m=raw.match(/^(\d{4})[\-\/\.年](\d{1,2})[\-\/\.月](\d{1,2})/);
  if(m) return m[1]+'-'+pad2(m[2])+'-'+pad2(m[3]);
  m=raw.match(/^(\d{4})(\d{2})(\d{2})$/);
  if(m) return m[1]+'-'+m[2]+'-'+m[3];
  return raw.replace(/\//g,'-');
}
/** 统一月份：2026-9 / 2026/9 / 2026年9月 / 2026-09-01 / Excel 序列号 → YYYY-MM */
function normMonthValue(v){
  if(v==null||v==='') return '';
  var raw=String(v).trim();
  if(typeof v==='number'||/^\d+(\.\d+)?$/.test(raw)){
    var num=Number(raw);
    if(num>=30000&&num<=60000) return new Date(Date.UTC(1899,11,30)+Math.floor(num)*86400000).toISOString().slice(0,7);
  }
  var m=raw.match(/^(\d{4})[\-\/\.年](\d{1,2})/);
  if(m) return m[1]+'-'+pad2(m[2]);
  m=raw.match(/^(\d{4})(\d{2})$/);
  if(m) return m[1]+'-'+m[2];
  var d=normDayValue(v);
  return /^\d{4}-\d{2}-\d{2}$/.test(d)?d.slice(0,7):'';
}
function monthOf(dateStr){ return normMonthValue(dateStr); }
/** 宽松数值解析：兼容千分位、货币符号、空格；空值返回 NaN */
function numValue(v){
  if(v==null) return NaN;
  if(typeof v==='number') return isFinite(v)?v:NaN;
  var s=String(v).trim().replace(/[,，\s¥￥]/g,'');
  if(s==='') return NaN;
  var n=Number(s);
  return isFinite(n)?n:NaN;
}
function hourRateValue(v){
  var r=numValue(v);
  return finiteRate(r)?r:31;
}
function finiteRate(r){ return isFinite(r)&&r>0; }
function toast(msg,type){
  var d=document.createElement('div'); d.className='toast '+(type||'');
  d.textContent=msg; $('toast').appendChild(d);
  setTimeout(function(){ d.style.opacity='0'; d.style.transform='translateX(30px)'; d.style.transition='.3s'; setTimeout(function(){d.remove();},300); },3200);
}
/* 权限判定：基于角色的能力位 */
function perm(cap){
  if(!state.user) return cap==='export'; // 未登录访客仅可导出、查看
  var r=ROLES[state.user.role];
  return !!(r && r[cap]);
}
function canEdit(){ return perm('edit'); }        // 上传/录入/更新
function canManage(){ return perm('manage'); }    // 账号管理（仅 admin）
function canExport(){ return perm('export'); }    // 导出（所有登录角色）
function roleLabel(role){ return (ROLES[role]||{}).label || '访客'; }
function roleDesc(role){ return (ROLES[role]||{}).desc || '仅查看'; }

/* ---------- 数据层 ---------- */
function defaultData(){
  return {
    prices: (window.SEED_DATA.prices||[]).slice(),
    output: (window.SEED_OUTPUT||[]).slice(),
    attendance:(window.SEED_DATA.attendance||[]).slice(),
    energy:(window.SEED_DATA.energy||[]).slice(),
    material:(window.SEED_DATA.material||[]).slice(),
    rent:(window.SEED_DATA.rent||[]).slice(),
    admin:(window.SEED_DATA.admin||[]).slice(),
    updatedAt:{}
  };
}
function normalizeData(d){
  if(!d) return d;
  d.updatedAt=d.updatedAt||{};
  // 兼容旧版本可能使用的 A-G 字段名，避免已录入的出勤等数据读不到
  var compat={prices:'A',output:'B',attendance:'C',energy:'D',material:'E',rent:'F',admin:'G'};
  Object.keys(compat).forEach(function(k){
    if((!Array.isArray(d[k])||!d[k].length)&&Array.isArray(d[compat[k]])) d[k]=d[compat[k]];
  });
  ['prices','output','attendance','energy','material','rent','admin'].forEach(function(k){ if(!Array.isArray(d[k])) d[k]=[]; });
  d.prices=d.prices.map(function(r){
    if(!r||r.length<2) return null;
    var model=String(r[0]==null?'':r[0]).trim(), price=numValue(r[1]);
    return model&&isFinite(price)?[model,price]:null;
  }).filter(Boolean);
  d.output=d.output.map(function(r){
    if(!r||r.length<3) return null;
    var day=normDayValue(r[0]), model=String(r[1]==null?'':r[1]).trim(), qty=numValue(r[2]);
    return day&&model&&isFinite(qty)?[day,model,qty]:null;
  }).filter(Boolean);
  d.attendance=d.attendance.map(function(r){
    if(!r||r.length<2) return null;
    var day=normDayValue(r[0]), hours=numValue(r[1]), rate=hourRateValue(r[2]);
    return day&&isFinite(hours)?[day,hours,rate]:null;
  }).filter(Boolean);
  d.energy=d.energy.map(function(r){
    if(!r||r.length<3) return null;
    var mon=normMonthValue(r[0]), cat=String(r[1]==null?'':r[1]).trim(), fee=numValue(r[2]);
    return mon&&cat&&isFinite(fee)?[mon,cat,fee]:null;
  }).filter(Boolean);
  ['material','rent','admin'].forEach(function(k){
    d[k]=d[k].map(function(r){
      if(!r||r.length<2) return null;
      var mon=normMonthValue(r[0]), val=numValue(r[1]);
      return mon&&isFinite(val)?[mon,val]:null;
    }).filter(Boolean);
  });
  return d;
}
function mergeSeedWithLocal(local){
  /* 以页面内置种子为基线，把本机已保存数据按“相同键覆盖、缺失键补齐”叠加：
     既保留管理员上传/修改过的数据，也避免旧浏览器缓存缺月、缺日出勤/产出时把主数据遮住。 */
  var seed=normalizeData(defaultData());
  if(!local) return seed;
  var map=[['A','prices'],['B','output'],['C','attendance'],['D','energy'],['E','material'],['F','rent'],['G','admin']];
  map.forEach(function(p){
    var key=p[0], lk=p[1], lr=local[lk]||[];
    if(!lr.length) return;
    var merged=mergeModuleRows(key, seed[lk]||[], lr);
    seed[lk]=merged.rows;
  });
  seed.updatedAt=Object.assign({}, seed.updatedAt||{}, local.updatedAt||{});
  return seed;
}
function loadData(){
  try{
    var raw=localStorage.getItem(LS.data);
    if(raw){
      var d=JSON.parse(raw);
      var hasAny=['prices','A','output','B','attendance','C','energy','D','material','E','rent','F','admin','G'].some(function(k){ return d&&Array.isArray(d[k]); });
      if(hasAny) return mergeSeedWithLocal(normalizeData(d));
    }
  }catch(e){}
  return normalizeData(defaultData());
}
async function saveData(){
  if(!canEdit()) throw new Error('当前账号只读，无权保存数据');
  var r = await api('/data', { method:'PUT', body:{ data: state.data, baseVersion: CLOUD.version } });
  CLOUD.version = r.version || CLOUD.version;
  cacheDataForSchedule();
  return r;
}
async function resetData(){
  if(!canManage()){ toast('仅管理员可恢复初始数据','error'); return; }
  if(!confirm('确定恢复为初始共享数据？这将覆盖所有人当前已录入的数据，操作不可撤销。')) return;
  try{
    await api('/data/reset', { method:'POST', body:{} });
    await reloadDataFromServer();
    toast('已恢复为初始共享数据','info');
  }catch(e){ toast('恢复失败：'+((e && e.message) || '网络异常'),'error'); }
}
function handleSaveConflict(err){
  if(err && (err.code === 'VERSION_CONFLICT' || err.code === 'CONFLICT' || err.status === 409)){
    toast('数据已被其他人更新，正在刷新为最新共享数据…', 'error');
    setTimeout(function(){ reloadDataFromServer().catch(function(){}); }, 1200);
  }else{
    toast('保存失败：' + ((err && err.message) || '网络异常'), 'error');
  }
}

/* ---------- 登录 / 主题 ---------- */
async function doLogin(){
  var u=$('loginUser').value.trim(), p=$('loginPass').value;
  if(!u || !p){ $('loginErr').textContent='请输入账号和密码'; return; }
  $('loginErr').textContent='';
  try{
    var r = await api('/auth/login', { method:'POST', body:{ username:u, password:p }, silent401:true });
    setToken(r.token || '');
    state.user = Object.assign({}, r.user || {});
    state.user.name = state.user.name || state.user.displayName || state.user.username;
    await loadDataFromServer();
    $('loginPass').value='';
    enterApp();
    toast('欢迎回来，'+state.user.name);
  }catch(e){ $('loginErr').textContent=(e && e.message) || '登录失败，请重试'; }
}
async function continueAsGuest(){
  $('loginErr').textContent='';
  try{
    await loadDataFromServer();
    state.user=null;
    try{ localStorage.removeItem(LS.user); }catch(e){}
    enterApp();
  }catch(e){ $('loginErr').textContent=(e && e.message) || '访客数据加载失败，请稍后重试'; }
}
async function doLogout(){
  try{ await api('/auth/logout', { method:'POST', body:{}, silent401:true }); }catch(e){}
  setToken('');
  state.user=null; state.data=null; state.pending={}; CLOUD.version=0; CLOUD.users=[];
  try{ localStorage.removeItem(LS.data); }catch(e){}
  $('app').style.display='none'; $('loginView').style.display='flex'; $('loginErr').textContent='';
}
function applyUserUI(){
  var guest=!state.user;
  $('userName').textContent=guest?'访客':state.user.name;
  $('userRole').textContent=guest?'只读模式':roleDesc(state.user.role);
  $('userAvatar').textContent=guest?'游':state.user.name.charAt(0);
  var pill=$('modePill');
  if(guest){ pill.className='mode-pill view'; pill.innerHTML='<span class="dot"></span>访客只读'; }
  else if(state.user.role==='viewer'){ pill.className='mode-pill view'; pill.innerHTML='<span class="dot"></span>只读访客 · 可导出'; }
  else{ pill.className='mode-pill edit'; pill.innerHTML='<span class="dot"></span>'+roleLabel(state.user.role)+' · 可编辑'; }
  /* 账号管理入口：仅 admin 可见 */
  var am=document.getElementById('navAccount');
  if(am) am.style.display = canManage() ? '' : 'none';
}
function initTheme(){
  var t=localStorage.getItem(LS.theme)||'lighttech';
  if(['light','dark','tech','lighttech','warmtech','warmlight','warmrose'].indexOf(t)<0) t='lighttech';
  document.documentElement.setAttribute('data-theme',t);
  syncThemeBtns();
}
var THEMES=[['light','浅色','☾'],['dark','深色','◉'],['tech','深色科技风','⚡'],['lighttech','浅色科技风','❄'],['warmtech','暖棕','🔥'],['warmlight','暖阳','🌅'],['warmrose','绯霞','🌇']];
function toggleTheme(){
  var cur=document.documentElement.getAttribute('data-theme');
  var idx=THEMES.findIndex(function(x){return x[0]===cur;}); if(idx<0) idx=0;
  var next=THEMES[(idx+1)%THEMES.length][0];
  document.documentElement.setAttribute('data-theme',next);
  localStorage.setItem(LS.theme,next);
  syncThemeBtns();
  // 重绘图表以适配新配色
  renderCharts();
  sendThemeToFrame();
}
function syncThemeBtns(){
  var cur=document.documentElement.getAttribute('data-theme');
  var it=THEMES.find(function(x){return x[0]===cur;})||THEMES[0];
  ['themeBtn','themeBtnSide','themeBtnBare'].forEach(function(id){
    var b=$(id); if(b){ b.textContent=it[2]; b.title='当前：'+it[1]+'（点击切换下一风格）'; }
  });
}
function enterApp(){
  $('loginView').style.display='none';
  $('app').style.display='block';
  applyUserUI();
  render();
  /* 侧边栏指示器：应用显示后定位（布局稳定后） */
  initSidebar();
  setTimeout(positionIndicator, 120);
  /* 全屏窗口：品牌栏二维码同样直达运营驾驶舱 */
  if(document.body.classList.contains('bare')) buildDashQR('qrBoxBare');
}

/* ---------- 全屏独占视图（新窗口打开完整页面） ---------- */
function bareUrl(view){
  var p=new URLSearchParams(location.search);
  p.set('view',view);
  if(state&&state.activeMonth) p.set('m',state.activeMonth);
  p.set('t',Date.now());
  return 'index.html?'+p.toString();
}
function openDashNewTab(){
  window.open(bareUrl('dashboard'),'_blank');
}
/* 驾驶舱扫码二维码：彩色定制码直达运营驾驶舱，中心标注 Operation Center-Cost */
function buildDashQR(boxId){
  var box=document.getElementById(boxId);
  if(!box) return;
  box.innerHTML='<img src="dashboard-qr.png?v=20261221b" width="150" height="150" alt="运营驾驶舱二维码 · Operation Center-Cost" title="扫码打开 HZCPC 运营驾驶舱（PNG 图片）" style="display:block;margin:0 auto;width:150px;height:150px;border-radius:8px">';
}
/* 人力出勤安排扫码二维码：彩色定制码直达人力出勤安排 */
function buildScheduleQR(boxId){
  var box=document.getElementById(boxId);
  if(!box) return;
  box.innerHTML='<img src="schedule-qr.png?v=20261221b" width="150" height="150" alt="人力出勤安排二维码 · Manpower Arrangement" title="扫码打开 HZCPC 人力出勤安排（PNG 图片）" style="display:block;margin:0 auto;width:150px;height:150px;border-radius:8px">';
}
/* 复制二维码图片：优先以 PNG 写入剪贴板，可直接粘贴发送；浏览器不支持时回退为下载 PNG */
function copyDashQR(btn){
  var wrap=btn.closest('.qrwrap');
  var img=wrap?wrap.querySelector('.qrcard img'):null;
  var src=img?(img.currentSrc||img.src):'';
  if(!src){ toast('二维码图片未加载','warn'); return; }
  function done(msg){
    toast(msg,'ok');
    if(btn){ var old=btn.textContent; btn.textContent='已复制 ✓'; btn.disabled=true; setTimeout(function(){ btn.textContent=old; btn.disabled=false; },1600); }
  }
  function download(){
    var dl=(btn&&btn.getAttribute('data-file'))||'HZCPC-QRCode.png';
    var a=document.createElement('a'); a.href=src; a.download=dl;
    document.body.appendChild(a); a.click(); a.remove();
    toast('已下载 PNG 二维码图片，可直接发送给其他人','info');
  }
  try{
    fetch(src,{cache:'force-cache'}).then(function(r){ return r.blob(); }).then(function(blob){
      if(blob.type==='image/png' && navigator.clipboard && window.ClipboardItem){
        return navigator.clipboard.write([new ClipboardItem({'image/png':blob})]).then(function(){ done('二维码图片已复制（PNG），可直接粘贴发送'); });
      }
      throw new Error('clipboard unavailable');
    }).catch(function(){ download(); });
  }catch(e){ download(); }
}
function positionQRCard(wrap){
  if(!wrap) return;
  var btn=wrap.querySelector('.qrbtn'), card=wrap.querySelector('.qrcard');
  if(!btn||!card) return;
  var br=btn.getBoundingClientRect();
  var cw=card.offsetWidth||176;
  var main=document.querySelector('.main');
  var mr=main?main.getBoundingClientRect():{left:0,right:window.innerWidth};
  var minLeft=Math.max(8, mr.left+12);
  var maxRight=Math.min(window.innerWidth-8, mr.right-12);
  var maxLeft=Math.max(minLeft, maxRight-cw);
  var target=Math.min(Math.max(br.left, minLeft), maxLeft);
  card.style.left=Math.round(target-br.left)+'px';
}
/* 二维码卡片：点击「扫码」开/关；点 × 收起（收起后悬停不再弹出，重新点「扫码」恢复） */
function toggleQR(btn){
  var wrap=btn.closest('.qrwrap');
  if(!wrap) return;
  positionQRCard(wrap);
  var card=wrap.querySelector('.qrcard');
  if(wrap.classList.contains('closed')){
    wrap.classList.remove('closed');
    card.classList.add('on');
  }else{
    card.classList.toggle('on');
  }
}
function closeQR(btn){
  var wrap=btn.closest('.qrwrap');
  if(!wrap) return;
  wrap.classList.add('closed');
  var card=wrap.querySelector('.qrcard');
  if(card) card.classList.remove('on');
}

/* ---------- 导航 ---------- */
function nav(page){
  closeAnnualModal();
  closeBoardMetric();
  state.page=page;
  document.querySelectorAll('.nav-item').forEach(function(el){ el.classList.toggle('active', el.getAttribute('data-page')===page); });
  /* A~G 手风琴：进入 A~G 模块或驾驶舱时展开，回首页自动收起 */
  var acc=document.getElementById('agAccordion');
  if(acc){
    if(page==='schedule') setAG(false);
    else if(MODULES[page]||page==='dashboard') setAG(true);
    syncAGToggle();
  }
  $('crumb').textContent = page==='schedule'?'人力出勤安排（首页）':(page==='dashboard'?'运营驾驶舱':(page==='account'?'账号管理':(MODULES[page]?MODULES[page].letter+' '+MODULES[page].name:page)));
  document.getElementById('sidebar').classList.remove('open');
  hideFlyout();
  render();
  /* 指示器在子菜单展开动画结束后重新定位 */
  setTimeout(positionIndicator, 420);
}

/* ---------- 首页：人力出勤安排（排班应用） ---------- */
function renderSchedule(){
  $('crumb').textContent='人力出勤安排';
  document.body.classList.add('page-schedule');
  $('content').innerHTML='<div class="sched-bar"><div class="sb-title">人力出勤安排</div>'+
    '<div class="qrwrap"><button class="qrbtn" type="button" onclick="toggleQR(this)" title="点击或悬停显示二维码，手机扫码打开人力出勤安排">扫码</button>'+
    '<div class="qrcard"><button class="qr-close" onclick="closeQR(this)" title="收起">×</button><div id="qrBoxSchedule"></div><div class="qrtip">手机扫一扫 · 打开人力出勤安排</div><button class="qr-copy" type="button" onclick="copyDashQR(this)" data-file="HZCPC-Manpower-Arrangement-QR.png" title="复制为 PNG 图片，可直接粘贴发送给其他人">复制二维码 (PNG)</button></div></div>'+
    '<button class="btn btn-ghost" onclick="openFrameNewTab()" title="在新窗口打开完整人力出勤安排">⧉ 一键新窗口打开</button></div>'+
    '<iframe class="schedule-frame" id="scheduleFrame" src="schedule.html" title="人力出勤安排"></iframe>';
  buildScheduleQR('qrBoxSchedule');
  var f=$('scheduleFrame');
  if(f){
    f.addEventListener('load',function(){
      sendThemeToFrame();
      if(window.__pendingScheduleView){
        var v=window.__pendingScheduleView; window.__pendingScheduleView=null;
        try{ f.contentWindow.postMessage({type:'hzcpc-view',view:v},msgOrigin()); }catch(e){}
      }
    });
  }
}
/* 同源 iframe 通信目标：file:// 下退化为 '*' */
function msgOrigin(){ return (location.origin&&location.origin!=='null')?location.origin:'*'; }
/* 外壳主题变更后同步到排班/成本 iframe，保证两页视觉一致 */
function sendThemeToFrame(){
  var f=document.getElementById('scheduleFrame');
  if(!f||!f.contentWindow) return;
  try{ f.contentWindow.postMessage({type:'hzcpc-theme',theme:document.documentElement.getAttribute('data-theme')||'lighttech'},msgOrigin()); }catch(e){}
}
/* 从驾驶舱直达排班页内「人力成本」视图（整合入口） */
function openLaborDetail(){
  window.__pendingScheduleView='cost';
  if(state.page==='schedule'){
    var f=document.getElementById('scheduleFrame');
    if(f&&f.contentWindow){ try{ f.contentWindow.postMessage({type:'hzcpc-view',view:'cost'},msgOrigin()); }catch(e){} }
    window.__pendingScheduleView=null;
    return;
  }
  nav('schedule');
}
function openFrameNewTab(){
  var pub=window.__SCHEDULE_PUBLIC_URL__;
  if(pub&&pub.indexOf('__')!==0){ window.open(pub,'_blank'); return; }
  var f=$('scheduleFrame'); if(!f) return;
  window.open(f.src,'_blank');
}

/* ============================================================
   侧边栏交互引擎：① 滑动指示器 ② 折叠 ③ 手风琴 ④ 悬浮 ⑤ 缩放 ⑥ 拖拽排序
   ============================================================ */
/* ① 滑动式选中指示器：把高亮块移动到当前 active 项（相对 nav-track 定位） */
function positionIndicator(){
  var ind=document.getElementById('navIndicator');
  var track=document.getElementById('navTrack');
  var act=track&&track.querySelector('.nav-item.active');
  if(!ind||!track||!act) { if(ind) ind.style.opacity='0'; return; }
  /* 仅当 active 项可见（未被折叠隐藏）时显示 */
  var ar=act.getBoundingClientRect(), tr=track.getBoundingClientRect();
  var cs=getComputedStyle(act);
  if(ar.height===0||cs.display==='none'||cs.visibility==='hidden'){ ind.style.opacity='0'; return; }
  ind.style.transform='translateY('+(ar.top-tr.top+track.scrollTop)+'px)';
  ind.style.height=ar.height+'px';
  ind.style.opacity='1';
}
/* ③ 手风琴：设置 A~G 展开状态 */
function setAG(open){
  var acc=document.getElementById('agAccordion');
  if(!acc) return;
  acc.classList.toggle('open', !!open);
  try{ localStorage.setItem(LS.sbAG, open?'1':'0'); }catch(e){}
  setTimeout(positionIndicator, 420);
}
function syncAGToggle(){
  var acc=document.getElementById('agAccordion'), arr=document.getElementById('agArr');
  if(arr&&acc) arr.textContent = acc.classList.contains('open') ? '▾' : '▸';
}
function toggleAG(){
  var acc=document.getElementById('agAccordion');
  if(!acc) return;
  var willOpen=!acc.classList.contains('open');
  setAG(willOpen);
  syncAGToggle();
}
/* ② 平滑折叠侧边栏 */
function toggleCollapse(){
  var collapsed=document.body.classList.toggle('sb-collapsed');
  try{ localStorage.setItem(LS.sbCollapsed, collapsed?'1':'0'); }catch(e){}
  var btn=document.getElementById('sbCollapseBtn');
  if(btn) btn.textContent=collapsed?'»':'«';
  hideFlyout();
  setTimeout(positionIndicator, 340);
}
/* ④ 悬浮式二级导航：折叠态下点击/悬停图标唤出二级菜单 */
function buildFlyout(){
  var fo=document.getElementById('navFlyout'); if(!fo) return;
  var acc=document.getElementById('agAccordion');
  var subs=acc?Array.prototype.slice.call(acc.querySelectorAll('.nav-item.sub')):[];
  var html='<div class="fo-title">成本数据录入 A~G</div>';
  subs.forEach(function(s){
    var page=s.getAttribute('data-page');
    var ico=s.querySelector('.ico')?s.querySelector('.ico').textContent:page;
    var label=s.querySelector('.nav-label')?s.querySelector('.nav-label').textContent:page;
    var active=s.classList.contains('active')?' active':'';
    html+='<div class="fo-item'+active+'" data-page="'+page+'" onclick="flyoutNav(\''+page+'\')"><span class="ico">'+ico+'</span>'+label+'</div>';
  });
  fo.innerHTML=html;
}
function showFlyout(anchorEl){
  if(!document.body.classList.contains('sb-collapsed')) return;
  var anchor=anchorEl||document.getElementById('agToggle');
  var fo=document.getElementById('navFlyout');
  if(!fo||!anchor) return;
  cancelHideFlyout();
  buildFlyout();
  /* 定位基准为 sidebar（flyout 是 sidebar 的直接子元素），而非 nav */
  var side=document.getElementById('sidebar');
  var aRect=anchor.getBoundingClientRect(), sRect=side.getBoundingClientRect();
  fo.style.top=Math.max(4, aRect.top-sRect.top-6)+'px';
  fo.classList.add('show');
}
var _foHideTimer=null;
function scheduleHideFlyout(){
  clearTimeout(_foHideTimer);
  _foHideTimer=setTimeout(hideFlyout, 260);
}
function cancelHideFlyout(){ clearTimeout(_foHideTimer); }
function hideFlyout(){
  clearTimeout(_foHideTimer);
  var fo=document.getElementById('navFlyout');
  if(fo) fo.classList.remove('show');
}
function flyoutNav(page){
  hideFlyout();
  setAG(true); syncAGToggle();
  nav(page);
}
/* ⑤ 可调整宽度：拖拽边缘实时调整 */
function initResizer(){
  var rz=document.getElementById('sbResizer'); if(!rz) return;
  var dragging=false, startX=0, startW=0;
  rz.addEventListener('mousedown', function(e){
    if(window.innerWidth<=760) return;
    dragging=true; startX=e.clientX;
    startW=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb-w'))||188;
    rz.classList.add('active'); document.body.style.cursor='col-resize'; document.body.style.userSelect='none';
    e.preventDefault();
  });
  document.addEventListener('mousemove', function(e){
    if(!dragging) return;
    var w=Math.max(150,Math.min(360, startW+(e.clientX-startX)));
    document.documentElement.style.setProperty('--sb-w', w+'px');
    positionIndicator();
  });
  document.addEventListener('mouseup', function(){
    if(!dragging) return;
    dragging=false; rz.classList.remove('active'); document.body.style.cursor=''; document.body.style.userSelect='';
    var w=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sb-w'))||188;
    try{ localStorage.setItem(LS.sbWidth, Math.round(w)); }catch(e){}
    positionIndicator();
  });
}
/* ⑥ 拖拽排序：菜单项可拖拽，松手后其他项让位并保存顺序 */
function initDragSort(){
  var track=document.getElementById('navTrack'); if(!track) return;
  var dragEl=null;
  /* 可拖拽项：顶层 nav-item 与 nav-accordion（data-nav-id），子项在各自容器内排序 */
  track.querySelectorAll('[data-nav-id]').forEach(function(item){
    item.setAttribute('draggable','true');
    item.addEventListener('dragstart', function(e){
      dragEl=item;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed='move';
      try{ e.dataTransfer.setData('text/plain', item.getAttribute('data-nav-id')||''); }catch(err){}
    });
    item.addEventListener('dragend', function(){
      if(dragEl) dragEl.classList.remove('dragging');
      dragEl=null;
      track.querySelectorAll('.drag-over').forEach(function(x){x.classList.remove('drag-over');});
      saveNavOrder();
      setTimeout(positionIndicator, 60);
    });
  });
  track.addEventListener('dragover', function(e){
    if(!dragEl) return;
    e.preventDefault();
    e.dataTransfer.dropEffect='move';
    /* 只能在同一父容器内排序 */
    var target=e.target.closest('[data-nav-id]');
    if(!target||target===dragEl||target.parentNode!==dragEl.parentNode) return;
    track.querySelectorAll('.drag-over').forEach(function(x){ if(x!==target) x.classList.remove('drag-over'); });
    target.classList.add('drag-over');
    var r=target.getBoundingClientRect();
    var before=(e.clientY-r.top)<r.height/2;
    target.parentNode.insertBefore(dragEl, before?target:target.nextSibling);
  });
  track.addEventListener('drop', function(e){ if(dragEl) e.preventDefault(); });
}
/* 保存 / 应用菜单顺序：记录顶层完整子元素序列（含 section 分隔符），子项单独序列 */
function saveNavOrder(){
  var track=document.getElementById('navTrack'); if(!track) return;
  var order={top:[],sub:[]};
  Array.prototype.slice.call(track.children).forEach(function(el){
    if(el.id==='navIndicator') return;
    var id=el.getAttribute('data-nav-id')||(el.hasAttribute('data-sec')?el.getAttribute('data-sec'):null);
    if(id) order.top.push(id);
  });
  var ag=document.getElementById('navAG');
  if(ag) Array.prototype.slice.call(ag.children).forEach(function(el){
    var id=el.getAttribute('data-nav-id'); if(id) order.sub.push(id);
  });
  try{ localStorage.setItem(LS.sbOrder, JSON.stringify(order)); }catch(e){}
}
function applyNavOrder(){
  var order; try{ order=JSON.parse(localStorage.getItem(LS.sbOrder)||'null'); }catch(e){}
  if(!order) return;
  var track=document.getElementById('navTrack');
  if(order.top&&order.top.length&&track){
    var map={};
    Array.prototype.slice.call(track.children).forEach(function(el){
      var id=el.getAttribute('data-nav-id')||(el.hasAttribute('data-sec')?el.getAttribute('data-sec'):null);
      if(id) map[id]=el;
    });
    order.top.forEach(function(id){ if(map[id]) track.appendChild(map[id]); });
  }
  var ag=document.getElementById('navAG');
  if(order.sub&&order.sub.length&&ag){
    var smap={};
    Array.prototype.slice.call(ag.children).forEach(function(el){
      var id=el.getAttribute('data-nav-id'); if(id) smap[id]=el;
    });
    order.sub.forEach(function(id){ if(smap[id]) ag.appendChild(smap[id]); });
  }
}
/* 恢复侧边栏状态（宽度 / 折叠 / 手风琴 / 顺序） */
function restoreSidebar(){
  try{
    var w=parseInt(localStorage.getItem(LS.sbWidth),10);
    if(w>=150&&w<=360) document.documentElement.style.setProperty('--sb-w', w+'px');
    if(localStorage.getItem(LS.sbCollapsed)==='1'){
      document.body.classList.add('sb-collapsed');
      var btn=document.getElementById('sbCollapseBtn'); if(btn) btn.textContent='»';
    }
  }catch(e){}
  applyNavOrder();
  /* 手风琴：按保存状态；A~G 模块页强制展开 */
  var acc=document.getElementById('agAccordion');
  if(acc){
    var open=localStorage.getItem(LS.sbAG)==='1' || (MODULES[state.page]!=null);
    acc.classList.toggle('open', open);
    syncAGToggle();
  }
}
/* 初始化侧边栏全部交互（幂等：避免 init / enterApp 重复绑定事件） */
var _sbInited=false;
function initSidebar(){
  if(_sbInited){ positionIndicator(); return; }
  _sbInited=true;
  restoreSidebar();
  initResizer();
  initDragSort();
  /* 折叠态：hover 图标唤出二级菜单；点击图标同样唤出 */
  var agToggle=document.getElementById('agToggle');
  if(agToggle){
    agToggle.addEventListener('mouseenter', function(){ showFlyout(agToggle); });
    agToggle.addEventListener('mouseleave', function(){ scheduleHideFlyout(); });
    agToggle.addEventListener('click', function(){ if(document.body.classList.contains('sb-collapsed')) showFlyout(agToggle); });
  }
  var fo=document.getElementById('navFlyout');
  if(fo){
    fo.addEventListener('mouseenter', cancelHideFlyout);
    fo.addEventListener('mouseleave', hideFlyout);
  }
  window.addEventListener('resize', function(){ positionIndicator(); hideFlyout(); });
  setTimeout(positionIndicator, 80);
}

/* ============================================================
   计算引擎
   ============================================================ */
function priceMap(){
  var m={};
  // 首次出现优先（与源表 XLOOKUP 首次匹配一致）：重复型号取常规价，客户专属价不覆盖
  (state.data.prices||[]).forEach(function(r){
    var k=r&&r[0]!=null?String(r[0]).trim():null;
    if(k&&r[1]!=null&&!isNaN(Number(r[1]))&&m[k]===undefined) m[k]=Number(r[1]);
  });
  return m;
}
/**
 * 按月汇总核心指标
 * 返回 { months:[YYYY-MM...], byMonth:{ m:{revenue,labor,hours,ratio,detail...} } }
 */
function computeSummary(){
  var d=state.data, pm=priceMap();
  var byMonth={};
  function ensure(m){ if(!byMonth[m]) byMonth[m]={revenue:0,labor:0,hours:0,qty:0,unmatched:0,unmatchedModels:{}}; return byMonth[m]; }

  // 销售收入 = Σ(当日产出数量 × A表匹配单价)
  (d.output||[]).forEach(function(r){
    if(!r||r[0]==null)return;
    var m=monthOf(r[0]); if(!m)return;
    var model=String(r[1]||'').trim(), qty=Number(r[2])||0;
    var o=ensure(m); o.qty+=qty;
    var price=pm[model];
    if(price==null){ o.unmatched++; o.unmatchedModels[model]=(o.unmatchedModels[model]||0)+qty; return; }
    o.revenue += qty*price;
  });

  // 人力成本 = Σ(当日出勤工时 × 单位小时成本)
  (d.attendance||[]).forEach(function(r){
    if(!r||r[0]==null)return;
    var m=monthOf(r[0]); if(!m)return;
    var hours=numValue(r[1])||0, rate=hourRateValue(r[2]);
    var o=ensure(m); o.hours+=hours; o.labor+=hours*rate;
  });

  // 人力成本VS销售收入 = 销售收入 / 人力成本（每 1 元人力成本创造的销售收入）
  Object.keys(byMonth).forEach(function(m){
    var o=byMonth[m];
    o.ratio = (o.revenue>0&&o.labor>0) ? o.revenue/o.labor : null;
  });

  var months=Object.keys(byMonth).sort();
  return { months:months, byMonth:byMonth };
}

/** HZCPC 运营成本 = 人力成本 + 能耗 + 物料 + 租金 + 管理费用（按自然月） */
function computeCost(){
  var d=state.data, sum=computeSummary();
  var months=new Set(sum.months);
  var parts={};
  function ensure(m){ if(!parts[m]) parts[m]={labor:0,energy:0,material:0,rent:0,admin:0,total:0}; return parts[m]; }
  sum.months.forEach(function(m){ var p=ensure(m); p.labor=sum.byMonth[m].labor; });
  (d.energy||[]).forEach(function(r){ if(!r||!r[0])return; var m=monthOf(r[0]); if(!m)return; ensure(m).energy+=Number(r[2])||0; });
  (d.material||[]).forEach(function(r){ if(!r||!r[0])return; var m=monthOf(r[0]); if(!m)return; ensure(m).material+=Number(r[1])||0; });
  (d.rent||[]).forEach(function(r){ if(!r||!r[0])return; var m=monthOf(r[0]); if(!m)return; ensure(m).rent+=Number(r[1])||0; });
  (d.admin||[]).forEach(function(r){ if(!r||!r[0])return; var m=monthOf(r[0]); if(!m)return; ensure(m).admin+=Number(r[1])||0; });
  Object.keys(parts).forEach(function(m){ var p=parts[m]; p.total=p.labor+p.energy+p.material+p.rent+p.admin; months.add(m); });
  var ms=Array.from(months).sort();
  return { months:ms, parts:parts, summary:sum };
}

function chartColors(){
  var t=document.documentElement.getAttribute('data-theme');
  if(t==='tech'){
    return { grid:'#12283f', text:'#6f93b8', brand:'#00d9ff', cyan:'#00ffd5', ok:'#00ffc8', warn:'#ffd166', danger:'#ff5c7a' };
  }
  if(t==='lighttech'){
    return { grid:'#dfe7f6', text:'#6d7c9e', brand:'#2563ff', cyan:'#00b6d5', ok:'#00a884', warn:'#f5a623', danger:'#ec4b6b' };
  }
  if(t==='warmtech'){
    return { grid:'#3d2a20', text:'#a8826b', brand:'#ff9d3d', cyan:'#ffb347', ok:'#7bd88f', warn:'#ffc247', danger:'#ff6b6b' };
  }
  if(t==='warmlight'){
    return { grid:'#f0ddcc', text:'#9a7d68', brand:'#e8622a', cyan:'#e8783c', ok:'#2fa36b', warn:'#e8952a', danger:'#d9455f' };
  }
  if(t==='warmrose'){
    return { grid:'#48283a', text:'#b0839a', brand:'#ff6b8a', cyan:'#ff9ec4', ok:'#7bd8a8', warn:'#ffc247', danger:'#ff6b6b' };
  }
  var dark=t==='dark';
  return { grid: dark?'#222c48':'#eef1f8', text: dark?'#8792b5':'#7a829c', brand:'#5b7cff', cyan:'#12b8c6', ok:'#1aa874', warn:'#f5a623', danger:'#e14b5b' };
}

/* ============================================================
   渲染
   ============================================================ */
function render(){
  document.body.classList.remove('page-schedule');
  if(state.page==='schedule') { renderSchedule(); return; }
  if(state.page==='dashboard') renderDashboard();
  else if(state.page==='account') renderAccounts();
  else renderModule(state.page);
  initA11y($('content'));
}

/* ---------- 可访问性：非语义点击元素补齐键盘可达（role/tabindex/Enter·Space） ---------- */
function initA11y(root){
  root=root||document;
  if(!root.querySelectorAll) return;
  root.querySelectorAll('[onclick]').forEach(function(el){
    if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY)$/.test(el.tagName)) return;
    if(!el.hasAttribute('role')) el.setAttribute('role','button');
    if(!el.hasAttribute('tabindex')) el.setAttribute('tabindex','0');
    if(!el.__kbd){ el.__kbd=true; el.addEventListener('keydown',function(e){
      if(e.target!==el) return;
      if(e.key==='Enter'||e.key===' '){ e.preventDefault(); el.click(); }
    });}
  });
}

/* ---------- 账号管理（仅 admin，全部走服务端接口） ---------- */
async function loadUsers(force){
  if(!force && CLOUD.users && CLOUD.users.length) return CLOUD.users;
  var r = await api('/users');
  CLOUD.users = r.users || [];
  return CLOUD.users;
}
async function renderAccounts(){
  if(!canManage()){ toast('仅管理员可管理账号','error'); nav('dashboard'); return; }
  $('crumb').textContent='账号管理';
  var users;
  try{ users = await loadUsers(true); }
  catch(e){
    $('content').innerHTML='<div class="page-title"><h2>账号管理</h2></div><div class="card"><div class="card-bd">'+esc((e && e.message) || '账号列表加载失败')+'</div></div>';
    return;
  }
  var rows='';
  users.forEach(function(u){
    var r = ROLES[u.role] || ROLES.viewer;
    rows+='<tr>'+
      '<td><b>'+esc(u.username)+'</b>'+(u.username==='admin'?' <span class="role-tag admin">内置</span>':'')+(u.active?'':' <span class="role-tag" style="background:#fee2e2;color:#b91c1c">已停用</span>')+'</td>'+
      '<td>'+esc(u.displayName)+'</td>'+
      '<td><span class="role-tag '+esc(u.role)+'">'+esc(r.label)+'</span><div class="muted" style="font-size:11px;margin-top:2px">'+esc(r.desc)+'</div></td>'+
      '<td class="muted">••••••••</td>'+
      '<td class="num">'+
        '<button class="btn btn-ghost" style="padding:5px 10px;font-size:12px" onclick="openAccountEditor(\''+esc(u.username)+'\')">编辑</button> '+
        (u.username==='admin'?'<span class="muted" style="font-size:11px">不可删除</span>':'<button class="btn btn-ghost" style="padding:5px 10px;font-size:12px;color:var(--red)" onclick="deleteAccount(\''+esc(u.username)+'\')">删除</button>')+
      '</td>'+
    '</tr>';
  });
  $('content').innerHTML=
    '<div class="page-title"><h2>账号管理</h2></div>'+
    '<div class="card"><div class="card-hd"><h3><span class="bar"></span>账号列表</h3><button class="btn btn-primary" onclick="openAccountEditor()">＋ 新增账号</button></div><div class="card-bd">'+
      '<div class="small muted" style="margin-bottom:12px">账号统一保存在云端数据库，密码加密存储、页面不回显明文；登录态与权限由服务端校验。编辑账号时密码留空表示保持不变。</div>'+
      '<table class="data-table"><thead><tr><th>账号</th><th>姓名</th><th>角色 / 权限</th><th>密码</th><th class="num">操作</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '</div></div>'+
    '<div class="card" style="margin-top:16px"><div class="card-hd"><h3><span class="bar"></span>权限说明</h3></div><div class="card-bd">'+
      '<table class="data-table"><thead><tr><th>角色</th><th>上传</th><th>录入 / 更新</th><th>导出</th><th>账号管理</th></tr></thead><tbody>'+
      Object.keys(ROLES).map(function(rk){var r=ROLES[rk];return '<tr><td><b>'+r.label+'</b></td><td>'+(r.upload?'✓':'—')+'</td><td>'+(r.edit?'✓':'—')+'</td><td>'+(r.export?'✓':'—')+'</td><td>'+(r.manage?'✓':'—')+'</td></tr>';}).join('')+
      '</tbody></table>'+
    '</div></div>';
}
function openAccountEditor(username){
  var isEdit=!!username;
  var u=isEdit ? (CLOUD.users||[]).filter(function(x){return x.username===username;})[0] : null;
  window._editAccount=username||null;
  window._editAccountId=u?u.id:null;
  $('accTitle').textContent=isEdit?('编辑账号 · '+username):'新增账号';
  $('accUser').value=isEdit?username:'';
  $('accUser').disabled=isEdit;
  $('accName').value=u?u.displayName:'';
  $('accPass').value='';
  $('accPass').placeholder=isEdit?'留空表示不修改密码':'至少 8 位，需同时包含字母和数字';
  var opts=''; Object.keys(ROLES).forEach(function(rk){ opts+='<option value="'+rk+'"'+((u&&u.role===rk)?' selected':'')+'>'+ROLES[rk].label+'（'+ROLES[rk].desc+'）</option>'; });
  $('accRole').innerHTML=opts;
  $('accErr').textContent='';
  $('accountModal').classList.add('show');
}
async function saveAccount(){
  var u=$('accUser').value.trim(), name=$('accName').value.trim(), pass=$('accPass').value, role=$('accRole').value;
  if(!u){ $('accErr').textContent='请输入账号名'; return; }
  if(!/^[A-Za-z0-9_.-]{3,24}$/.test(u)){ $('accErr').textContent='账号需为 3-24 位字母、数字或 _ . -'; return; }
  if(!name){ $('accErr').textContent='请输入姓名'; return; }
  var editing=window._editAccount;
  if(!editing && !pass){ $('accErr').textContent='请输入密码'; return; }
  if(pass && (pass.length<8 || !/[A-Za-z]/.test(pass) || !/\d/.test(pass))){ $('accErr').textContent='密码至少 8 位，且需同时包含字母和数字'; return; }
  if(editing && u==='admin' && role!=='admin'){ $('accErr').textContent='内置管理员角色不可更改'; return; }
  $('accErr').textContent='';
  try{
    if(editing){
      var body={ displayName:name, role:role };
      if(pass) body.password=pass;
      await api('/users/'+window._editAccountId, { method:'PATCH', body:body });
      if(state.user && state.user.username.toLowerCase()===u.toLowerCase()){ state.user.displayName=name; state.user.name=name; state.user.role=role; }
    }else{
      await api('/users', { method:'POST', body:{ username:u, displayName:name, password:pass, role:role } });
    }
    closeModal('accountModal');
    await loadUsers(true);
    await renderAccounts();
    applyUserUI();
    toast(editing?'账号已更新':'账号已创建','info');
  }catch(e){ $('accErr').textContent=(e && e.message) || '保存失败，请重试'; }
}
async function deleteAccount(username){
  if(username==='admin'){ toast('内置管理员不可删除','error'); return; }
  var u=(CLOUD.users||[]).filter(function(x){return x.username===username;})[0];
  if(!u) return;
  if(!confirm('确定删除账号「'+username+'」？删除后该账号将无法登录。')) return;
  try{
    await api('/users/'+u.id, { method:'DELETE' });
    await loadUsers(true);
    await renderAccounts();
    toast('账号已删除','info');
  }catch(e){ toast('删除失败：'+((e && e.message) || '网络异常'),'error'); }
}

/* ---------- 驾驶舱 ---------- */
/** 全年月份轴（依据数据中出现的年份自动补全 1~12 月） */
function allYearMonths(){
  var d=state.data, seen={};
  ['output','attendance','energy','material','rent','admin'].forEach(function(k){
    (d[k]||[]).forEach(function(r){
      if(r&&r[0]!=null){ var mm=monthOf(r[0]); var y=mm?mm.slice(0,4):''; if(/^\d{4}$/.test(y)) seen[y]=1; }
    });
  });
  var ys=Object.keys(seen).sort();
  if(!ys.length) return [];
  var out=[], y0=+ys[0], y1=+ys[ys.length-1];
  for(var y=y0;y<=y1;y++) for(var m=1;m<=12;m++) out.push(y+'-'+('0'+m).slice(-2));
  return out;
}
/** 某模块在某月是否有录入数据 */
function hasRows(key,m){
  // key 为语义字段名（output/attendance/energy/material/rent/admin），非模块字母
  return (state.data[key]||[]).some(function(r){ return r&&r[0]!=null&&monthOf(r[0])===m; });
}
/** 有录入数据的月份（用于交互切换） */
function activeMonths(){
  var all=allYearMonths();
  return all.filter(function(m){
    return ['output','attendance','energy','material','rent','admin'].some(function(k){ return hasRows(k,m); });
  });
}
/** 选中月份的日度收入/人力成本（万元）及销售收入/人力成本比值 */
function dailySeries(m){
  var pm=priceMap(), d=state.data, byDay={};
  function e(day){ return byDay[day]||(byDay[day]={rev:0,lab:0}); }
  // 当日销售收入 = 当日产出数量 × A 表匹配单价
  (d.output||[]).forEach(function(r){
    if(!r)return;
    var day=normDayValue(r[0]); if(!day||monthOf(day)!==m)return;
    var p=pm[String(r[1]||'').trim()];
    if(p!=null) e(day).rev+=(Number(r[2])||0)*p;
  });
  // 当日人力成本 = 当日出勤工时 × 单位小时成本
  (d.attendance||[]).forEach(function(r){
    if(!r)return;
    var day=normDayValue(r[0]); if(!day||monthOf(day)!==m)return;
    var rate=hourRateValue(r[2]);
    e(day).lab+=(numValue(r[1])||0)*rate;
  });
  var days=Object.keys(byDay).sort();
  return {days:days,
           rev:days.map(function(x){return +(byDay[x].rev/10000).toFixed(2);}),
           lab:days.map(function(x){return +(byDay[x].lab/10000).toFixed(2);}),
           ratio:days.map(function(x){var o=byDay[x];return (o.rev>0&&o.lab>0)?+(o.rev/o.lab).toFixed(4):null;})};
}

/* ---------- 彩色汇总看板：迷你趋势图（SVG sparkline） ---------- */
var BOARD_COLS=[
  {k:'revenue', l:'销售收入',   c:'#5b7cff', src:'output',     unit:'万元', desc:'B 日产出 × A 销售单价',
   get:function(c,s,m){return (s.byMonth[m]||{}).revenue||0;}, fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'labor',   l:'人力成本',   c:'#8aa2ff', src:'attendance', unit:'万元', desc:'C 员工出勤 × 单位小时成本',
   get:function(c,s,m){return (c.parts[m]||{}).labor||0;},      fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'ratio',   l:'收入/人力',  c:'#ff6b7d', src:'ratio',      unit:'元/元', desc:'B 销售收入 ÷ C 人力成本（每 1 元人力成本创造的销售收入）',
   get:function(c,s,m){var o=s.byMonth[m];return o&&o.ratio!=null?o.ratio:null;}, fmt:function(v){return v==null?'—':fmt(v,2)+' 元/元';},
   big:function(v){return v==null?null:+(v).toFixed(4);}, fmt2:function(v){return v==null?'—':fmt(v,4)+' 元/元';}},
  {k:'energy',  l:'能耗',       c:'#3fd8e5', src:'energy',     unit:'万元', desc:'D 月能耗（自来水/再生水/电/蒸汽）',
   get:function(c,s,m){return (c.parts[m]||{}).energy||0;},     fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'material',l:'物料',       c:'#ffc65c', src:'material',   unit:'万元', desc:'E 月物料用量',
   get:function(c,s,m){return (c.parts[m]||{}).material||0;},   fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'rent',    l:'租金',       c:'#2fd39a', src:'rent',       unit:'万元', desc:'F 月租金',
   get:function(c,s,m){return (c.parts[m]||{}).rent||0;},       fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'admin',   l:'管理费用',   c:'#b08cff', src:'admin',      unit:'万元', desc:'G 月管理费用',
   get:function(c,s,m){return (c.parts[m]||{}).admin||0;},      fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'total',   l:'HZCPC运营成本',c:'#ff6b7d',src:'any',       unit:'万元', desc:'人力+能耗+物料+租金+管理费用',
   get:function(c,s,m){return (c.parts[m]||{}).total||0;},      fmt:function(v){return '¥'+fmt(v,0);},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return '¥'+fmt(v,2);}},
  {k:'qty',     l:'产出数量',   c:'#12b8c6', src:'output',     unit:'万条', desc:'B 日产出数量汇总',
   get:function(c,s,m){return (s.byMonth[m]||{}).qty||0;},      fmt:function(v){return fmtInt(v)+' 条';},
   big:function(v){return +(v/10000).toFixed(2);}, fmt2:function(v){return fmtInt(v)+' 条';}}
];
function boardCol(k){ for(var i=0;i<BOARD_COLS.length;i++) if(BOARD_COLS[i].k===k) return BOARD_COLS[i]; return null; }

/** 某指标的年度 12 个月序列（无录入数据的月份为 null，不显示为 0） */
function annualData(c,k){
  var d=boardCol(k)||BOARD_COLS[0], sum=c.summary, months=allYearMonths(), av=activeMonths();
  var vals=months.map(function(m){
    var has;
    if(d.src==='any') has=av.indexOf(m)>=0;
    else if(d.src==='ratio') has=!!(sum.byMonth[m]&&sum.byMonth[m].ratio!=null);
    else has=hasRows(d.src,m);
    if(!has) return null;
    return d.get(c,sum,m);
  });
  return { col:d, months:months, vals:vals, plot:vals.map(function(v){return v==null?null:d.big(v);}) };
}
function annualRatioWeighted(A,c){
  var rev=0, labor=0;
  if(!c||!c.summary) return null;
  A.months.forEach(function(m,i){
    if(A.vals[i]==null) return;
    var s=c.summary.byMonth[m];
    if(!s||!(s.revenue>0)) return;
    rev+=s.revenue||0; labor+=s.labor||0;
  });
  return rev>0&&labor>0?rev/labor:null;
}
function annualStatsInner(A,c){
  var d=A.col, valid=[];
  A.months.forEach(function(m,i){ if(A.vals[i]!=null) valid.push({m:m,v:A.vals[i]}); });
  if(!valid.length) return '<div class="annual-stat"><div class="a-l">暂无数据</div><div class="a-v">—</div></div>';
  var sum=valid.reduce(function(s,x){return s+x.v;},0), avg=sum/valid.length;
  var hi=valid.slice().sort(function(a,b){return b.v-a.v;})[0], lo=valid.slice().sort(function(a,b){return a.v-b.v;})[0];
  var wr=annualRatioWeighted(A,c);
  var items = d.k==='ratio'
    ? [['年度加权平均',wr!=null?d.fmt2(wr):'—'],['最高月份',d.fmt2(hi.v)+' · '+hi.m],['最低月份',d.fmt2(lo.v)+' · '+lo.m],['有效月份数',valid.length+' 个月']]
    : [['年度合计',d.fmt2(sum)],['月平均',d.fmt2(avg)],['最高月份',d.fmt2(hi.v)+' · '+hi.m],['最低月份',d.fmt2(lo.v)+' · '+lo.m]];
  return items.map(function(x){return '<div class="annual-stat"><div class="a-l">'+x[0]+'</div><div class="a-v" style="color:'+d.c+'">'+x[1]+'</div></div>';}).join('');
}
function annualTableInner(A){
  var d=A.col, html='', prev=null;
  A.months.forEach(function(m,i){
    var v=A.vals[i], cur=(m===state.activeMonth);
    var mom='—';
    if(v!=null&&prev!=null&&prev!==0){
      var p=(v-prev)/Math.abs(prev)*100;
      mom='<span class="'+(p>=0?'up':'down')+'">'+(p>=0?'▲ ':'▼ ')+fmt(Math.abs(p),2)+'%</span>';
    }
    html+='<tr'+(cur?' class="cur"':'')+'><td><b>'+m+'</b>'+(cur?' <span style="color:var(--brand);font-size:10px">当前月</span>':'')+'</td>'+
      '<td class="num">'+(v==null?'<span class="na">—</span>':'<b style="color:'+d.c+'">'+d.fmt2(v)+'</b>')+'</td>'+
      '<td class="num">'+mom+'</td><td>'+(v==null?'<span class="na">无录入数据</span>':'已录入')+'</td></tr>';
    if(v!=null) prev=v;
  });
  return html;
}
function annualCaption(c,k){
  var A=annualData(c,k), d=A.col, valid=[];
  A.months.forEach(function(m,i){ if(A.vals[i]!=null) valid.push({m:m,v:A.vals[i]}); });
  if(!valid.length) return '<span>暂无录入数据</span>';
  var sum=valid.reduce(function(s,x){return s+x.v;},0);
  var hi=valid.slice().sort(function(a,b){return b.v-a.v;})[0];
  var ratioAvg=d.k==='ratio'?annualRatioWeighted(A,c):null;
  return '<span>全年 <b>'+valid.length+'</b> 个月有数据</span>'+
    (d.k==='ratio'?'<span>年度加权平均 <b>'+(ratioAvg!=null?d.fmt2(ratioAvg):'—')+'</b></span>':'<span>年度合计 <b>'+d.fmt2(sum)+'</b></span>')+
    '<span>峰值 <b>'+hi.m+'</b> '+d.fmt2(hi.v)+'</span>'+
    '<span>当前月 <b>'+(state.activeMonth||'—')+'</b></span>'+
    '<span class="muted">'+d.desc+'</span>';
}
function sparkline(vals,color){
  var w=80,h=26,n=vals.length;
  if(!n) return '';
  var max=Math.max.apply(null,vals),min=Math.min.apply(null,vals),rng=(max-min)||1;
  var pts=vals.map(function(v,i){return (i/((n-1)||1)*w).toFixed(1)+','+(h-2-((v-min)/rng)*(h-4)).toFixed(1);});
  var last=pts[pts.length-1].split(',');
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<polyline points="'+pts.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+
    '<circle cx="'+last[0]+'" cy="'+last[1]+'" r="2.6" fill="'+color+'"/></svg>';
}
function boardTilesInner(c,sum,m){
  var months=allYearMonths();
  return BOARD_COLS.map(function(d){
    var series=months.map(function(x){return d.get(c,sum,x);});
    return '<div class="board-tile'+(state.boardMetric===d.k?' on':'')+'" data-k="'+d.k+'"'+
      ' title="点击查看 '+d.l+' 年度 12 个月数据大图表" onclick="openBoardMetric(\''+d.k+'\')">'+
      '<div class="t-bar" style="background:'+d.c+'"></div>'+
      '<div class="t-l">'+d.l+'</div>'+
      '<div class="t-v" style="color:'+d.c+'">'+d.fmt(d.get(c,sum,m))+'</div>'+
      '<div class="t-trend">'+sparkline(series,d.c)+'</div></div>';
  }).join('');
}
function badgeInner(m){ return '<span class="cal">▦</span>'+esc(m||'—'); }
function integFocusInner(m){
  return '<span class="txt">下列图表与指标条均为 <b>'+esc(m||'—')+'</b> 口径，堆叠图与环图同步高亮该月</span>'+
         '<span class="spacer"></span><span class="month-badge">'+badgeInner(m)+'</span>';
}
function monthHeadInner(m){
  var av=activeMonths();
  var opts=av.map(function(x){return '<option value="'+x+'"'+(x===m?' selected':'')+'>'+x+'</option>';});
  if(m&&av.indexOf(m)<0) opts.unshift('<option value="'+m+'" selected>'+m+'（无数据）</option>');
  var sel='<div class="hs-nav"><button class="nav-arrow" onclick="shiftMonth(-1)" title="上一个月">‹</button>';
  sel+='<select id="heroMonthSel" onchange="setActiveMonth(this.value)" title="选择统计月份">';
  sel+=(opts.join('') || '<option>'+(m||'—')+'</option>');
  sel+='</select><button class="nav-arrow" onclick="shiftMonth(1)" title="下一个月">›</button></div>';
  return sel+'<span class="gh-label">当前统计月份</span><span class="month-badge" id="ghBadge">'+badgeInner(m)+'</span>';
}

function renderDashboard(){
  var c=computeCost(), sum=c.summary, months=c.months;
  var av=activeMonths();
  var revMonths=sum.months.filter(function(m){return sum.byMonth[m].revenue>0;});
  var def = revMonths.length?revMonths[revMonths.length-1]:(av.length?av[av.length-1]:null);
  var allM=allYearMonths();
  if(!state.activeMonth || (av.indexOf(state.activeMonth)<0 && allM.indexOf(state.activeMonth)<0)) state.activeMonth=def;
  var hm=state.activeMonth;
  var html='';
  var bare=document.body.classList.contains('bare');
  /* 主站内不再重复渲染品牌栏：侧栏/顶栏已承载品牌；扫码入口移入标题右侧操作组 */
  html+='<div class="page-title global-head"><h2>运营总览大屏 <span class="live-tag">LIVE</span></h2>';
  html+='<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">';
  if(!bare) html+='<div class="qrwrap"><button class="qrbtn" type="button" onclick="toggleQR(this)" title="点击或悬停显示二维码，手机扫码打开运营驾驶舱">扫码</button>'+
    '<div class="qrcard"><button class="qr-close" onclick="closeQR(this)" title="收起">×</button><div id="qrBoxMain"></div><div class="qrtip">手机扫一扫 · 打开运营驾驶舱</div><button class="qr-copy" type="button" onclick="copyDashQR(this)" data-file="HZCPC-Operation-Center-Cost-QR.png" title="复制为 PNG 图片，可直接粘贴发送给其他人">复制二维码 (PNG)</button></div></div>';
  if(!bare) html+='<button class="btn btn-ghost" style="height:34px;font-size:12.5px" onclick="openDashNewTab()" title="在新窗口全屏打开运营驾驶舱">一键新窗口打开</button>';
  if(canExport()) html+='<button class="btn btn-ghost" style="height:34px;font-size:12.5px" onclick="exportAllData()" title="导出全部 A-G 数据为 CSV">导出全部数据</button>';
  html+='<button class="btn btn-ghost" style="height:34px;font-size:12.5px" onclick="openLaborDetail()" title="查看人力成本与排班明细（与人力出勤安排同源）">人力成本明细 →</button>';
  html+='<div class="gh-month" id="ghMonth">'+monthHeadInner(hm)+'</div></div></div>';

  // ① 本月经营总览 Banner
  html+='<div id="dashBanner">'+dashBannerInner(sum,hm)+'</div>';

  // ② 本月经营明细：4 主 KPI 卡片（含经营结余）
  html+='<div class="section-hd"><h3><span class="bar"></span>本月经营明细 <span class="sec-en" id="monthlySecEn">MONTHLY OVERVIEW · '+esc(hm||'—')+'</span></h3><span class="month-badge" id="mhBadge">'+cnMonth(hm)+'</span></div>';
  html+='<div class="kpi-grid" id="kpiGrid">'+kpiGridInner(c,sum,hm)+'</div>';
  // 辅助指标条
  html+='<div id="metricsStrip">'+metricsStripInner(c,sum,hm)+'</div>';

  // ③ 双图表网格：日度趋势 + 成本构成环图
  html+='<div class="ob-charts-grid">';
  html+='<div class="panel chart-panel"><div class="pn-hd"><h4 id="heroDailyTitle">'+cnMonth(hm)+' 日度趋势 · 人力成本VS销售收入 Summary</h4><span class="pn-badge" id="heroDailyBadge">'+cnMonth(hm)+'</span></div>'+
    '<p class="pn-sub" id="heroDailySub">'+heroDailySubText(hm)+'</p>'+
    '<div class="hero-daily-pair">'+
      '<div class="hero-daily-cell"><div class="cell-hd">当日销售收入 / 当日人力成本</div><div class="chart-wrap combo"><canvas id="chartHeroDaily"></canvas></div></div>'+
      '<div class="hero-daily-cell"><div class="cell-hd">每日 销售收入 ÷ 人力成本（元/元）<span>当日销售收入 ÷ 当日人力成本</span></div><div class="chart-wrap ratio-wrap"><canvas id="chartDailyRatio"></canvas></div></div>'+
    '</div></div>';
  html+='<div class="panel chart-panel cost-donut-panel"><div class="pn-hd"><h4 id="costDonutTitle">'+cnMonth(hm)+' HZCPC 运营成本构成</h4><span class="pn-badge" id="costDonutBadge">'+cnMonth(hm)+'</span></div>'+
    '<p class="pn-sub" id="costDonutSub">'+cnMonth(hm)+' · 人工 + 能耗 + 物料 + 租金 + 管理费用</p>'+
    '<div class="chart-wrap cost-donut-wrap"><canvas id="chartCostDonut"></canvas></div></div>';
  html+='</div>';

  // ④ 三栏底部：成本明细 / 产品TOP5 / 数据更新状态
  html+='<div class="ob-bottom-grid">';
  html+='<div class="panel"><div class="pn-hd"><h4 id="costTableTitle">'+cnMonth(hm)+' 运营成本明细</h4></div><div id="costTable">'+costTableInner(c,sum,hm)+'</div></div>';
  html+='<div class="panel"><div id="top5Box">'+top5Inner(hm)+'</div></div>';
  html+='<div class="panel"><div class="pn-hd"><h4 id="dataStatusTitle">'+cnMonth(hm)+' 数据更新状态</h4></div><div id="dataStatus">'+dataStatusInner(hm)+'</div></div>';
  html+='</div>';

  // ⑤ 年度分月分析
  html+='<div class="section-hd"><h3><span class="bar"></span>年度分月分析 <span class="sec-en">ANNUAL PERFORMANCE · '+new Date().getFullYear()+'</span></h3><span class="note">月份按钮"已录N项"= 当月 B–G 六项数据已上传项数 · 点击卡片查看全年明细</span></div>';
  html+='<div id="annualCards">'+annualCardsInner(c,sum)+'</div>';
  html+='<div class="panel chart-panel annual-main"><div class="pn-hd"><h4>'+new Date().getFullYear()+' 年 年度综合经营趋势 · B + C + D + E + F + G</h4><span class="pn-badge">'+new Date().getFullYear()+' 年 · 分月</span></div>'+
    '<p class="pn-sub">按 1–12 月堆叠已录成本：人工 C + 能耗 D + 物料 E + 租金 F + 管理费用 G；折线：销售收入 B 与同月经营结余</p>'+
    '<div class="chart-wrap"><canvas id="chartIntegrated"></canvas></div><div class="integ-strip" id="integStrip">'+stripInner(c,sum,hm)+'</div></div>';

  // ⑥ 分月 2×2 趋势
  html+='<div class="section-hd"><h3><span class="bar"></span>分月趋势 <span class="sec-en">MONTHLY TRENDS · '+new Date().getFullYear()+'</span></h3><span class="note">四图均为 1–12 月分月数据 · 点击图表月份可切换上方"本月经营明细"</span></div>';
  html+='<div class="ob-trend-grid">';
  html+='<div class="panel chart-panel"><div class="pn-hd"><h4>'+new Date().getFullYear()+' 年 人力成本VS销售收入 Summary · 分月趋势</h4><span class="pn-badge">'+new Date().getFullYear()+' 年 · 分月</span></div>'+
    '<div class="chart-wrap"><canvas id="chartRatioTrend"></canvas></div></div>';
  html+='<div class="panel chart-panel"><div class="pn-hd"><h4>'+new Date().getFullYear()+' 年 D 月能耗 · 分月趋势（水 / 电 / 气）</h4><span class="pn-badge">水电气</span></div>'+
    '<div class="chart-wrap"><canvas id="chartEnergyTrend"></canvas></div></div>';
  html+='<div class="panel chart-panel"><div class="pn-hd"><h4>'+new Date().getFullYear()+' 年 E 月物料用量 + 月产出 · 分月趋势</h4><span class="pn-badge">E + B</span></div>'+
    '<div class="chart-wrap"><canvas id="chartMaterialTrend"></canvas></div><div class="e-caption" id="eCaption"></div></div>';
  html+='<div class="panel chart-panel"><div class="pn-hd"><h4>'+new Date().getFullYear()+' 年 G 月管理费用 · 分月趋势（按类别）</h4><span class="pn-badge">分类</span></div>'+
    '<div class="chart-wrap"><canvas id="chartAdminTrend"></canvas></div></div>';
  html+='</div>';

  // ⑦ 彩色汇总看板（保留）
  html+='<div class="section-hd"><h3><span class="bar"></span>彩色指标看板 · 12 个月趋势</h3><span class="note">点击任一指标 → 展开该指标年度数据大图表 · 数值取当前统计月份</span></div>';
  html+='<div class="board-grid" id="boardGrid">'+boardTilesInner(c,sum,hm)+'</div>';

  // ⑧ 汇总明细表（保留联动）
  html+='<div class="card"><div class="card-hd"><h3><span class="bar"></span>按自然月汇总明细</h3><span class="sub">点击表格行可切换大屏月份 · 色块对应上方彩色看板</span></div><div class="table-wrap"><table>';
  html+='<thead><tr class="dt-head"><th>月份</th>';
  BOARD_COLS.slice(0,8).forEach(function(d){ html+='<th class="num"><span class="cdot" style="background:'+d.c+'"></span>'+d.l+'</th>'; });
  html+='</tr></thead><tbody id="summaryTable">';
  var maxBy={}; BOARD_COLS.slice(0,8).forEach(function(d){ maxBy[d.k]=0; });
  months.forEach(function(m){ BOARD_COLS.slice(0,8).forEach(function(d){ maxBy[d.k]=Math.max(maxBy[d.k],d.get(c,sum,m)); }); });
  months.slice().reverse().forEach(function(m){
    html+='<tr data-m="'+m+'"'+(m===hm?' class="row-active"':'')+'><td><b>'+m+'</b></td>';
    BOARD_COLS.slice(0,8).forEach(function(d){
      var v=d.get(c,sum,m), pct=maxBy[d.k]>0?Math.max(3,Math.round(v/maxBy[d.k]*100)):0;
      var txt=d.k==='ratio'?(v!=null?fmt(v,2)+' 元/元':'—'):'¥'+fmt(v,0);
      html+='<td class="num heat" data-col="'+d.k+'"><span class="heat-fill" style="width:'+pct+'%;background:'+d.c+'"></span><span class="heat-txt">'+(txt)+'</span></td>';
    });
    html+='</tr>';
  });
  html+='</tbody></table></div></div>';

  $('content').innerHTML=html;
  initA11y($('content'));
  document.querySelectorAll('#summaryTable tr[data-m]').forEach(function(tr){
    tr.style.cursor='pointer';
    tr.onclick=function(){ setActiveMonth(tr.getAttribute('data-m')); };
  });
  /* 主站内驾驶舱：扫码二维码直达排班站 */
  buildDashQR('qrBoxMain');
  renderCharts();
}

function kpiCard(label,val,sub1,sub2,month,click,cls,color){
  return '<div class="kpi '+(cls||'')+'"'+(click?' onclick="'+click+'"':'')+' style="--kc:'+(color||'var(--brand)')+'">'+
    '<div class="k-top"><span class="k-label">'+label+'</span><span class="k-month">'+esc(month||'—')+'</span></div>'+
    '<div class="k-val">'+val+'</div>'+
    (sub1?'<div class="k-sub1">'+sub1+'</div>':'')+
    (sub2?'<div class="k-sub2">'+sub2+'</div>':'')+
    (click?'<div class="k-more">查看年度分月明细 →</div>':'')+
  '</div>';
}
function kpiGridInner(c,sum,m){
  var EMPTY_PARTS={labor:0,energy:0,material:0,rent:0,admin:0,total:0};
  var cur=(m&&c.parts[m])?c.parts[m]:EMPTY_PARTS;
  var s=m?(sum.byMonth[m]||{revenue:0,labor:0,ratio:null,qty:0,hours:0}):{revenue:0,labor:0,ratio:null,qty:0,hours:0};
  var col=chartColors();
  /* 人力成本VS销售收入 = 销售收入 ÷ 人力成本（每 1 元人力成本创造的销售收入） */
  var sm=s.ratio;
  var rate=s.revenue>0?cur.total/s.revenue*100:null;
  var balance=s.revenue-cur.total;
  var h='';
  h+=kpiCard('当月销售收入','¥'+fmt(s.revenue,2),
    (revMonthsCount(sum)>1?'环比 '+comparePrev(sum,m,'revenue'):'上月无销售数据'),
    '人工成本 ¥'+fmt(s.labor,0)+' · 销售收入 ¥'+fmt(s.revenue,0),m,"openAnnualModal('revenue')",'kpi-accent',col.brand);
  h+=kpiCard('人力成本VS销售收入 Summary',(sm!=null?fmt(sm,2):'—'),
    (sm!=null?'每 1 元人力成本创造 '+fmt(sm,2)+' 元销售收入':'销售收入 ÷ 人力成本'),
    'B 销售收入 ¥'+fmt(s.revenue,0)+' ÷ C 人力成本 ¥'+fmt(s.labor,0),m,"openAnnualModal('ratio')",'',col.cyan);
  h+=kpiCard('HZCPC 运营成本','¥'+fmt(cur.total,2),
    (rate!=null?'成本费用率 '+fmt(rate,1)+'%':'—'),
    '人力 + 能耗 + 物料 + 租金 + 管理',m,'', '',col.warn);
  h+=kpiCard('当月经营结余','¥'+fmt(balance,2),
    (s.revenue>0?'占销售收入 '+fmt(balance/s.revenue*100,1)+'%':'—'),
    '销售收入 − HZCPC 运营成本',m,'','kpi-balance',balance>=0?col.ok:col.danger);
  return h;
}
/** 有销售收入的月份数 */
function revMonthsCount(sum){ return Object.keys(sum.byMonth).filter(function(m){return sum.byMonth[m].revenue>0;}).length; }
/** 环比（相对上一个有收入月份） */
function comparePrev(sum,m,key){
  var ms=Object.keys(sum.byMonth).filter(function(x){return sum.byMonth[x][key]>0;}).sort();
  var i=ms.indexOf(m); if(i<=0)return '—';
  var cur=sum.byMonth[m][key], prev=sum.byMonth[ms[i-1]][key];
  if(!prev)return '—';
  var pct=(cur-prev)/prev*100;
  return (pct>=0?'↑ ':'↓ ')+fmt(Math.abs(pct),1)+'%';
}
function hsMetric(l,v){ return '<div class="hs-metric"><div class="m-l">'+l+'</div><div class="m-v">'+v+'</div></div>'; }

/** 交互式 Summary 内容（可单独刷新） */
function heroInner(c,sum,m){
  var s=sum.byMonth[m]||{revenue:0,labor:0,ratio:null,qty:0,hours:0};
  var hr=s.ratio, av=activeMonths();
  var h='<div class="hs-head"><div><h2><span class="live"></span>人力成本VS销售收入　Summary</h2><div class="hs-desc" style="margin-top:6px">Human Cost vs Sales Revenue · 交互式大屏指标（切换月份请使用页面右上角选择器 / 点击趋势图联动）</div></div>';
  h+='</div>';
  h+='<div class="hs-split"><div class="hs-left">';
  h+='<div class="hs-ratio"><span class="big">'+(hr!=null?fmt(hr,2):'—')+'</span><span class="unit">元/元</span><span class="unit" style="font-weight:500">销售收入 ÷ 人力成本</span></div>';
  h+='<div class="hs-desc">'+(hr!=null?('即每投入 1 元人力成本，创造约 <b style="color:var(--brand)">'+fmt(hr,4)+'</b> 元销售收入；计算公式：B 销售收入 ÷ C 人力成本'):'该月暂无足够的销售收入与出勤数据。')+'</div>';
  h+='<div class="hs-metrics">';
  h+=hsMetric('月销售收入','¥ '+fmt(s.revenue,2));
  h+=hsMetric('月人力成本','¥ '+fmt(s.labor,2));
  h+=hsMetric('产出数量（条）',fmtInt(s.qty||0));
  h+=hsMetric('出勤工时（h）',fmt(s.hours||0,1));
  h+='</div></div>';
  h+=heroPanelInner(c,sum,m);
  h+='</div>';
  h+='<div class="hs-chips">'+av.map(function(x){
    var hasRev=sum.byMonth[x]&&sum.byMonth[x].revenue>0;
    return '<span class="hs-chip'+(x===m?' active':'')+(hasRev?'':' no-data')+'" data-m="'+x+'" onclick="setActiveMonth(\''+x+'\')">'+x+(hasRev?'':' · 无收入')+'</span>';
  }).join('')+'</div>';
  return h;
}

/** 从型号中提取封装大类（用于产品名前缀，贴近"镀别 · 型号"展示） */
function pkgFamily(model){
  var m=String(model||'').match(/(PDFN|QFN|DFN|CDFNSOP|CDF|SSOP|TSSOP|SOIC|LQFP|QFP|BGA|SOT\d+|SOP|TO\d+|CPC|ESOP)/i);
  return m?m[0].toUpperCase():'';
}
/** 某月产品销售收入 TOP5：按型号汇总 B 产出数量 × A 单价，降序取前 5 */
function productTop5(m){
  var pm=priceMap(), agg={};
  (state.data.output||[]).forEach(function(r){
    if(!r||r[0]==null||monthOf(r[0])!==m) return;
    var model=String(r[1]||'').trim(), qty=Number(r[2])||0;
    var price=pm[model];
    if(!model||!qty||price==null) return;
    if(!agg[model]) agg[model]={model:model,qty:0,revenue:0,price:price};
    agg[model].qty+=qty;
    agg[model].revenue+=qty*price;
  });
  return Object.keys(agg).map(function(k){return agg[k];})
    .sort(function(a,b){return b.revenue-a.revenue;}).slice(0,5);
}
/** 产品销售收入 TOP5 排行榜（随选中月份联动） */
function top5Inner(m){
  var list=productTop5(m);
  var head='<div class="section-hd"><h3><span class="bar"></span>'+cnMonth(m)+' 产品销售收入 TOP5</h3>'+
    '<span class="note">按 '+cnMonth(m)+' B 日产出 × A 销售单价汇总 · 取销售收入前 5 名产品</span>'+
    '<span class="month-badge">'+esc(m||'—')+'</span></div>';
  if(!list.length) return head+'<div class="card top5-card"><div class="card-bd"><div class="small muted" style="padding:26px;text-align:center">该月份暂无可计算销售收入的产出数据（需 B 日产出与 A 销售单价匹配）。</div></div></div>';
  var max=list[0].revenue, bars=[chartColors().ok,chartColors().cyan,chartColors().brand,chartColors().warn,chartColors().danger];
  var rows=list.map(function(it,i){
    var pct=max>0?Math.max(3,Math.round(it.revenue/max*100)):0, fam=pkgFamily(it.model), c=bars[i];
    /* 型号本身已含封装大类（如 TO220AB-3）时不再加前缀，避免重复 */
    var prefix=(fam && it.model.toUpperCase().indexOf(fam)!==0)?esc(fam)+' · ':'';
    return '<div class="top5-row">'+
      '<div class="t5-rank r'+(i+1)+'">'+(i+1)+'</div>'+
      '<div class="t5-main"><div class="t5-name"><b>'+prefix+esc(it.model)+'</b></div>'+
      '<div class="t5-sub">单价 ¥'+fmt(it.price,3)+' / 件</div>'+
      '<div class="t5-bar"><span style="width:'+pct+'%;background:linear-gradient(90deg,'+c+'b0,'+c+')"></span></div></div>'+
      '<div class="t5-amt"><b>¥'+fmtInt(Math.round(it.revenue))+'</b><span>'+fmtInt(it.qty)+' 件</span></div>'+
    '</div>';
  }).join('');
  return head+'<div class="card top5-card"><div class="card-bd">'+rows+'</div></div>';
}

/** Summary 右侧图表区：默认日度趋势；点击彩色看板后为该指标的年度 12 个月趋势 */
function heroPanelInner(c,sum,m){
  if(state.boardMetric){
    var d=boardCol(state.boardMetric)||BOARD_COLS[0];
    return '<div class="hs-daily annual"><h4><span>'+d.l+' · 年度 12 个月趋势（'+d.unit+'）</span>'+
      '<span class="hd-btns"><button class="mini-btn" onclick="openAnnualModal(state.boardMetric)">⤢ 放大</button>'+
      '<button class="mini-btn" onclick="closeBoardMetric()">↩ 日度趋势</button></span></h4>'+
      '<div class="chart-wrap"><canvas id="chartHeroAnnual"></canvas></div>'+
      '<div class="annual-summary" id="annualCaption"></div></div>';
  }
  return '<div class="hs-daily"><h4><span>'+(m||'—')+' 日度趋势（万元）</span><span class="muted">B 日产出 × A 单价 ／ C 出勤</span></h4>'+
    '<div class="chart-wrap"><canvas id="chartHeroDaily"></canvas></div></div>';
}

/** 年度趋势图通用绘制（大图表模态 / Summary 右侧共用） */
function makeAnnualChart(canvasId,chartName,c,k,tall){
  var el=$(canvasId); if(!el)return;
  destroyChart(chartName);
  var col=chartColors(), A=annualData(c,k), d=A.col, am=state.activeMonth, months=A.months;
  var isLine=(d.k==='ratio');
  var ds={
    label:d.l+'（'+d.unit+'）', data:A.plot, spanGaps:true,
    backgroundColor:isLine?'rgba(255,107,125,.10)':d.c,
    borderColor:d.c, borderWidth:isLine?2.8:1.5,
    pointRadius:months.map(function(m){return m===am?7:3.2;}),
    pointBackgroundColor:months.map(function(m){return m===am?col.text:d.c;}),
    pointBorderWidth:months.map(function(m){return m===am?2:0;}),
    pointBorderColor:col.grid,
    borderRadius:5, maxBarThickness:tall?48:30,
    borderSkipped:false,
    borderColor2:null
  };
  if(isLine){ ds.type='line'; ds.tension=.32; ds.fill=true; }
  else {
    ds.borderColor=months.map(function(m){return m===am?col.text:'transparent';});
    ds.borderWidth=months.map(function(m){return m===am?2.5:0;});
  }
  delete ds.borderColor2;
  state.charts[chartName]=new Chart(el,{type:isLine?'line':'bar',data:{
    labels:months.map(function(m){return m.slice(2).replace('-','/');}),datasets:[ds]
  },options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    onClick:chartClickFactory(months),
    plugins:{legend:{display:false},tooltip:{callbacks:{
      label:function(ctx){ var v=A.vals[ctx.dataIndex]; return d.l+': '+(v==null?'无数据':d.fmt2(v)); },
      afterLabel:function(ctx){ return months[ctx.dataIndex]+(months[ctx.dataIndex]===am?'（当前统计月）':''); }
    }}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text,maxRotation:0,font:{size:11}}},
      y:{grid:{color:col.grid},ticks:{color:col.text,font:{size:11}},beginAtZero:true,
         title:{display:true,text:d.unit,color:col.text}}}
  }});
}
function renderHeroPanel(c){
  destroyChart('heroDaily'); destroyChart('dailyRatio'); destroyChart('heroAnnual');
  if(state.boardMetric){
    makeAnnualChart('chartHeroAnnual','heroAnnual',c,state.boardMetric,false);
    var cap=$('annualCaption'); if(cap) cap.innerHTML=annualCaption(c,state.boardMetric);
  } else { renderHeroDaily(c); renderDailyRatio(c); }
}
function renderAnnualBig(c){
  var modal=$('annualModal');
  if(!modal||!modal.classList.contains('show')||!state.boardMetric)return;
  makeAnnualChart('chartAnnualBig','annualBig',c,state.boardMetric,true);
}

/** 点击彩色看板指标：展开该指标的年度数据大图表 */
function openBoardMetric(k){
  if(!boardCol(k))return;
  state.boardMetric=k;
  openAnnualModal(k);
  toast('已展开「'+boardCol(k).l+'」年度数据大图表','info');
}
function closeBoardMetric(){
  state.boardMetric=null;
  closeAnnualModal();
}
function openAnnualModal(k){
  if(!state.boardMetric) state.boardMetric=k;
  var c=computeCost(), A=annualData(c,k), d=A.col;
  $('amDot').style.background=d.c;
  $('amTitle').textContent=d.l+' · 年度 12 个月数据大图表';
  $('amSub').textContent=(A.months.length?A.months[0].slice(0,4):'')+' 年度　·　单位：'+d.unit+
    '　·　数据来源：'+d.desc+'　·　点击图柱可切换全局统计月份';
  $('amStats').innerHTML=annualStatsInner(A,c);
  $('amTable').innerHTML=annualTableInner(A);
  $('annualModal').classList.add('show');
  renderAnnualBig(c);
}
function closeAnnualModal(){
  var modal=$('annualModal'); if(modal) modal.classList.remove('show');
  destroyChart('annualBig');
}

/** B+C+D+E+F+G 整合指标条 */
function stripInner(c,sum,m){
  var s=sum.byMonth[m]||{revenue:0}, p=c.parts[m]||{labor:0,energy:0,material:0,rent:0,admin:0,total:0};
  var col=chartColors();
  var items=[
    ['B 销售收入','¥'+fmt(s.revenue,0),col.brand,false],
    ['C 人力成本','¥'+fmt(p.labor,0),col.brand,false],
    ['D 能耗','¥'+fmt(p.energy,0),col.cyan,false],
    ['E 物料','¥'+fmt(p.material,0),col.warn,false],
    ['F+G 租金+管理','¥'+fmt(p.rent+p.admin,0),col.ok,false],
    ['HZCPC 运营成本','¥'+fmt(p.total,0),col.danger,true]
  ];
  return items.map(function(it){return '<div class="strip-item'+(it[3]?' hl':'')+'"><div class="s-l"><span class="dot" style="background:'+(it[3]?'#fff':it[2])+'"></span>'+it[0]+'</div><div class="s-v">'+it[1]+'</div></div>';}).join('');
}

/* ============================================================
   重构驾驶舱组件（参考整合站信息架构）
   ============================================================ */
/** 月份中文标签：2026-09 → 2026年9月 */
function cnMonth(m){ if(!m)return '—'; var p=m.split('-'); return p[0]+'年'+(+p[1])+'月'; }
/** 日度趋势图副标题（无出勤日时避免出现“1–—日”） */
function heroDailySubText(m){
  var d=computeOcc(m).days;
  return cnMonth(m)+(d?' 1–'+d+'日':' 暂无出勤日记录')+'　左图：当日销售收入 / 当日人力成本　右图：每日销售收入 ÷ 人力成本（元/元）';
}
/** 本月经营总览 Banner */
function dashBannerInner(sum,m){
  var s=sum.byMonth[m]||{revenue:0,labor:0}, av=activeMonths();
  var occ=computeOcc(m), complete=occ.filled>=7;
  var updatedTip=complete?'A–G 全部数据栏目均已完成更新':'尚有 '+(7-occ.filled)+' 项数据栏目待更新（当前 '+occ.filled+' / 7）';
  return '<div class="ob-banner"><div class="ob-b-l">'+
    '<div class="ob-kicker">MONTHLY OPERATIONS · '+esc(m||'—')+'</div>'+
    '<div class="ob-title"><span class="live"></span>本月经营总览</div>'+
    '<div class="ob-month">'+cnMonth(m)+'</div>'+
    '<div class="ob-desc">当前月份：<b>'+cnMonth(m)+'</b>。下方指标、日度图、成本构成、产品 TOP 与数据状态均只统计该自然月；年度分月对比在页面下方独立展示。</div>'+
    '</div><div class="ob-b-r">'+
    '<div class="ob-updated '+(complete?'is-ok':'is-warn')+'" title="'+updatedTip+'">'+(complete?'● 本月数据已更新':'○ 本业务数据未完整更新')+'</div>'+
    '<div class="ob-actions">'+
      (canEdit()?'<button class="btn btn-primary" onclick="triggerUpload(\'B\')" title="上传 B 日产出">⇪ 上传数据</button>':'')+
      '<button class="btn btn-ghost" onclick="renderDashboard()" title="刷新数据">↻ 刷新数据</button>'+
      '<button class="btn btn-ghost" onclick="openDashNewTab()" title="新窗口全屏大屏">⛶ 大屏模式</button>'+
    '</div></div></div>';
}
/** 辅助指标条：人工成本 / 工时 / 产出 / 成本费用率 / 完整度 */
function metricsStripInner(c,sum,m){
  var s=sum.byMonth[m]||{revenue:0,labor:0,hours:0,qty:0,ratio:null}, p=c.parts[m]||{total:0};
  var rate=s.revenue>0?p.total/s.revenue*100:null;
  var occ=computeOcc(m);
  function item(label,val,sub,click){
    return '<div class="ms-item'+(click?' ms-click':'')+'"'+(click?' onclick="'+click+'"':'')+'>'+
      '<div class="ms-top"><div class="ms-l">'+label+'</div><span class="ms-month">'+esc(m||'—')+'</span></div>'+
      '<div class="ms-v">'+val+'</div><div class="ms-s">'+sub+'</div></div>';
  }
  return '<div class="metrics-strip">'+
    item('当月人工成本（C）','¥'+fmt(s.labor,0),fmt(s.hours||0,1)+' 小时 · '+fmtInt(occ.days)+' 个出勤日','openAnnualModal(\'labor\')')+
    item('当月出勤工时',fmt(s.hours||0,1)+' h',fmtInt((state.data.attendance||[]).filter(function(r){return r&&monthOf(r[0])===m;}).length)+' 条出勤记录','openAnnualModal(\'labor\')')+
    item('当月产出总量（B）',fmtInt(s.qty||0),fmtInt((state.data.output||[]).filter(function(r){return r&&monthOf(r[0])===m;}).length)+' 条日产出记录','openAnnualModal(\'revenue\')')+
    item('成本费用率',(rate!=null?fmt(rate,1)+'%':'—'),'HZCPC 运营成本 ÷ 销售收入','')+
    item('数据栏目完整度',occ.filled+' / 7',occ.filled===7?'全部栏目已更新':'部分栏目待更新','nav(\'dashboard\')')+
  '</div>';
}
/** 某月出勤天数与 A-G 已更新栏目数 */
function computeOcc(m){
  var seen={};
  (state.data.attendance||[]).forEach(function(r){ if(!r||monthOf(r[0])!==m)return; var d=normDayValue(r[0]); if(d)seen[d]=1; });
  var days=Object.keys(seen).length;
  var filled=0;
  ['prices','output','attendance','energy','material','rent','admin'].forEach(function(k){
    if(k==='prices'){ if((state.data.prices||[]).length) filled++; }
    else if(hasRows(k,m)) filled++;
  });
  return {days:days,filled:filled};
}
/** 运营成本明细表（当月） */
function costTableInner(c,sum,m){
  var s=sum.byMonth[m]||{labor:0}, p=c.parts[m]||{labor:0,energy:0,material:0,rent:0,admin:0,total:0};
  var rows=[['人工成本','C',p.labor],['月能耗','D',p.energy],['月物料用量','E',p.material],['月租金','F',p.rent],['月管理费用','G',p.admin]];
  var total=p.total||1;
  var body=rows.map(function(r){
    var pct=r[2]/total*100;
    return '<tr><td><b>'+r[0]+'</b><span class="ct-code">'+r[1]+'</span></td>'+
      '<td class="num">¥'+fmt(r[2],2)+'</td>'+
      '<td class="num"><div class="ct-bar"><span style="width:'+fmt(pct,1)+'%"></span></div><b>'+fmt(pct,1)+'%</b></td></tr>';
  }).join('');
  return '<div class="ct-wrap"><div class="ct-total"><span>合计</span><b>¥'+fmt(p.total,2)+'</b></div>'+
    '<table class="ct-table"><thead><tr><th>成本项</th><th class="num">'+cnMonth(m)+' 金额</th><th class="num">占比</th></tr></thead><tbody>'+body+
    '<tr class="ct-sum"><td><b>HZCPC 运营成本合计</b></td><td class="num">¥'+fmt(p.total,2)+'</td><td class="num">100%</td></tr>'+
    '</tbody></table></div>';
}
/** 数据更新状态（A-G 当月记录数与更新时间） */
function dataStatusInner(m){
  var meta=[['A','销售单价','主数据'],['B','日产出','日更新'],['C','员工出勤','日更新'],['D','月能耗','月更新'],['E','月物料用量','月更新'],['F','月租金','月更新'],['G','月管理费用','月更新']];
  var keys=['prices','output','attendance','energy','material','rent','admin'];
  var occ=computeOcc(m);
  var body=meta.map(function(x,i){
    var k=keys[i], isA=(k==='prices');
    var rowsN=isA?(state.data.prices||[]).length:(state.data[k]||[]).filter(function(r){return r&&monthOf(r[0])===m;}).length;
    var ok=isA?rowsN>0:hasRows(k,m);
    var when=ok?'已更新':'待更新';
    return '<div class="ds-item'+(ok?'':' ds-pending')+'">'+
      '<div class="ds-letter">'+x[0]+'</div>'+
      '<div class="ds-info"><b>'+x[1]+'</b><span>'+(isA?'主数据 · '+fmtInt(rowsN)+' 个封装形式':cnMonth(m)+' · '+fmtInt(rowsN)+' 条')+'</span></div>'+
      '<div class="ds-meta"><span class="ds-flag">'+(ok?'● 已更新':'○ 待更新')+'</span>'+
      (canEdit()?'<button class="ds-btn" onclick="triggerUpload(\''+k.charAt(0).toUpperCase()+k.slice(1)+'\')" title="上传">⇪</button>':'')+'</div>'+
    '</div>';
  }).join('');
  return '<div class="ds-wrap"><div class="ds-head"><b>'+occ.filled+' / 7</b><span>A 为主数据；B–G 为 '+cnMonth(m)+' 当月数据</span></div>'+body+'</div>';
}
/** 年度分月卡片（带已录N项月份按钮） */
function annualCardsInner(c,sum){
  var months=allYearMonths(), av=activeMonths();
  var rev=0,cost=0,revMonths=0,costMonths=0,revLabor=0;
  months.forEach(function(m){
    if(sum.byMonth[m]&&sum.byMonth[m].revenue>0){rev+=sum.byMonth[m].revenue;revLabor+=sum.byMonth[m].labor||0;revMonths++;}
    if(hasRows('attendance',m)||hasRows('energy',m)||hasRows('material',m)||hasRows('rent',m)||hasRows('admin',m)){
      cost+=(c.parts[m]||{}).total||0; costMonths++;
    }
  });
  var labor=0,lh=0; months.forEach(function(m){labor+=(sum.byMonth[m]||{}).labor||0;lh+=(sum.byMonth[m]||{}).hours||0;});
  var balance=rev&&revMonths?rev-(function(){var t=0;months.forEach(function(m){if(sum.byMonth[m]&&sum.byMonth[m].revenue>0)t+=(c.parts[m]||{}).total||0;});return t;})():0;
  var sm=(rev>0&&revLabor>0)?rev/revLabor:null;
  function card(l,v,sub,color,click){
    return '<div class="an-card'+(click?' an-click':'')+'"'+(click?' onclick="'+click+'"':'')+' style="--ac:'+color+'">'+
      '<div class="an-l">'+l+'</div><div class="an-v">'+v+'</div><div class="an-s">'+sub+'</div></div>';
  }
  return '<div class="an-months">'+months.map(function(m){
    var occ=computeOcc(m);
    return '<button class="an-m'+(m===state.activeMonth?' on':'')+'" onclick="setActiveMonth(\''+m+'\')">'+(+m.split('-')[1])+'月<span>已录'+occ.filled+'项</span></button>';
  }).join('')+'</div>'+
  '<div class="an-cards">'+
    card('年度销售收入','¥'+fmt(rev,0),'按自然月相加 · '+revMonths+' 个月有收入录入',chartColors().brand,'openAnnualModal(\'revenue\')')+
    card('年度人力成本','¥'+fmt(labor,0),fmt(lh,1)+' 小时 · '+fmtInt((state.data.attendance||[]).length)+' 条记录',chartColors().cyan,'openAnnualModal(\'labor\')')+
    card('年度累计运营成本','¥'+fmt(cost,0),'人工+能耗+物料+租金+管理 · '+costMonths+' 个月',chartColors().warn,'')+
    card('收入月经营结余','¥'+fmt(balance,0),'仅有销售收入的月份对比',chartColors().danger,'')+
    card('人力成本VS销售收入',(sm!=null?fmt(sm,2):'—'),'销售收入 ÷ 人力成本（元/元）',chartColors().ok,'openAnnualModal(\'ratio\')')+
  '</div>';
}
/** 切换大屏月份（交互入口）：所有区域统一联动 */
function setActiveMonth(m){
  if(!m) return;
  state.activeMonth=m;
  var c=computeCost(), sum=c.summary;
  var setHtml=function(id,html){ var el=$(id); if(el) el.innerHTML=html; };
  setHtml('ghMonth',monthHeadInner(m));
  setHtml('dashBanner',dashBannerInner(sum,m));
  setHtml('mhBadge',cnMonth(m));
  setHtml('monthlySecEn','MONTHLY OVERVIEW · '+esc(m));
  setHtml('kpiGrid',kpiGridInner(c,sum,m));
  setHtml('metricsStrip',metricsStripInner(c,sum,m));
  setHtml('heroDailyTitle',cnMonth(m)+' 日度趋势 · 人力成本VS销售收入 Summary');
  setHtml('heroDailyBadge',cnMonth(m));
  setHtml('heroDailySub',heroDailySubText(m));
  setHtml('costDonutTitle',cnMonth(m)+' HZCPC 运营成本构成');
  setHtml('costDonutBadge',cnMonth(m));
  setHtml('costDonutSub',cnMonth(m)+' · 人工 + 能耗 + 物料 + 租金 + 管理费用');
  setHtml('costTableTitle',cnMonth(m)+' 运营成本明细');
  setHtml('costTable',costTableInner(c,sum,m));
  setHtml('top5Box',top5Inner(m));
  setHtml('dataStatusTitle',cnMonth(m)+' 数据更新状态');
  setHtml('dataStatus',dataStatusInner(m));
  setHtml('annualCards',annualCardsInner(c,sum));
  setHtml('integStrip',stripInner(c,sum,m));
  setHtml('boardGrid',boardTilesInner(c,sum,m));
  /* 年度卡片月份高亮 */
  document.querySelectorAll('.an-m').forEach(function(b){ b.classList.toggle('on',b.textContent.indexOf((+m.split('-')[1])+'月')===0); });
  document.querySelectorAll('#summaryTable tr[data-m]').forEach(function(tr){ tr.classList.toggle('row-active',tr.getAttribute('data-m')===m); });
  renderHeroDaily(c); renderDailyRatio(c); renderRatioTrend(c); renderCostDonut(c); renderIntegrated(c); renderAnnualBig(c);
  // 年度大图表模态打开时，同步刷新统计条与明细表的高亮
  var modal=$('annualModal');
  if(modal&&modal.classList.contains('show')&&state.boardMetric){
    var A=annualData(c,state.boardMetric);
    $('amStats').innerHTML=annualStatsInner(A);
    $('amTable').innerHTML=annualTableInner(A);
  }
}
function shiftMonth(delta){
  var all=allYearMonths(); if(!all.length)return;
  var i=all.indexOf(state.activeMonth); if(i<0)i=all.length-1;
  setActiveMonth(all[Math.max(0,Math.min(all.length-1,i+delta))]);
}

/* ---------- 图表 ---------- */
function renderCharts(){
  if(state.page!=='dashboard')return;
  var c=computeCost();
  renderHeroDaily(c);
  renderDailyRatio(c);
  renderRatioTrend(c);
  renderEnergyTrend(c);
  renderMaterialTrend(c);
  renderAdminTrend(c);
  renderIntegrated(c);
  renderCostDonut(c);
  renderAnnualBig(c);
}
function chartClickFactory(months){
  return function(evt,els){
    var idx=-1;
    if(els&&els.length) idx=els[0].index;
    else if(this.scales&&this.scales.x&&evt){
      // 未命中图柱时，按横坐标定位最近月份
      var v=this.scales.x.getValueForPixel(evt.x);
      if(typeof v==='number') idx=Math.round(v);
      else if(typeof v==='string') idx=months.indexOf(v);
    }
    if(idx<0||idx>=months.length)return;
    var m=months[idx];
    if(!m)return;
    if(!activeMonths().length){ toast('暂无可切换的月份','info'); return; }
    // 延后到下一帧，避免在当前点击事件中销毁图表导致 Chart.js 事件对象失效
    setTimeout(function(){ setActiveMonth(m); }, 0);
  };
}
function destroyChart(name){ if(state.charts[name]){ try{state.charts[name].destroy();}catch(e){} } }

/** 交互大屏内的日度趋势 */
function renderHeroDaily(c){
  var el=document.getElementById('chartHeroDaily'); if(!el)return;
  destroyChart('heroDaily');
  var col=chartColors(), m=state.activeMonth, ds=dailySeries(m);
  var empty=!ds.days.length;
  var short=ds.days.map(function(d){return d.slice(8)+'日';});
  state.charts.heroDaily=new Chart(el,{type:'bar',data:{labels:short,datasets:[
    {label:'日销售收入',data:ds.rev,backgroundColor:col.brand,borderRadius:5,maxBarThickness:28,order:2,yAxisID:'y'},
    {label:'日人力成本',data:ds.lab,backgroundColor:col.warn,borderRadius:5,maxBarThickness:28,order:2,yAxisID:'y'},
    {label:'销售收入 ÷ 人力成本',type:'line',yAxisID:'y1',data:ds.ratio,borderColor:col.danger,backgroundColor:col.danger,
      pointRadius:3.8,pointHoverRadius:5.5,tension:.3,fill:false,borderWidth:2.8,spanGaps:true,order:1}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{position:'bottom',labels:{color:col.text,boxWidth:11,font:{size:11},padding:10}},
      title:{display:empty,text:'该月暂无日度数据',color:col.text,font:{size:12}},
      tooltip:{callbacks:{label:function(ctx){
        if(ctx.dataset.yAxisID==='y1'){
          if(ctx.parsed.y==null)return ctx.dataset.label+': —';
          return ctx.dataset.label+': '+fmt(ctx.parsed.y,4)+' 元/元（每投入 1 元人力成本创造 '+fmt(ctx.parsed.y,2)+' 元销售收入）';
        }
        return ctx.dataset.label+': ¥'+fmt(ctx.parsed.y*10000,0);
      }}}},
    scales:{x:{stacked:false,grid:{color:col.grid},ticks:{color:col.text,maxTicksLimit:10,font:{size:11}}},
      y:{stacked:false,position:'left',grid:{color:col.grid},ticks:{color:col.text,font:{size:11},callback:function(v){return v+'万';}},beginAtZero:true,
         title:{display:true,text:'金额（万元）',color:col.text}},
      y1:{position:'right',grid:{drawOnChartArea:false},ticks:{color:col.text,font:{size:11},callback:function(v){return fmt(v,2);}},beginAtZero:true,
         title:{display:true,text:'销售收入 ÷ 人力成本（元/元）',color:col.text}}}
  }});
}

/** 每日 销售收入 ÷ 人力成本 独立日趋势图（结果按天展示） */
function renderDailyRatio(c){
  var el=document.getElementById('chartDailyRatio'); if(!el)return;
  destroyChart('dailyRatio');
  var col=chartColors(), m=state.activeMonth, ds=dailySeries(m);
  var empty=!ds.days.length;
  var labels=ds.days.map(function(d){ return (+d.slice(8))+'日'; });
  state.charts.dailyRatio=new Chart(el,{type:'line',data:{labels:labels,datasets:[{
    label:'销售收入 ÷ 人力成本（元/元）',data:ds.ratio,borderColor:col.danger,backgroundColor:col.danger+'1a',
    borderWidth:3,pointRadius:3.8,pointHoverRadius:6,pointBackgroundColor:col.danger,pointBorderColor:col.danger,
    fill:true,tension:.32,spanGaps:true
  }]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{display:false},title:{display:empty,text:'该月暂无日度销售收入 / 人力成本数据',color:col.text,font:{size:12}},
      tooltip:{callbacks:{label:function(ctx){
        if(ctx.parsed.y==null)return '销售收入 ÷ 人力成本: —';
        return '销售收入 ÷ 人力成本: '+fmt(ctx.parsed.y,4)+' 元/元（每投入 1 元人力成本创造 '+fmt(ctx.parsed.y,2)+' 元销售收入）';
      }}}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text,maxTicksLimit:10,font:{size:11}}},
      y:{beginAtZero:true,grid:{color:col.grid},ticks:{color:col.text,font:{size:11},callback:function(v){return fmt(v,2);}},
         title:{display:true,text:'销售收入 ÷ 人力成本（元/元）',color:col.text}}}
  }});
}

/** 年度分月趋势：收入柱 + 人力柱 + 比值线（双轴） */
function renderRatioTrend(c){
  var el=document.getElementById('chartRatioTrend'); if(!el)return;
  destroyChart('ratioTrend');
  var col=chartColors(), sum=c.summary, months=allYearMonths(), am=state.activeMonth;
  function val(m,k){ return sum.byMonth[m]&&sum.byMonth[m][k]>0?+(sum.byMonth[m][k]/10000).toFixed(2):null; }
  var rev=months.map(function(m){return val(m,'revenue');});
  var lab=months.map(function(m){return val(m,'labor');});
  var ratio=months.map(function(m){
    var s=sum.byMonth[m]; return s&&s.ratio!=null?+(s.ratio).toFixed(4):null;
  });
  state.charts.ratioTrend=new Chart(el,{type:'bar',data:{labels:months.map(function(m){return m.slice(2).replace('-','/');}),datasets:[
    {label:'销售收入（万元）',data:rev,backgroundColor:col.brand,borderRadius:5,maxBarThickness:26,order:3},
    {label:'人力成本（万元）',data:lab,backgroundColor:col.warn,borderRadius:5,maxBarThickness:26,order:2},
    {label:'销售收入 ÷ 人力成本（元/元）',type:'line',yAxisID:'y1',data:ratio,borderColor:col.danger,backgroundColor:col.danger,
      tension:.32,borderWidth:2.6,pointRadius:months.map(function(m){return m===am?6:3.5;}),
      pointBackgroundColor:months.map(function(m){return m===am?col.grid:col.danger;}),
      pointBorderWidth:months.map(function(m){return m===am?3:0;}),order:1,spanGaps:true}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},onClick:chartClickFactory(months),
    plugins:{legend:{labels:{color:col.text}},tooltip:{callbacks:{label:function(ctx){
      if(ctx.dataset.yAxisID==='y1')return ctx.dataset.label+': '+fmt(ctx.parsed.y,4)+' 元/元';
      return ctx.dataset.label+': '+fmt(ctx.parsed.y,2)+' 万元';
    }}}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text,maxRotation:0}},
      y:{grid:{color:col.grid},ticks:{color:col.text},beginAtZero:true,title:{display:true,text:'金额（万元）',color:col.text}},
      y1:{position:'right',grid:{drawOnChartArea:false},ticks:{color:col.text,callback:function(v){return fmt(v,2);}},beginAtZero:true,title:{display:true,text:'销售收入 ÷ 人力成本（元/元）',color:col.text}}}
  }});
}

/** D 月能耗：按类别堆叠 */
function renderEnergyTrend(c){
  var el=document.getElementById('chartEnergyTrend'); if(!el)return;
  destroyChart('energyTrend');
  var col=chartColors(), months=allYearMonths(), cats=['自来水','再生水','电','蒸汽'];
  var palette=[col.brand,col.cyan,col.warn,col.danger];
  var sets=cats.map(function(cat,i){
    return {label:cat,data:months.map(function(m){
      if(!hasRows('energy',m))return null;
      var v=(state.data.energy||[]).filter(function(r){return monthOf(r[0])===m&&String(r[1])===cat;})
        .reduce(function(s,r){return s+(Number(r[2])||0);},0);
      return +(v/10000).toFixed(2);
    }),backgroundColor:palette[i],borderRadius:3,maxBarThickness:30};
  });
  state.charts.energyTrend=new Chart(el,{type:'bar',data:{labels:months.map(function(m){return m.slice(5)+'月';}),datasets:sets},
    options:stackedOpts(col,'万元',function(ctx){return ctx.dataset.label+': '+fmt(ctx.parsed.y,2)+' 万元';})});
}

/** E 月物料成本 + 月产出（双轴） */
function renderMaterialTrend(c){
  var el=document.getElementById('chartMaterialTrend'); if(!el)return;
  destroyChart('materialTrend');
  var col=chartColors(), sum=c.summary, months=allYearMonths();
  var mat=months.map(function(m){
    if(!hasRows('material',m))return null;
    return +((state.data.material||[]).filter(function(r){return monthOf(r[0])===m;})
      .reduce(function(s,r){return s+(Number(r[1])||0);},0)/10000).toFixed(2);
  });
  var qty=months.map(function(m){
    if(!hasRows('output',m)||!sum.byMonth[m])return null;
    return +(sum.byMonth[m].qty/10000).toFixed(2);
  });
  // 月产出改为柱状（与物料成本并列），即便单月有数据也能清晰可见
  state.charts.materialTrend=new Chart(el,{type:'bar',data:{labels:months.map(function(m){return m.slice(5)+'月';}),datasets:[
    {label:'物料成本（万元）',data:mat,backgroundColor:col.warn,borderRadius:4,maxBarThickness:22,yAxisID:'y',order:2},
    {label:'月产出（万条）',data:qty,backgroundColor:col.cyan,borderRadius:4,maxBarThickness:22,yAxisID:'y1',order:1}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{color:col.text,boxWidth:11,font:{size:10}}},tooltip:{callbacks:{label:function(ctx){
      return ctx.dataset.label+': '+fmt(ctx.parsed.y,2)+(ctx.dataset.yAxisID==='y'?' 万元':' 万条');
    }}}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text,font:{size:10}}},
      y:{position:'left',grid:{color:col.grid},ticks:{color:col.text,font:{size:10}},beginAtZero:true,title:{display:true,text:'物料 万元',color:col.warn}},
      y1:{position:'right',grid:{drawOnChartArea:false},ticks:{color:col.text,font:{size:10}},beginAtZero:true,title:{display:true,text:'产出 万条',color:col.cyan}}}
  }});
  // 月产出汇总说明
  var cap=document.getElementById('eCaption');
  if(cap){
    var withQty=months.filter(function(m){return qty[months.indexOf(m)]!=null;});
    var totalAll=Object.keys(sum.byMonth).reduce(function(s,m){return s+(sum.byMonth[m].qty||0);},0);
    cap.innerHTML='月产出合计 <b>'+fmtInt(totalAll)+' 条</b>（'+fmt(totalAll/10000,2)+' 万条）'+
      (withQty.length?'　·　有产出月份：'+withQty.map(function(m){return m.slice(5)+'月';}).join('、'):'　·　暂无产出数据');
  }
}

/** G 月管理费用 */
function renderAdminTrend(c){
  var el=document.getElementById('chartAdminTrend'); if(!el)return;
  destroyChart('adminTrend');
  var col=chartColors(), months=allYearMonths();
  var data=months.map(function(m){
    if(!hasRows('admin',m))return null;
    return +((state.data.admin||[]).filter(function(r){return monthOf(r[0])===m;})
      .reduce(function(s,r){return s+(Number(r[1])||0);},0)/10000).toFixed(2);
  });
  state.charts.adminTrend=new Chart(el,{type:'line',data:{labels:months.map(function(m){return m.slice(5)+'月';}),datasets:[
    {label:'管理费用（万元）',data:data,borderColor:col.ok,backgroundColor:'rgba(26,168,116,.14)',
      fill:true,tension:.3,pointRadius:3.5,borderWidth:2.4,spanGaps:true}
  ]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{color:col.text,boxWidth:11,font:{size:10}}},tooltip:{callbacks:{label:function(ctx){
      return '管理费用: '+fmt(ctx.parsed.y,2)+' 万元';
    }}}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text,font:{size:10}}},
      y:{grid:{color:col.grid},ticks:{color:col.text,font:{size:10},callback:function(v){return v+'万';}},beginAtZero:true}}
  }});
}

/** B+C+D+E+F+G 整合趋势：成本堆叠 + 收入线 */
function renderIntegrated(c){
  var el=document.getElementById('chartIntegrated'); if(!el)return;
  destroyChart('integrated');
  var col=chartColors(), sum=c.summary, months=allYearMonths();
  function series(m,key,moduleKey){
    if(!hasRows(moduleKey,m))return null;
    var v;
    if(key==='labor') v=(sum.byMonth[m]||{}).labor||0;
    else if(key==='revenue') v=(sum.byMonth[m]||{}).revenue||0;
    else v=(c.parts[m]||{})[key]||0;
    return +(v/10000).toFixed(2);
  }
  var comps=[['人力成本','labor','attendance',col.brand],['能耗','energy','energy',col.cyan],
             ['物料','material','material',col.warn],['租金','rent','rent',col.ok],['管理费用','admin','admin',col.danger]];
  var sets=comps.map(function(x){return {label:x[0],data:months.map(function(m){return series(m,x[1],x[2]);}),
    backgroundColor:x[3],borderRadius:3,maxBarThickness:34,stack:'cost',order:2,
    borderColor:months.map(function(m){return m===state.activeMonth?col.text:'transparent';}),
    borderWidth:months.map(function(m){return m===state.activeMonth?2:0;})};});
  sets.push({label:'销售收入（万元）',type:'line',data:months.map(function(m){return series(m,'revenue','output');}),
    borderColor:col.text,backgroundColor:col.text,tension:.3,pointRadius:3.5,borderWidth:2.4,borderDash:[5,4],spanGaps:true,order:1});
  state.charts.integrated=new Chart(el,{type:'bar',data:{labels:months.map(function(m){return m.slice(2).replace('-','/');}),datasets:sets},
    options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},onClick:chartClickFactory(months),
      plugins:{legend:{labels:{color:col.text,boxWidth:11,font:{size:10}}},tooltip:{callbacks:{
        label:function(ctx){return ctx.dataset.label+': '+fmt(ctx.parsed.y,2)+' 万元';},
        footer:function(items){
          var i=items[0].dataIndex, m=months[i], p=c.parts[m]||{};
          return 'HZCPC 运营成本合计: ¥'+fmt(p.total,0);
        }
      }}},
      scales:{x:{stacked:true,grid:{color:col.grid},ticks:{color:col.text,maxRotation:0}},
        y:{stacked:true,grid:{color:col.grid},ticks:{color:col.text},beginAtZero:true,title:{display:true,text:'万元',color:col.text}}}
    }});
}

/** 选中月份成本构成环图 */
function renderCostDonut(c){
  var el=document.getElementById('chartCostDonut'); if(!el)return;
  destroyChart('costDonut');
  var col=chartColors(), m=state.activeMonth, p=m?c.parts[m]:null;
  var vals=p?[p.labor,p.energy,p.material,p.rent,p.admin]:[0,0,0,0,0];
  state.charts.costDonut=new Chart(el,{type:'doughnut',data:{
    labels:['人力成本','能耗','物料','租金','管理费用'],
    datasets:[{data:vals,backgroundColor:[col.brand,col.cyan,col.warn,col.ok,col.danger],borderWidth:2,borderColor:col.grid}]
  },options:{responsive:true,maintainAspectRatio:false,cutout:'58%',radius:'60%',layout:{padding:{top:4,bottom:2,left:6,right:6}},plugins:{
    legend:{position:'bottom',align:'center',labels:{color:col.text,boxWidth:8,boxHeight:8,font:{size:9.5},padding:6}},
    title:{display:true,text:(m||'—')+' 成本构成 · 合计 ¥'+fmt(p?p.total:0,0),color:col.text,font:{size:11},padding:{bottom:5}}
  }}});
}

function stackedOpts(col,unit,labelCb){
  return {responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{color:col.text,boxWidth:11,font:{size:10}}},tooltip:{callbacks:{label:labelCb}}},
    scales:{x:{stacked:true,grid:{color:col.grid},ticks:{color:col.text,font:{size:10}}},
      y:{stacked:true,grid:{color:col.grid},ticks:{color:col.text,font:{size:10}},beginAtZero:true}}};
}
function chartOpts(col,unit){
  return {responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},
    plugins:{legend:{labels:{color:col.text}},tooltip:{callbacks:{label:function(c){return c.dataset.label+': '+c.parsed.y+' '+unit;}}}},
    scales:{x:{grid:{color:col.grid},ticks:{color:col.text}},y:{grid:{color:col.grid},ticks:{color:col.text},beginAtZero:true}}};
}
/* ============================================================
   模块页面 A-G
   ============================================================ */
function renderModule(key){
  var m=MODULES[key], d=state.data;
  var rows=d[dk(key)]||[];
  var meta=moduleMeta(key);
  var html='';
  html+='<div class="module-head"><div class="mh-left"><div class="module-letter">'+key+'</div><div><h2>'+m.name+'</h2><p>'+m.desc+'</p></div></div>';
  html+='<div style="display:flex;gap:8px">';
  if(canEdit()) html+='<button class="btn btn-primary update-btn" onclick="updateModule(\''+key+'\')">↑ 更新数据</button>';
  if(canExport()) html+='<button class="btn btn-ghost" onclick="exportModule(\''+key+'\')" title="导出当前模块数据为 CSV">↓ 导出</button>';
  html+='</div></div>';

  html+='<div class="two-col">';
  // 左：上传 & 说明
  html+='<div>';
  html+='<div class="card"><div class="card-hd"><h3><span class="bar"></span>数据上传 / 录入</h3></div><div class="card-bd">';
  html+='<div class="upload-zone" id="uz'+key+'" onclick="triggerUpload(\''+key+'\')" ondragover="dragOver(event,\''+key+'\')" ondragleave="dragLeave(event,\''+key+'\')" ondrop="dropFile(event,\''+key+'\')">';
  html+='<div class="uz-ico">⇪</div><b>点击上传文件</b><small>或拖拽文件到此处 · 不限格式，Excel / CSV / 文本均可，无需按模板</small>';
  html+='<div class="file-info" id="fi'+key+'"></div></div>';
  html+='<input type="file" id="file'+key+'" style="display:none" onchange="onFileChange(event,\''+key+'\')">';
  html+='<div style="display:flex;gap:8px;margin-top:12px"><button class="btn btn-ghost" style="flex:1" onclick="openManual(\''+key+'\')">✎ 手动录入</button><button class="btn btn-ghost" style="flex:1" onclick="downloadTemplate(\''+key+'\')">↓ 模板</button></div>';
  html+='<div class="divider"></div><div class="small muted"><b style="color:var(--sub)">字段格式：</b><br>'+meta.format+'</div>';
  html+='<div class="small" style="margin-top:10px;padding:9px 10px;border-radius:8px;background:var(--panel-2);border:1px solid var(--border);color:var(--sub)"><b>合并规则：</b>按「'+mergeHintFor(key)+'」匹配——相同值覆盖原记录，新月份 / 新日期 / 新外型自动追加，不会覆盖其他月份数据；保存后自动重算收入、成本与年度汇总。</div>';
  html+='</div></div>';
  html+='<div class="card" style="margin-top:16px"><div class="card-hd"><h3><span class="bar"></span>统计概览</h3></div><div class="card-bd" id="stat'+key+'">'+moduleStats(key)+'</div></div>';
  html+='</div>';
  // 右：数据表
  html+='<div class="card"><div class="card-hd"><h3><span class="bar"></span>数据预览</h3><span class="sub">共 '+rows.length+' 条记录</span></div>';
  html+='<div class="table-wrap"><table><thead><tr>'+meta.headers.map(function(h){return '<th'+(h.num?' class="num"':'')+'>'+h.t+'</th>';}).join('')+'</tr></thead><tbody>';
  var show=rows.slice(-300).reverse();
  if(!show.length) html+='<tr><td colspan="'+meta.headers.length+'" style="text-align:center;padding:40px;color:var(--muted)">暂无数据，请上传或手动录入</td></tr>';
  show.forEach(function(r){
    html+='<tr>'+meta.cells(r).map(function(c,i){return '<td'+(meta.headers[i].num?' class="num"':'')+'>'+c+'</td>';}).join('')+'</tr>';
  });
  html+='</tbody></table></div></div>';
  html+='</div>';
  $('content').innerHTML=html;
}

function mergeHintFor(key){
  return {A:'封装形式',B:'日期 + 封装外型',C:'日期',D:'月份 + 类别',E:'月份',F:'月份',G:'月份'}[key]||'记录键';
}
function moduleMeta(key){
  switch(key){
    case 'A': return {
      format:'封装形式, 含税单价　（也兼容原表：序号,镀别,封装形式,单价,备注）',
      headers:[{t:'封装形式'},{t:'含税单价(13%)',num:true}],
      cells:function(r){ return [esc(r[0]), '¥'+fmt(r[1],4)]; }
    };
    case 'B': return {
      format:'日期, 封装外型, 产出数量　（日期格式 YYYY-MM-DD）',
      headers:[{t:'日期'},{t:'封装外型'},{t:'产出数量',num:true},{t:'匹配单价',num:true},{t:'销售收入',num:true}],
      cells:function(r){ var pm=priceMap(); var p=pm[String(r[1]||'').trim()]; return [esc(r[0]),esc(r[1]),fmtInt(r[2]), p!=null?'¥'+fmt(p,4):'<span class="tag-pill o">未匹配</span>', p!=null?'¥'+fmt((Number(r[2])||0)*p,2):'—']; }
    };
    case 'C': return {
      format:'日期, 出勤工时, 单位小时成本　（日期格式 YYYY-MM-DD）',
      headers:[{t:'日期'},{t:'出勤工时(h)',num:true},{t:'单位小时成本',num:true},{t:'日人力成本',num:true}],
      cells:function(r){ return [esc(r[0]),fmt(r[1],1),'¥'+fmt(r[2],2),'¥'+fmt((Number(r[1])||0)*(Number(r[2])||0),2)]; }
    };
    case 'D': return {
      format:'月份, 类别, 费用(元)　（月份格式 YYYY-MM；类别：自来水/再生水/电/蒸汽）',
      headers:[{t:'月份'},{t:'类别'},{t:'费用(元)',num:true}],
      cells:function(r){ return [esc(r[0]),'<span class="tag-pill b">'+esc(r[1])+'</span>','¥'+fmt(r[2],2)]; }
    };
    case 'E': return {
      format:'月份, 物料成本(元)　（月份格式 YYYY-MM）',
      headers:[{t:'月份'},{t:'物料成本(元)',num:true}],
      cells:function(r){ return [esc(r[0]),'¥'+fmt(r[1],2)]; }
    };
    case 'F': return {
      format:'月份, 租金(元)　（月份格式 YYYY-MM）',
      headers:[{t:'月份'},{t:'月租金(元)',num:true}],
      cells:function(r){ return [esc(r[0]),'¥'+fmt(r[1],2)]; }
    };
    case 'G': return {
      format:'月份, 管理费用(元)　（月份格式 YYYY-MM；已含辅助人力成本+管理费用）',
      headers:[{t:'月份'},{t:'管理费用(元)',num:true}],
      cells:function(r){ return [esc(r[0]),'¥'+fmt(r[1],2)]; }
    };
  }
}
function moduleStats(key){
  var rows=state.data[dk(key)]||[], h='';
  h+='<div class="info-line"><span>记录条数</span><b>'+rows.length+'</b></div>';
  if(key==='A'){
    var pm=priceMap(); h+='<div class="info-line"><span>唯一型号数</span><b>'+Object.keys(pm).length+'</b></div>';
    h+='<div class="info-line"><span>价格区间</span><b>¥'+fmt(Math.min.apply(null,Object.values(pm)),2)+' ~ ¥'+fmt(Math.max.apply(null,Object.values(pm)),2)+'</b></div>';
  } else if(key==='B'){
    var qty=rows.reduce(function(s,r){return s+(Number(r[2])||0);},0);
    var pm2=priceMap(), rev=rows.reduce(function(s,r){return s+(Number(r[2])||0)*(pm2[String(r[1]||'').trim()]||0);},0);
    h+='<div class="info-line"><span>总产出数量</span><b>'+fmtInt(qty)+' 条</b></div>';
    h+='<div class="info-line"><span>估算销售收入</span><b style="color:var(--brand)">¥'+fmt(rev,0)+'</b></div>';
  } else if(key==='C'){
    var hrs=rows.reduce(function(s,r){return s+(Number(r[1])||0);},0);
    h+='<div class="info-line"><span>总出勤工时</span><b>'+fmt(hrs,1)+' h</b></div>';
    h+='<div class="info-line"><span>总人力成本</span><b>¥'+fmt(rows.reduce(function(s,r){return s+(Number(r[1])||0)*(Number(r[2])||0);},0),0)+'</b></div>';
  } else if(key==='D'){
    var byCat={}; rows.forEach(function(r){byCat[r[1]]=(byCat[r[1]]||0)+(Number(r[2])||0);});
    Object.keys(byCat).forEach(function(k){ h+='<div class="info-line"><span>'+esc(k)+'</span><b>¥'+fmt(byCat[k],0)+'</b></div>'; });
  } else {
    var sum=rows.reduce(function(s,r){return s+(Number(r[r.length-1])||0);},0);
    h+='<div class="info-line"><span>累计金额</span><b style="color:var(--brand)">¥'+fmt(sum,0)+'</b></div>';
  }
  h+='<div class="divider"></div><div class="small muted">最后更新：'+esc((state.data.updatedAt&&state.data.updatedAt[key])||'初始导入')+'</div>';
  return h;
}

/* ---------- A-G 数据合并规则：按月份 / 日期维度追加与覆盖 ---------- */
function normMergeDate(v){
  return normDayValue(v);
}
function normMergeMonth(v){
  return normMonthValue(v);
}
function normMergeRow(key,r){
  if(!r||!r.length) return null;
  function text(v){ return v==null?'':String(v).trim(); }
  if(key==='A') return [text(r[0]), numValue(r[1])];
  if(key==='B') return [normMergeDate(r[0]), text(r[1]), numValue(r[2])];
  if(key==='C') return [normMergeDate(r[0]), numValue(r[1]), hourRateValue(r[2])];
  if(key==='D') return [normMergeMonth(r[0]), text(r[1]), numValue(r[2])];
  return [normMergeMonth(r[0]), numValue(r[1])];
}
function mergeRowKey(key,r){
  if(key==='A') return r[0];
  if(key==='B') return r[0]+'|'+r[1];
  if(key==='C') return r[0];
  if(key==='D') return r[0]+'|'+r[1];
  return r[0];
}
function mergeRowValid(key,r){
  if(!r) return false;
  if(key==='A') return r[0]!=='' && isFinite(r[1]);
  if(key==='B') return /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && r[1]!=='' && isFinite(r[2]);
  if(key==='C') return /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && isFinite(r[1]) && isFinite(r[2]);
  if(key==='D') return /^\d{4}-\d{2}$/.test(r[0]) && r[1]!=='' && isFinite(r[2]);
  return /^\d{4}-\d{2}$/.test(r[0]) && isFinite(r[1]);
}
/** 合并录入数据：同键覆盖，新键追加；其他月份/日期及既有记录保持不变 */
function mergeModuleRows(key,existing,incoming){
  var rows=[], map={}, stats={added:0,updated:0,total:0};
  /* 既有数据原样保留（不删除重复历史记录）；映射键指向首次出现位置（兼容 A 表首次匹配口径） */
  (existing||[]).forEach(function(r){
    var row=normMergeRow(key,r);
    if(!mergeRowValid(key,row)) return;
    var k=mergeRowKey(key,row);
    if(map[k]===undefined) map[k]=rows.length;
    rows.push(row);
  });
  (incoming||[]).forEach(function(r){
    var row=normMergeRow(key,r);
    if(!mergeRowValid(key,row)) return;
    var k=mergeRowKey(key,row);
    if(map[k]!==undefined){ rows[map[k]]=row; stats.updated++; }
    else { map[k]=rows.length; rows.push(row); stats.added++; }
  });
  if(key!=='A'){
    var catOrder={'自来水':1,'再生水':2,'电':3,'蒸汽':4};
    rows.sort(function(a,b){
      if(a[0]!==b[0]) return a[0]<b[0]?-1:1;
      if(key==='B') return String(a[1]).localeCompare(String(b[1]),'zh-CN');
      if(key==='D'){
        var ca=catOrder[a[1]]||99, cb=catOrder[b[1]]||99;
        if(ca!==cb) return ca-cb;
        return String(a[1]).localeCompare(String(b[1]),'zh-CN');
      }
      return 0;
    });
  }
  stats.total=rows.length;
  return {rows:rows,stats:stats};
}

/* ---------- 更新流程 ---------- */
async function updateModule(key){
  if(!canEdit()){ toast('当前账号只读，无更新权限','error'); return; }
  var pending=state.pending[key];
  if(!pending||!pending.length){ toast('请先上传文件或手动录入数据','error'); return; }
  if(CLOUD.saving){ toast('正在保存，请稍候…','info'); return; }
  var merged=mergeModuleRows(key,state.data[dk(key)]||[],pending);
  var prevRows=state.data[dk(key)];
  var prevUpdated=Object.assign({}, state.data.updatedAt||{});
  state.data[dk(key)]=merged.rows;
  state.data.updatedAt=state.data.updatedAt||{};
  state.data.updatedAt[key]=new Date().toLocaleString('zh-CN');
  state.data.updatedAt._all=state.data.updatedAt[key];
  CLOUD.saving=true;
  try{
    await saveData();
    state.pending[key]=null;
    Object.keys(state.charts).forEach(function(k){ try{state.charts[k].destroy();}catch(e){} });
    state.charts={};
    toast(MODULES[key].name+' 已合并并同步：新增 '+merged.stats.added+' 条，覆盖 '+merged.stats.updated+' 条，共 '+merged.stats.total+' 条；月度与年度汇总已重算');
    render();
  }catch(e){
    state.data[dk(key)]=prevRows;
    state.data.updatedAt=prevUpdated;
    handleSaveConflict(e);
  }finally{ CLOUD.saving=false; }
}

/* ---------- 上传处理 ---------- */
function triggerUpload(key){ if(!canEdit()){toast('当前账号只读，无上传权限','error');return;} $('file'+key).click(); }
function dragOver(e,key){ e.preventDefault(); $('uz'+key).classList.add('drag'); }
function dragLeave(e,key){ $('uz'+key).classList.remove('drag'); }
function dropFile(e,key){ e.preventDefault(); $('uz'+key).classList.remove('drag'); if(!canEdit()){toast('当前账号只读，无上传权限','error');return;} if(e.dataTransfer.files.length) readFile(e.dataTransfer.files[0],key); }
function onFileChange(e,key){ if(e.target.files.length) readFile(e.target.files[0],key); e.target.value=''; }

function readFile(file,key){
  var reader=new FileReader();
  /* 先按二进制尝试表格解析（xlsx/xls/csv 等）；失败则回退按纯文本逐行解析（txt/任意文本） */
  reader.onload=function(ev){
    var aoa=null;
    try{
      var wb=XLSX.read(ev.target.result,{type:'array'});
      var ws=wb.Sheets[wb.SheetNames[0]];
      aoa=XLSX.utils.sheet_to_json(ws,{header:1,defval:null,raw:true});
    }catch(e1){
      try{
        var txt=new TextDecoder('utf-8').decode(ev.target.result);
        aoa=txt.split(/\r?\n/).filter(function(l){return l.trim();}).map(function(l){
          var parts=l.split(/\t|,|;|，|、/);
          return parts.map(function(p){ var s=p.trim().replace(/^"|"$/g,''); if(s!==''&&!isNaN(Number(s)))return Number(s); return s; });
        });
      }catch(e2){}
    }
    if(!aoa||!aoa.length){ toast('未能读取文件内容，请确认文件可用','error'); return; }
    var parsed=parseSheet(key,aoa);
    if(!parsed.length){ toast('未能识别数据列，可在下方直接手动录入，或检查文件内容','error'); return; }
    state.pending[key]=parsed;
    var fi=$('fi'+key); if(fi){ fi.style.display='block'; fi.textContent='✓ 已载入 '+parsed.length+' 条记录（'+file.name+'），点击“更新数据”后将按「'+mergeHintFor(key)+'」合并：相同值覆盖，新记录追加'; }
    toast('已载入 '+parsed.length+' 条记录，待合并更新');
  };
  reader.onerror=function(){ toast('文件读取失败','error'); };
  reader.readAsArrayBuffer(file);
}

/** 将原始表格二维数组解析为各模块标准结构 */
function parseSheet(key,aoa){
  var out=[];
  function normDate(v){
    if(v==null)return null;
    var d=normDayValue(v);
    return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:null;
  }
  function normMonth(v){
    if(v==null)return null;
    var m=normMonthValue(v);
    return /^\d{4}-\d{2}$/.test(m)?m:null;
  }
  function findHeader(rows,keywords){
    for(var i=0;i<Math.min(rows.length,8);i++){
      var line=(rows[i]||[]).join('|');
      var hit=keywords.some(function(k){return line.indexOf(k)>=0;});
      if(hit) return i;
    }
    return -1;
  }
  var MONTH_EN={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,july:7,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  function monthFromName(v){
    if(v==null)return null;
    var s=String(v).trim().toLowerCase().replace(/\.$/,'');
    if(MONTH_EN[s]) return MONTH_EN[s];
    return null;
  }
  // 在表头行中找到每个月份对应的列索引：返回 [{col, month:'YYYY-MM'}]
  function monthCols(headerRow){
    var cols=[];
    (headerRow||[]).forEach(function(v,j){
      if(v==null)return;
      var s=String(v).trim();
      // 英文月份：Mar / June / Sep ...
      var en=monthFromName(s);
      var mm=null;
      if(en) mm=en;
      else {
        var m=s.match(/(\d{1,2})\s*月/); if(m) mm=parseInt(m[1]);
        else { var d=normMonth(v); if(d&&d.length===7) mm=parseInt(d.slice(5)); }
      }
      if(mm&&mm>=1&&mm<=12) cols.push({col:j,month:mm});
    });
    return cols;
  }
  var YEAR=2026; // 源数据年份

  if(key==='A'){
    var hi=findHeader(aoa,['封装形式','单价']);
    var start=hi>=0?hi+1:0;
    for(var i=start;i<aoa.length;i++){
      var r=aoa[i]||[]; var model=null,price=null;
      // 尝试识别：含税单价所在列
      if(hi>=0){
        var hdr=aoa[hi]||[];
        var pc=-1,mc=-1;
        hdr.forEach(function(h,j){ var s=String(h||''); if(s.indexOf('单价')>=0)pc=j; if(s.indexOf('封装')>=0||s.indexOf('型号')>=0)mc=j; });
        if(pc>=0)price=numValue(r[pc]); if(mc>=0)model=r[mc];
      } else { model=r[0]; price=numValue(r[1]); }
      if(model==null||isNaN(price)) {
        // 兼容：序号,镀别,封装形式,单价,备注
        if(r[2]!=null){ var p2=numValue(r[3]); if(isFinite(p2)){ model=r[2]; price=p2; } }
      }
      if(model!=null&&String(model).trim()&&isFinite(price)&&price>0) out.push([String(model).trim(),price]);
    }
  }
  else if(key==='B'){
    // 标准长表：日期,封装外型,产出数量
    var hi2=findHeader(aoa,['日期','封装外型']);
    var s2=hi2>=0?hi2+1:0;
    for(var i2=s2;i2<aoa.length;i2++){
      var r2=aoa[i2]||[]; var dt=normDate(r2[0]);
      if(!dt||dt.length<8)continue;
      var model2=r2[1],qty=numValue(r2[2]);
      if(model2!=null&&String(model2).trim()&&isFinite(qty)) out.push([dt,String(model2).trim(),qty]);
    }
    // 若解析不到，尝试原表宽表格式：
    // 行1=日期(序列,每4列一个: col1,5,9...)，行2=表头(封装外型|产出数量|销售价格|小计)，行3+=数据
    if(!out.length){
      var dateRowIdx=-1, dateCols=[];
      for(var dr=0;dr<Math.min(aoa.length,4);dr++){
        var cols=[];
        (aoa[dr]||[]).forEach(function(v,j){
          if(typeof v==='number'&&v>40000&&v<60000){ var d=normDate(v); if(d&&d.length===10) cols.push({j:j,d:d}); }
        });
        if(cols.length>=1){ dateRowIdx=dr; dateCols=cols; break; }
      }
      if(dateRowIdx>=0){
        // 定位数据起始行：日期行之后，找到"封装外型"表头行的下一行
        var dataStart=dateRowIdx+1;
        for(var hr=dataStart;hr<Math.min(aoa.length,dateRowIdx+4);hr++){
          var line=(aoa[hr]||[]).join('|');
          if(line.indexOf('封装外型')>=0){ dataStart=hr+1; break; }
        }
        dateCols.forEach(function(dc){
          for(var rr=dataStart;rr<aoa.length;rr++){
            var row=aoa[rr]||[]; var mo=row[dc.j],q=numValue(row[dc.j+1]);
            if(mo!=null&&String(mo).trim()&&isFinite(q)) out.push([dc.d,String(mo).trim(),q]);
          }
        });
      }
    }
  }
  else if(key==='C'){
    var hi3=findHeader(aoa,['出勤','工时','小时']);
    var s3=hi3>=0?hi3+1:0;
    for(var i3=s3;i3<aoa.length;i3++){
      var r3=aoa[i3]||[]; var dt3=normDate(r3[0]);
      if(!dt3||dt3.length<8)continue;
      var h3=numValue(r3[1]);
      if(isFinite(h3)) out.push([normDayValue(dt3),h3,hourRateValue(r3[2])]);
    }
  }
  else if(key==='D'){
    // 优先：长表（月份,类别,费用）——仅当首列能解析出 YYYY-MM 才认定
    var hi4=findHeader(aoa,['类别','费用']);
    var s4=hi4>=0?hi4+1:0;
    for(var i4=s4;i4<aoa.length;i4++){
      var r4=aoa[i4]||[]; var mo4=normMonth(r4[0]);
      if(mo4&&/^\d{4}-\d{2}$/.test(mo4)){
        var cat=r4[1],fee=numValue(r4[2]);
        if(cat!=null&&isFinite(fee)) out.push([mo4,String(cat).trim(),fee]);
      }
    }
    // 宽表：表头含 Mar/Apr...（月份跨2列：用量|费用），类别在"类别"列
    if(!out.length){
      var hrow=-1, catCol=1;
      for(var hr=0;hr<Math.min(aoa.length,6);hr++){
        var cs=monthCols(aoa[hr]);
        if(cs.length>=2){ hrow=hr; break; }
      }
      if(hrow>=0){
        var csh=aoa[hrow]||[];
        csh.forEach(function(h,j){ if(String(h||'').indexOf('类别')>=0) catCol=j; });
        var cs=monthCols(aoa[hrow]);
        // 费用列在月份列右侧相邻列（用量|费用 成对）
        for(var rr=hrow+2;rr<aoa.length;rr++){
          var row=aoa[rr]||[]; var cat=row[catCol];
          if(cat==null||String(cat).trim()==='')continue;
          var catS=String(cat).trim();
          if(catS.indexOf('合计')>=0||catS.indexOf('总计')>=0)continue;
          cs.forEach(function(c){
            // 判断"费用"列：月列右侧一列的表头应为"费用"
            var feeCol=c.col+1;
            var sub=(aoa[hrow+1]||[])[feeCol];
            if(sub!=null&&String(sub).indexOf('费用')>=0){
              var fee=numValue(row[feeCol]);
              if(isFinite(fee)) out.push([YEAR+'-'+('0'+c.month).slice(-2),catS,fee]);
            }
          });
        }
      }
    }
  }
  else { // E F G
    // 长表优先：首列严格 YYYY-MM
    var hi5=findHeader(aoa,['月份','成本','租金','管理','金额']);
    var s5=hi5>=0?hi5+1:0;
    for(var i5=s5;i5<aoa.length;i5++){
      var r5=aoa[i5]||[]; var mo5=normMonth(r5[0]);
      if(mo5&&/^\d{4}-\d{2}$/.test(mo5)){
        var val=numValue(r5[r5.length-1]);
        if(isFinite(val)) out.push([mo5,val]);
      }
    }
    // 宽表：月份为列
    if(!out.length){
      var hrow5=-1;
      for(var hr5=0;hr5<Math.min(aoa.length,6);hr5++){
        if(monthCols(aoa[hr5]).length>=2){ hrow5=hr5; break; }
      }
      if(hrow5>=0){
        var cs5=monthCols(aoa[hrow5]);
        if(key==='E'){
          // 物料：找"总计"行，各月为成本金额
          for(var rr5=hrow5+1;rr5<aoa.length;rr5++){
            var row5=aoa[rr5]||[]; var label=String(row5[1]||'');
            if(label.indexOf('总计')>=0||label.indexOf('合计')>=0){
              cs5.forEach(function(c){ var v=numValue(row5[c.col]); if(isFinite(v)) out.push([YEAR+'-'+('0'+c.month).slice(-2),v]); });
              break;
            }
          }
        } else {
          // F/G：找"合计"行（G）或"租金"行（F），各月为金额
          var targetRow=null;
          for(var rr6=hrow5+1;rr6<aoa.length;rr6++){
            var label6=String((aoa[rr6]||[])[1]||'');
            var want = key==='F' ? (label6.indexOf('租金')>=0) : (label6.indexOf('合计')>=0||label6.indexOf('总计')>=0);
            if(want){ targetRow=aoa[rr6]; break; }
          }
          if(!targetRow) targetRow=aoa[aoa.length-1];
          if(targetRow) cs5.forEach(function(c){ var v=numValue(targetRow[c.col]); if(isFinite(v)) out.push([YEAR+'-'+('0'+c.month).slice(-2),v]); });
        }
      }
    }
  }
  /* 通用兜底：模板结构未命中时，按每列数据类型自动推断（不依赖表头关键词/模板） */
  if(!out.length) out=genericParse(key,aoa,normDate,normMonth,YEAR);
  return out;
}

/** 通用兜底解析：统计每列数据类型，推断日期列/月份列/文本列/数值列，按模块结构组装 */
function genericParse(key,aoa,normDate,normMonth,YEAR){
  var rows=(aoa||[]).filter(function(r){return r&&r.some(function(c){return c!=null&&String(c).trim()!=='';});});
  if(!rows.length) return [];
  var maxC=0; rows.forEach(function(r){ if(r.length>maxC)maxC=r.length; });
  maxC=Math.min(maxC,80);
  var stat=[]; for(var j=0;j<maxC;j++) stat.push({date:0,month:0,num:0,text:0,total:0});
  rows.forEach(function(r){
    for(var j=0;j<maxC;j++){
      var v=r[j]; if(v==null||String(v).trim()==='') continue;
      var s=String(v).trim(), st=stat[j]; st.total++;
      var num=Number(s.replace(/[,\s]/g,''));
      if(typeof v==='number'&&v>=30000&&v<=60000) st.date++;
      else { var d=normDate(v), mo=normMonth(v);
        if(d&&/^\d{4}-\d{2}-\d{2}$/.test(d)) st.date++;
        else if(mo&&/^\d{4}-\d{2}$/.test(mo)) st.month++;
        else if(s!==''&&!isNaN(num)) st.num++;
        else st.text++;
      }
    }
  });
  function pick(field,ratio){ var best=-1,bv=0; for(var j=0;j<maxC;j++){var v=stat[j][field];if(stat[j].total&&v>=Math.max(1,stat[j].total*ratio)&&v>bv){bv=v;best=j;}} return best; }
  function pickNumExcl(excl){ var best=-1,bv=0; for(var j=0;j<maxC;j++){if(excl.indexOf(j)>=0)continue;var v=stat[j].num;if(stat[j].total&&v>=Math.max(1,stat[j].total*0.2)&&v>bv){bv=v;best=j;}} return best; }
  function cellNum(v){ if(typeof v==='number')return v; var s=String(v==null?'':v).replace(/[,\s]/g,''); return (s===''||isNaN(Number(s)))?NaN:Number(s); }
  function vDate(v){ var d=normDate(v); return d&&d.length>=8?d:null; }
  function vMonth(v){ var m=normMonth(v); if(m&&/^\d{4}-\d{2}$/.test(m))return m; var d=vDate(v); return d?d.slice(0,7):null; }
  var dateCol=pick('date',0.2), monthCol=pick('month',0.2);
  var textCol=-1,tv=0; for(var j=0;j<maxC;j++){var v=stat[j].text;if(stat[j].total&&v>=Math.max(1,stat[j].total*0.2)&&v>tv){tv=v;textCol=j;}}
  var out=[];
  var excl=function(c){return c>=0?[c]:[];};

  if(key==='A'){
    var nc=pickNumExcl(excl(textCol));
    if(textCol>=0&&nc>=0) rows.forEach(function(r){
      var model=r[textCol], price=cellNum(r[nc]);
      if(model!=null&&String(model).trim()&&!isNaN(price)) out.push([String(model).trim(),price]);
    });
  } else if(key==='B'){
    var dc=dateCol>=0?dateCol:pick('date',0.1), nc2=pickNumExcl(excl(dc));
    if(dc>=0&&nc2>=0&&textCol>=0) rows.forEach(function(r){
      var d=vDate(r[dc]); if(!d)return; var model=r[textCol], q=cellNum(r[nc2]);
      if(model!=null&&String(model).trim()&&!isNaN(q)) out.push([d,String(model).trim(),q]);
    });
    if(!out.length && dc>=0 && nc2>=0){ // 无文本列：日期 + 数量，型号占位
      rows.forEach(function(r){ var d=vDate(r[dc]); if(!d)return; var q=cellNum(r[nc2]); if(!isNaN(q)) out.push([d,'默认',q]); });
    }
  } else if(key==='C'){
    var dc3=dateCol>=0?dateCol:pick('date',0.1), nc3=pickNumExcl(excl(dc3));
    if(dc3>=0&&nc3>=0) rows.forEach(function(r){
      var d=vDate(r[dc3]); if(!d)return; var h=cellNum(r[nc3]); if(!isNaN(h)) out.push([d,h,31]);
    });
  } else if(key==='D'){
    var mc=monthCol>=0?monthCol:(dateCol>=0?dateCol:pick('month',0.1)), nc4=pickNumExcl(excl(mc));
    if(mc>=0&&nc4>=0) rows.forEach(function(r){
      var m=vMonth(r[mc]); if(!m)return; var cat=textCol>=0?String(r[textCol]||'').trim():'费用', fee=cellNum(r[nc4]);
      if(!isNaN(fee)) out.push([m,cat||'费用',fee]);
    });
  } else { // E F G
    var mc5=monthCol>=0?monthCol:(dateCol>=0?dateCol:pick('month',0.1)), nc5=pickNumExcl(excl(mc5));
    if(mc5>=0&&nc5>=0) rows.forEach(function(r){
      var m=vMonth(r[mc5]); if(!m)return; var val=cellNum(r[nc5]); if(!isNaN(val)) out.push([m,val]);
    });
  }
  return out;
}

/* ---------- 手动录入 ---------- */
function openManual(key){
  if(!canEdit()){ toast('当前账号只读，无录入权限','error'); return; }
  window._manualKey=key;
  var m=MODULES[key];
  $('mmTitle').textContent=key+' '+m.name+' · 手动录入';
  $('mmSub').textContent='按「'+mergeHintFor(key)+'」合并到现有数据：相同值覆盖原记录，新增月份/日期自动追加，不会删除或覆盖其他月份数据。　字段格式见下方';
  $('mmText').value=(state.data[dk(key)]||[]).map(function(r){return r.join(',');}).join('\n');
  $('manualModal').classList.add('show');
}
function closeModal(id){ $(id).classList.remove('show'); }
function saveManual(){
  var key=window._manualKey; if(!key)return;
  var lines=$('mmText').value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
  var rows=[];
  for(var i=0;i<lines.length;i++){
    var p=lines[i].split(',').map(function(s){return s.trim();});
    if(p.length<2){continue;}
    var r;
    if(key==='A'){ r=[p[0],Number(p[1])]; }
    else if(key==='B'){ r=[p[0],p[1],Number(p[2])]; }
    else if(key==='C'){ r=[p[0],Number(p[1]),p[2]!=null&&p[2]!==''?Number(p[2]):31]; }
    else if(key==='D'){ r=[p[0],p[1],Number(p[2])]; }
    else { r=[p[0],Number(p[1])]; }
    if(r.some(function(v){return v==null||(typeof v==='number'&&isNaN(v));})) continue;
    rows.push(r);
  }
  if(!rows.length){ toast('没有解析到有效记录','error'); return; }
  state.pending[key]=rows;
  closeModal('manualModal');
  toast('已录入 '+rows.length+' 条记录，点击“更新数据”后将按「'+mergeHintFor(key)+'」合并生效');
}

/* ---------- 模板下载 ---------- */
function downloadTemplate(key){
  var samples={
    A:'封装形式,含税单价\nSOP8,0.724359\nTO220AB-3,0.6',
    B:'日期,封装外型,产出数量\n2026-09-01,SOP8,800\n2026-09-01,TO220AB-3,28795',
    C:'日期,出勤工时,单位小时成本\n2026-09-01,409.5,31\n2026-09-02,400,31',
    D:'月份,类别,费用(元)\n2026-09,自来水,335513.4\n2026-09,电,204495.05',
    E:'月份,物料成本(元)\n2026-09,1669884.33\n2026-10,1710807.8',
    F:'月份,租金(元)\n2026-09,47249\n2026-10,47249',
    G:'月份,管理费用(元)\n2026-09,0\n2026-10,0'
  };
  var blob=new Blob(['\ufeff'+samples[key]],{type:'text/csv;charset=utf-8'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='模板_'+MODULES[key].name+'.csv'; a.click();
  toast('模板已下载','info');
}

/* ---------- 数据导出（只读角色也可用） ---------- */
function csvCell(v){ var s=String(v==null?'':v); return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; }
function downloadCSV(filename, lines){
  var blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=filename;
  document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); },100);
}
function exportModule(key){
  if(!canExport()){ toast('当前账号无导出权限','error'); return; }
  var rows=state.data[dk(key)]||[];
  if(!rows.length){ toast('暂无数据可导出','error'); return; }
  /* 按模块标准字段输出原始值（不含计算列） */
  var headers={A:['封装形式','含税单价'],B:['日期','封装外型','产出数量'],C:['日期','出勤工时','单位小时成本'],D:['月份','类别','费用(元)'],E:['月份','物料成本(元)'],F:['月份','租金(元)'],G:['月份','管理费用(元)']}[key];
  var lines=[headers.join(',')];
  rows.forEach(function(r){ lines.push(r.slice(0,headers.length).map(csvCell).join(',')); });
  downloadCSV(MODULES[key].name+'_'+new Date().toISOString().slice(0,10)+'.csv', lines);
  toast('已导出 '+rows.length+' 条记录','info');
}
function exportAllData(){
  if(!canExport()){ toast('当前账号无导出权限','error'); return; }
  var letters=['A','B','C','D','E','F','G'];
  var lines=[];
  letters.forEach(function(k){
    var rows=state.data[dk(k)]||[];
    lines.push('【'+k+' '+MODULES[k].name+'】共 '+rows.length+' 条');
    var headers={A:'封装形式,含税单价',B:'日期,封装外型,产出数量',C:'日期,出勤工时,单位小时成本',D:'月份,类别,费用(元)',E:'月份,物料成本(元)',F:'月份,租金(元)',G:'月份,管理费用(元)'}[k];
    lines.push(headers);
    rows.forEach(function(r){ lines.push(r.slice(0,headers.split(',').length).map(csvCell).join(',')); });
    lines.push('');
  });
  downloadCSV('惠州气派运营中心_全部数据_'+new Date().toISOString().slice(0,10)+'.csv', lines);
  toast('全部数据已导出','info');
}

/* ---------- Toast ---------- */
function showToast(msg,type){ toast(msg,type); }

/* ---------- 启动 ---------- */
(function init(){
  initTheme();
  /* 全屏独占视图：index.html?view=dashboard 时隐藏侧边栏/顶栏，整页只显示该页面 */
  var urlView=null, urlMonth=null;
  try{ var usp=new URLSearchParams(location.search); urlView=usp.get('view'); urlMonth=usp.get('m'); }catch(e){}
  if(urlView==='dashboard'){
    document.body.classList.add('bare');
    state.page='dashboard';
    /* 新窗口打开时沿用主页当前选中的统计月份，确保状态与数据口径一致 */
    if(urlMonth && /^\d{4}-\d{2}$/.test(urlMonth)) state.activeMonth=urlMonth;
  }
  /* 回车登录 */
  ['loginUser','loginPass'].forEach(function(id){ $(id).addEventListener('keydown',function(e){ if(e.key==='Enter')doLogin(); }); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeAnnualModal(); });
  /* 侧边栏六种交互初始化 */
  initSidebar();
  initA11y(document);
  /* 扫码浮层：悬停/点击时按主内容区边界自适应定位，避免被侧栏或屏幕边缘裁切 */
  document.addEventListener('mouseover', function(e){ var w=e.target&&e.target.closest?e.target.closest('.qrwrap'):null; if(w) positionQRCard(w); });
  window.addEventListener('resize', function(){ document.querySelectorAll('.qrwrap').forEach(positionQRCard); });
  /* 登录态由服务端校验；登录后加载同一份云端共享数据 */
  (async function boot(){
    var token=getToken();
    if(token){
      try{
        var me=await api('/auth/me',{ silent401:true });
        state.user=Object.assign({}, me.user || {});
        state.user.name=state.user.name || state.user.displayName || state.user.username;
        await loadDataFromServer();
        enterApp();
        return;
      }catch(e){ setToken(''); }
    }
    state.user=null;
    $('app').style.display='none';
    $('loginView').style.display='flex';
  })();
})();
