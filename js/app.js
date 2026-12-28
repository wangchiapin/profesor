// 老師管理中心：畫面與操作。資料在 data.js、成績簿表格在 books.js、文字在 i18n.js。
(function(){
'use strict';
const T = (k, p) => I18N.t(k, p);
const esc = BOOKS.esc;
const app = document.getElementById('app');
ADMINUI.setup({ get S(){ return S; }, esc, render: () => { if(S.route === 'home' || S.route === 'admin') render(); }, toast: m => toast(m),
  games: () => GAME_IDS.map(id => ({ id, name: T(GAME_KEY[id]) })), tools: () => TOOLS.map(t => ({ id: t.id, name: T('tool_' + t.id) })) });
const GAMES = ['corre', 'colores', 'bbk'];
const GAME_KEY = { corre: 'gameCorre', colores: 'gameColores', bbk: 'gameBbk', dragon: 'gameDragon', ba: 'gameBa', bei: 'gameBei', rayo: 'gameRayo' };
const GAME_DESC = { corre: 'gameCorreDesc', colores: 'gameColoresDesc', bbk: 'gameBbkDesc', dragon: 'gameDragonDesc', ba: 'gameBaDesc', bei: 'gameBeiDesc', rayo: 'gameRayoDesc' };
const GAME_IDS = ['corre', 'colores', 'bbk', 'dragon', 'ba', 'bei', 'rayo'];
const isBaBei = g => g === 'ba' || g === 'bei';
const SHEETS_ON = !!window.SHEETS_ON;   // 學習單開關（預設關；網址加 ?sheets=1 打開，見 i18n.js）
const GAME_TABS = ['content', 'ranges', 'links', 'scores', 'sheet', 'help'].filter(t => t !== 'sheet' || SHEETS_ON);
const DR = window.DRAGON;
const RY = window.RAYO;
// 遊戲開關：維修中的遊戲，一般老師只看到「維修中」；管理員（或網址加 ?dev=遊戲代號，例如 ?dev=dragon）照常能用
function devOn(g){
  try{ const m = /[?&]dev=([a-z,]+)/.exec(location.search); if(m) sessionStorage.setItem('gameDev', m[1]); return (sessionStorage.getItem('gameDev') || '').split(',').indexOf(g) >= 0; }
  catch(e){ return false; }
}
const gameMaint = g => !!(S.a && S.a.maint && S.a.maint[g]);   // 維修開關：分享區後台「老師管理中心遊戲開關」（把、被預設維修中，見 data.js）
const gameOpen = g => !gameMaint(g) || !!(S.a && S.a.admin) || devOn(g);
window.GAME_OPEN = gameOpen;
const maintBox = () => '<div class="notice">🔧 <b>' + esc(T('maint')) + '</b>：' + esc(T('maintNote')) + '</div>';
const maintAdminBox = () => '<div class="notice">🔧 <b>' + esc(T('maint')) + '</b>：' + esc(T('maintAdminNote')) + '</div>';

const S = {
  authSeen: false, user: null, acct: '', msg: '', a: null,          // a = loadAccount 的結果
  route: 'home', cur: null, homeSec: 'tools',
  g: 'corre', gt: 'content', cls: (function(){ try{ return localStorage.getItem('profesorCls') || ''; }catch(e){ return ''; } })(),   // 遊戲頁：現在是哪款遊戲、哪個分頁；連結／成績分頁選的班級
  game: 'corre', days: 0, tab: 'stu', sel: null,
  scores: [], scoresState: '', plays: [], playsState: '', msg2: '',
  correSrc: 'L:A1', correLv: '', pubSrc: 'L:A1', pubLv: '', colCfg: '', bbkSel: '', busy: false, setK: '',     // setK = 成績冊只看哪個設定（'' = 全部）
  dragonSel: '', dragonEdit: null, dragonSetEdit: null, dragonMsg: '', dragonQuick: ['food', 'animal', 'color'], dws: null, rws: null,   // 墨龍：班級連結選的範圍、自訂主題／範圍編輯、快速連結勾的主題、學習單選項
  bbkEdit: null, bbkMsg: '',                                       // bbkEdit = { i（-1 = 新增）, dr 草稿 }
  colEdit: null, colMsg: '',                                       // colEdit = { i, dr }（色數設定組）
  ws: null, wsSheet: null, wsKind: '', bws: null,                                         // 色數學習單選項與產生好的學習單
  babEdit: null, babMsg: '', babBlk: {}, baw: {}, babSent: {}, baSrc: { ba: '', bei: '' },   // 把／被自訂句庫：babEdit = { g, i（-1 新增）, dr }、babSent = 各遊戲句子清單狀態、baSrc = 班級連結選的句庫
  rayoEdit: null, rayoMsg: '', rayoLk: { b: '', lv: '', n: '', kb: '' }, rayoPrac: '', rplays: [],   // 天打雷劈：字庫編輯 { i, dr }、班級連結選的字庫與鎖定設定、練習連結選的字庫、逐題紀錄
  bankMsg: '', cws: null                                           // 跑吧句庫卡片的錯誤訊息、跑吧學習單選項
};

// ---- 小工具 ----
function toast(m){ const el = document.getElementById('toast'); el.textContent = m; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1600); }
function saveBlob(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
const safeName = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_');
// 複製連結：手機上如果前面有等網路（例如先存檔才拿到連結），瀏覽器常常不讓自動複製。
// 這時跳出一個小視窗：連結放在框框裡（已選好），按「複製」一定成功；手機還有「分享」可以直接傳到 LINE／WhatsApp。
async function copyText(text){
  try{ await navigator.clipboard.writeText(text); toast(T('copied')); return; }catch(e){}
  try{
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy'); ta.remove(); if(ok){ toast(T('copied')); return; }
  }catch(e){}
  copyBox(text);
}
function copyBox(text){
  const old = document.querySelector('.modal.cp'); if(old) old.remove();
  const m = document.createElement('div'); m.className = 'modal cp';
  m.innerHTML = '<div class="box"><h3>' + esc(T('copyTitle')) + '</h3><p class="hint">' + esc(T('copyHint')) + '</p>' +
    '<textarea class="cpbox" readonly rows="3">' + esc(text) + '</textarea>' +
    '<div class="row" style="justify-content:center"><button class="pill fill" data-m="cp">' + esc(T('copyLink')) + '</button>' +
    (navigator.share ? '<button class="pill" data-m="share">' + esc(T('shareLink')) + '</button>' : '') +
    '<button class="pill" data-m="close">' + esc(T('close')) + '</button></div></div>';
  document.body.appendChild(m);
  const box = m.querySelector('.cpbox');
  const sel = () => { box.focus(); box.select(); box.setSelectionRange(0, text.length); };
  setTimeout(sel, 50);
  m.addEventListener('click', async e => {
    const b = e.target.closest('[data-m]');
    if(e.target === m || (b && b.dataset.m === 'close')){ m.remove(); return; }
    if(!b) return;
    if(b.dataset.m === 'cp'){
      let ok = false;
      try{ await navigator.clipboard.writeText(text); ok = true; }catch(err){ sel(); try{ ok = document.execCommand('copy'); }catch(e2){} }
      if(ok){ toast(T('copied')); m.remove(); } else { sel(); toast(T('copySelect')); }
    }
    if(b.dataset.m === 'share'){ try{ await navigator.share({ url: text }); m.remove(); }catch(err){} }
  });
}
const err = e => DATA.explain(e, T);
const isReal = () => DATA.isRealUser(S.user);
const classOf = slot => S.a && S.a.classes[String(slot)];
const fdate = BOOKS.fdate;

// ---- 路由（#/home、#/classes、#/classes/new、#/class/0、#/game/<遊戲>/<分頁>、#/bank/N；舊的 #/settings、#/print、#/help 會導到遊戲頁）----
function parseHash(){
  const h = (location.hash || '').replace(/^#\/?/, '').split('/');
  const r = h[0] || 'home';
  if(r === 'game'){
    if(GAME_IDS.indexOf(h[1]) < 0) return { route: 'home', cur: null, redirect: '#/home' };
    return { route: 'game', cur: null, g: h[1], gt: GAME_TABS.indexOf(h[2]) >= 0 && (h[2] !== 'ranges' || h[1] === 'dragon') ? h[2] : 'content' };
  }
  if(r === 'settings') return { route: 'home', cur: null, redirect: '#/game/' + S.g + '/content' };
  if(r === 'print') return { route: 'home', cur: null, redirect: '#/game/' + S.g + (SHEETS_ON ? '/sheet' : '/content') };
  if(r === 'help') return { route: 'home', cur: null, redirect: '#/game/' + S.g + '/help' };
  if(r === 'class' && /^\d{1,2}$/.test(h[1] || '')) return { route: 'class', cur: h[1] };
  if(r === 'bank' && /^\d{1,2}$/.test(h[1] || '')) return { route: 'bank', cur: h[1] };
  if(r === 'classes') return { route: 'classes', cur: h[1] === 'new' ? 'new' : null };
  if(r === 'admin') return { route: 'admin', cur: ['members', 'price', 'feedback', 'usage', 'switch'].indexOf(h[1]) >= 0 ? h[1] : 'reqs' };
  return { route: 'home', cur: null };
}
// 連結、成績分頁用的「現在選的班級」
function ensureCls(){
  if(!S.a) return;
  const ks = Object.keys(S.a.classes).sort();
  if(!S.cls || !S.a.classes[S.cls]) S.cls = ks[0] || '';
}
function setCls(slot){ S.cls = String(slot); try{ localStorage.setItem('profesorCls', S.cls); }catch(e){} }
const clsC = () => { ensureCls(); return S.a && S.cls !== '' ? S.a.classes[S.cls] : undefined; };
// 按上方「班級」：有班級就直接打開第一班（班級頁上面的分頁可以換班）；「＋ 建立班級」分頁是 #/classes/new
function firstSlot(){ return S.a ? Object.keys(S.a.classes).sort()[0] : undefined; }
function classesRedirect(){
  if(S.route !== 'classes' || S.cur === 'new' || S.acct !== 'ok') return false;
  const s = firstSlot(); if(s == null) return false;
  location.replace('#/class/' + s); return true;
}
function go(route, cur){ location.hash = '#/' + route + (cur != null ? '/' + cur : ''); }
function goGame(g, t){ const h = '#/game/' + g + '/' + t; if(location.hash === h) onRoute(); else location.hash = h; }
let lastHash = location.hash, skipHash = false;
async function onRoute(){
  if(skipHash){ skipHash = false; return; }
  const r = parseHash();
  if(r.redirect){ location.replace(r.redirect); return; }
  // 離開句庫編輯：有沒上傳的修改要先問
  if(S.route === 'bank' && !(r.route === 'bank' && r.cur === S.cur)){
    if(CORRE.isDirty() && !confirm(CORRE.tr('confirmLeave'))){ skipHash = true; location.hash = lastHash; return; }
    CORRE.close();
  }
  lastHash = location.hash;
  const prevG = S.route === 'game' ? S.g : null;
  S.route = r.route; S.cur = r.cur;
  if(S.route === 'game'){
    if(prevG !== r.g){ S.rayoLk = { b: '', lv: '', n: '', kb: '' }; S.rayoPrac = ''; S.babEdit = null; S.babMsg = ''; S.days = 0; S.tab = 'stu'; S.sel = null; S.bst = null; S.setK = ''; S.msg2 = ''; S.correSrc = 'L:A1'; S.correLv = ''; S.colCfg = ''; S.bbkSel = ''; S.dragonSel = ''; }
    S.g = r.g; S.gt = r.gt; S.game = r.g;
    if(S.gt !== 'content'){ S.bankMsg = ''; S.bbkEdit = null; S.bbkMsg = ''; S.colEdit = null; S.colMsg = ''; S.dragonEdit = null; S.dragonMsg = ''; S.babEdit = null; S.babMsg = ''; S.rayoEdit = null; S.rayoMsg = ''; }
    if(S.gt !== 'ranges') S.dragonSetEdit = null;
    if(S.gt !== 'sheet') S.wsSheet = null;
    render(); window.scrollTo(0, 0);
    if(S.gt === 'scores' && S.acct === 'ok' && clsC()) await loadBook();
    return;
  }
  if(S.route === 'class'){ if(classOf(S.cur)) setCls(S.cur); render(); window.scrollTo(0, 0); return; }
  if(classesRedirect()) return;
  S.bankMsg = ''; S.bbkEdit = null; S.bbkMsg = ''; S.colEdit = null; S.colMsg = ''; S.dragonEdit = null; S.dragonSetEdit = null; S.dragonMsg = ''; S.babEdit = null; S.babMsg = ''; S.rayoEdit = null; S.rayoMsg = '';
  S.wsSheet = null;
  render(); window.scrollTo(0, 0);
}

// ---- 載入 ----
async function loadAccount(){
  S.acct = 'loading'; S.msg = ''; render();
  try{ S.a = await DATA.loadAccount(S.user); S.acct = 'ok'; }
  catch(e){ console.error(e); S.acct = 'error'; S.msg = err(e); }
  if(classesRedirect()) return;
  render();
  ADMINUI.reset();
  if(S.acct === 'ok' && S.a.admin) ADMINUI.load();   // 管理員：先讀回饋，左側「管理後台」才看得到未處理數
  if(S.acct === 'ok' && S.route === 'game' && S.gt === 'scores' && clsC()) loadBook();
}
async function loadBook(){
  const c = clsC(); if(!c) return;
  S.scoresState = 'loading'; S.playsState = 'loading'; S.msg2 = ''; render();
  const cid = c.cid;
  await Promise.all([
    DATA.loadScores(cid).then(r => { S.scores = r; S.scoresState = 'ok'; }).catch(e => { console.error(e); S.scores = []; S.scoresState = 'error'; S.msg2 = err(e); }),
    DATA.loadPlays(cid).then(r => { S.plays = r.filter(x => x.game === 'bbk'); S.bplays = r.filter(x => x.game === 'ba' || x.game === 'bei'); S.rplays = r.filter(x => x.game === 'rayo'); S.playsState = 'ok'; }).catch(e => { console.error(e); S.plays = []; S.playsState = 'error'; S.msg2 = err(e); })
  ]);
  if(S.route === 'game' && S.gt === 'scores' && clsC() && clsC().cid === cid) render();
}

// ---- 畫面 ----
function headerHtml(){
  const lang = I18N.getLang();
  const langs = [['tc', '繁'], ['sc', '简'], ['es', 'ES'], ['en', 'EN']].filter(l => I18N.SHOWN.indexOf(l[0]) >= 0).map(l => '<button class="lg ' + (lang === l[0] ? 'on' : '') + '" data-act="lang" data-l="' + l[0] + '">' + l[1] + '</button>').join('<span class="lgsep">｜</span>');
  return '<div class="top"><div class="brand">' + (S.user && S.route !== 'home' ? '<button class="backhome" data-act="nav" data-r="home">← ' + esc(T('appTitle')) + '</button>' : '<b>' + esc(T('appTitle')) + '</b>') + '</div><div class="topr"><div class="langtxt">' + langs + '</div>' +
    (S.user ? '<div class="langs"><small class="acct"><em>' + esc(T('signedInAs', { email: '' }).trim()) + '</em><span>' + esc(S.user.email) + '</span></small><button class="pill xs" data-act="feedback">' + esc(T('fbBtn')) + '</button><button class="pill xs" data-act="logout">' + esc(T('logout')) + '</button></div>' : '') + '</div></div>';
}
function navHtml(){
  return '<div class="nav"><button class="pill sm" data-act="nav" data-r="home">← ' + esc(T('navHome')) + '</button></div>';
}
function loginHtml(){
  return '<div class="card center"><h2>' + esc(T('appTitle')) + '</h2><p class="hint">' + esc(T('loginHint')) + '</p><p class="hint">' + esc(T('loginUseNote')) + '</p>' +
    '<div class="row" style="justify-content:center"><button class="pill fill" data-act="login">' + esc(T('login')) + '</button></div>' +
    (S.msg ? '<div class="err">' + esc(S.msg) + '</div>' : '') + '</div>';
}
function whoHtml(){
  return '<div class="who"><span>' + esc(T('signedInAs', { email: S.user.email })) + '</span></div>';
}
function planNoticeHtml(){
  const P = S.a.plan;
  if(P.active) return '';
  const expired = !!P.expiresAt;
  return '<div class="notice">' + esc(T(expired ? 'planExpiredNote' : 'planFreeNote')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div>';
}
// 方案名稱：免費／試用（剩 N 天）／月訂閱／年訂閱；到期的顯示「xx（已到期）」
function planLabel(P){
  if(P.admin) return T('plan_admin');
  const known = ['month', 'year', 'trial', 'pro'].indexOf(P.plan) >= 0;
  if(!known) return T('planFree');
  const name = T('plan_' + P.plan);
  if(!P.active) return T('planWasExpired', { plan: name });
  if(P.plan === 'trial' && P.expiresAt) return name + '・' + T('planDaysLeft', { n: Math.max(1, Math.ceil((P.expiresAt - Date.now()) / 86400000)) });
  return name;
}
// 遊戲設定、學習單頁上方的快速按鈕：按了直接捲到那一張卡片
// 沒訂閱的人按到訂閱功能時的按鈕（按了跳出「建議訂閱」視窗）
const lockBtn = label => '<button class="pill sm lockbtn" data-act="needsub">🔒 ' + esc(label) + '</button>';
function usageOf(g){
  const A = S.a, P = A.plan, banksMax = P.active ? 5 : 1, cfgMax = P.active ? 5 : 1;
  if(g === 'corre') return T('usageCorre') + '　' + (A.extrasReady ? A.banks.length + ' / ' + banksMax : '–');
  if(g === 'colores') return T('usageColores') + '　' + (A.extrasReady ? A.configs.length + ' / ' + cfgMax : '–');
  if(g === 'bbk') return T('usageBbk') + '　' + (A.bbkReady ? A.bbk.length + ' / ' + DATA.bbkMax(P) : '–');
  if(g === 'rayo') return T('usageRayo') + '　' + (A.rayoReady ? A.rayo.banks.length + ' / ' + RY.maxBanks(P.active) : '–');
  if(isBaBei(g)) return '';
  return T('usageDragonThemes') + '　' + (A.dragonReady ? A.dragon.themes.length + ' / ' + DATA.DRAGON_THEMES_MAX : '–') + '　·　' + T('usageDragonSets') + '　' + (A.dragonReady ? A.dragon.sets.length + ' / ' + DATA.DRAGON_SETS_MAX : '–');
}
// 首頁的小工具（只是入口，開新分頁到各工具原本的網頁）。group＝卡片上的分類；開關在分享區後台「老師管理中心遊戲開關」（center-tool-<id>），關閉時其他老師看到「即將開放」、管理者照常能開
const TOOL_BASE = 'https://wangchiapin.github.io/';
const TOOLS = [
  { id: 'gram', group: 'toolPrep', url: TOOL_BASE + 'Generador-de-ejercicios/' },
  { id: 'pinyin', group: 'toolPrep', url: TOOL_BASE + 'messagewithpinyin/' },
  { id: 'lookup', group: 'toolClass', url: TOOL_BASE + 'Generador-de-ejercicios/classroom-lookup.html' },
  { id: 'story', group: 'toolClass', url: TOOL_BASE + 'crea-tu-historia/' },
  { id: 'bubble', group: 'toolClass', url: TOOL_BASE + 'bubble/' }
];
function toolTileHtml(t){
  const off = gameMaint('tool-' + t.id), soon = off && !S.a.admin;
  return '<div class="tile tool' + (soon ? ' faded' : '') + '" data-tool="' + t.id + '"><span class="tag">' + esc(T(t.group)) + '</span><b>' + esc(T('tool_' + t.id)) + '</b><small>' + esc(T('toolDesc_' + t.id)) + '</small>' +
    '<div class="act">' + (soon ? '<span class="badge">' + esc(T('toolSoon')) + '</span>'
      : '<a class="pill fill sm" href="' + t.url + '" target="_blank" rel="noopener">' + esc(T('toolOpen')) + '</a>' + (off ? '<small>' + esc(T('toolOwnerOnly')) + '</small>' : '')) + '</div></div>';
}
// 左側快捷索引（窄螢幕變成上面一排按鈕）；「管理後台」只有管理員有
function sideHtml(onAdmin){
  const sec = (k, label) => '<button class="' + (!onAdmin && S.homeSec === k ? 'on' : '') + '" data-act="homejump" data-k="' + k + '">' + esc(label) + '</button>';
  return '<nav class="side"><button data-act="nav" data-r="classes">' + esc(T('sideClasses')) + '</button>' + sec('tools', T('toolsTitle')) + sec('games', T('gamesTitle')) +
    (S.a.admin ? '<button class="' + (onAdmin ? 'on' : '') + '" data-act="nav" data-r="admin">管理後台' + ADMINUI.badge() + '</button>' : '') + '</nav>';
}
function adminHtml(){
  if(!S.a.admin) return homeHtml();
  const main = ADMINUI.html(S.cur);   // 要在左側選單之前算，紅色數字才是最新的
  return '<div class="homeshell">' + sideHtml(true) + '<div class="homemain">' + main + '</div></div>';
}
function homeHtml(){
  const A = S.a, P = A.plan, nCls = Object.keys(A.classes).length;
  const plan = '<div class="planbar" id="planBar"><h3 class="ph"><span>' + esc(T('planTitle')) + '</span><span class="badge ' + (P.active ? 'pro' : '') + '">' + esc(planLabel(P)) + '</span></h3>' +
    (P.expiresAt ? '<span class="pexp">' + esc(T(P.active ? 'planUntil' : 'planExpired', { date: fdate(P.expiresAt) })) + '</span>' : '') + planNoticeHtml() +
    '<b class="clsn">' + esc(T('navClasses')) + ' ' + nCls + ' / ' + DATA.MAX_CLASSES + '</b></div>';
  const tools = '<div class="card" id="homeTools"><h3>' + esc(T('toolsTitle')) + '</h3><div class="tiles tooltiles">' + TOOLS.map(toolTileHtml).join('') + '</div></div>';
  // 維修中的遊戲：卡片照常顯示（版面不變），變淡色；點下去只顯示「維修中」（管理者和 ?dev= 仍可照常使用）
  const games = '<div class="card" id="homeGames"><h3>' + esc(T('gamesTitle')) + '</h3><div class="tiles gametiles">' + GAME_IDS.map(g => {
    const m = !gameOpen(g);
    return '<div class="tile grow' + (m ? ' faded' : '') + '"' + (m ? ' data-act="maintclick"' : '') + '><div class="ginfo"><b>' + (m ? '🔧 ' : '') + esc(T(GAME_KEY[g])) + '</b><small>' + esc(T(GAME_DESC[g])) + '</small>' +
      usageOf(g).split('　·　').filter(Boolean).map(u => '<small class="mut">' + esc(u) + '</small>').join('') + '</div>' +
      (!m && gameMaint(g) ? '<span class="badge">🔧 ' + esc(T('maintAdminBadge')) + '</span>' : '') +
      '<div class="row act">' +
      (m ? '<button class="pill fill sm" data-act="maintclick">' + esc(T('manage')) + '</button><span class="pill sm" data-act="maintclick">' + esc(T('openGame')) + '</span>'
         : '<button class="pill fill sm" data-act="togame" data-g="' + g + '" data-t="content">' + esc(T('manage')) + '</button><a class="pill sm" href="' + esc(DATA.openUrl(g)) + '" target="_blank" rel="noopener">' + esc(T('openGame')) + '</a>') +
      '</div></div>';
  }).join('') + '</div></div>';
  return plan + '<div class="homeshell">' + sideHtml(false) + '<div class="homemain">' + tools + games + '</div></div>';
}
// 索引亮哪一個：只換樣式，不重畫整頁
function setHomeSec(k){
  S.homeSec = k;
  document.querySelectorAll('.side [data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === k));
}
// 班級頁最上面的分頁：每班一個（顯示班名），最後是「＋ 建立班級」（還沒滿 3 班才有）
function classTabsHtml(active){
  const A = S.a, P = A.plan, slots = Object.keys(A.classes).sort((x, y) => x - y);
  let h = '<div class="ctabs">' + slots.map(k => '<button class="pill ' + (active === k ? 'on' : '') + '" data-act="openclass" data-slot="' + k + '">' + esc(A.classes[k].data.name) + '</button>').join('');
  if(slots.length < DATA.MAX_CLASSES){
    if(A.clsReady) h += '<button class="pill add ' + (active === 'new' ? 'on' : '') + '" data-act="newclass">＋ ' + esc(T('createClass')) + '</button>';
  }else if(!P.active) h += '<button class="pill add lockbtn" data-act="needsub">🔒 ' + esc(T('createClass')) + '</button>';
  return h + '</div>';
}
function classesHtml(){
  const A = S.a, P = A.plan;
  let free = -1;
  for(let i = 0; i < DATA.MAX_CLASSES; i++) if(!A.classes[String(i)]){ free = i; break; }
  let h = classTabsHtml('new') + planNoticeHtml();
  if(!A.clsReady) h += '<div class="notice">' + esc(T('classesUnavailable')) + '</div>';
  h += '<div class="card"><h2>＋ ' + esc(T('createClass')) + '</h2><p class="hint">' + esc(T('classesHint')) + '</p>';
  if(free < 0) h += '<p class="hint">' + esc(T(P.active ? 'classesFull' : 'classesFullFree', { n: DATA.MAX_CLASSES })) + '</p>' + (P.active ? '' : '<div class="row">' + lockBtn(T('createClass')) + '</div>');
  else if(A.clsReady) h += '<div class="inline"><input type="text" id="newCls' + free + '" maxlength="40" placeholder="' + esc(T('classNamePh')) + '"><button class="pill fill sm" data-act="createclass" data-slot="' + free + '">＋ ' + esc(T('createClass')) + '</button></div>';
  if(S.msg) h += '<div class="err">' + esc(S.msg) + '</div>';
  return h + '</div>';
}

// ---- 公開句庫來源選單（班級連結、「遊戲設定」的公開句庫連結共用）----
// 值：'L:A1'／'L:A2'／'L:B1'＝公開句庫等級；'P:代碼'＝題包；'B:句庫碼'＝我的句庫。免費版：只有 A1、A2 可選，B1 和題包按了會跳「建議訂閱」（擋入口就好）。
const packLabel = p => PUB.packName(p, I18N.getLang());
function ensurePacks(){
  if(S.packs !== undefined) return;
  S.packs = null;   // 讀取中
  PUB.loadPacks().then(r => { S.packs = r; }).catch(e => { console.error(e); S.packs = []; S.packsErr = true; }).then(() => render());
}
function srcOptions(cur, withBanks){
  const act = S.a.plan.active, lock = act ? '' : '🔒 ';
  let h = '<optgroup label="' + esc(T('srcPublic')) + '">' + PUB.LEVELS.map(L =>
    '<option value="L:' + L + '" ' + (cur === 'L:' + L ? 'selected' : '') + '>' + (PUB.isFreeLevel(L) ? '' : lock) + esc(T('srcLevel', { l: L })) + '</option>').join('') + '</optgroup>';
  if(S.packs && S.packs.length) h += '<optgroup label="' + esc(T('srcPacks')) + '">' + S.packs.map(p =>
    '<option value="P:' + esc(p.id) + '" ' + (cur === 'P:' + p.id ? 'selected' : '') + '>' + lock + esc(packLabel(p)) + '</option>').join('') + '</optgroup>';
  if(withBanks && S.a.banks.length) h += '<optgroup label="' + esc(T('srcMine')) + '">' + S.a.banks.map(b =>
    '<option value="B:' + esc(b.sid) + '" ' + (cur === 'B:' + b.sid ? 'selected' : '') + '>' + esc(b.name || ('#' + (b.slot + 1))) + '</option>').join('') + '</optgroup>';
  return h + '';
}
function srcLvOptions(cur){
  const lock = S.a.plan.active ? '' : '🔒 ';
  return '<option value="">' + esc(T('srcAllLv')) + '</option>' + PUB.LEVELS.map(L =>
    '<option value="' + L + '" ' + (cur === L ? 'selected' : '') + '>' + (PUB.isFreeLevel(L) ? '' : lock) + L + '</option>').join('');
}
const srcLocked = v => !S.a.plan.active && (v.slice(0, 2) === 'P:' || v === 'L:B1');
function srcObj(v, lv){
  if(v.slice(0, 2) === 'B:') return { bank: v.slice(2) };
  if(v.slice(0, 2) === 'P:') return { pack: v.slice(2), level: lv || '' };
  return { level: v.slice(2) || 'A1' };
}
// 選單目前的值：選到的句庫被刪了、或免費版選到鎖住的，就退回 A1
function srcCur(v){
  if(v.slice(0, 2) === 'B:' && !S.a.banks.some(b => b.sid === v.slice(2))) return 'L:A1';
  if(srcLocked(v)) return 'L:A1';
  return v;
}
function srcFieldsHtml(key, v, lv, withBanks){
  let h = '<div class="field"><label>' + esc(T('sourceLabel')) + '</label><select data-sel="' + key + 'src">' + srcOptions(v, withBanks) + '</select></div>';
  if(v.slice(0, 2) === 'P:') h += '<div class="field"><label>' + esc(T('srcLevelLabel')) + '</label><select data-sel="' + key + 'lv">' + srcLvOptions(lv) + '</select></div>';
  return h;
}

// 學生連結
function linkCardHtml(game){
  const c = clsC(), A = S.a;
  let h = '<div class="lk">';
  let url = '';
  if(isBaBei(game)){
    const banks = A.babanks[game] || [];
    if(banks.length){
      if(!banks.some(b => b.sid === S.baSrc[game])) S.baSrc[game] = '';
      h += '<div class="field"><label>' + esc(T('baSrcLabel')) + '</label><select data-sel="basrc"><option value="">' + esc(T('baSrcLevels')) + '</option>' +
        banks.map(b => '<option value="' + esc(b.sid) + '" ' + (S.baSrc[game] === b.sid ? 'selected' : '') + '>' + esc(b.name || ('#' + (b.slot + 1))) + '</option>').join('') + '</select></div>';
    }
    url = DATA.linkBaBei(game, c.cid, S.baSrc[game]);
  }else if(game === 'rayo'){
    const r = rayoClassLink(h, c); if(r.done) return r.h; h = r.h; url = r.url;
  }else if(game === 'dragon'){
    if(!DR.ready()) return h + maintBox() + '</div>';
    if(!A.dragonReady) return h + '<p class="hint">' + esc(T('bbkUnavailable')) + '</p></div>';
    const D = A.dragon;
    h += '<div class="field"><label>' + esc(T('dragonRangeLabel')) + '</label><select data-sel="dragonsel"><option value="">' + esc(T('dragonRangeAll')) + '</option>' +
      D.sets.map((it, i) => '<option value="' + i + '" ' + (S.dragonSel === String(i) ? 'selected' : '') + '>' + esc(it.name) + '</option>').join('') + '</select></div>';
    const it = S.dragonSel !== '' ? D.sets[+S.dragonSel] : null;
    if(it){
      h += '<p class="hint">' + esc(DR.setSummary(it, D.themes)) + '</p>';
      if(!it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="dragonmake">' + esc(T('makeLink')) + '</button></div>' + (S.msg ? '<div class="err">' + esc(S.msg) + '</div>' : '') + '</div>';
    }else if(!D.sets.length) h += '<p class="hint">' + esc(T('dragonNoSets')) + '</p>';
    url = DATA.linkDragon(c.cid, it ? it.sid : '');
  }else if(game === 'corre'){
    ensurePacks();
    S.correSrc = srcCur(S.correSrc);
    h += srcFieldsHtml('corre', S.correSrc, S.correLv, true);
    url = DATA.linkCorre(c.cid, srcObj(S.correSrc, S.correLv));
  }else if(game === 'colores'){
    if(!A.configs.length){
      return h + '<p class="hint">' + esc(T('configNone')) + '</p></div>';
    }
    h += '<div class="field"><label>' + esc(T('configLabel')) + '</label><select data-sel="colcfg"><option value="">' + esc(T('configPick')) + '</option>' +
      A.configs.map((it, i) => '<option value="' + i + '" ' + (S.colCfg === String(i) ? 'selected' : '') + '>' + esc((it.cfg && it.cfg.name) || ('#' + (i + 1))) + '</option>').join('') + '</select></div>';
    const it = S.colCfg !== '' ? A.configs[+S.colCfg] : null;
    if(!it) return h + '</div>';
    if(!it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="colmake">' + esc(T('makeLink')) + '</button></div></div>';
    url = DATA.linkColores(c.cid, it.sid);
  }else{
    if(!A.bbkReady) h += '<p class="hint">' + esc(T('bbkUnavailable')) + '</p>';
    else if(!A.bbk.length) h += '<p class="hint">' + esc(T('bbkNoSets')) + '</p>';
    else{
      h += '<div class="field"><label>' + esc(T('bbkRangeLabel')) + '</label><select data-sel="bbksel"><option value="">' + esc(T('bbkRangeNormal')) + '</option>' +
        A.bbk.map((it, i) => '<option value="' + i + '" ' + (S.bbkSel === String(i) ? 'selected' : '') + '>' + esc(it.name) + '</option>').join('') + '</select></div>';
    }
    const it = S.bbkSel !== '' ? A.bbk[+S.bbkSel] : null;
    if(it){
      h += '<p class="hint">' + esc(bbkSummary(it)) + '</p>';
      if(!it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="bbkmake">' + esc(T('makeLink')) + '</button></div>' + (S.msg ? '<div class="err">' + esc(S.msg) + '</div>' : '') + '</div>';
    }
    url = DATA.linkBbk(c.cid, it ? it.sid : '');
  }
  h += '<div class="url" data-url="' + esc(game) + '">' + esc(url) + '</div><div class="row">' +
    '<button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="qr" data-url="' + esc(url) + '" data-game="' + game + '">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>';
  return h + (game === 'rayo' ? rayoRoomHtml(c, url) : '') + '</div>';
}
// 天打雷劈的班級連線房間：開房連結（班級連結＋host=1）、固定房號、加入連結
function rayoRoomHtml(c, url){
  const rc = c.data.rc, host = url + '&host=1', join = rc ? DATA.linkRayoJoin(rc) : '';
  const row = (u, g) => '<div class="url">' + esc(u) + '</div><div class="row"><button class="pill fill sm" data-act="copy" data-url="' + esc(u) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="qr" data-url="' + esc(u) + '" data-game="' + g + '">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>';
  let h = '<div id="roomBox" style="margin-top:14px;padding-top:12px;border-top:1px dashed var(--line,#ccc)"><h4>👥 ' + esc(T('roomTitle')) + '</h4><p class="hint">' + esc(T('roomHint')) + '</p>' +
    '<div class="field"><label>' + esc(T('roomHostLink')) + '</label>' + row(host, 'rayo') + '</div>' +
    '<div class="field"><label>' + esc(T('roomFixed')) + (rc ? '：<b id="roomRc">' + esc(rc) + '</b>' : '') + '</label>';
  if(!rc) h += '<p class="hint">' + esc(T('roomFixedNone')) + '</p><div class="row"><button class="pill fill sm" data-act="roomcode">' + esc(T('roomFixedSet')) + '</button></div>';
  else h += '<div class="row"><button class="pill sm" data-act="roomcode">' + esc(T('roomFixedNew')) + '</button><button class="pill sm" data-act="roomclear">' + esc(T('roomFixedClear')) + '</button></div>' +
    '<label style="margin-top:8px">' + esc(T('roomJoinLink')) + '</label>' + row(join, 'rayo') + '<p class="hint">' + esc(T('roomFixedNote')) + '</p>';
  return h + '</div></div>';
}
// ---- 步驟 6-2：成績冊依設定分開 ----
// 設定的名稱：跑吧＝句庫、色數＝設定組、比比看＝範圍；刪掉的顯示「（已刪除的設定）」
function setLabel(game, k){
  const A = S.a;
  if(game === 'corre'){
    if(k === 'pool') return T('setOldPool');
    let m = /^pool-(A1|A2|B1)$/.exec(k); if(m) return T('srcLevel', { l: m[1] });
    m = /^pack-(.+?)(?:-(A1|A2|B1))?$/.exec(k);
    if(m){ const p = (S.packs || []).find(x => x.id === m[1]); return '' + (p ? packLabel(p) : m[1]) + (m[2] ? ' · ' + m[2] : ''); }
    const b = (A.banks || []).find(x => x.sid === k); return b ? '' + CORRE.bankName(b) : T('setDeleted');
  }
  if(game === 'colores'){
    if(k === 'link') return T('setOldLink');
    const it = (A.configs || []).find(x => x.sid === k); return it ? '' + ((it.cfg && it.cfg.name) || '#') : T('setDeleted');
  }
  if(isBaBei(game)){ const bk = ((A.babanks || {})[game] || []).find(x => x.sid === k); if(bk) return '' + (bk.name || '#'); const m = new RegExp('^lv([1-' + (game === 'bei' ? 4 : 3) + '])$').exec(k); return m ? T('levelN', { n: m[1] }) : (k === 'old' ? T('setOther') : T('setDeleted')); }   // 把有 3 關、被有 4 關（遊戲端送 lv1～lv3／lv1～lv4）
  if(game === 'rayo') return RY.kLabel(k, ((A.rayo || {}).banks) || []);
  if(game === 'dragon'){ const l = DR.themeLabel(k, (A.dragon || {}).themes); return l ? '' + l : T('setDeleted'); }
  if(k === 'normal') return T('rangeNormal');
  if(k === 'other') return T('setOther');
  const it = (A.bbk || []).find(x => x.sid === k); return it ? '' + it.name : T('setDeleted');
}
function curSetK(keys){ return keys.indexOf(S.setK) >= 0 ? S.setK : ''; }
function setPickHtml(g, keys, sk){
  if(!keys.length) return '';
  return '<div class="field"><label>' + esc(T('setShow')) + '</label><select data-sel="setk"><option value="">' + esc(T('setAll')) + '</option>' +
    keys.map(k => '<option value="' + esc(k) + '" ' + (sk === k ? 'selected' : '') + '>' + esc(setLabel(g, k)) + '</option>').join('') + '</select></div>';
}
function bookHtml(){
  const g = S.game;
  let h = '<h3>' + esc(T('resultsTitle')) + ' · ' + esc(clsC().data.name) + '</h3>';
  const state = g === 'bbk' ? S.playsState : S.scoresState;
  if(state === 'loading' || state === '') return h + '<p class="hint">' + esc(T('loading')) + '</p>';
  if(state === 'error') return h + '<div class="err">' + esc(S.msg2) + '</div><div class="row"><button class="pill" data-act="refresh">' + esc(T('retry')) + '</button></div>';
  const rows0 = g === 'bbk' ? S.plays : S.scores, keys = BOOKS.setKeys(g, rows0), sk = curSetK(keys), lab = k => setLabel(g, k);
  h += setPickHtml(g, keys, sk);
  h += '<div class="row">' + [[0, 'filterAll'], [7, 'filter7'], [30, 'filter30']].map(d => '<button class="pill sm ' + (S.days === d[0] ? 'on' : '') + '" data-act="days" data-d="' + d[0] + '">' + esc(T(d[1])) + '</button>').join('') + '</div>';
  if(g === 'bbk'){
    const plays = sk ? S.plays.filter(r => BOOKS.setKeyOf('bbk', r) === sk) : S.plays;
    if(S.sel) return h + BOOKS.bbkStudent(plays, S.sel, S.days);
    h += '<div class="row">' + [['stu', 'tabStudents'], ['err', 'tabErrors']].map(x => '<button class="pill sm ' + (S.tab === x[0] ? 'on' : '') + '" data-act="tab" data-tab="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div>';
    const inRange = plays.filter(r => !S.days || r.ms >= Date.now() - S.days * 86400000);
    h += S.tab === 'stu' ? BOOKS.bbkStudents(plays, S.days, sk, lab) : BOOKS.bbkStats(inRange);
  }else if(g === 'rayo'){
    h += '<p class="hint">' + esc(T('students', { n: RY.studentCount(S.scores, sk) })) + '</p>' + RY.bookHtml(S.scores, S.rplays || [], S.days, sk, (S.a.rayo || {}).banks || []);
  }else{
    if(isBaBei(g) && S.bst) return h + BOOKS.babStats(S.bplays || [], g, S.days, sk, S.bst);
    h += '<p class="hint">' + esc(T('students', { n: BOOKS.studentCount(g, S.scores, sk) })) + '</p>' + BOOKS.scoreTable(g, S.scores, S.days, sk, lab);
    if(isBaBei(g)) h += BOOKS.babStats(S.bplays || [], g, S.days, sk, null);
  }
  h += '<div class="row"><button class="pill sm" data-act="refresh">' + esc(T('refresh')) + '</button><button class="pill sm" data-act="csv">' + esc(T('csv')) + '</button>' + (isBaBei(g) ? '<button class="pill sm" data-act="csvq">' + esc(T('baCsvQ')) + '</button>' : '') +
    '<button class="pill sm" data-act="cleargame">' + esc(T('clearGame')) + '</button></div>';
  return h;
}
function classHtml(){
  const c = classOf(S.cur);
  if(!c) return classTabsHtml(String(S.cur)) + '<p class="hint">' + esc(T('noClasses')) + '</p>';
  let h = classTabsHtml(String(S.cur)) + planNoticeHtml() + (!S.a.plan.active && String(S.cur) !== '0' ? '<div class="notice">' + esc(T('classReadOnly')) + '</div>' : '') +
    '<div class="card" id="clsCard"><h2>' + esc(c.data.name) + '</h2>' +
    '<div class="field"><label>' + esc(T('classNameLabel')) + '</label><div class="inline"><input type="text" id="clsName" maxlength="40" value="' + esc(c.data.name) + '"><button class="pill sm" data-act="classrename">' + esc(T('rename')) + '</button></div></div>' +
    '<div class="field"><label>' + esc(T('boardTitle')) + '</label><div class="row" style="margin-top:0">' +
    '<button class="pill sm ' + (c.data.showBoard ? 'on' : '') + '" data-act="board" data-v="1">' + esc(T('on')) + '</button><button class="pill sm ' + (!c.data.showBoard ? 'on' : '') + '" data-act="board" data-v="0">' + esc(T('off')) + '</button></div>' +
    '<p class="hint">' + esc(T('boardHint')) + '</p></div>' +
    '<div class="row"><button class="pill sm" data-act="classdelete">' + esc(T('deleteClass')) + '</button></div>' +
    (S.msg ? '<div class="err">' + esc(S.msg) + '</div>' : '') + '</div>';
  h += '<div class="card" id="shortCard"><h3>' + esc(T('classShortcuts')) + '</h3><p class="hint">' + esc(T('classShortcutsHint')) + '</p>' +
    GAME_IDS.map(g => '<div class="grow' + (gameOpen(g) ? '' : ' faded') + '"><div class="ginfo"><b>' + (gameOpen(g) ? '' : '🔧 ') + esc(T(GAME_KEY[g])) + '</b></div><div class="row" style="margin:0">' +
      '<button class="pill sm" data-act="togame" data-g="' + g + '" data-t="links" data-slot="' + esc(String(S.cur)) + '">' + esc(T('gtLinks')) + '</button>' +
      '<button class="pill sm" data-act="togame" data-g="' + g + '" data-t="scores" data-slot="' + esc(String(S.cur)) + '">' + esc(T('gtScores')) + '</button></div></div>').join('') + '</div>';
  return h;
}
// ---- 比比看：練習範圍 ----
const listSep = () => (I18N.getLang() === 'es' || I18N.getLang() === 'en') ? ', ' : '、';
function bbkSummary(it){
  const d = it.d.length ? it.d.map(k => T('d_' + k)).join(listSep()) : T('allDims');
  const t = it.t.length ? it.t.map(k => T('t_' + k)).join(listSep()) : T('allTypes');
  return T('levelN', { n: it.lv }) + ' · ' + T('nQuestions', { n: it.n }) + ' · ' + d + ' · ' + t;
}
function chip(on, label, act, k){
  return '<button class="pill sm chip ' + (on ? 'on' : '') + '" data-act="' + act + '" data-k="' + k + '">' + (on ? '✓ ' : '') + esc(label) + '</button>';
}
function bbkEditorHtml(){
  const E = S.bbkEdit, dr = E.dr;
  const tab = E.tab || 'basic';
  const fName = '<div class="field"><label>' + esc(T('bbkName')) + '</label><input type="text" id="bbkName" maxlength="40" placeholder="' + esc(T('bbkNamePh')) + '" value="' + esc(dr.name) + '"></div>';
  const fTheme = '<div class="field"><label>' + esc(T('bbkTheme')) + '</label><div class="row" style="margin-top:0">' +
    BBK.THEMES.map(x => x[1] ? '<button class="pill sm ' + (dr.th === x[0] ? 'on' : '') + '" data-act="bbkth" data-k="' + x[0] + '">' + esc(T('th_' + x[0])) + '</button>'
      : '<button class="pill sm thlock" data-act="bbkthsoon" data-k="' + x[0] + '">' + esc(T('th_' + x[0])) + ' · 🔒 ' + esc(T('thSoon')) + '</button>').join('') + '</div>' +
    (S.bbkThNote ? '<p class="hint">🔒 ' + esc(T('thSoonNote')) + '</p>' : '') + '</div>';
  const fLevel = '<div class="field"><label>' + esc(T('bbkLevel')) + '</label><div class="row" style="margin-top:0">' +
    [1, 2, 3].map(n => '<button class="pill sm ' + (dr.lv === n ? 'on' : '') + '" data-act="bbklv" data-k="' + n + '">' + n + '</button>').join('') + '</div></div>';
  const fDims = '<div class="field"><label>' + esc(T('bbkDims')) + '</label><div class="row" style="margin-top:0">' +
    BBK.dimsOf(dr.lv).map(k => chip(dr.d.indexOf(k) >= 0, T('d_' + k), 'bbkd', k)).join('') + '</div>' +
    '<div class="row" style="margin-top:0"><button class="link-btn" data-act="bbkall" data-k="d1">' + esc(T('selectAll')) + '</button><button class="link-btn" data-act="bbkall" data-k="d0">' + esc(T('clearAll')) + '</button></div></div>';
  const fTypes = '<div class="field"><label>' + esc(T('bbkTypes')) + '</label><div class="row" style="margin-top:0">' +
    BBK.typesOf(dr.lv).map(k => chip(dr.t.indexOf(k) >= 0, T('t_' + k), 'bbkt', k)).join('') + '</div>' +
    '<div class="row" style="margin-top:0"><button class="link-btn" data-act="bbkall" data-k="t1">' + esc(T('selectAll')) + '</button><button class="link-btn" data-act="bbkall" data-k="t0">' + esc(T('clearAll')) + '</button></div></div>';
  const fCount = '<div class="field"><label>' + esc(T('bbkCount')) + '</label><div class="row" style="margin-top:0">' +
    BBK.NS.map(n => '<button class="pill sm ' + (dr.n === n ? 'on' : '') + '" data-act="bbkn" data-k="' + n + '">' + n + '</button>').join('') + '</div></div>';
  // 跟色數、跑吧一樣：整頁只剩編輯畫面，上面一列「回上一頁｜基本設定｜要考的內容」
  let h = '<div class="gtabs etabs"><button class="pill sm" data-act="bbkcancel">' + esc(CORRE.tr('back')) + '</button>' +
    [['basic', 'edTabBasic'], ['more', 'edTabContent']].map(x => '<button class="pill sm ' + (tab === x[0] ? 'on' : '') + '" data-act="edtab" data-e="bbk" data-k="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div>' +
    '<div class="editor">' +
    (tab === 'basic' ? fName + fTheme + '<div class="optgrid">' + fLevel + fCount + '</div><p class="hint">' + esc(T(['bbkLv1', 'bbkLv2', 'bbkLv3'][dr.lv - 1])) + '</p>' : fDims + fTypes);
  if(!BBK.valid(dr)) h += '<div class="err">' + esc(T('bbkNeedPick')) + '</div>';
  h += '<p class="hint">' + esc(T(tab === 'basic' ? 'bbkSubjNote' : 'bbkFeasNote')) + '</p>';
  if(S.bbkMsg) h += '<div class="err">' + esc(S.bbkMsg) + '</div>';
  h += '<div class="row"><button class="pill fill sm" data-act="bbksave" ' + (BBK.valid(dr) ? '' : 'disabled') + '>' + esc(T('save')) + '</button><button class="pill sm" data-act="bbkcancel">' + esc(T('cancel')) + '</button></div></div>';
  return h;
}
function bbkCardHtml(){
  const A = S.a, max = DATA.bbkMax(A.plan), E = S.bbkEdit;
  let h = '<div class="card" id="bbkCard">' + phHead(T('bbkSetsTitle'), A.bbkReady ? T('bbkQuota', { n: A.bbk.length, max }) : '');
  if(!A.bbkReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  if(E) return '<div class="card" id="bbkCard">' + bbkEditorHtml() + '</div>';
  if(!A.bbk.length) h += '<p class="hint">' + esc(T('bbkEmpty')) + '</p>';
  A.bbk.forEach((it, i) => {
    h += '<div class="setrow"><div><b>' + esc(it.name) + '</b><small>' + esc(bbkSummary(it)) + '</small></div><div class="row">' +
      '<button class="pill sm" data-act="bbkedit" data-k="' + i + '">' + esc(T('edit')) + '</button>' +
      (it.sid ? '<a class="pill sm" href="' + esc(DATA.linkBbkPractice(it.sid)) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a>' : '<button class="pill sm" data-act="bbkplay" data-k="' + i + '">' + esc(T('test')) + '</button>') +
      '<button class="pill sm" data-act="bbkdel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
  });
  {
    if(A.bbk.length < max) h += '<div class="row"><button class="pill fill sm" data-act="bbknew">＋ ' + esc(T('bbkNew')) + '</button></div>';
    else h += (A.plan.active ? '' : '<div class="row">' + lockBtn(T('bbkNew')) + '</div>') + '<div class="notice">' + esc(T(A.plan.active ? 'bbkFullPro' : 'bbkFullFree')) + (A.plan.active ? '' : ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a>') + '</div>';
  }
  if(S.bbkMsg && !E) h += '<div class="err">' + esc(S.bbkMsg) + '</div>';
  h += '<p class="hint">' + esc(T('bbkPracticeHint')) + '</p>';
  return h + '</div>';
}
// 卡片標題：標題用分頁名稱，額度小字放旁邊
const phHead = (title, quota) => '<h3 class="ph"><span>' + esc(title) + '</span>' + (quota ? '<small class="cq">' + esc(quota) + '</small>' : '') + '</h3>';
// 編輯畫面上方的小分頁（色數、比比看）
const edTabsHtml = (e, cur, list) => '<div class="ctabs esubs">' + list.map(x => '<button class="pill sm ' + (cur === x[0] ? 'on' : '') + '" data-act="edtab" data-e="' + e + '" data-k="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div>';
// ---- 色數：設定組 ----
function colSummary(c){
  const nums = c.nums ? T('colListTag') + '（' + c.nums.length + '）' : '0–' + (c.range || 999);
  return T(c.mode === 'B' ? 'colModeB' : 'colModeA') + ' · ' + c.rows + '×' + c.cols + ' · ♥' + (c.hearts || '∞') + ' · ' + COL.colorsOf(c).map(x => x.zh[I18N.getLang() === 'sc' ? 1 : 0]).join('') + ' · ' + nums;
}
function colEditorHtml(){
  const E = S.colEdit, dr = E.dr, pro = S.a.plan.active, simp = I18N.getLang() === 'sc';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (cur === x[0] ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const chips = Object.keys(COL.COLORS).map(id => { const c = COL.COLORS[id], on = dr.ids.indexOf(id) >= 0;
    return '<button class="cchip ' + (on ? 'on' : '') + '" data-act="colid" data-k="' + id + '" style="background:' + c.bg + ';color:' + c.fg + (id === 'white' ? ';border-color:#999' : '') + '">' + (on ? '✓ ' : '') + esc(c.zh[simp ? 1 : 0]) + '</button>'; }).join('');
  const crows = dr.custom.map((c, i) => '<div class="crow"><input type="color" value="' + esc(c.h) + '" data-cc="' + i + '" data-f="h">' +
    '<input type="text" maxlength="8" placeholder="' + esc(T('colColorName')) + '" value="' + esc(c.n) + '" data-cc="' + i + '" data-f="n">' +
    '<input type="text" maxlength="12" placeholder="' + esc(T('colColorSay')) + '" value="' + esc(c.s) + '" data-cc="' + i + '" data-f="s">' +
    '<button class="x" data-act="colsay" data-k="' + i + '" title="' + esc(T('colListen')) + '">🔊</button><button class="x" data-act="colcdel" data-k="' + i + '">✕</button>' +
    '<input type="text" class="cpy" maxlength="40" placeholder="' + esc(T('colColorPy')) + '" value="' + esc(c.p || '') + '" data-cc="' + i + '" data-f="p"></div>').join('');
  const tab = E.tab || 'basic';
  const fName = '<div class="field"><label>' + esc(T('bbkName')) + '</label><input type="text" id="colName" maxlength="20" placeholder="' + esc(T('colNamePh')) + '" value="' + esc(dr.name) + '"></div>';
  const fMode = '<div class="field"><label>' + esc(T('colMode')) + '</label><div class="row" style="margin-top:0">' + pills('colmode', dr.mode, [['A', T('colModeA')], ['B', T('colModeB')]]) + '</div></div>';
  const fGrid = '<div class="field"><label>' + esc(T('colGrid')) + '（' + dr.rows * dr.cols + '）</label><div class="row" style="margin-top:0">' +
      '<span class="stp">' + esc(T('colRows')) + ' <button class="pill sm" data-act="colstep" data-k="rows,-1">−</button><b>' + dr.rows + '</b><button class="pill sm" data-act="colstep" data-k="rows,1">＋</button></span>' +
      '<span class="stp">' + esc(T('colCols')) + ' <button class="pill sm" data-act="colstep" data-k="cols,-1">−</button><b>' + dr.cols + '</b><button class="pill sm" data-act="colstep" data-k="cols,1">＋</button></span></div></div>';
  const fHearts = '<div class="field"><label>' + esc(T('colHearts')) + '</label><div class="row" style="margin-top:0">' + pills('colhearts', String(dr.hearts), [['3', '3'], ['5', '5'], ['0', T('colUnlimited')]]) + '</div></div>';
  const fPreset = '<div class="field"><label>' + esc(T('colPreset')) + '</label><div class="row" style="margin-top:0">' +
      '<button class="link-btn" data-act="colquick" data-k="basic">' + esc(T('colBasic')) + '</button><button class="link-btn" data-act="colquick" data-k="adv">' + esc(T('colAdv')) + '</button>' +
      '<button class="link-btn" data-act="colquick" data-k="all">' + esc(T('selectAll')) + '</button><button class="link-btn" data-act="colquick" data-k="none">' + esc(T('clearAll')) + '</button></div>' +
      '<div class="cchips">' + chips + '</div></div>';
  const fCustom = '<div class="field' + (pro ? '' : ' locked') + '"><label>' + esc(T('colCustom')) + (pro ? '' : ' 🔒') + '</label>' + crows +
      '<button class="pill sm" data-act="colcadd" ' + (dr.custom.length >= 12 ? 'disabled' : '') + '>＋ ' + esc(T('colAddColor')) + '</button></div>';
  const fNums = '<div class="field"><label>' + esc(T('colNums')) + '</label><div class="row" style="margin-top:0">' +
      pills('colnmode', dr.nmode, [['999', '0 – 999'], ['9999', '0 – 9999'], ['list', T('colList') + (pro ? '' : ' 🔒')]]) + '</div>' +
      (dr.nmode === 'list' ? '<textarea id="colList" rows="3" placeholder="1, 2, 3, 10-20, 100">' + esc(dr.list) + '</textarea><p class="hint">' + esc(T('colListHint')) + '</p>' : '') + '</div>';
  // 跟跑吧一樣：整頁只剩編輯畫面，上面一列「回上一頁｜基本設定｜顏色與數字」
  let h = '<div class="gtabs etabs"><button class="pill sm" data-act="colcancel">' + esc(CORRE.tr('back')) + '</button>' +
    [['basic', 'edTabBasic'], ['more', 'edTabColors']].map(x => '<button class="pill sm ' + (tab === x[0] ? 'on' : '') + '" data-act="edtab" data-e="col" data-k="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div>' +
    '<div class="editor">' +
    (tab === 'basic' ? fName + '<div class="optgrid">' + fMode + fGrid + fHearts + '</div>' : fPreset + fCustom + fNums);
  if(!pro && tab === 'more') h += '<p class="hint">🔒 ' + esc(T('colProOnly')) + '</p>';
  if(S.colMsg) h += '<div class="err">' + esc(S.colMsg) + '</div>';
  h += '<div class="row"><button class="pill fill sm" data-act="colsave">' + esc(T('save')) + '</button><button class="pill sm" data-act="colcancel">' + esc(T('cancel')) + '</button></div></div>';
  return h;
}
function colCardHtml(){
  const A = S.a, max = DATA.coloresMax(A.plan), E = S.colEdit;
  let h = '<div class="card" id="colCard">' + phHead(T('colSetsTitle'), A.extrasReady ? T('bbkQuota', { n: A.configs.length, max }) : '');
  if(!A.extrasReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  if(E) return '<div class="card" id="colCard">' + colEditorHtml() + '</div>';
  if(!A.configs.length) h += '<p class="hint">' + esc(T('colEmpty')) + '</p>';
  A.configs.forEach((it, i) => {
    const c = it.cfg || {};
    h += '<div class="setrow"><div><b>' + esc(c.name || ('#' + (i + 1))) + '</b><small>' + esc(colSummary(c)) + '</small></div><div class="row">' +
      '<button class="pill sm" data-act="coledit" data-k="' + i + '">' + esc(T('edit')) + '</button>' +
      (it.sid ? '<a class="pill sm" href="' + esc(DATA.linkColoresPractice(it.sid)) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a>' : '<button class="pill sm" data-act="colplay" data-k="' + i + '">' + esc(T('test')) + '</button>') +
      '<button class="pill sm" data-act="coldel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
  });
  {
    if(A.configs.length < max) h += '<div class="row"><button class="pill fill sm" data-act="colnew">＋ ' + esc(T('colNew')) + '</button></div>';
    else h += (A.plan.active ? '' : '<div class="row">' + lockBtn(T('colNew')) + '</div>') + '<div class="notice">' + esc(T(A.plan.active ? 'bbkFullPro' : 'bbkFullFree')) + (A.plan.active ? '' : ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a>') + '</div>';
  }
  if(S.colMsg && !E) h += '<div class="err">' + esc(S.colMsg) + '</div>';
  h += '<p class="hint">' + esc(T('colPracticeHint')) + '</p>';
  return h + '</div>';
}
// ---- 跑吧！漢字：句庫 ----
function correCardHtml(){
  const A = S.a, P = A.plan;
  let h = '<div class="card" id="correCard"><h3 class="ph"><span>' + esc(T('correBanksTitle')) + '</span>' +
    (A.extrasReady ? '<small class="cq">' + esc(T('correQuota', { n: A.banks.length, max: P.active ? CORRE.PRO_SLOTS : CORRE.FREE_SLOTS })) + '</small>' : '') + '</h3>';
  if(!A.extrasReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  let emptyShown = false;   // 管理員有 30 格，只列已有的句庫＋第一個空格，不要一長串空格
  for(let i = 0; i < CORRE.PRO_SLOTS; i++){
    const b = CORRE.bankOf(A, i);
    if(b){
      h += '<div class="setrow"><div><b>' + esc(CORRE.bankName(b)) + '</b><small>' + esc(CORRE.tr('slotN', { n: i + 1 }) + ' · ' + CORRE.summary(b, P)) + '</small>' +
        (CORRE.paused(b, P) ? '<small class="err">' + esc(CORRE.tr('paused')) + '</small>' : '') + '</div><div class="row">' +
        '<button class="pill sm" data-act="bankedit" data-k="' + i + '">' + esc(T('edit')) + '</button>' +
        '<a class="pill sm" href="' + esc(DATA.linkCorrePractice(b.sid) + '&preview=1') + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a>' +
        '<button class="pill sm" data-act="bankdel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
    }else if(i < CORRE.FREE_SLOTS || P.active){
      if(P.admin){ if(emptyShown) continue; emptyShown = true; }
      h += '<div class="slot empty"><span class="mut">' + esc(CORRE.tr('slotN', { n: i + 1 })) + '</span><button class="pill fill sm" data-act="bankedit" data-k="' + i + '">＋ ' + esc(T('correNew')) + '</button></div>';
    }else{
      h += '<div class="slot empty"><span class="mut">🔒 ' + esc(CORRE.tr('slotN', { n: i + 1 })) + ' · ' + esc(T('correLocked')) + '</span>' + lockBtn(T('correNew')) + '</div>';
    }
  }
  if(!P.active) h += '<div class="notice">' + esc(T('correFreeNote')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div>';
  if(S.bankMsg) h += '<div class="err">' + esc(S.bankMsg) + '</div>';
  h += '<p class="hint">' + esc(T('correPracticeHint')) + '</p>';
  return h + '</div>';
}
// ---- 公開句庫練習連結（不屬於班級，不收成績）----
function pubCardHtml(){
  const A = S.a;
  ensurePacks();
  S.pubSrc = srcCur(S.pubSrc || 'L:A1');
  const o = srcObj(S.pubSrc, S.pubLv), url = DATA.linkCorrePublic(o);
  let h = '<div class="card" id="pubCard"><h3>' + esc(T('pubTitle')) + '</h3><p class="hint">' + esc(T('pubHint')) + '</p>' + srcFieldsHtml('pub', S.pubSrc, S.pubLv, false);
  h += '<div class="url" data-url="pub">' + esc(url) + '</div><div class="row">' +
    '<button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="pubqr" data-url="' + esc(url) + '">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>';
  if(!A.plan.active) h += '<div class="notice">' + esc(T('pubFreeNote')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div>';
  return h + '</div>';
}
// ---- 墨龍飛天：快速練習連結、自訂主題、練習範圍 ----
// 存滿時的提示；免費版附「訂閱」連結
const quotaNote = (key, n, pro) => '<div class="notice">' + esc(T(key, { n })) + (pro ? '' : ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a>') + '</div>';
const lockedNote = () => '<div class="notice">🔒 ' + esc(T('dragonSubOnly')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div>';
function dragonThemeEditorHtml(){
  const E = S.dragonEdit, dr = E.dr, tab = E.tab || 'basic';
  let h = '<div class="gtabs etabs"><button class="pill sm" data-act="dgcancel">' + esc(CORRE.tr('back')) + '</button>' +
    [['basic', 'edTabBuild'], ['more', 'edTabWords']].map(x => '<button class="pill sm ' + (tab === x[0] ? 'on' : '') + '" data-act="edtab" data-e="dg" data-k="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div><div class="editor">';
  if(tab === 'basic'){
    h += '<div class="field"><label>' + esc(T('dragonThemeName')) + '</label><input type="text" id="dgName" maxlength="12" placeholder="' + esc(T('dragonThemeNamePh')) + '" value="' + esc(dr.name) + '"></div>' +
      '<div class="field"><label>' + esc(T('dragonWordsLabel')) + '</label><textarea id="dgText" rows="8" placeholder="' + esc(T('dragonWordsPh')) + '">' + esc(dr.text) + '</textarea><p class="hint">' + esc(T('dragonTextHint', { min: DR.MIN_W, max: DR.MAX_W })) + '</p></div>' +
      '<div class="row"><button class="pill sm" data-act="dggen">' + esc(T(dr.rows ? 'dragonRegen' : 'dragonGen')) + '</button>' + (dr.rows ? '<span class="hint" style="flex:1;min-width:180px;margin:0">' + esc(T('dragonRegenHint')) + '</span>' : '') + '</div>';
  }else if(dr.rows){
    h += '<p class="hint">' + esc(T('dragonRowsHint')) + '</p><div class="tablewrap"><table class="t nw dgt"><tr><th>' + [T('dragonColTrad'), T('dragonColSimp'), T('dragonColPy'), 'ES', 'EN', ''].map(esc).join('</th><th>') + '</th></tr>' +
      dr.rows.map((r, i) => '<tr><td><b>' + esc(r.t) + '</b></td>' + ['s', 'p', 'es', 'en'].map(f => '<td><input type="text" data-dgr="' + i + '" data-f="' + f + '" maxlength="60" value="' + esc(r[f]) + '"></td>').join('') +
        '<td><button class="x" data-act="dgrowdel" data-k="' + i + '" aria-label="' + esc(T('del')) + '">✕</button></td></tr>').join('') + '</table></div>';
  }else h += '<p class="hint">' + esc(T('dragonNoRows')) + '</p>';
  if(S.dragonMsg) h += '<div class="err">' + esc(S.dragonMsg) + '</div>';
  return h + '<div class="row"><button class="pill fill sm" data-act="dgsave">' + esc(T('save')) + '</button><button class="pill sm" data-act="dgcancel">' + esc(T('cancel')) + '</button></div></div>';
}
function dragonSetEditorHtml(){
  const E = S.dragonSetEdit, dr = E.dr, D = S.a.dragon;
  let h = '<div class="editor"><div class="field"><label>' + esc(T('dragonSetName')) + '</label><input type="text" id="dsName" maxlength="40" placeholder="' + esc(T('dragonSetNamePh')) + '" value="' + esc(dr.name) + '"></div>' +
    '<div class="field"><label>' + esc(T('dragonSetPick')) + '</label><div class="row" style="margin-top:0">' +
    DR.IDS.map(id => (S.a.plan.active || DR.isFreeId(id) || dr.builtin.indexOf(id) >= 0) ? chip(dr.builtin.indexOf(id) >= 0, DR.builtinName(id), 'dsb', id)
      : '<button class="pill sm chip lockbtn" data-act="needsub">🔒 ' + esc(DR.builtinName(id)) + '</button>').join('') +
    D.themes.map(t => chip(dr.custom.indexOf(t.id) >= 0, '★ ' + t.name, 'dsc', t.id)).join('') + '</div></div>';
  if(S.dragonMsg) h += '<div class="err">' + esc(S.dragonMsg) + '</div>';
  return h + '<div class="row"><button class="pill fill sm" data-act="dssave">' + esc(T('save')) + '</button><button class="pill sm" data-act="dscancel">' + esc(T('cancel')) + '</button></div></div>';
}
function dragonQuickHtml(){
  let h = '<div class="card" id="dragonQuick"><h3>' + esc(T('dragonQuickTitle')) + '</h3>';
  if(!DR.ready()) return h + maintBox() + '</div>';
  const A = S.a, P = A.plan;
  if(!A.dragonReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  const sel = S.dragonQuick.filter(id => P.active || DR.isFreeId(id)), url = sel.length ? DATA.linkDragonQuick(sel) : '';
  h += '<p class="hint">' + esc(T(P.active ? 'dragonPubHint' : 'dragonPubHintFree')) + '</p><div class="row" style="margin-top:0">' +
    DR.IDS.map(id => (P.active || DR.isFreeId(id)) ? chip(sel.indexOf(id) >= 0, DR.builtinName(id), 'dqk', id)
      : '<button class="pill sm chip lockbtn" data-act="needsub">🔒 ' + esc(DR.builtinName(id)) + '</button>').join('') + '</div>';
  h += url ? '<div class="url" data-url="dragon">' + esc(url) + '</div><div class="row"><button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="dragonqr" data-url="' + esc(url) + '">' + esc(T('qr')) + '</button><a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>'
    : '<p class="hint">' + esc(T('dragonQuickNone')) + '</p>';
  return h + '</div>';
}
function dragonCardHtml(){
  const P = S.a.plan;
  if(!DR.ready()) return '<div class="card" id="dragonCard">' + phHead('' + T('dragonTitle')) + maintBox() + '</div>';
  if(!S.a.dragonReady) return '<div class="card" id="dragonCard">' + phHead('' + T('dragonTitle')) + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  const D = S.a.dragon, E = S.dragonEdit;
  if(E) return '<div class="card" id="dragonCard">' + dragonThemeEditorHtml() + '</div>';
  let h = '<div class="card" id="dragonCard">' + phHead('' + T('dragonTitle'), T('bbkQuota', { n: D.themes.length, max: DR.MAX_T }));
  D.themes.forEach((t, i) => {
    h += '<div class="setrow"><div><b>★ ' + esc(t.name) + '</b><small>' + esc(T('dragonWordCount', { n: t.words.length })) + '</small></div><div class="row">' +
      '<button class="pill sm" data-act="dgedit" data-k="' + i + '">' + esc(T('edit')) + '</button><button class="pill sm" data-act="dgdel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
  });
  if(D.themes.length < DR.MAX_T) h += '<div class="row"><button class="pill fill sm" data-act="dgnew">＋ ' + esc(T('dragonThemeNew')) + '</button></div>';
  else h += quotaNote(P.active ? 'dragonThemeFull' : 'dragonThemeFullFree', DR.MAX_T, P.active);
  if(S.dragonMsg) h += '<div class="err">' + esc(S.dragonMsg) + '</div>';
  return h + '</div>';
}
function dragonRangesHtml(){
  const P = S.a.plan, T0 = T('dragonSetsTitle');
  if(!DR.ready()) return '<div class="card" id="dragonSets">' + phHead('' + T0) + maintBox() + '</div>';
  if(!S.a.dragonReady) return '<div class="card" id="dragonSets">' + phHead('' + T0) + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  const D = S.a.dragon, SE = S.dragonSetEdit;
  let h = '<div class="card" id="dragonSets">' + phHead('' + T0, T('bbkQuota', { n: D.sets.length, max: DR.MAX_SETS }));
  D.sets.forEach((it, i) => {
    h += '<div class="setrow"><div><b>' + esc(it.name) + '</b><small>' + esc(DR.setSummary(it, D.themes)) + '</small></div><div class="row">' +
      '<button class="pill sm" data-act="dsedit" data-k="' + i + '">' + esc(T('edit')) + '</button>' +
      (it.sid ? '<a class="pill sm" href="' + esc(DATA.linkDragonSet(it.sid)) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a>' : '<button class="pill sm" data-act="dsplay" data-k="' + i + '">' + esc(T('test')) + '</button>') +
      '<button class="pill sm" data-act="dsdel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
    if(SE && SE.i === i) h += dragonSetEditorHtml();
  });
  if(SE && SE.i < 0) h += dragonSetEditorHtml();
  else if(D.sets.length < DR.MAX_SETS) h += '<div class="row"><button class="pill fill sm" data-act="dsnew">＋ ' + esc(T('dragonSetNew')) + '</button></div>';
  else h += quotaNote(P.active ? 'bbkFullPro' : 'bbkFullFree', DR.MAX_SETS, P.active);
  if(S.dragonMsg && !SE) h += '<div class="err">' + esc(S.dragonMsg) + '</div>';
  return h + '<p class="hint">' + esc(T('dragonPracticeHint')) + '</p></div>';
}
function bankRouteHtml(){
  const why = CORRE.open(S.a, +S.cur);
  if(!why) return '<div id="correEd"></div>';
  return '<div class="row"><button class="pill sm" data-act="togame" data-g="corre" data-t="content">' + esc(CORRE.tr('back')) + '</button></div><div class="notice">' +
    esc(why === 'locked' ? CORRE.tr('slotLockedEd') : T('bbkUnavailable')) + '</div>';
}
// ---- 遊戲頁：每款遊戲一頁，分頁＝題庫／連結／成績／學習單／說明 ----
// ---- 天打雷劈：自訂字庫（內建 1384 字挑字、貼文字找字、加內建以外的字、改讀音）、練習連結、班級連結 ----
function rayoWordsReady(){
  if(RY.loaded()) return true;
  if(!S.rayoLoading){ S.rayoLoading = true; RY.loadWords().then(() => { S.rayoLoading = false; S.rayoLoadErr = false; render(); }).catch(e => { console.error(e); S.rayoLoading = false; S.rayoLoadErr = true; render(); }); }
  return false;
}
function rayoEditorHtml(){
  const E = S.rayoEdit, dr = E.dr, P = S.a.plan, max = RY.maxChars(P.active);
  let h = '<div class="editor"><div class="field"><label>' + esc(T('rayoBankName')) + '</label><input type="text" id="ryName" maxlength="12" placeholder="' + esc(T('rayoBankNamePh')) + '" value="' + esc(dr.name) + '"></div>' +
    '<p class="hint"><b>' + esc(T('rayoCount', { n: dr.chars.length })) + ' / ' + max + '</b>　' + esc(T('rayoMinHint', { n: RY.MIN_C })) + '</p>';
  if(!rayoWordsReady()){
    h += S.rayoLoadErr ? '<div class="err">' + esc(T('rayoWordsFail')) + '</div><div class="row"><button class="pill sm" data-act="ryreload">' + esc(T('retry')) + '</button></div>' : '<p class="hint">' + esc(T('loading')) + '</p>';
  }else{
    // 1. 內建字庫：選等級，點字加入／移除
    h += '<div class="field"><label>' + esc(T('rayoPickLv')) + '</label><div class="row" style="margin-top:0">' +
      RY.LEVELS.map(l => '<button class="pill sm chip ' + (dr.lv === l ? 'on' : '') + '" data-act="rylv" data-k="' + l + '">' + l + '（' + RY.wordsOfLevel(l).length + '）</button>').join('') + '</div>' +
      '<p class="hint">' + esc(T('rayoPickHint')) + '</p><div class="rygrid">' +
      RY.wordsOfLevel(dr.lv).map(w => { const on = dr.chars.some(x => x.c === w.c); return '<button class="rych ' + (on ? 'on' : '') + '" data-act="rytog" data-c="' + esc(w.c) + '">' + esc(S.a && I18N.getLang() === 'sc' ? (w.s || w.c) : w.c) + '</button>'; }).join('') + '</div></div>';
    // 2. 貼一段文字
    h += '<div class="field"><label>' + esc(T('rayoPasteLabel')) + '</label><textarea id="ryText" rows="3" placeholder="' + esc(T('rayoPastePh')) + '">' + esc(dr.text) + '</textarea></div>' +
      '<div class="row"><button class="pill sm" data-act="rypaste">' + esc(T('rayoPasteBtn')) + '</button></div>';
    if(dr.missing && dr.missing.length) h += '<p class="hint">' + esc(T('rayoMissing')) + '</p><div class="row" style="margin-top:0">' + dr.missing.map(c => '<button class="pill sm chip" data-act="rypickmiss" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>';
    // 3. 加內建以外的字
    h += '<div class="field"><label>' + esc(T('rayoOutLabel')) + '</label><p class="hint">' + esc(T('rayoOutHint')) + '</p><div class="inline">' +
      '<input type="text" id="ryOutC" maxlength="2" style="max-width:5em" placeholder="' + esc(T('rayoOutCPh')) + '" value="' + esc(dr.outC || '') + '"><input type="text" id="ryOutR" placeholder="' + esc(T('rayoOutRPh')) + '" value="' + esc(dr.outR || '') + '">' +
      '<button class="pill sm" data-act="ryout">＋ ' + esc(T('rayoOutAdd')) + '</button></div></div>';
    // 4. 已選的字：可改讀音
    h += '<div class="field"><label>' + esc(T('rayoListLabel')) + '</label><p class="hint">' + esc(T('rayoReadHint')) + '</p>' +
      (dr.chars.length ? '<div class="tablewrap"><table class="t nw"><tr><th>' + [T('rayoColChar'), T('rayoColRead'), ''].map(esc).join('</th><th>') + '</th></tr>' +
        dr.chars.map(x => '<tr><td><b>' + esc(I18N.getLang() === 'sc' ? x.s : x.c) + '</b>' + (x.x ? '<small class="setk">' + esc(T('rayoOutTag')) + '</small>' : '') + '</td><td><input type="text" class="ryr" data-ryr="' + esc(x.c) + '" value="' + esc(x.r.join(', ')) + '"><small class="mut">' + esc(RY.readingLabel(x.r)) + (RY.edited(x) ? ' ✎' : '') + '</small></td>' +
          '<td>' + (RY.edited(x) ? '<button class="pill sm" data-act="ryreset" data-c="' + esc(x.c) + '">' + esc(T('rayoReset')) + '</button>' : '') + '<button class="x" data-act="ryrm" data-c="' + esc(x.c) + '" aria-label="' + esc(T('del')) + '">✕</button></td></tr>').join('') + '</table></div>'
        : '<p class="hint">' + esc(T('rayoListEmpty')) + '</p>') + '</div>';
  }
  if(S.rayoMsg) h += '<div class="err">' + esc(S.rayoMsg) + '</div>';
  return h + '<div class="row"><button class="pill fill sm" data-act="rysave">' + esc(T('save')) + '</button><button class="pill sm" data-act="rycancel">' + esc(T('cancel')) + '</button></div></div>';
}
function rayoCardHtml(){
  const A = S.a, P = A.plan, E = S.rayoEdit, max = RY.maxBanks(P.active);
  if(!A.rayoReady) return '<div class="card" id="rayoCard">' + phHead('' + T('rayoTitle')) + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  if(E) return '<div class="card" id="rayoCard">' + rayoEditorHtml() + '</div>';
  let h = '<div class="card" id="rayoCard">' + phHead('' + T('rayoTitle'), T('bbkQuota', { n: A.rayo.banks.length, max }));
  h += '<p class="hint">' + esc(T(P.active ? 'rayoHintPro' : 'rayoHintFree', { n: RY.maxChars(P.active) })) + '</p>';
  A.rayo.banks.forEach((b, i) => {
    h += '<div class="setrow"><div><b>' + esc(b.name) + '</b><small>' + esc(RY.summary(b)) + '</small></div><div class="row">' +
      '<button class="pill sm" data-act="ryedit" data-k="' + i + '">' + esc(T('edit')) + '</button><button class="pill sm" data-act="rydel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
  });
  if(A.rayo.banks.length < max) h += '<div class="row"><button class="pill fill sm" data-act="rynew">＋ ' + esc(T('rayoNew')) + '</button></div>';
  else h += '<div class="notice">' + esc(T(P.active ? 'rayoFullPro' : 'rayoFullFree', { n: max })) + (P.active ? '' : ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a>') + '</div>';
  if(S.rayoMsg) h += '<div class="err">' + esc(S.rayoMsg) + '</div>';
  return h + '</div>';
}
// 練習連結（不回傳成績，免費也能用）：遊戲網址，或帶自己的字庫（?b=字庫碼）
function rayoPracticeHtml(){
  const A = S.a;
  let h = '<div class="card" id="pracCard"><h3>' + esc(T('pracTitle')) + '</h3><p class="hint">' + esc(T('pracHintRayo')) + '</p>';
  if(!A.rayoReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  const k = S.rayoPrac, it = k !== '' ? A.rayo.banks[+k] : null;
  h += '<div class="field"><label>' + esc(T('rayoBankPick')) + '</label><select data-sel="rayoprac"><option value="">' + esc(T('rayoBankAll')) + '</option>' +
    A.rayo.banks.map((b, i) => '<option value="' + i + '" ' + (k === String(i) ? 'selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></div>';
  if(it && !it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="ryprmake">' + esc(T('makeLink')) + '</button></div>' + (S.rayoMsg ? '<div class="err">' + esc(S.rayoMsg) + '</div>' : '') + '</div>';
  const url = it ? DATA.linkRayoPractice(it.sid) : DATA.GAME_URL.rayo;
  h += '<div class="url" data-url="rayoprac">' + esc(url) + '</div><div class="row">' +
    '<button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="qr" data-url="' + esc(url) + '" data-game="rayo">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>';
  return h + '</div>';
}
// 班級連結：選字庫、鎖定設定（難度、題數、鍵盤；不鎖＝學生自己選）。自訂字庫只有簡單（15 秒）和普通（10 秒）兩種難度
function rayoClassLink(h, c){
  const A = S.a, L = S.rayoLk;
  if(!A.rayoReady) return { done: true, h: h + '<p class="hint">' + esc(T('bbkUnavailable')) + '</p></div>' };
  const bank = L.b !== '' ? A.rayo.banks[+L.b] : null;
  if(!bank) L.b = '';
  const lvs = bank ? ['easy', 'normal'] : RY.LV_OPTS;
  if(L.lv && lvs.indexOf(L.lv) < 0) L.lv = '';
  if(L.n && !RY.nAllowed(+L.n, bank)) L.n = '';
  h += '<div class="field"><label>' + esc(T('rayoBankPick')) + '</label><select data-sel="rayobank"><option value="">' + esc(T('rayoBankAll')) + '</option>' +
    A.rayo.banks.map((b, i) => '<option value="' + i + '" ' + (L.b === String(i) ? 'selected' : '') + '>' + esc(b.name) + '</option>').join('') + '</select></div>';
  if(bank && !bank.sid) return { done: true, h: h + '<div class="row"><button class="pill fill sm" data-act="rymake">' + esc(T('makeLink')) + '</button></div>' + (S.rayoMsg ? '<div class="err">' + esc(S.rayoMsg) + '</div>' : '') + '</div>' };
  const sel = (key, label, opts) => '<div class="field"><label>' + esc(T(label)) + '</label><select data-sel="rayo' + key + '"><option value="">' + esc(T('rayoLockFree')) + '</option>' + opts + '</select></div>';
  h += '<p class="hint">' + esc(T('rayoLockHint')) + '</p>' +
    sel('lv', 'rayoLockLv', lvs.map(k => '<option value="' + k + '" ' + (L.lv === k ? 'selected' : '') + '>' + esc(RY.lvName(k)) + '</option>').join('')) +
    sel('n', 'rayoLockN', RY.N_OPTS.map(n => '<option value="' + n + '" ' + (String(L.n) === String(n) ? 'selected' : '') + (RY.nAllowed(n, bank) ? '' : ' disabled') + '>' + esc(T('rayoNQ', { n })) + '</option>').join('')) +
    sel('kb', 'rayoLockKb', RY.KB_OPTS.map(k => '<option value="' + k + '" ' + (L.kb === k ? 'selected' : '') + '>' + esc(RY.kbName(k)) + '</option>').join(''));
  return { done: false, h, url: DATA.linkRayo(c.cid, bank ? bank.sid : '', { lv: L.lv, n: L.n, kb: L.kb }) };
}
const GT_CONTENT = { corre: 'gtBankCorre', colores: 'gtBankColores', bbk: 'gtBankBbk', dragon: 'gtBankDragon', ba: 'gtBankBa', bei: 'gtBankBa', rayo: 'gtBankRayo' };
const GT_LABEL = { links: 'gtLinks', scores: 'gtScores', sheet: 'gtSheet', help: 'gtHelp' };
function classPickHtml(){
  const A = S.a, ks = Object.keys(A.classes).sort((x, y) => x - y);
  if(!ks.length) return '<div class="notice">' + esc(T('noClasses')) + '</div><div class="row">' +
    (A.clsReady ? '<button class="pill fill sm" data-act="newclass">＋ ' + esc(T('createClass')) + '</button>' : lockBtn(T('createClass'))) + '</div>';
  return '<div class="field"><label>' + esc(T('pickClass')) + '</label><div class="ctabs">' +
    ks.map(k => '<button class="pill ' + (S.cls === k ? 'on' : '') + '" data-act="pickcls" data-slot="' + k + '">' + esc(A.classes[k].data.name) + '</button>').join('') + '</div></div>';
}
function classLinksHtml(g){
  return '<div class="card" id="linksCard"><h3>' + esc(T('linksTitle')) + '</h3><p class="hint">' + esc(T({ corre: 'linksHintCorre', colores: 'linksHintColores', bbk: 'linksHintBbk', dragon: 'linksHintDragon', ba: 'linksHintBa', bei: 'linksHintBa', rayo: 'linksHintRayo' }[g])) + '</p>' + classPickHtml() +
    (clsC() ? linkCardHtml(g) : '') + '</div>';
}
// 色數的預設色：遊戲本來就支援 ?t=（把設定編進網址），不用建連結碼、不寫資料庫
function colPresetCfg(kind){
  const B = COL.SETS.basic, A = COL.SETS.adv;
  const ids = kind === 'basic' ? B : kind === 'adv' ? A : [...new Set(B.concat(A))];
  const name = T(kind === 'basic' ? 'colPresetBasic' : kind === 'adv' ? 'colPresetAdv' : 'colPresetBoth');
  return { name, mode: 'A', rows: 5, cols: 4, hearts: 5, ids, range: 999 };
}
function colPresetUrl(kind){
  const bytes = new TextEncoder().encode(JSON.stringify(colPresetCfg(kind)));
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return DATA.GAME_URL.colores + '?t=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// 色數、比比看：不屬於班級的練習連結（不回傳成績）
function practiceCardHtml(g){
  const A = S.a;
  let h = '<div class="card" id="pracCard"><h3>' + esc(T('pracTitle')) + '</h3><p class="hint">' + esc(T(g === 'colores' ? 'pracHintCol' : 'pracHintBbk')) + '</p>';
  let url = '';
  if(g === 'colores'){
    if(!A.extrasReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
    const k = S.colPrac || 'p:basic';
    h += '<div class="field"><label>' + esc(T('configLabel')) + '</label><select data-sel="colprac">' +
      [['p:basic', 'colPresetBasic'], ['p:adv', 'colPresetAdv'], ['p:both', 'colPresetBoth']].map(x => '<option value="' + x[0] + '" ' + (k === x[0] ? 'selected' : '') + '>' + esc(T(x[1])) + '</option>').join('') +
      (A.configs.length ? '<optgroup label="' + esc(T('colPresetOwn')) + '">' + A.configs.map((it, i) => '<option value="' + i + '" ' + (k === String(i) ? 'selected' : '') + '>' + esc((it.cfg && it.cfg.name) || ('#' + (i + 1))) + '</option>').join('') + '</optgroup>' : '') + '</select></div>';
    if(k.slice(0, 2) === 'p:') url = colPresetUrl(k.slice(2));
    else{
      const it = A.configs[+k];
      if(!it) return h + '</div>';
      if(!it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="colprmake">' + esc(T('makeLink')) + '</button></div></div>';
      url = DATA.linkColoresPractice(it.sid);
    }
  }else{
    if(!A.bbkReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
    const k = S.bbkPrac || '';
    h += '<div class="field"><label>' + esc(T('bbkRangeLabel')) + '</label><select data-sel="bbkprac"><option value="">' + esc(T('bbkRangeNormal')) + '</option>' +
      A.bbk.map((it, i) => '<option value="' + i + '" ' + (k === String(i) ? 'selected' : '') + '>' + esc(it.name) + '</option>').join('') + '</select></div>';
    const it = k !== '' ? A.bbk[+k] : null;
    if(it && !it.sid) return h + '<div class="row"><button class="pill fill sm" data-act="bbkprmake">' + esc(T('makeLink')) + '</button></div></div>';
    url = it ? DATA.linkBbkPractice(it.sid) : DATA.GAME_URL.bbk;
  }
  h += '<div class="url" data-url="' + g + 'prac">' + esc(url) + '</div><div class="row">' +
    '<button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="qr" data-url="' + esc(url) + '" data-game="' + g + '">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div>';
  return h + '</div>';
}
// 把／被：練習連結（不回傳成績）＝遊戲網址本身
function baPracticeHtml(g){
  const url = DATA.GAME_URL[g];
  return '<div class="card" id="pracCard"><h3>' + esc(T('pracTitle')) + '</h3><p class="hint">' + esc(T('pracHintBa')) + '</p>' +
    '<div class="url" data-url="' + g + 'prac">' + esc(url) + '</div><div class="row">' +
    '<button class="pill fill sm" data-act="copy" data-url="' + esc(url) + '">' + esc(T('copyLink')) + '</button>' +
    '<button class="pill sm" data-act="qr" data-url="' + esc(url) + '" data-game="' + g + '">' + esc(T('qr')) + '</button>' +
    '<a class="pill sm" href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a></div></div>';
}
// ---- 把／被：自訂句庫（只從遊戲現有的句子挑；句庫只存句子編號）----
const BA_SLOTS = { free: 1, pro: 5 }, BA_MIN = 10, BA_MAX = { free: 50, pro: 80 };
const baSlotsMax = () => S.a.plan.admin ? DATA.ADM.bank : S.a.plan.active ? BA_SLOTS.pro : BA_SLOTS.free;
const baSlotsShown = () => S.a.plan.admin ? DATA.ADM.bank : BA_SLOTS.pro;   // 句庫卡片列出幾格（管理員比較多）
const baSentMax = () => S.a.plan.admin ? DATA.ADM.sent : S.a.plan.active ? BA_MAX.pro : BA_MAX.free;
const baLvCount = g => g === 'bei' ? 4 : 3;
function baSentences(g){   // 回傳句子陣列；還沒載入就開始載入（載完重畫）
  const st = S.babSent[g];
  if(st && st.list) return st.list;
  if(!st){
    S.babSent[g] = { loading: true };
    DATA.loadSentences(g).then(list => { S.babSent[g] = { list, byId: new Map(list.map(x => [x.id, x])) }; if(S.babEdit) render(); })
      .catch(e => { console.warn('sentences', e); S.babSent[g] = { fail: true }; if(S.babEdit) render(); });
  }
  return null;
}
const BA_CH = g => g === 'bei' ? '被' : '把';
const baTot = dr => dr.ids.length + dr.custom.length;
function baParseEntry(c){   // 資料庫 → 草稿（詞字串格式同遊戲：繁|簡|拼音|注音，簡體空白＝同繁體）
  const tk = (c.tk || []).map(x => { const [tc, sc, py, zy] = String(x).split('|'); return { tc, sc: sc || tc, py: py || '', zy: zy || '', py0: py || '' }; });
  const im = /^[1-9][a-z0-9]{3,12}$/.test(String(c.im || '')) ? String(c.im) : '';
  const bl = /^([a-z0-9]{1,12}(\.[a-z0-9]{1,12}){2}|[a-z0-9_]{1,24}\.[a-z0-9]{1,12})$/.test(String(c.bl || '')) ? String(c.bl) : '';
  return { tk, es: c.es || '', en: c.en || '', im: im.slice(1), n: im ? +im.charAt(0) : 0, bl };
}
const baEncEntry = c => { const o = { tk: c.tk.map(t => [t.tc, t.sc === t.tc ? '' : t.sc, String(t.py).replace(/[|<>&"']/g, ''), String(t.zy).replace(/[|<>&"']/g, '')].join('|')), es: c.es, en: c.en || '' }; if(c.bl) o.bl = c.bl; return o; };
const baLineOf = c => c.tk.map(t => t.tc).join(' ') + '｜' + c.es + (c.en ? '｜' + c.en : '');
const baSimp = () => I18N.getLang() === 'sc';
const BA_MIXES = ['orig', 'even', 'A', 'L', 'P'];
const BA_IMG_MAX = 20, BA_IMG_PER_DOC = 10, BA_IMG_KB = 50;
const baImgDocsN = () => S.a && S.a.plan.admin ? DATA.ADM.imgDocs : 2;          // 圖片放在幾份文件（一般 2 份、管理員最多 9 份；遊戲端用代號第一個數字找文件，所以最多 9）
const baImgMax = () => baImgDocsN() * BA_IMG_PER_DOC;
const baImgCount = dr => dr.custom.filter(c => c.im && dr.imgs[c.im]).length;
function baNewImgKey(){ const a = 'abcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for(let i = 0; i < 8; i++) s += a.charAt(Math.floor(Math.random() * a.length)); return s; }
// 圖片：裁成正方形、縮小，壓到 50KB 以下（JPEG）
function baImgCompress(file){
  return new Promise((resolve, reject) => {
    if(!file || !/^image\//.test(file.type || '')){ reject(new Error('type')); return; }
    const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode')); };
    im.onload = () => {
      URL.revokeObjectURL(url);
      const w = im.naturalWidth, h = im.naturalHeight, side = Math.min(w, h);
      if(!side){ reject(new Error('decode')); return; }
      const sx = (w - side) / 2, sy = (h - side) / 2, lim = BA_IMG_KB * 1024;
      for(const px of [480, 400, 320, 240]){
        const cv = document.createElement('canvas'); cv.width = px; cv.height = px;
        const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, px, px); ctx.drawImage(im, sx, sy, side, side, 0, 0, px, px);
        for(let q = 0.82; q >= 0.4; q -= 0.1){
          const d = cv.toDataURL('image/jpeg', q);
          if((d.length - 23) * 3 / 4 <= lim) { resolve(d); return; }
        }
      }
      reject(new Error('big'));
    };
    im.src = url;
  });
}
function babCfgHtml(dr){
  const lock = S.a.plan.active ? '' : ' 🔒', cf = dr.cfg;
  const row = (f, vals, lab) => vals.map(v => '<button class="pill sm ' + (String(cf[f]) === String(v) ? 'on' : '') + '" data-act="babcfg" data-f="' + f + '" data-v="' + v + '">' + esc(lab(v)) + '</button>').join('');
  return '<div class="field"><label>' + esc(T('baCfgN')) + lock + '</label><div class="row">' + row('n', [10, 20, 30], v => v + ' ' + T('baCfgUnit')) + '</div></div>' +
    '<div class="field"><label>' + esc(T('baCfgMix')) + lock + '</label><div class="row">' + row('mix', BA_MIXES, v => T({ orig: 'baMixOrig', even: 'baMixEven', A: 'baMixA', L: 'baMixL', P: 'baMixP' }[v])) + '</div></div>' +
    '<p class="hint">' + esc(T('baCfgHint')) + '</p>';
}
// ---- 把：積木組句（人物＋物品＋地點，圖由遊戲現場畫；只存「人物.物品.地點」配方）----
function baBlocks(g){
  const st = S.babBlk[g];
  if(st && st.d) return st.d;
  if(!st){
    S.babBlk[g] = { loading: true };
    DATA.loadBlocks(g).then(d => { S.babBlk[g] = { d }; if(S.babEdit) render(); })
      .catch(e => { console.warn('blocks', e); S.babBlk[g] = { fail: true }; if(S.babEdit) render(); });
  }
  return null;
}
function blkSel(E, d){
  if(E.g === 'bei'){   // 被：動作 → 物品（＝一個事件）＋（誰，可不指定）
    const b = E.blk || (E.blk = { who: '', vb: d.ev[0].vb, ev: d.ev[0].k });
    if(b.who && !d.who.some(w => w.k === b.who)) b.who = '';
    if(!d.ev.some(e => e.vb === b.vb)) b.vb = d.ev[0].vb;
    if(!d.ev.some(e => e.k === b.ev && e.vb === b.vb)) b.ev = d.ev.find(e => e.vb === b.vb).k;
    if(d.ev.find(e => e.k === b.ev).nw) b.who = '';   // 這個事件的說法不能接「被誰」（例：弄丟）
    return b;
  }
  const b = E.blk || (E.blk = { who: 'me', ob: d.ob[0].k, pl: '' });
  const ob = d.ob.find(x => x.k === b.ob) || d.ob[0]; b.ob = ob.k;
  if(!ob.to[b.pl]) b.pl = d.pl.map(x => x.k).find(k => ob.to[k]) || '';
  if(!d.who.some(w => w.k === b.who)) b.who = 'me';
  return b;
}
// 組出一句：{ tk（字串陣列）, es, en, bl }
function blkCompose(d, b){
  if(d.g === 'bei'){   // 物品 被 (誰) 動作 了；沒指定誰時，圖用遊戲原本那句的人物
    const ev = d.ev.find(e => e.k === b.ev), who = b.who ? d.who.find(x => x.k === b.who) : null;
    if(!ev || (b.who && !who)) return null;
    const tk = [ev.tk, d.bei].concat(who ? [who.tk] : [], [ev.vb, d.le]);
    return { tk, es: ev.es + (who ? ' por ' + who.es : '') + '.', en: ev.en + (who ? ' by ' + who.en : '') + '.', bl: ev.k + '.' + (who ? who.k : ev.dw), key: tk.map(x => x.split('|')[0]).join('') };
  }
  const who = d.who.find(x => x.k === b.who), ob = d.ob.find(x => x.k === b.ob), pl = d.pl.find(x => x.k === b.pl);
  if(!who || !ob || !pl || !ob.to[pl.k]) return null;
  const vk = ob.to[pl.k], vb = d.vb[vk], pp = pl.v ? pl.v[vk === 'stick' ? 'stick' : 'hang'] : pl;
  if(!vb || !pp) return null;
  const first = who.k === 'me';
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const es = cap([first ? '' : who.es, first ? vb.es1 : vb.es, ob.es, pp.es].filter(Boolean).join(' ')) + '.';
  const en = who.en + ' ' + vb.en + ' ' + ob.en + ' ' + pp.en + '.';
  return { tk: [who.tk, d.ba, ob.tk, vb.tk, pp.tk], es, en, bl: [who.k, ob.k, pl.k].join('.') };
}
function blkEntry(r){   // 組好的一句 → 句庫裡的一筆（跟「自己寫句子」同格式）
  return { tk: r.tk.map(x => { const [tc, sc, py, zy] = x.split('|'); return { tc, sc: sc || tc, py: py || '', zy: zy || '', py0: py || '' }; }), es: r.es, en: r.en, im: '', n: 0, bl: r.bl };
}
function babBlkHtml(E){
  const d = baBlocks(E.g);
  if(!d){
    const st = S.babBlk[E.g] || {};
    return st.fail ? '<div class="err">' + esc(T('baBlkFail')) + '</div><div class="row"><button class="pill sm" data-act="babblkretry">' + esc(T('retry')) + '</button></div>' : '<p class="hint">' + esc(T('baLoadingSent')) + '</p>';
  }
  const b = blkSel(E, d), dr = E.dr, lock = S.a.plan.active ? '' : ' 🔒', sc = baSimp();
  const zh = tk => { const a = String(tk).split('|'); return sc ? (a[1] || a[0]) : a[0]; };
  const lab = (tk, es) => zh(tk) + ' · ' + es;
  const opt = (v, cur, text) => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + esc(text) + '</option>';
  const r = blkCompose(d, b);
  const mine = dr.custom.map((c, i) => ({ c, i })).filter(x => x.c.bl);
  const whoLab = w => zh(w.tk) + (w.k === 'tchm' ? ' ♂' : w.k === 'tchf' ? ' ♀' : '') + ' · ' + (w.es || 'Yo');
  let h;
  if(E.g === 'bei'){
    const vbs = d.ev.map(e => e.vb).filter((v, i, a) => a.indexOf(v) === i);
    h = '<p class="hint">' + esc(T('baBlkHintBei')) + '</p>' +
      '<div class="field"><label>' + esc(T('baBlkVb')) + '</label><select data-sel="babblk" data-f="vb">' + vbs.map(v => opt(v, b.vb, zh(v))).join('') + '</select></div>' +
      '<div class="field"><label>' + esc(T('baBlkOb')) + '</label><select data-sel="babblk" data-f="ev">' + d.ev.filter(e => e.vb === b.vb).map(e => opt(e.k, b.ev, lab(e.tk, e.es))).join('') + '</select></div>' +
      '<div class="field"><label>' + esc(T('baBlkWho')) + '</label><select data-sel="babblk" data-f="who"' + (d.ev.find(e => e.k === b.ev).nw ? ' disabled' : '') + '>' + opt('', b.who, T('baBlkNone')) + d.who.map(w => opt(w.k, b.who, whoLab(w))).join('') + '</select></div>';
  }else{
  const ob = d.ob.find(x => x.k === b.ob);
  h = '<p class="hint">' + esc(T('baBlkHint')) + '</p>' +
    '<div class="field"><label>' + esc(T('baBlkWho')) + '</label><select data-sel="babblk" data-f="who">' + d.who.map(w => opt(w.k, b.who, whoLab(w))).join('') + '</select></div>' +
    '<div class="field"><label>' + esc(T('baBlkOb')) + '</label><select data-sel="babblk" data-f="ob">' + d.ob.map(o => opt(o.k, b.ob, lab(o.tk, o.es.replace(/^(el|la|los|las) /, '')))).join('') + '</select></div>' +
    '<div class="field"><label>' + esc(T('baBlkPl')) + '</label><select data-sel="babblk" data-f="pl">' + d.pl.filter(p => ob.to[p.k]).map(p => { const pp = p.v ? p.v[ob.to[p.k] === 'stick' ? 'stick' : 'hang'] : p; return opt(p.k, b.pl, lab(pp.tk, pp.es)); }).join('') + '</select></div>';
  }
  if(r) h += '<div class="bcard"><div class="bsent"><b>' + esc(r.tk.map(zh).join('')) + '</b></div><div class="bes">' + esc(r.es) + '<br>' + esc(r.en) + '</div></div>';
  h += '<div class="row"><button class="pill fill sm" data-act="babblkadd">＋ ' + esc(T('baBlkAdd')) + lock + '</button><button class="pill sm" data-act="babblkrand">' + esc(T('baBlkRand')) + '</button></div>';
  if(mine.length) h += '<p class="hint">' + esc(T('baBlkMine', { n: mine.length })) + '</p>' + mine.map(x =>
    '<div class="brow on static"><span class="bt"><b>' + esc(x.c.tk.map(t => sc ? t.sc : t.tc).join('')) + '</b><small>' + esc(x.c.es) + '</small></span><span class="bl">🧱</span><button class="x" data-act="babcdel" data-k="' + x.i + '" aria-label="' + esc(T('del')) + '">✕</button></div>').join('');
  return h;
}
function babWriteCardHtml(c, i){
  return '<div class="bcard"><div class="bch"><span class="mut">' + (i + 1) + '</span><button class="x" data-act="babcdel" data-k="' + i + '" aria-label="' + esc(T('del')) + '">✕</button></div><div class="btoks">' +
    c.tk.map((t, j) => '<div class="btk"><b>' + esc(baSimp() ? t.sc : t.tc) + '</b><input type="text" class="bpy" data-bc="' + i + '" data-bt="' + j + '" maxlength="40" value="' + esc(t.py) + '"><small id="bz-' + i + '-' + j + '">' + esc(t.zy) + '</small><em id="be-' + i + '-' + j + '" ' + (t.py !== t.py0 ? '' : 'hidden') + '>' + esc(T('baEdited')) + '</em></div>').join('') +
    '</div><div class="bes">' + esc(c.es) + (c.en ? '<br>' + esc(c.en) : '') + '</div>' + babImgRowHtml(c, i) + '</div>';
}
function babImgRowHtml(c, i){
  const dr = S.babEdit.dr, has = c.im && dr.imgs[c.im], lock = S.a.plan.active ? '' : ' 🔒';
  if(has) return '<div class="bimgrow"><img class="bimg" alt="" src="' + esc(dr.imgs[c.im]) + '"><button class="pill sm" data-act="babimg" data-k="' + i + '">' + esc(T('baImgChg')) + lock + '</button><button class="pill sm" data-act="babimgdel" data-k="' + i + '">' + esc(T('baImgDel')) + '</button></div>';
  if(c.im && dr.imgLoad === 'loading') return '<div class="bimgrow"><span class="mut">…</span></div>';
  return '<div class="bimgrow"><button class="pill sm" data-act="babimg" data-k="' + i + '">＋ ' + esc(T('baImgAdd')) + lock + '</button></div>';
}
function baSentText(x){ return I18N.getLang() === 'sc' ? x.sc : x.zh; }
function baSentTr(x){ return I18N.getLang() === 'en' ? x.en : x.es; }
function baBankCardHtml(g){
  if(S.babEdit && S.babEdit.g === g) return '<div class="card" id="babCard">' + babEditorHtml() + '</div>';
  const A = S.a, P = A.plan, max = baSlotsMax(), list = A.babanks[g];
  let h = '<div class="card" id="babCard">' + phHead(T('baBanksTitle'), A.baReady ? T('baQuota', { n: list.length, max }) : '');
  if(!A.baReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  for(let i = 0; i < baSlotsShown(); i++){
    const b = list.find(x => x.slot === i);
    if(b){
      h += '<div class="setrow"><div><b>' + esc(b.name || ('#' + (i + 1))) + '</b><small>' + esc(T('baSlotN', { n: i + 1 }) + ' · ' + T('baSummary', { n: b.ids.length + (b.custom || []).length })) + '</small></div><div class="row">' +
        '<button class="pill sm" data-act="babedit" data-k="' + i + '">' + esc(T('edit')) + '</button>' +
        '<a class="pill sm" href="' + esc(DATA.linkBaBankPractice(g, b.sid)) + '" target="_blank" rel="noopener">' + esc(T('test')) + '</a>' +
        '<button class="pill sm" data-act="babdel" data-k="' + i + '">' + esc(T('del')) + '</button></div></div>';
    }
  }
  if(list.length < max){
    let free = 0; while(list.some(x => x.slot === free)) free++;
    h += '<div class="row"><button class="pill fill sm" data-act="babedit" data-k="' + free + '">＋ ' + esc(T('baNew')) + '</button></div>';
  }else{
    h += (P.active ? '' : '<div class="row">' + lockBtn(T('baNew')) + '</div>') + '<div class="notice">' + esc(T(P.active ? 'baFullPro' : 'baFullFree')) + (P.active ? '' : ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a>') + '</div>';
  }
  if(!P.active) h += '<div class="notice">' + esc(T('baFreeNote')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div>';
  if(S.babMsg) h += '<div class="err">' + esc(S.babMsg) + '</div>';
  h += '<p class="hint">' + esc(T('baPracticeHint')) + '</p>';
  return h + '</div>';
}
function babPickListHtml(E, sent){
  const dr = E.dr, q = dr.q.trim().toLowerCase(), sel = new Set(dr.ids);
  const rows = sent.filter(x => (dr.lv === 'all' || String(x.lv) === dr.lv) && (!q || (x.zh + x.sc + x.es + x.en).toLowerCase().indexOf(q) >= 0));
  return '<p class="hint">' + esc(T('baShown', { n: rows.length })) + '</p>' + rows.map(x =>
    '<button class="brow ' + (sel.has(x.id) ? 'on' : '') + '" data-act="babtog" data-k="' + x.id + '"><span class="bk">' + (sel.has(x.id) ? '✓' : '') + '</span>' +
    '<span class="bt"><b>' + esc(baSentText(x)) + '</b><small>' + esc(baSentTr(x)) + '</small></span><span class="bl">' + esc(T('levelN', { n: x.lv })) + '</span></button>').join('');
}
function babEditorHtml(){
  const E = S.babEdit, dr = E.dr, tab = E.tab || 'set', g = E.g, max = baSentMax();
  let h = '<div class="gtabs etabs"><button class="pill sm" data-act="babcancel">' + esc(CORRE.tr('back')) + '</button>' +
    [['set', 'baEdSet'], ['pick', 'baEdPick'], ['write', 'baEdWrite']].concat([['blk', 'baEdBlk']], [['list', 'baEdList']]).map(x => '<button class="pill sm ' + (tab === x[0] ? 'on' : '') + '" data-act="edtab" data-e="bab" data-k="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div><div class="editor">';
  const cnt = '<p class="hint babcount ' + (baTot(dr) < BA_MIN || baTot(dr) > max ? 'bad' : '') + '">' + esc(T('baCount', { n: baTot(dr), min: BA_MIN, max })) + '</p>';
  const sent = (tab === 'pick' || tab === 'list') ? baSentences(g) : null;
  if(tab === 'set'){
    h += '<div class="field"><label>' + esc(T('baNameLabel')) + '</label><input type="text" id="babName" maxlength="20" placeholder="' + esc(T('baNamePh')) + '" value="' + esc(dr.name) + '"></div>' + cnt + '<p class="hint">' + esc(T('baSetHint')) + '</p>' + babCfgHtml(dr);
  }else if(tab === 'blk'){
    h += cnt + babBlkHtml(E);
  }else if(tab === 'write'){
    h += cnt + '<p class="hint">' + esc(T('baWriteHint')) + '</p><div class="field"><textarea id="babText" rows="6" placeholder="' + esc(T('baWriteEx')) + '">' + esc(dr.text) + '</textarea></div>' +
      '<div class="row"><button class="pill sm" data-act="babgen">' + esc(T('baGen')) + '</button></div>' +
      (dr.custom.length ? '<p class="hint">' + esc(T('baImgNote')) + (dr.imgLoad === 'fail' ? ' <b>' + esc(T('baImgLoadFail')) + '</b>' : '') + '</p>' : '') +
      (dr.custom.length ? '<p class="hint">' + esc(T('baReadHint')) + '</p>' + dr.custom.map(babWriteCardHtml).join('') : '');
  }else if(!sent){
    const st = S.babSent[g] || {};
    h += st.fail ? '<div class="err">' + esc(T('baSentFail')) + '</div><div class="row"><button class="pill sm" data-act="babretry">' + esc(T('retry')) + '</button></div>' : '<p class="hint">' + esc(T('baLoadingSent')) + '</p>';
  }else if(tab === 'pick'){
    const lvs = ['all'].concat(Array.from({ length: baLvCount(g) }, (_, i) => String(i + 1)));
    h += cnt + '<div class="row" style="margin-top:0">' + lvs.map(l => '<button class="pill sm ' + (dr.lv === l ? 'on' : '') + '" data-act="babfilter" data-k="' + l + '">' + esc(l === 'all' ? T('baAllLv') : T('levelN', { n: l })) + '</button>').join('') + '</div>';
    if(dr.lv !== 'all'){
      const ids = sent.filter(x => String(x.lv) === dr.lv).map(x => x.id), all = ids.every(id => dr.ids.indexOf(id) >= 0);
      h += '<div class="row"><button class="pill sm" data-act="' + (all ? 'babremlv' : 'babaddlv') + '">' + esc(T(all ? 'baRemoveLevel' : 'baAddLevel')) + '</button></div>';
    }
    h += '<div class="field"><input type="search" id="babQ" placeholder="' + esc(T('baSearchPh')) + '" value="' + esc(dr.q) + '"></div><p class="hint">' + esc(T('baPickHint')) + '</p><div id="babList" class="blist">' + babPickListHtml(E, sent) + '</div>';
  }else{
    const byId = S.babSent[g].byId;
    h += cnt + (!dr.ids.length && !dr.custom.length ? '<p class="hint">' + esc(T('baListEmpty')) + '</p>' : '') + dr.custom.map((c, i) =>
      '<div class="brow on static"><span class="bt"><b>' + esc(c.tk.map(t => baSimp() ? t.sc : t.tc).join('')) + '</b><small>' + esc(c.es) + '</small></span><span class="bl">' + esc(T(c.bl ? 'baBlkTag' : 'baMine')) + '</span><button class="x" data-act="babcdel" data-k="' + i + '" aria-label="' + esc(T('del')) + '">✕</button></div>').join('') +
      (dr.ids.length ? dr.ids.map(id => { const x = byId.get(id); return x ?
      '<div class="brow on static"><span class="bt"><b>' + esc(baSentText(x)) + '</b><small>' + esc(baSentTr(x)) + '</small></span><span class="bl">' + esc(T('levelN', { n: x.lv })) + '</span><button class="x" data-act="babrm" data-k="' + id + '" aria-label="' + esc(T('del')) + '">✕</button></div>' : ''; }).join('') : '');
  }
  if(S.babMsg) h += '<div class="err">' + esc(S.babMsg) + '</div>';
  return h + '<div class="row"><button class="pill fill sm" data-act="babsave">' + esc(T('save')) + '</button><button class="pill sm" data-act="babcancel">' + esc(T('cancel')) + '</button></div></div>';
}
function baSoonHtml(what){ return '<div class="card"><div class="notice">🚧 ' + esc(T(what)) + '</div></div>'; }
function gameLinksHtml(g){
  if(g === 'rayo') return rayoPracticeHtml() + classLinksHtml(g);
  if(isBaBei(g)) return baPracticeHtml(g) + classLinksHtml(g);
  if(g === 'corre') return pubCardHtml() + classLinksHtml(g);
  if(g === 'dragon') return dragonQuickHtml() + classLinksHtml(g);
  return practiceCardHtml(g) + classLinksHtml(g);
}
function gameScoresHtml(){
  if(S.g === 'corre') ensurePacks();   // 成績冊的題包名稱要用
  return '<div class="card" id="bookCard">' + classPickHtml() + (clsC() ? bookHtml() : '') + '</div>';
}
function gameHtml(){
  const g = S.g;
  ensureCls();
  let h = '<div class="ctabs gsw">' + GAME_IDS.map(x => '<button class="pill ' + (g === x ? 'on' : '') + '" data-act="togame" data-g="' + x + '" data-t="' + S.gt + '">' + esc(T(GAME_KEY[x])) + '</button>').join('') + '</div>';
  if(!gameOpen(g)) return h + maintBox();
  if(gameMaint(g)) h += maintAdminBox();
  h += '<div class="gtabs">' + [['content', GT_CONTENT[g]]].concat(g === 'dragon' ? [['ranges', 'gtRangesDragon']] : []).concat([['links', GT_LABEL.links], ['scores', GT_LABEL.scores]]).concat(SHEETS_ON ? [['sheet', GT_LABEL.sheet]] : []).concat([['help', GT_LABEL.help]]).map(t =>
    '<button class="pill sm ' + (S.gt === t[0] ? 'on' : '') + '" data-act="gtab" data-t="' + t[0] + '">' + esc(T(t[1])) + '</button>').join('') + '</div>';
  if(S.gt === 'content') return h + (g === 'rayo' ? rayoCardHtml() : isBaBei(g) ? baBankCardHtml(g) : g === 'corre' ? correCardHtml() : g === 'colores' ? colCardHtml() : g === 'bbk' ? bbkCardHtml() : dragonCardHtml());
  if(S.gt === 'ranges') return h + (g === 'dragon' ? dragonRangesHtml() : '');
  if(S.gt === 'links') return h + gameLinksHtml(g);
  if(S.gt === 'scores') return h + gameScoresHtml();
  if(S.gt === 'sheet') return h + (g === 'rayo' ? rwsFormHtml() : isBaBei(g) ? bawFormHtml() : g === 'corre' ? cwsFormHtml() : g === 'colores' ? wsFormHtml() : g === 'bbk' ? bwsFormHtml() : dwsFormHtml());
  return h + helpHtml(g);
}
// ---- 遊戲設定說明（#/help）：內容在 js/help.js（靜態文字，四種語言）----
// 學習單關閉時，說明文字裡提到學習單的段落／詞藏起來（開關打開就用原文）
const HELP_SHEET_BULLET = /^(<b>(學習單|学习单|Fichas?|Worksheets?)|各遊戲的學習單|各游戏的学习单|Hojas de trabajo de cada juego|Worksheets for each game)/;
const helpNoSheets = v => Array.isArray(v) ? v.filter(x => !(typeof x === 'string' && HELP_SHEET_BULLET.test(x))).map(helpNoSheets)
  : typeof v === 'string' ? v.replace(/、(學習單|学习单)( PDF)?/g, '').replace(/,? y fichas( en PDF)?/g, '').replace(/ and (PDF )?worksheets/g, '')
  : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, helpNoSheets(x)])) : v;
function helpLang(){ const H = window.HELP || {}; const L = H[I18N.getLang()] || H.tc || { btn: '', sections: [], jump: [] }; return SHEETS_ON ? L : helpNoSheets(L); }
function helpHtml(game){
  const H = helpLang();
  const mine = { corre: 'hCorre', colores: 'hCol', bbk: 'hBbk', dragon: 'hDragon', ba: 'hBa', bei: 'hBa', rayo: 'hRayo' }[game];
  const list = a => '<ul class="hlist">' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  const sec = x => (x.id === mine ? '<div class="card hsec" id="' + x.id + '"><h3>' + esc(x.h) + '</h3>' : '<details class="card hsec" id="' + x.id + '"><summary><b>' + esc(x.h) + '</b></summary>') +
    (x.intro ? '<p>' + x.intro + '</p>' : '') +
    (x.steps ? '<ol class="hsteps">' + x.steps.map((st, i) => '<li><span class="hnum">' + (i + 1) + '</span><div><b>' + esc(st[0]) + '</b><div>' + st[1] + '</div></div></li>').join('') + '</ol>' : '') +
    (x.items ? list(x.items) : '') +
    (x.groups ? x.groups.map(g => '<h4>' + esc(g[0]) + '</h4>' + list(g[1])).join('') : '') +
    (x.tip ? '<div class="notice">' + x.tip + '</div>' : '') +
    (x.note ? '<div class="notice">' + x.note + '</div>' : '') +
    (x.plan ? '<div class="hplan"><div><span class="badge">' + esc(H.free) + '</span><span>' + esc(x.plan[0]) + '</span></div><div><span class="badge pro">' + esc(H.pro) + '</span><span>' + esc(x.plan[1]) + '</span></div></div>' : '') +
    (x.id === mine ? '</div>' : '</details>');
  return H.sections.filter(x => x.id === mine || x.id === 'hStep' || x.id === 'hSub').sort((a, b) => (a.id === mine ? 0 : a.id === 'hStep' ? 1 : 2) - (b.id === mine ? 0 : b.id === 'hStep' ? 1 : 2)).map(sec).join('');
}
// ---- 列印：色數學習單 ----
function wsDefaults(){
  const l = I18N.getLang();
  return { cfg: '', kind: 'listen', size: 14, read: false, count: 10, legend: true, simp: l === 'sc', help: l === 'en' ? 'en' : 'es', phon: 'off', answers: true };
}
// 學習單選的設定：預設色（p:…）或自訂設定
function wsCfgOf(W){
  if(!W || W.cfg === '') return null;
  if(String(W.cfg).slice(0, 2) === 'p:') return colPresetCfg(W.cfg.slice(2));
  const it = S.a.configs[+W.cfg]; return it ? it.cfg : null;
}
function wsFormHtml(){
  const A = S.a, W = S.ws || (S.ws = wsDefaults());
  let h = '<div class="card" id="wsCard">';
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row">' + lockBtn(T('wsMake')) + '</div></div>';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const wcfg = wsCfgOf(W);
  h += '<div class="field"><label>' + esc(T('configLabel')) + '</label><select data-sel="wscfg"><option value="">' + esc(T('configPick')) + '</option>' +
    [['p:basic', 'colPresetBasic'], ['p:adv', 'colPresetAdv'], ['p:both', 'colPresetBoth']].map(x => '<option value="' + x[0] + '" ' + (W.cfg === x[0] ? 'selected' : '') + '>' + esc(T(x[1])) + '</option>').join('') +
    (A.configs.length ? '<optgroup label="' + esc(T('colPresetOwn')) + '">' + A.configs.map((it, i) => '<option value="' + i + '" ' + (W.cfg === String(i) ? 'selected' : '') + '>' + esc((it.cfg && it.cfg.name) || ('#' + (i + 1))) + '</option>').join('') + '</optgroup>' : '') + '</select>' +
    (wcfg ? '<p class="hint">' + esc(colSummary(wcfg)) + '</p>' : '') + '</div>' +
    '<div class="field"><label>' + esc(T('wsKind')) + '</label><div class="kinds">' +
    [['listen', 'wsListen'], ['write', 'wsWrite'], ['color', 'wsColor']].map(k => '<button class="kind ' + (W.kind === k[0] ? 'on' : '') + '" data-act="wskind" data-k="' + k[0] + '"><b>' + esc(T(k[1])) + '</b><small>' + esc(T(k[1] + 'Desc')) + '</small></button>').join('') + '</div></div>';
  if(W.kind === 'listen'){
    h += '<div class="field"><label>' + esc(T('wsQuestions')) + '</label><div class="row" style="margin-top:0">' + pills('wsread', W.read ? 1 : 0, [[0, T('wsReadOff')], [1, T('wsReadOn')]]) + '</div></div>' +
      '<div class="field"><label>' + esc(T('wsCount')) + '</label><div class="row" style="margin-top:0">' + pills('wscount', W.count, [[5, '5'], [10, '10'], [15, '15'], [20, '20']]) + '</div></div>';
  }
  h += '<div class="field"><label>' + esc(T('wsScript')) + '</label><div class="row" style="margin-top:0">' + pills('wssimp', W.simp ? 1 : 0, [[0, '繁體'], [1, '简体']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('wshelp', W.help, [['es', '中文＋Español'], ['en', '中文＋English'], ['none', T('bwsOnlyZh')]]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('wsphon', W.phon, PHON_LIST()) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('wssize', W.size, [[14, '14'], [16, '16'], [21, '21']]) + '</div></div>' +
    '<div class="field"><div class="row" style="margin-top:0">' + (W.kind === 'listen' ? '<button class="pill sm chip ' + (W.legend ? 'on' : '') + '" data-act="wslegend">' + (W.legend ? '✓ ' : '') + esc(T('wsLegendOpt')) + '</button>' : '') +
    '<button class="pill sm chip ' + (W.answers ? 'on' : '') + '" data-act="wsans">' + (W.answers ? '✓ ' : '') + esc(T('wsAnswersOpt')) + '</button></div></div>' +
    '<div class="row"><button class="pill" data-act="wspreview" ' + (W.cfg === '' ? 'disabled' : '') + '>' + esc(T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="wsexport" ' + (W.cfg === '' ? 'disabled' : '') + '>' + esc(CORRE.tr('pdfMake')) + '</button></div>';
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('wsPrevTitle')) + '</b><button class="pill xs" data-act="wspreview">' + esc(T('wsRemake')) + '</button><button class="pill xs" data-act="wsprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' + pagedHtml(W.prev, W.size) + '</div>';
  return h + '</div>';
}
// 色數學習單的拼音：數字和顏色只會用到這十幾個字，一個字一個字從跑吧的拼音資料庫（台灣讀音）查
let COL_RD = null;
async function colReadings(){
  if(COL_RD) return COL_RD;
  const chars = {}; ('零一二兩两三四五六七八九十百千色' + Object.keys(COL.COLORS).map(k => COL.COLORS[k].zh.join('')).join('')).split('').forEach(ch => { chars[ch] = 1; });
  const m = {}; for(const ch of Object.keys(chars)){ const p = await window.CORRE.pinyinOf(ch); if(p) m[ch] = p; }
  return (COL_RD = m);
}
function wsSheetHtml(){
  return '<div class="ws-bar noprint"><div class="row"><button class="pill sm" data-act="wsback">← ' + esc(T('back')) + '</button>' +
    '<button class="pill sm" data-act="' + (S.wsKind === 'bbk' ? 'bwsmake' : 'wsmake') + '">' + esc(T('wsRemake')) + '</button><button class="pill fill sm" data-act="wsprint">' + esc(T('wsPrint')) + '</button></div>' +
    '<p class="hint">' + esc(T('wsPrintTip')) + '</p></div><div class="ws" style="zoom:' + sizeK(S.wsKind === 'bbk' ? S.bws.size : S.ws.size) + '">' + S.wsSheet + '</div>';
}
// ---- 列印：跑吧學習單 PDF ----
const CWS_MAX = 50;
function cwsDefaults(){
  return { src: '', lv: '', pool: null, poolKey: '', loading: false, name: '', script: I18N.getLang() === 'sc' ? 'simp' : 'trad',
    mode: 'all', n: 10, picked: [], blanks: {}, fillMode: 'random',
    types: { read: true, order: true, fill: false, trans: false, match: false, dict: false },
    lang: I18N.getLang() === 'en' ? 'en' : 'es', pinyin: true, zhuyin: false, size: 14, busy: false, msg: '', ok: false, prev: null };
}
const phonOf = W => W.pinyin && W.zhuyin ? 'both' : W.pinyin ? 'pinyin' : W.zhuyin ? 'zhuyin' : 'off';
const phonSet = (W, k) => { W.pinyin = k === 'pinyin' || k === 'both'; W.zhuyin = k === 'zhuyin' || k === 'both'; };
const PHON_LIST = () => [['pinyin', T('bwsPinyin')], ['zhuyin', T('bwsZhuyin')], ['both', T('bwsBoth')], ['off', T('bwsOff')]];
const cwsTouch = () => { const W = S.cws; W.msg = ''; W.prev = null; };
const cwsDraw = (len, n) => { const a = []; for(let i = 0; i < len; i++) a.push(i); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a.slice(0, n); };
// 目前會放進學習單的句子（在句子來源裡的位置）
function cwsChosen(){
  const W = S.cws, pool = W.pool || [];
  if(W.mode === 'all') return pool.map((s, i) => i).slice(0, CWS_MAX);
  if(W.mode === 'n'){
    const n = Math.min(W.n, pool.length);
    if(W.picked.length !== n || W.picked.some(i => i >= pool.length)) W.picked = cwsDraw(pool.length, n);
  }
  return W.picked.slice().sort((a, b) => a - b).slice(0, CWS_MAX);
}
function cwsData(){
  const W = S.cws;
  return { name: W.name, script: W.script, sentences: cwsChosen().map(i => {
    const b = W.fillMode === 'pick' && W.blanks[i];
    return b && b.length ? Object.assign({}, W.pool[i], { blank: b }) : W.pool[i];
  }) };
}
async function cwsLoadPool(){
  const W = S.cws, key = W.src + '|' + W.lv;
  W.poolKey = key; W.pool = null; W.picked = []; W.blanks = {}; W.name = ''; cwsTouch();
  if(!W.src){ render(); return; }
  W.loading = true; render();
  try{
    let list;
    if(W.src.slice(0, 2) === 'B:'){
      const b = S.a.banks.find(x => x.sid === W.src.slice(2));
      list = (b && b.data && b.data.sentences) || []; W.name = b ? CORRE.bankName(b) : '';
      W.script = b && b.data && b.data.script === 'simp' ? 'simp' : 'trad';
      const ph = (b && b.data && b.data.phonetic) || 'pinyin';
      W.pinyin = ph !== 'zhuyin'; W.zhuyin = ph === 'zhuyin' || ph === 'both';   // 預設跟句庫的拼音／注音設定一樣
    }else if(W.src.slice(0, 2) === 'L:'){
      list = await PUB.loadLevel(W.src.slice(2)); W.name = T('srcLevel', { l: W.src.slice(2) });
    }else{
      const p = (S.packs || []).find(x => x.id === W.src.slice(2));
      list = p ? await PUB.packSentences(p, W.lv) : []; W.name = p ? packLabel(p) : '';
    }
    if(W.poolKey !== key) return;
    W.pool = list.filter(s => s && Array.isArray(s.trad));
    W.mode = W.pool.length > CWS_MAX ? 'n' : 'all';
  }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
  W.loading = false; render();
}
function cwsFormHtml(){
  const A = S.a, W = S.cws || (S.cws = cwsDefaults());
  let h = '<div class="card" id="cwsCard">';
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row"><button class="pill fill" data-act="needsub">' + esc(CORRE.tr('pdfMake')) + '</button></div></div>';
  ensurePacks();
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const chipB = (on, label, act, k) => '<button class="pill sm chip ' + (on ? 'on' : '') + '" data-act="' + act + '"' + (k ? ' data-k="' + k + '"' : '') + '>' + (on ? '✓ ' : '') + esc(label) + '</button>';
  const pool = W.pool, chosen = pool ? cwsChosen() : [];
  const anyType = Object.keys(W.types).some(k => W.types[k]);
  // 句子來源
  h += '<div class="field"><label>' + esc(T('sourceLabel')) + '</label><select data-sel="cwssrc"><option value="">' + esc(T('cwsPickSrc')) + '</option>' + srcOptions(W.src, true) + '</select></div>';
  if(W.src.slice(0, 2) === 'P:') h += '<div class="field"><label>' + esc(T('srcLevelLabel')) + '</label><select data-sel="cwslv">' + srcLvOptions(W.lv) + '</select></div>';
  if(W.loading) h += '<p class="hint">' + esc(T('cwsLoading')) + '</p>';
  if(pool){
    h += '<p class="hint">' + esc(T('cwsCount', { n: pool.length })) + '</p>';
    if(W.src.slice(0, 2) !== 'B:') h += '<div class="field"><label>' + esc(CORRE.tr('script')) + '</label><div class="row" style="margin-top:0">' + pills('cwsscript', W.script, [['trad', CORRE.tr('trad')], ['simp', CORRE.tr('simp')]]) + '</div></div>';
    // 題數／句子
    const modes = [].concat(pool.length <= CWS_MAX ? [['all', T('cwsAll')]] : [], [['n10', T('cwsNSent', { n: 10 })], ['n20', T('cwsNSent', { n: 20 })], ['pick', T('cwsPickOwn')]]);
    const curMode = W.mode === 'n' ? 'n' + W.n : W.mode;
    h += '<div class="field"><label>' + esc(T('cwsAmount')) + '</label><div class="row" style="margin-top:0">' + pills('cwsmode', curMode, modes) +
      (W.mode === 'n' ? '<button class="pill sm" data-act="cwsredraw">' + esc(T('cwsRedraw')) + '</button>' : '') + '</div>';
    if(W.mode === 'pick'){
      h += '<p class="hint">' + esc(T('cwsPickHint', { n: chosen.length })) + '</p><div class="cws-list">' + pool.map((s, i) => {
        const on = W.picked.indexOf(i) >= 0;
        return '<button class="pill sm cws-row ' + (on ? 'on' : '') + '" data-act="cwspick" data-i="' + i + '"><span>' + (on ? '✓ ' : '') + esc((s.trad || []).join('')) + '</span><small>' + esc((I18N.getLang() === 'en' ? (s.en || s.es) : s.es) || '') + '</small></button>';
      }).join('') + '</div>';
    }
    h += '</div>';
  }
  // 內容（題型）
  h += '<div class="field"><label>' + esc(CORRE.tr('pdfTypes')) + '</label><div class="row" style="margin-top:0">' +
    [['read', 'pdfRead'], ['order', 'pdfOrder'], ['fill', 'pdfFill'], ['trans', 'pdfTrans'], ['match', 'pdfMatch'], ['dict', 'pdfDict']].map(x => chipB(W.types[x[0]], CORRE.tr(x[1]), 'cwstype', x[0])).join('') + '</div></div>';
  if(W.types.fill){
    h += '<div class="field"><label>' + esc(T('cwsFillMode')) + '</label><div class="row" style="margin-top:0">' + pills('cwsfm', W.fillMode, [['random', T('cwsFillRand')], ['pick', T('cwsFillPick')]]) + '</div>';
    if(W.fillMode === 'pick' && pool){
      h += '<p class="hint">' + esc(T('cwsFillHint')) + '</p><div class="cws-list">' + chosen.map(i => {
        const s = pool[i], bl = W.blanks[i] || [];
        return '<div class="cws-fill"><span class="no">' + (chosen.indexOf(i) + 1) + '.</span>' + (s.trad || []).map((w, k) =>
          '<button class="pill xs ' + (bl.indexOf(k) >= 0 ? 'on' : '') + '" data-act="cwsblank" data-i="' + i + '" data-w="' + k + '">' + esc(w) + '</button>').join('') + '</div>';
      }).join('') + '</div>';
    }
    h += '</div>';
  }
  // 翻譯語言、拼音／注音
  h += '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('cwslang', W.lang, [['es', '中文＋Español'], ['en', '中文＋English']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('cwsphon', phonOf(W), PHON_LIST()) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('cwssize', W.size, [[14, '14'], [16, '16'], [21, '21']]) + '</div></div>';
  const can = pool && chosen.length && anyType && !W.busy;
  h += '<div class="row"><button class="pill" data-act="cwsprev" ' + (can ? '' : 'disabled') + '>' + esc(T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="cwsmake" ' + (can ? '' : 'disabled') + '>' + esc(W.busy ? CORRE.tr('pdfWorking') : CORRE.tr('pdfMake')) + '</button></div>' +
    (pool && !anyType ? '<p class="hint">' + esc(T('cwsNoType')) + '</p>' : '') +
    (W.msg ? '<div class="' + (W.ok ? 'ok' : 'err') + '">' + esc(W.msg) + '</div>' : '');
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('cwsPrevTitle', { n: W.prev.length })) + '</b><button class="pill xs" data-act="cwsprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' +
    W.prev.map(u => '<img src="' + u + '" alt="">').join('') + '</div>';
  return h + '</div>';
}
// ---- 列印：把／被學習單（重用跑吧的排版引擎 CORRE.makeWorksheet；句子拼音來自遊戲的 sentences-tk.json）----
const BAW_MAX = 50;
function bawDefaults(){
  return { src: '', pool: null, loading: false, name: '', script: I18N.getLang() === 'sc' ? 'simp' : 'trad',
    mode: 'n', n: 10, picked: [], blanks: {}, fillMode: 'ch',
    types: { read: true, order: true, fill: false, trans: false },
    lang: I18N.getLang() === 'en' ? 'en' : 'es', pinyin: true, zhuyin: false, size: 14, busy: false, msg: '', ok: false, prev: null };
}
const bawW = () => (S.baw[S.g] || (S.baw[S.g] = bawDefaults()));
const bawTouch = () => { const W = bawW(); W.msg = ''; W.prev = null; };
function bawParseTk(arr){
  const o = { trad: [], simp: [], pinyin: [] };
  (arr || []).forEach(x => { const [tc, sc, py] = String(x).split('|'); o.trad.push(tc); o.simp.push(sc || tc); o.pinyin.push(py || ''); });
  return o;
}
function bawChosen(){
  const W = bawW(), pool = W.pool || [];
  if(W.mode === 'all') return pool.map((s, i) => i).slice(0, BAW_MAX);
  if(W.mode === 'n'){
    const n = Math.min(W.n, pool.length);
    if(W.picked.length !== n || W.picked.some(i => i >= pool.length)) W.picked = cwsDraw(pool.length, n);
  }
  return W.picked.slice().sort((a, b) => a - b).slice(0, BAW_MAX);
}
function bawData(){
  const W = bawW(), ch = BA_CH(S.g);
  return { name: W.name, script: W.script, sentences: bawChosen().map(i => {
    const s = W.pool[i];
    let blank = null;
    if(W.fillMode === 'pick') blank = W.blanks[i];
    else if(W.fillMode === 'ch'){ blank = []; s.trad.forEach((w, k) => { if(w === ch) blank.push(k); }); }
    return Object.assign({}, s, { blank: blank && blank.length ? blank : null });
  }) };
}
async function bawLoadPool(){
  const g = S.g, W = bawW(), key = W.src;
  W.pool = null; W.picked = []; W.blanks = {}; W.name = ''; bawTouch();
  if(!W.src){ render(); return; }
  W.loading = true; render();
  try{
    const [list, tks] = await Promise.all([DATA.loadSentences(g), DATA.loadSentenceTokens(g)]);
    if(W.src !== key) return;
    const byId = new Map(list.map(x => [x.id, x]));
    const fromGame = x => Object.assign(bawParseTk(tks[x.id]), { es: x.es, en: x.en });
    let pool;
    if(W.src.slice(0, 2) === 'B:'){
      const b = S.a.babanks[g].find(x => x.sid === W.src.slice(2));
      pool = b ? (b.ids || []).map(id => byId.get(id)).filter(x => x && tks[x.id]).map(fromGame).concat((b.custom || []).map(c => Object.assign(bawParseTk(c.tk), { es: c.es || '', en: c.en || '' }))) : [];
      W.name = b ? (b.name || '') : '';
    }else{
      const lv = +W.src.slice(2);
      pool = list.filter(x => (!lv || x.lv === lv) && tks[x.id]).map(fromGame);
      W.name = T('bawTitle', { c: BA_CH(g) }) + (lv ? ' · ' + T('levelN', { n: lv }) : '');
    }
    W.pool = pool.filter(s => s.trad.length);
    W.mode = W.pool.length <= 10 ? 'all' : 'n';
  }catch(e){ console.error(e); W.msg = T('bawFail'); W.ok = false; }
  W.loading = false; render();
}
function bawFormHtml(){
  const A = S.a, g = S.g, W = bawW();
  let h = '<div class="card" id="bawCard">';
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row"><button class="pill fill" data-act="needsub">' + esc(CORRE.tr('pdfMake')) + '</button></div></div>';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const chipB = (on, label, act, k) => '<button class="pill sm chip ' + (on ? 'on' : '') + '" data-act="' + act + '" data-k="' + k + '">' + (on ? '✓ ' : '') + esc(label) + '</button>';
  const pool = W.pool, chosen = pool ? bawChosen() : [];
  const anyType = Object.keys(W.types).some(k => W.types[k]);
  const lvs = []; for(let i = 1; i <= baLvCount(g); i++) lvs.push(i);
  h += '<div class="field"><label>' + esc(T('sourceLabel')) + '</label><select data-sel="bawsrc"><option value="">' + esc(T('bawSrcPick')) + '</option>' +
    '<option value="L:0"' + (W.src === 'L:0' ? ' selected' : '') + '>' + esc(T('bawSrcAll')) + '</option>' +
    lvs.map(i => '<option value="L:' + i + '"' + (W.src === 'L:' + i ? ' selected' : '') + '>' + esc(T('bawSrcLv', { n: i })) + '</option>').join('') +
    A.babanks[g].map(b => '<option value="B:' + b.sid + '"' + (W.src === 'B:' + b.sid ? ' selected' : '') + '>' + esc(T('bawSrcBank', { name: b.name || ('#' + (b.slot + 1)) })) + '</option>').join('') + '</select></div>';
  if(W.loading) h += '<p class="hint">' + esc(T('cwsLoading')) + '</p>';
  if(pool){
    h += '<p class="hint">' + esc(T('cwsCount', { n: pool.length })) + '</p>';
    h += '<div class="field"><label>' + esc(CORRE.tr('script')) + '</label><div class="row" style="margin-top:0">' + pills('bawscript', W.script, [['trad', CORRE.tr('trad')], ['simp', CORRE.tr('simp')]]) + '</div></div>';
    const modes = [].concat(pool.length <= BAW_MAX ? [['all', T('cwsAll')]] : [], [10, 20, 30].filter(n => n < pool.length).map(n => ['n' + n, T('cwsNSent', { n })]), [['pick', T('cwsPickOwn')]]);
    const curMode = W.mode === 'n' ? 'n' + W.n : W.mode;
    h += '<div class="field"><label>' + esc(T('cwsAmount')) + '</label><div class="row" style="margin-top:0">' + pills('bawmode', curMode, modes) +
      (W.mode === 'n' ? '<button class="pill sm" data-act="bawredraw">' + esc(T('cwsRedraw')) + '</button>' : '') + '</div>';
    if(W.mode === 'pick'){
      const sc = W.script === 'simp';
      h += '<p class="hint">' + esc(T('cwsPickHint', { n: chosen.length })) + '</p><div class="cws-list">' + pool.map((s, i) => {
        const on = W.picked.indexOf(i) >= 0;
        return '<button class="pill sm cws-row ' + (on ? 'on' : '') + '" data-act="bawpick" data-i="' + i + '"><span>' + (on ? '✓ ' : '') + esc((sc ? s.simp : s.trad).join('')) + '</span><small>' + esc((I18N.getLang() === 'en' ? (s.en || s.es) : s.es) || '') + '</small></button>';
      }).join('') + '</div>';
    }
    h += '</div>';
  }
  h += '<div class="field"><label>' + esc(CORRE.tr('pdfTypes')) + '</label><div class="row" style="margin-top:0">' +
    [['read', 'pdfRead'], ['order', 'pdfOrder'], ['fill', 'pdfFill'], ['trans', 'pdfTrans']].map(x => chipB(W.types[x[0]], CORRE.tr(x[1]), 'bawtype', x[0])).join('') + '</div></div>';
  if(W.types.fill){
    h += '<div class="field"><label>' + esc(T('cwsFillMode')) + '</label><div class="row" style="margin-top:0">' + pills('bawfm', W.fillMode, [['ch', T('bawFillCh', { c: BA_CH(g) })], ['random', T('cwsFillRand')], ['pick', T('cwsFillPick')]]) + '</div>';
    if(W.fillMode === 'pick' && pool){
      const sc = W.script === 'simp';
      h += '<p class="hint">' + esc(T('cwsFillHint')) + '</p><div class="cws-list">' + chosen.map(i => {
        const s = pool[i], bl = W.blanks[i] || [];
        return '<div class="cws-fill"><span class="no">' + (chosen.indexOf(i) + 1) + '.</span>' + (sc ? s.simp : s.trad).map((w, k) =>
          '<button class="pill xs ' + (bl.indexOf(k) >= 0 ? 'on' : '') + '" data-act="bawblank" data-i="' + i + '" data-w="' + k + '">' + esc(w) + '</button>').join('') + '</div>';
      }).join('') + '</div>';
    }
    h += '</div>';
  }
  h += '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('bawlang', W.lang, [['es', '中文＋Español'], ['en', '中文＋English']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('bawphon', phonOf(W), PHON_LIST()) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('bawsize', W.size, [[14, '14'], [16, '16'], [21, '21']]) + '</div></div>';
  const can = pool && chosen.length && anyType && !W.busy;
  h += '<div class="row"><button class="pill" data-act="bawprev" ' + (can ? '' : 'disabled') + '>' + esc(T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="bawmake" ' + (can ? '' : 'disabled') + '>' + esc(W.busy ? CORRE.tr('pdfWorking') : CORRE.tr('pdfMake')) + '</button></div>' +
    (pool && !anyType ? '<p class="hint">' + esc(T('cwsNoType')) + '</p>' : '') +
    (W.msg ? '<div class="' + (W.ok ? 'ok' : 'err') + '">' + esc(W.msg) + '</div>' : '');
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('cwsPrevTitle', { n: W.prev.length })) + '</b><button class="pill xs" data-act="bawprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' +
    W.prev.map(u => '<img src="' + u + '" alt="">').join('') + '</div>';
  return h + '</div>';
}
// ---- 列印：比比看學習單（用遊戲那邊的 engine.js＋worksheet.js，出題跟遊戲完全一樣）----
const BBK_BASE = window.BBK_BASE || '../compara-y-adivina/';   // 同一個網站底下的比比看
let bbkLoad = null;
function loadBbk(){
  if(!bbkLoad) bbkLoad = (async () => {
    const add = src => new Promise((res, rej) => { const el = document.createElement('script'); el.src = BBK_BASE + src; el.onload = res; el.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(el); });
    if(!window.THEME_PACK) await add('themes/people.js?v=6-5');
    if(!window.BBK_ENGINE) await add('engine.js?v=6-8');
    if(!window.BBK_WORKSHEET) await add('worksheet.js?v=6-8');
    return window.BBK_ENGINE(window.THEME_PACK);
  })().catch(e => { bbkLoad = null; throw e; });
  return bbkLoad;
}
function bwsDefaults(){
  const l = I18N.getLang();
  return { sel: 'L1', prev: null, size: 14, n: 10, simp: l === 'sc', lang: l === 'en' ? 'en' : 'es', phon: 'pinyin', answers: true, busy: false, msg: '' };
}
function bwsRange(W){
  if(W.sel[0] === 'L') return { lv: +W.sel[1], dims: [], types: [], n: W.n, name: '' };
  const it = S.a.bbk[+W.sel]; if(!it) return null;
  return { lv: it.lv, dims: it.d || [], types: it.t || [], n: W.n, name: it.name };
}
function bwsFormHtml(){
  const A = S.a, W = S.bws || (S.bws = bwsDefaults());
  let h = '<div class="card" id="bbkWsCard">';
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row">' + lockBtn(T('wsMake')) + '</div></div>';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const mine = A.bbkReady ? A.bbk : [];
  h += '<div class="field"><label>' + esc(T('bwsRange')) + '</label><select data-sel="bwssel">' +
    [1, 2, 3].map(n => '<option value="L' + n + '" ' + (W.sel === 'L' + n ? 'selected' : '') + '>' + esc(T('bwsLevel', { n })) + '</option>').join('') +
    (mine.length ? '<optgroup label="' + esc(T('bwsMine')) + '">' + mine.map((it, i) => '<option value="' + i + '" ' + (W.sel === String(i) ? 'selected' : '') + '>' + esc(it.name) + '</option>').join('') + '</optgroup>' : '') +
    '</select>' + (W.sel[0] !== 'L' && mine[+W.sel] ? '<p class="hint">' + esc(bbkSummary(mine[+W.sel])) + '</p>' : '') + '</div>' +
    '<div class="field"><label>' + esc(T('wsCount')) + '</label><div class="row" style="margin-top:0">' + pills('bwsn', W.n, [[5, '5'], [10, '10'], [15, '15'], [20, '20']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('wsScript')) + '</label><div class="row" style="margin-top:0">' + pills('bwssimp', W.simp ? 1 : 0, [[0, '繁體'], [1, '简体']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('bwslang', W.lang, [['es', '中文＋Español'], ['en', '中文＋English'], ['zh', T('bwsOnlyZh')]]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('bwsphon', W.phon, [['pinyin', T('bwsPinyin')], ['zhuyin', T('bwsZhuyin')], ['both', T('bwsBoth')], ['off', T('bwsOff')]]) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('bwssize', W.size, [[14, '14'], [16, '16'], [21, '21']]) + '</div></div>' +
    '<div class="field"><div class="row" style="margin-top:0"><button class="pill sm chip ' + (W.answers ? 'on' : '') + '" data-act="bwsans">' + (W.answers ? '✓ ' : '') + esc(T('wsAnswersOpt')) + '</button></div></div>' +
    '<div class="row"><button class="pill" data-act="bwspreview" ' + (W.busy ? 'disabled' : '') + '>' + esc(W.busy ? T('loading') : T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="bwsexport" ' + (W.busy ? 'disabled' : '') + '>' + esc(CORRE.tr('pdfMake')) + '</button></div>' +
    (W.msg ? '<div class="err">' + esc(W.msg) + '</div>' : '');
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('wsPrevTitle')) + '</b><button class="pill xs" data-act="bwspreview">' + esc(T('wsRemake')) + '</button><button class="pill xs" data-act="bwsprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' + pagedHtml(W.prev, W.size) + '</div>';
  return h + '</div>';
}
// 做一張學習單（HTML）。失敗時把原因放進 W.msg，回傳 null
async function bwsBuild(){
  const W = S.bws; if(!W || !S.a.plan.active || W.busy) return null;
  const rg = bwsRange(W); if(!rg) return null;
  W.busy = true; W.msg = ''; render();
  let E;
  try{ E = await loadBbk(); }catch(e){ W.busy = false; W.msg = T('bwsLoadFail'); render(); return null; }
  W.busy = false;
  const range = { lv: rg.lv, dims: rg.dims, types: rg.types, n: rg.n };
  const qs = E.makeRound(rg.lv, range);
  if(!qs.length){ W.msg = T('bwsNoQ'); render(); return null; }
  return window.BBK_WORKSHEET(E, qs, { range, title: rg.name, simp: W.simp, lang: W.lang, phon: W.phon, answers: W.answers, base: BBK_BASE });
}
async function bwsMake(){
  const h = await bwsBuild(); if(!h) return;
  S.wsKind = 'bbk'; S.wsSheet = h; S.bws.prev = h;
  render(); window.scrollTo(0, 0);
}
async function bwsPreview(){ const h = await bwsBuild(); if(h){ S.bws.prev = h; render(); } }
// 輸出PDF：用預覽的同一張，再叫出列印
async function bwsExport(){
  const h = S.bws.prev || await bwsBuild(); if(!h) return;
  S.bws.prev = h; S.wsKind = 'bbk'; S.wsSheet = h; render(); window.scrollTo(0, 0);
  setTimeout(() => window.print(), 400);
}
// ---- 列印：墨龍飛天詞表學習單 PDF ----
function dwsDefaults(){ const l = I18N.getLang(); return { sel: [], lang: l === 'en' ? 'en' : 'es', simp: l === 'sc', pinyin: true, zhuyin: false, types: { match: true, t1: false, t2: false, choice: false, dict: false, sent: false }, list: true, mix: false, answers: true, size: 14, prev: null, busy: false, msg: '', ok: false }; }
const dwsHas = W => W.sel.length && (W.list || Object.keys(W.types).some(k => W.types[k] && !(W.lang === 'zh' && ['match', 't1', 't2', 'choice'].indexOf(k) >= 0)));
function dwsFormHtml(){
  let h = '<div class="card" id="dragonWsCard">';
  if(!DR.ready()) return h + maintBox() + '</div>';
  const A = S.a, W = S.dws || (S.dws = dwsDefaults());
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row">' + lockBtn(T('wsMake')) + '</div></div>';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const chipB = (on, label, act) => '<button class="pill sm chip ' + (on ? 'on' : '') + '" data-act="' + act + '">' + (on ? '✓ ' : '') + esc(label) + '</button>';
  h += '<div class="field"><label>' + esc(T('dragonWsThemes')) + '</label><div class="row" style="margin-top:0">' +
    DR.IDS.map(id => chip(W.sel.indexOf(id) >= 0, DR.builtinName(id), 'dwst', id)).join('') + A.dragon.themes.map(t => chip(W.sel.indexOf(t.id) >= 0, '★ ' + t.name, 'dwst', t.id)).join('') + '</div></div>' +
    '<div class="field"><label>' + esc(T('dragonWsTypes')) + '</label><div class="row" style="margin-top:0">' +
    [['match', 'dwtMatch', 1], ['t1', 'dwtT1', 1], ['t2', 'dwtT2', 1], ['choice', 'dwtChoice', 1], ['dict', 'dwtDict', 0], ['sent', 'dwtSent', 0]].filter(x => !(x[2] && W.lang === 'zh')).map(x => chipB(W.types[x[0]], T(x[1]), 'dwstype" data-k="' + x[0])).join('') + '</div></div>' +
    '<div class="field"><div class="row" style="margin-top:0">' + chipB(W.mix, T('dwtMix'), 'dwsmix') + chipB(W.list, T('dwtList'), 'dwslist') + chipB(W.answers, T('wsAnswersOpt'), 'dwsans') + '</div></div>' +
    '<div class="field"><label>' + esc(T('wsScript')) + '</label><div class="row" style="margin-top:0">' + pills('dwssimp', W.simp ? 1 : 0, [[0, '繁體'], [1, '简体']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('dwslang', W.lang, [['es', '中文＋Español'], ['en', '中文＋English'], ['zh', T('bwsOnlyZh')]]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('dwsphon', phonOf(W), PHON_LIST()) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('dwssize', W.size, [[14, '14'], [16, '16'], [18, '18']]) + '</div></div>' +
    '<div class="row"><button class="pill" data-act="dwsprev" ' + (!dwsHas(W) || W.busy ? 'disabled' : '') + '>' + esc(T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="dwsmake" ' + (!dwsHas(W) || W.busy ? 'disabled' : '') + '>' + esc(W.busy ? CORRE.tr('pdfWorking') : CORRE.tr('pdfMake')) + '</button></div>' +
    (W.msg ? '<div class="' + (W.ok ? 'ok' : 'err') + '">' + esc(W.msg) + '</div>' : '');
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('cwsPrevTitle', { n: W.prev.length })) + '</b><button class="pill xs" data-act="dwsprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' +
    W.prev.map(u => '<img src="' + u + '" alt="">').join('') + '</div>';
  return h + '</div>';
}
// ---- 列印：天打雷劈學習單 PDF（字來源：我的字庫／內建級別／自己挑字）----
function rwsDefaults(){ const l = I18N.getLang(); return { src: 'bank', bank: '0', lvs: ['N1'], text: '', n: 10, lang: l === 'en' ? 'en' : l === 'es' ? 'es' : 'zh', simp: l === 'sc', pinyin: true, zhuyin: true, types: { py: true, zy: false, tone: false }, list: true, answers: true, size: 14, prev: null, busy: false, msg: '', ok: false }; }
const rwsHas = W => (W.list || Object.keys(W.types).some(k => W.types[k]));
// 取出要印的字：[{c, s, r}]；字庫來源要先把內建字庫讀進來
async function rwsWords(W){
  const A = S.a;
  if(W.src === 'bank'){ const b = A.rayo.banks[+W.bank]; return b ? b.chars.map(x => ({ c: x.c, s: x.s, r: x.r.slice() })) : []; }
  if(!RY.loaded()){ try{ await RY.loadWords(); }catch(e){ console.error(e); throw new Error(T('rwsLibFail')); } }
  if(W.src === 'level'){ const out = []; RY.LEVELS.filter(l => W.lvs.indexOf(l) >= 0).forEach(l => RY.wordsOfLevel(l).forEach(w => out.push({ c: w.c, s: w.s || w.c, r: w.r.slice() }))); return out; }
  const seen = new Set(), out = [];
  [...String(W.text || '')].forEach(ch => {
    if(seen.has(ch)) return; seen.add(ch);
    let w = RY.builtinOf(ch);
    if(!w) A.rayo.banks.some(b => (w = b.chars.find(x => x.c === ch || x.s === ch)) && true);
    if(w) out.push({ c: w.c, s: w.s || w.c, r: w.r.slice() });
  });
  return out.slice(0, 50);
}
function rwsFormHtml(){
  let h = '<div class="card" id="rayoWsCard">';
  if(!RY.ready()) return h + maintBox() + '</div>';
  const A = S.a, W = S.rws || (S.rws = rwsDefaults());
  if(!A.plan.active) return h + '<div class="notice">🔒 ' + esc(T('wsLocked')) + ' <a href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subscribe')) + '</a></div><div class="row">' + lockBtn(T('wsMake')) + '</div></div>';
  if(!A.rayoReady) return h + '<div class="notice">' + esc(T('bbkUnavailable')) + '</div></div>';
  const pills = (act, cur, list) => list.map(x => '<button class="pill sm ' + (String(cur) === String(x[0]) ? 'on' : '') + '" data-act="' + act + '" data-k="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const chipB = (on, label, act, k) => '<button class="pill sm chip ' + (on ? 'on' : '') + '" data-act="' + act + '"' + (k !== undefined ? ' data-k="' + k + '"' : '') + '>' + (on ? '✓ ' : '') + esc(label) + '</button>';
  const banks = A.rayo.banks;
  if(W.src === 'bank' && !banks[+W.bank]) W.bank = '0';
  h += '<p class="hint">' + esc(T('rwsHint')) + '</p><div class="field"><label>' + esc(T('rwsSrc')) + '</label><div class="row" style="margin-top:0">' +
    pills('rwssrc', W.src, [['bank', T('rwsSrcBank')], ['level', T('rwsSrcLevel')], ['pick', T('rwsSrcPick')]]) + '</div></div>';
  if(W.src === 'bank'){
    h += banks.length ? '<div class="field"><div class="row" style="margin-top:0">' + banks.map((b, i) => chip(W.bank === String(i), '' + b.name + '（' + b.chars.length + '）', 'rwsbank', i)).join('') + '</div></div>'
      : '<div class="notice">' + esc(T('rwsNoBank')) + '</div>';
  }else if(W.src === 'level'){
    h += '<div class="field"><div class="row" style="margin-top:0">' + RY.LEVELS.map(l => chip(W.lvs.indexOf(l) >= 0, l, 'rwslv', l)).join('') + '</div></div>';
  }else{
    h += '<div class="field"><p class="hint">' + esc(T('rwsPickHint')) + '</p><textarea id="rwsText" rows="3" maxlength="400" data-inp="rwstext">' + esc(W.text) + '</textarea></div>';
  }
  if(W.src !== 'pick') h += '<div class="field"><label>' + esc(T('rwsCount')) + '</label><div class="row" style="margin-top:0">' + pills('rwscount', W.n, [[10, '10'], [20, '20'], [30, '30'], [50, T('rwsCountAll')]]) + '</div></div>';
  h += '<div class="field"><label>' + esc(T('rwsTypes')) + '</label><div class="row" style="margin-top:0">' +
    [['py', 'rwsTPy'], ['zy', 'rwsTZy'], ['tone', 'rwsTTone']].map(x => chipB(W.types[x[0]], T(x[1]), 'rwstype', x[0])).join('') + '</div></div>' +
    '<div class="field"><div class="row" style="margin-top:0">' + chipB(W.list, T('rwsList'), 'rwslist') + chipB(W.answers, T('wsAnswersOpt'), 'rwsans') + '</div></div>' +
    (W.list ? '<div class="field"><label>' + esc(T('rwsPhon')) + '</label><div class="row" style="margin-top:0">' + pills('rwsphon', phonOf(W), PHON_LIST().filter(x => x[0] !== 'off')) + '</div></div>' : '') +
    '<div class="field"><label>' + esc(T('wsScript')) + '</label><div class="row" style="margin-top:0">' + pills('rwssimp', W.simp ? 1 : 0, [[0, '繁體'], [1, '简体']]) + '</div></div>' +
    '<div class="field"><label>' + esc(T('bwsLang')) + '</label><div class="row" style="margin-top:0">' + pills('rwslang', W.lang, [['zh', T('bwsOnlyZh')], ['es', '中文＋Español'], ['en', '中文＋English']]) + '</div></div>' +
    '<div class="field"><label>' + esc(CORRE.tr('pdfSize')) + '</label><div class="row" style="margin-top:0">' + pills('rwssize', W.size, [[14, '14'], [16, '16'], [18, '18']]) + '</div></div>' +
    '<div class="row"><button class="pill" data-act="rwsprev" ' + (!rwsHas(W) || W.busy ? 'disabled' : '') + '>' + esc(T('cwsPreview')) + '</button>' +
    '<button class="pill fill" data-act="rwsmake" ' + (!rwsHas(W) || W.busy ? 'disabled' : '') + '>' + esc(W.busy ? CORRE.tr('pdfWorking') : CORRE.tr('pdfMake')) + '</button></div>' +
    (W.msg ? '<div class="' + (W.ok ? 'ok' : 'err') + '">' + esc(W.msg) + '</div>' : '');
  if(W.prev) h += '<div class="cws-prev"><div class="row"><b>' + esc(T('cwsPrevTitle', { n: W.prev.length })) + '</b><button class="pill xs" data-act="rwsprev">' + esc(T('rwsAgain')) + '</button><button class="pill xs" data-act="rwsprevclose">' + esc(T('cwsPrevClose')) + '</button></div>' +
    W.prev.map(u => '<img src="' + u + '" alt="">').join('') + '</div>';
  return h + '</div>';
}
function bodyHtml(){
  if(S.acct === 'loading' || S.acct === '') return '<p class="hint center">' + esc(T('loading')) + '</p>';
  if(S.acct === 'error') return '<div class="err">' + esc(S.msg) + '</div><div class="row"><button class="pill" data-act="reload">' + esc(T('retry')) + '</button></div>';
  switch(S.route){
    case 'classes': return classesHtml();
    case 'admin': return adminHtml();
    case 'class': return classHtml();
    case 'game': return S.wsSheet ? wsSheetHtml() : gameHtml();
    case 'bank': return bankRouteHtml();
    default: return homeHtml();
  }
}

// ---- 學習單預覽：像跑吧一樣「一頁一頁」（色數、比比看是 HTML，要自己量高度分頁）----
// size＝字體大小（跟跑吧一樣 14／16／21，14 是現在的大小）；版面用縮放：先排在 (718/k)×(1030/k) 的邏輯頁，再整頁放大
const PG_CACHE = new Map();
const sizeK = size => (+size || 14) / 14;
async function paginateHtml(src, k){
  const W = 718 / k, H = 1030 / k;
  const mz = document.createElement('div');
  mz.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;width:' + W + 'px';
  document.body.appendChild(mz);
  try{
    const tpl = document.createElement('template'); tpl.innerHTML = src;
    // 殼：沿著「只有一個子元素」的鏈往下（比比看外面還包著 .bbkws）
    const chain = []; let cur = tpl.content;
    while(cur.children.length === 1){ cur = cur.firstElementChild; chain.push(cur); }
    const nodes = [...cur.children];
    const pages = [];
    const newPage = () => {
      const outer = document.createElement('div'); outer.className = 'ws pgws';
      let inner = outer; chain.forEach(c => { const e = c.cloneNode(false); inner.appendChild(e); inner = e; });
      mz.appendChild(outer); const pg = { outer, inner }; pages.push(pg); return pg;
    };
    // 先全部放進去等圖片載入，再量高度
    const warm = newPage(); nodes.forEach(n => warm.inner.appendChild(n));
    await Promise.all([...warm.inner.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 4000); })));
    pages.length = 0; mz.innerHTML = '';
    let pg = newPage();
    const over = () => pg.outer.offsetHeight > H;
    const isKey = n => /(^|[\s-])key($|\s)|bw-key|ws-key/.test(n.className || '');
    const put = n => {
      if(isKey(n) && pg.inner.children.length) pg = newPage();
      pg.inner.appendChild(n);
      if(!over() || pg.inner.children.length === 1 && !n.children.length) return;
      if(pg.inner.children.length > 1){ pg.inner.removeChild(n); pg = newPage(); pg.inner.appendChild(n); if(!over()) return; }
      // 一塊就超過一頁：照它的子元素拆開
      if(n.children.length > 1){
        const kids = [...n.children]; pg.inner.removeChild(n);
        let piece = n.cloneNode(false); pg.inner.appendChild(piece);
        kids.forEach(kid => {
          piece.appendChild(kid);
          if(over() && piece.children.length > 1){ piece.removeChild(kid); pg = newPage(); piece = n.cloneNode(false); piece.classList.remove('ws-key', 'bw-key'); pg.inner.appendChild(piece); piece.appendChild(kid); }
        });
      }
    };
    nodes.forEach(put);
    return pages.filter(x => x.inner.children.length).map(x => x.outer.outerHTML);
  }finally{ mz.remove(); }
}
function pagedHtml(src, size){
  const k = sizeK(size), key = size + '|' + src;
  const pages = PG_CACHE.get(key);
  return '<div class="pgprev" data-k="' + k + '" data-key="' + esc(String(size)) + '"><template class="pgsrc">' + src.replace(/<\/template/gi, '<\\/template') + '</template>' +
    (pages ? pagesHtml(pages, k) : '<p class="hint center">' + esc(T('loading')) + '</p>') + '</div>';
}
function pagesHtml(pages, k){
  return '<div class="pgs">' + pages.map((h, i) => '<div class="pg"><div class="pgin"><div class="pgk" style="width:' + (718 / k) + 'px;transform:scale(' + k + ')">' + h + '</div></div></div>' +
    '<div class="pgno">' + esc(T('pgNo', { i: i + 1, n: pages.length })) + '</div>').join('') + '</div>';
}
// 每次重畫後：沒分頁過的就量一次；已經有的，照目前寬度縮放
function layoutPreviews(){
  document.querySelectorAll('.pgprev').forEach(async box => {
    const tpl = box.querySelector('template.pgsrc'); if(!tpl) return;
    const size = box.dataset.key, k = +box.dataset.k, src = tpl.innerHTML.replace(/<\\\/template/gi, '</template'), key = size + '|' + src;
    if(!PG_CACHE.has(key)){
      const pages = await paginateHtml(src, k); PG_CACHE.set(key, pages);
      if(!box.isConnected) return;
      box.querySelector('.pgs, .hint').outerHTML = pagesHtml(pages, k);
    }
    box.querySelectorAll('.pg').forEach(pg => { const sc = pg.clientWidth / 794; const inn = pg.querySelector('.pgin'); inn.style.transform = 'scale(' + sc + ')'; });
  });
}
function render(){
  document.title = T('appTitle');
  let h = headerHtml();
  if(!S.authSeen) h += '<p class="hint center">' + esc(T('loading')) + '</p>';
  else if(!isReal()) h += loginHtml();
  else h += bodyHtml();
  const keep = document.activeElement && document.activeElement.id;
  const vals = {}; app.querySelectorAll('input[type=text]').forEach(i => { if(i.id) vals[i.id] = i.value; });
  CORRE.capture();                                    // 句庫編輯器：記下還沒加入的輸入
  app.innerHTML = h;
  const ce = document.getElementById('correEd');
  if(ce) CORRE.mount(ce, () => goGame('corre', 'content'));
  document.body.classList.toggle('wsmode', !!S.wsSheet);
  layoutPreviews();
  Object.keys(vals).forEach(id => { const el = document.getElementById(id); if(el && /^newCls/.test(id)) el.value = vals[id]; });   // 重畫時保留還沒送出的新班級名稱
  if(keep){ const el = document.getElementById(keep); if(el && el.focus) el.focus(); }
}

// 首頁往下捲時，左側索引跟著亮到目前那一區
window.addEventListener('scroll', () => {
  const g = document.getElementById('homeGames');
  if(!g || Date.now() - (S.homeJumpAt || 0) < 400) return;
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  setHomeSec(window.scrollY > 0 && (atEnd || g.getBoundingClientRect().top < 120) ? 'games' : 'tools');
}, { passive: true });

// ---- QR ----
function qrCanvas(url){
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), quiet = 4, cell = Math.max(2, Math.floor(480 / (n + quiet * 2))), size = cell * (n + quiet * 2);
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, size, size); c.fillStyle = '#000';
  for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(qr.isDark(r, k)) c.fillRect((k + quiet) * cell, (r + quiet) * cell, cell, cell);
  return cv;
}
function showQr(url, game){
  const c = clsC();
  qrModal(qrCanvas(url), T(GAME_KEY[game]) + ' · ' + (c ? c.data.name : ''), 'qr-' + game + '-' + safeName(c ? c.data.name : '') + '.png', url);
}
function qrModal(cv, title, file, url){
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = '<div class="box"><h3>' + esc(title) + '</h3></div>';
  const box = m.firstChild; box.appendChild(cv);
  box.insertAdjacentHTML('beforeend', '<p class="hint">' + esc(T('qrHint')) + '</p><div class="row" style="justify-content:center"><button class="pill fill sm" data-m="dl">' + esc(T('qrDownload')) + '</button>' +
    '<button class="pill sm" data-m="copy">' + esc(T('copyLink')) + '</button><button class="pill sm" data-m="close">' + esc(T('close')) + '</button></div>');
  m.addEventListener('click', e => {
    const k = e.target.dataset && e.target.dataset.m;
    if(e.target === m || k === 'close') m.remove();
    else if(k === 'dl') cv.toBlob(b => saveBlob(b, file), 'image/png');
    else if(k === 'copy') copyText(url);
  });
  document.body.appendChild(m);
}

// ---- 建議訂閱（沒訂閱的人按到訂閱功能時跳出）----
function needSub(){
  if(document.querySelector('.modal.sub')) return;
  const m = document.createElement('div'); m.className = 'modal sub';
  m.innerHTML = '<div class="box left"><h3>' + esc(T('subTitle')) + '</h3><p class="hint">' + esc(T('subWhy')) + '</p><ul class="sublist">' +
    T('subList').split('\n').map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
    '<div class="row" style="justify-content:center"><a class="pill fill" data-m="go" href="' + DATA.PORTAL_URL + '" target="_blank" rel="noopener">' + esc(T('subGo')) + '</a>' +
    '<button class="pill" data-m="close">' + esc(T('subLater')) + '</button></div></div>';
  m.addEventListener('click', e => {
    const k = e.target.dataset && e.target.dataset.m;
    if(e.target === m || k === 'close' || k === 'go') m.remove();
  });
  document.body.appendChild(m);
}
// ---- 意見回饋（存到中心專案 center_feedback，你在 stats 頁「老師管理中心回饋」看）----
function feedbackModal(){
  if(document.querySelector('.modal.fb')) return;
  let type = 'idea', busy = false;
  const m = document.createElement('div'); m.className = 'modal fb';
  const draw = () => {
    m.innerHTML = '<div class="box left"><h3>' + esc(T('fbTitle')) + '</h3><p class="hint">' + esc(T('fbHint')) + '</p>' +
      '<div class="field"><label>' + esc(T('fbType')) + '</label><div class="row" style="margin-top:0">' +
      [['idea', 'fbIdea'], ['bug', 'fbBug'], ['other', 'fbOther']].map(x => '<button class="pill sm ' + (type === x[0] ? 'on' : '') + '" data-t="' + x[0] + '">' + esc(T(x[1])) + '</button>').join('') + '</div></div>' +
      '<div class="field"><label for="fbText">' + esc(T('fbMsg')) + '</label><textarea id="fbText" rows="5" maxlength="1000" placeholder="' + esc(T('fbPh')) + '"></textarea></div>' +
      '<p class="hint">' + esc(T('fbFrom', { email: S.user.email })) + '</p><div class="st" id="fbSt"></div>' +
      '<div class="row" style="justify-content:center"><button class="pill fill" data-m="send">' + esc(T('fbSend')) + '</button><button class="pill" data-m="close">' + esc(T('close')) + '</button></div></div>';
  };
  draw();
  m.addEventListener('click', async e => {
    const t = e.target.closest('[data-t]');
    if(t){ const txt = m.querySelector('#fbText').value; type = t.dataset.t; draw(); m.querySelector('#fbText').value = txt; return; }
    const k = e.target.dataset && e.target.dataset.m;
    if(e.target === m || k === 'close'){ if(!busy) m.remove(); return; }
    if(k !== 'send' || busy) return;
    const msg = m.querySelector('#fbText').value.trim(), st = m.querySelector('#fbSt');
    if(!msg){ st.className = 'st err'; st.textContent = T('fbNeed'); return; }
    busy = true; e.target.disabled = true; st.className = 'st'; st.textContent = T('fbSending');
    try{
      await DATA.sendFeedback({ type, message: msg.slice(0, 1000), lang: I18N.getLang(), page: (location.hash || '#/home').slice(0, 40) });
      m.remove(); toast(T('fbThanks'));
    }catch(err2){ console.error(err2); busy = false; e.target.disabled = false; st.className = 'st err'; st.textContent = err(err2); }
  });
  document.body.appendChild(m);
  setTimeout(() => { const ta = m.querySelector('#fbText'); if(ta) ta.focus(); }, 0);
}
window.PROF = { needSub };

// ---- 操作 ----
// 成績冊裡換畫面（點學生、返回）：停在「成績」這一段的開頭，不跳回頁面最上面
function toBook(){ const b = document.getElementById('bookCard'); if(b) b.scrollIntoView({ block: 'start' }); }
function toggleIn(arr, k){ const i = arr.indexOf(k); if(i < 0) arr.push(k); else arr.splice(i, 1); }
async function run(fn){
  if(S.busy) return; S.busy = true;
  try{ await fn(); }catch(e){ console.error(e); S.msg = err(e); render(); }
  S.busy = false;
}
const actions = {
  lang(el){ I18N.setLang(el.dataset.l); render(); },
  jump(el){ const t = document.getElementById(el.dataset.k); if(t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  needsub(){ needSub(); },
  feedback(){ feedbackModal(); },
  async login(){ S.msg = ''; try{ await DATA.login(); }catch(e){ console.error(e); S.msg = err(e); render(); } },
  async logout(){ await DATA.logout(); },
  nav(el){ go(el.dataset.r); },
  admtab(el){ ADMSUB.clearMsg(); go('admin', el.dataset.k); },
  admfilter(el){ ADMINUI.setFilter(el.dataset.k); },
  admreload(){ return ADMINUI.load(); },
  admcsv(){ ADMINUI.csv(); },
  admulogin(){ return ADMUSE.login(); },
  admureload(){ return ADMUSE.load(); },
  admuview(el){ ADMUSE.setView(el.dataset.k); },
  admuse(el){ ADMTEACH.toggle(el.dataset.id); },
  admdone(el){ return run(() => ADMINUI.toggleDone(el.dataset.id)); },
  admdel(el){ return run(() => ADMINUI.remove(el.dataset.id)); },
  admapprove(el){ return run(() => ADMSUB.approve(el.dataset.id)); },
  admreject(el){ return run(() => ADMSUB.reject(el.dataset.id)); },
  admrenew(el){ return run(() => ADMSUB.renew(el.dataset.id, +el.dataset.d)); },
  admremind(el){ return run(() => ADMSUB.remind(el.dataset.id)); },
  admmf(el){ ADMSUB.setFilter(el.dataset.k); },
  admprsave(){ return run(() => ADMSUB.savePrice()); },
  admsubreload(){ return ADMSUB.reload(); },
  homejump(el){
    if(S.route !== 'home'){ const k0 = el.dataset.k; S.homeSec = k0; go('home'); setTimeout(() => actions.homejump(el), 60); return; }
    const k = el.dataset.k, sec = document.getElementById(k === 'games' ? 'homeGames' : 'homeTools');
    S.homeJumpAt = Date.now();                        // 剛按完的捲動不要把亮的那格改掉
    setHomeSec(k); if(sec) sec.scrollIntoView({ block: 'start' });
  },
  maintclick(){ toast('🔧 ' + T('maint')); },
  togame(el){ if(!gameOpen(el.dataset.g)){ toast('🔧 ' + T('maint')); return; } if(el.dataset.slot != null && el.dataset.slot !== '') setCls(el.dataset.slot); goGame(el.dataset.g, el.dataset.t || 'content'); },
  gtab(el){ goGame(S.g, el.dataset.t); },
  pickcls(el){ setCls(el.dataset.slot); S.days = 0; S.tab = 'stu'; S.sel = null; S.setK = ''; S.dragonSel = ''; S.colCfg = ''; S.bbkSel = ''; if(S.gt === 'scores') return loadBook(); render(); },
  reload(){ return loadAccount(); },
  openclass(el){ go('class', el.dataset.slot); },
  newclass(){ S.msg = ''; go('classes', 'new'); },
  createclass(el){ return run(async () => {
    const slot = +el.dataset.slot, inp = document.getElementById('newCls' + slot), name = ((inp && inp.value) || '').trim();
    if(!name){ S.msg = T('needName'); render(); return; }
    S.msg = ''; await DATA.createClass(slot, name, S.a.cslots);
    await loadAccount(); go('class', slot);
  }); },
  classrename(){ return run(async () => {
    const c = classOf(S.cur), name = (document.getElementById('clsName').value || '').trim();
    if(!name){ S.msg = T('needName'); render(); return; }
    S.msg = ''; await DATA.saveClass(c, { name }); c.data.name = name; render(); toast(T('renamed'));
  }); },
  roomcode(){ return run(async () => {
    const c = clsC(), rc = String(5000 + Math.floor(Math.random() * 5000));
    await DATA.saveClass(c, { rc }); c.data.rc = rc; S.msg = ''; render();
  }); },
  roomclear(){ return run(async () => {
    const c = clsC(); await DATA.saveClass(c, { rc: "" }); delete c.data.rc; S.msg = ''; render();
  }); },
  board(el){ return run(async () => {
    const c = classOf(S.cur), v = el.dataset.v === '1'; if(!!c.data.showBoard === v) return;
    await DATA.saveClass(c, { showBoard: v }); c.data.showBoard = v; S.msg = ''; render();
  }); },
  classdelete(){ return run(async () => {
    const c = classOf(S.cur); if(!confirm(T('confirmDelClass', { name: c.data.name }))) return;
    S.msg = T('deleting'); render();
    await DATA.deleteClass(S.cur, c, S.a.cslots); S.msg = '';
    await loadAccount(); go('classes');
  }); },
  copy(el){ return copyText(el.dataset.url); },
  qr(el){ showQr(el.dataset.url, el.dataset.game); },
  pubqr(el){
    const o = srcObj(S.pubSrc, S.pubLv), title = S.pubSrc.slice(0, 2) === 'P:' ? ((S.packs || []).map(p => p.id === S.pubSrc.slice(2) ? packLabel(p) : '').join('') || S.pubSrc.slice(2)) + (o.level ? ' ' + o.level : '') : T('srcLevel', { l: o.level });
    qrModal(qrCanvas(el.dataset.url), T('gameCorre') + ' · ' + title, 'corre-qr-' + safeName(title) + '.png', el.dataset.url);
  },
  // ---- 跑吧句庫 ----
  bankedit(el){ S.bankMsg = ''; go('bank', el.dataset.k); },
  bankdel(el){ return run(async () => {
    const i = +el.dataset.k, b = CORRE.bankOf(S.a, i); if(!b || !confirm(CORRE.tr('delConfirm', { name: CORRE.bankName(b) }))) return;
    try{ await CORRE.remove(S.a, i); S.bankMsg = ''; if(S.cws && S.cws.bank === String(i)) S.cws.bank = ''; }
    catch(e){ console.error(e); S.bankMsg = CORRE.tr('delFail', { m: err(e) }); }
    render();
  }); },
  // ---- 跑吧學習單 ----
  cwslang(el){ S.cws.lang = el.dataset.k; cwsTouch(); render(); },
  cwsphon(el){ phonSet(S.cws, el.dataset.k); cwsTouch(); render(); },
  cwssize(el){ S.cws.size = +el.dataset.k; cwsTouch(); render(); },
  cwsscript(el){ S.cws.script = el.dataset.k; cwsTouch(); render(); },
  cwstype(el){ const t = S.cws.types; t[el.dataset.k] = !t[el.dataset.k]; cwsTouch(); render(); },
  cwsfm(el){ S.cws.fillMode = el.dataset.k; cwsTouch(); render(); },
  cwsmode(el){
    const W = S.cws, k = el.dataset.k;
    if(k === 'all'){ W.mode = 'all'; }
    else if(k === 'pick'){ W.picked = W.mode === 'pick' ? W.picked : cwsChosen(); W.mode = 'pick'; }
    else{ W.mode = 'n'; W.n = +k.slice(1); W.picked = []; }
    cwsTouch(); render();
  },
  // ---- 把／被學習單 ----
  bawscript(el){ bawW().script = el.dataset.k; bawTouch(); render(); },
  bawtype(el){ const t = bawW().types; t[el.dataset.k] = !t[el.dataset.k]; bawTouch(); render(); },
  bawfm(el){ bawW().fillMode = el.dataset.k; bawTouch(); render(); },
  bawlang(el){ bawW().lang = el.dataset.k; bawTouch(); render(); },
  bawphon(el){ phonSet(bawW(), el.dataset.k); bawTouch(); render(); },
  bawsize(el){ bawW().size = +el.dataset.k; bawTouch(); render(); },
  bawredraw(){ bawW().picked = []; bawTouch(); render(); },
  bawpick(el){
    const W = bawW(), i = +el.dataset.i, at = W.picked.indexOf(i);
    if(at >= 0) W.picked.splice(at, 1); else if(W.picked.length < BAW_MAX) W.picked.push(i);
    bawTouch(); render();
  },
  bawblank(el){
    const W = bawW(), i = +el.dataset.i, k = +el.dataset.w, a = (W.blanks[i] || []).slice(), at = a.indexOf(k);
    if(at >= 0) a.splice(at, 1); else a.push(k);
    W.blanks[i] = a; bawTouch(); render();
  },
  bawmode(el){
    const W = bawW(), k = el.dataset.k;
    if(k === 'all'){ W.mode = 'all'; }
    else if(k === 'pick'){ W.picked = W.mode === 'pick' ? W.picked : bawChosen(); W.mode = 'pick'; }
    else{ W.mode = 'n'; W.n = +k.slice(1); W.picked = []; }
    bawTouch(); render();
  },
  bawprevclose(){ bawW().prev = null; render(); },
  async bawprev(){
    const W = bawW(); if(!W.pool || W.busy || !S.a.plan.active) return;
    W.busy = true; W.msg = ''; render();
    try{
      const r = await CORRE.makeWorksheet(bawData(), { footer: BA_CH(S.g) + '字句', lang: W.lang, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, size: W.size, preview: true });
      W.prev = r.previews;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  async bawmake(){
    const W = bawW(); if(!W.pool || W.busy || !S.a.plan.active) return;
    W.busy = true; W.msg = ''; render();
    try{
      const r = await CORRE.makeWorksheet(bawData(), { footer: BA_CH(S.g) + '字句', lang: W.lang, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, size: W.size });
      saveBlob(r.blob, 'worksheet-' + safeName(W.name || S.g) + '.pdf');
      W.msg = CORRE.tr('pdfDone', { n: r.pages }); W.ok = true;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  cwsredraw(){ S.cws.picked = []; cwsTouch(); render(); },
  cwspick(el){
    const W = S.cws, i = +el.dataset.i, at = W.picked.indexOf(i);
    if(at >= 0) W.picked.splice(at, 1); else if(W.picked.length < CWS_MAX) W.picked.push(i);
    cwsTouch(); render();
  },
  cwsblank(el){
    const W = S.cws, i = +el.dataset.i, k = +el.dataset.w, a = (W.blanks[i] || []).slice(), at = a.indexOf(k);
    if(at >= 0) a.splice(at, 1); else a.push(k);
    W.blanks[i] = a; cwsTouch(); render();
  },
  cwsprevclose(){ S.cws.prev = null; render(); },
  async cwsprev(){
    const W = S.cws; if(!W.pool || W.busy || !S.a.plan.active) return;
    W.busy = true; W.msg = ''; render();
    try{
      const r = await CORRE.makeWorksheet(cwsData(), { lang: W.lang, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, size: W.size, preview: true });
      W.prev = r.previews;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  async cwsmake(){
    const W = S.cws; if(!W || !W.pool || W.busy || !S.a.plan.active) return;
    W.busy = true; W.msg = ''; render();
    try{
      const r = await CORRE.makeWorksheet(cwsData(), { lang: W.lang, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, size: W.size });
      saveBlob(r.blob, 'worksheet-' + safeName(W.name || 'corre') + '.pdf');
      W.msg = CORRE.tr('pdfDone', { n: r.pages }); W.ok = true;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  // ---- 比比看範圍 ----
  bbknew(){ S.bbkEdit = { i: -1, dr: BBK.draftFrom(null) }; S.bbkMsg = ''; render(); const el = document.getElementById('bbkName'); if(el) el.focus(); },
  bbkedit(el){ S.bbkEdit = { i: +el.dataset.k, dr: BBK.draftFrom(S.a.bbk[+el.dataset.k]) }; S.bbkMsg = ''; render(); },
  bbkcancel(){ S.bbkEdit = null; S.bbkMsg = ''; S.bbkThNote = false; render(); },
  bbkth(el){ S.bbkEdit.dr.th = el.dataset.k; S.bbkThNote = false; render(); },
  bbkthsoon(){ S.bbkThNote = true; render(); },
  bbklv(el){ S.bbkEdit.dr = BBK.changeLevel(S.bbkEdit.dr, +el.dataset.k); render(); },
  bbkn(el){ S.bbkEdit.dr.n = +el.dataset.k; render(); },
  bbkd(el){ toggleIn(S.bbkEdit.dr.d, el.dataset.k); render(); },
  bbkt(el){ toggleIn(S.bbkEdit.dr.t, el.dataset.k); render(); },
  bbkall(el){ const dr = S.bbkEdit.dr, k = el.dataset.k;
    if(k[0] === 'd') dr.d = k[1] === '1' ? BBK.dimsOf(dr.lv) : []; else dr.t = k[1] === '1' ? BBK.typesOf(dr.lv) : [];
    render(); },
  bbksave(){ return run(async () => {
    const E = S.bbkEdit; if(!E || !BBK.valid(E.dr)) return;
    const name = (E.dr.name || '').trim() || T('bbkDefaultName', { n: E.i < 0 ? S.a.bbk.length + 1 : E.i + 1 });
    if(E.i < 0 && S.a.bbk.length >= DATA.bbkMax(S.a.plan)){ S.bbkMsg = T(S.a.plan.active ? 'bbkFullPro' : 'bbkFullFree'); render(); return; }
    try{
      S.a.bbk = await DATA.saveBbkSet(S.a.bbk, E.i, Object.assign(BBK.toSet(E.dr), { name: name.slice(0, 40) }));
      S.bbkEdit = null; S.bbkMsg = ''; S.bbkThNote = false; render(); toast(T('saved'));
    }catch(e){ console.error(e); S.bbkMsg = err(e); render(); }
  }); },
  bbkdel(el){ return run(async () => {
    const i = +el.dataset.k, it = S.a.bbk[i]; if(!it || !confirm(T('bbkConfirmDel', { name: it.name }))) return;
    try{ S.a.bbk = await DATA.deleteBbkSet(S.a.bbk, i); S.bbkMsg = ''; }
    catch(e){ console.error(e); S.bbkMsg = err(e); }
    render();
  }); },
  edtab(el){ const E = { col: S.colEdit, dg: S.dragonEdit, ds: S.dragonSetEdit, bab: S.babEdit }[el.dataset.e] || S.bbkEdit; if(E){ E.tab = el.dataset.k; render(); } },
  // 試玩：還沒有連結時，先開一個空白分頁（避免被擋），建立連結後再帶過去
  bbkplay(el){ const w = window.open('', '_blank'); return run(async () => {
    const i = +el.dataset.k;
    try{ S.a.bbk = await DATA.ensureBbkSid(S.a.bbk, i); S.bbkMsg = ''; render(); if(w) w.location.href = DATA.linkBbkPractice(S.a.bbk[i].sid); }
    catch(e){ console.error(e); if(w) w.close(); S.bbkMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  colplay(el){ const w = window.open('', '_blank'); return run(async () => {
    const i = +el.dataset.k;
    try{ const r = await DATA.ensureColoresSid(S.a.configs, i); S.a.configs = r.items; S.colMsg = ''; render(); if(w) w.location.href = DATA.linkColoresPractice(r.sid); }
    catch(e){ console.error(e); if(w) w.close(); S.colMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  dsplay(el){ const w = window.open('', '_blank'); return run(async () => {
    const i = +el.dataset.k;
    try{ S.a.dragon = await DATA.ensureDragonSid(S.a.dragon, i); S.dragonMsg = ''; render(); if(w) w.location.href = DATA.linkDragonSet(S.a.dragon.sets[i].sid); }
    catch(e){ console.error(e); if(w) w.close(); S.dragonMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  colprmake(){ return run(async () => {
    try{ const r = await DATA.ensureColoresSid(S.a.configs, +S.colPrac); S.a.configs = r.items; S.msg = ''; }
    catch(e){ console.error(e); S.msg = T('configFail', { m: err(e) }); }
    render();
  }); },
  bbkprmake(){ return run(async () => {
    try{ S.a.bbk = await DATA.ensureBbkSid(S.a.bbk, +S.bbkPrac); S.msg = ''; }
    catch(e){ console.error(e); S.msg = T('configFail', { m: err(e) }); }
    render();
  }); },
  bbkpractice(el){ return run(async () => {
    const i = +el.dataset.k;
    try{
      S.a.bbk = await DATA.ensureBbkSid(S.a.bbk, i); S.bbkMsg = ''; render();
      await copyText(DATA.linkBbkPractice(S.a.bbk[i].sid));
    }catch(e){ console.error(e); S.bbkMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  bbkmake(){ return run(async () => {
    try{ S.a.bbk = await DATA.ensureBbkSid(S.a.bbk, +S.bbkSel); S.msg = ''; }
    catch(e){ console.error(e); S.msg = T('configFail', { m: err(e) }); }
    render();
  }); },
  // ---- 把／被：自訂句庫 ----
  babedit(el){
    const g = S.g, i = +el.dataset.k, b = S.a.babanks[g].find(x => x.slot === i);
    if(!b && S.a.babanks[g].length >= baSlotsMax()){ if(!S.a.plan.active) needSub(); return; }
    S.babEdit = { g, i, sid: b ? b.sid : '', tab: 'set', dr: { name: b ? b.name : '', ids: b ? b.ids.slice() : [], custom: b ? (b.custom || []).map(baParseEntry) : [], text: '', dirty: false, lv: 'all', q: '', imgs: {}, imgDirty: false, imgLoad: '', hadN: [], cfg: (b && b.cfg && [10, 20, 30].indexOf(+b.cfg.n) >= 0 && BA_MIXES.indexOf(b.cfg.mix) >= 0) ? { n: +b.cfg.n, mix: b.cfg.mix } : { n: 10, mix: 'orig' } } };
    const dr0 = S.babEdit.dr; dr0.text = dr0.custom.map(baLineOf).join('\n');
    dr0.hadN = Array.from(new Set(dr0.custom.filter(c => c.im).map(c => c.n))).filter(n => n >= 1 && n <= 9);
    if(dr0.hadN.length){
      dr0.imgLoad = 'loading';
      DATA.loadBaImgs(b.sid, (b.custom || [])).then(m => { Object.keys(m).forEach(k => { dr0.imgs[k] = m[k]; }); dr0.imgLoad = 'ok'; if(S.babEdit && S.babEdit.dr === dr0) render(); })
        .catch(e => { console.warn('imgs', e); dr0.imgLoad = 'fail'; if(S.babEdit && S.babEdit.dr === dr0) render(); });
    }
    S.babMsg = ''; baSentences(g); render();
  },
  babcancel(){ S.babEdit = null; S.babMsg = ''; render(); },
  babretry(){ delete S.babSent[S.babEdit.g]; baSentences(S.babEdit.g); render(); },
  babfilter(el){ S.babEdit.dr.lv = el.dataset.k; render(); },
  babtog(el){
    const dr = S.babEdit.dr, id = +el.dataset.k, i = dr.ids.indexOf(id);
    if(i >= 0) dr.ids.splice(i, 1); else dr.ids.push(id);
    const y = window.scrollY; render(); window.scrollTo(0, y);
  },
  babaddlv(){
    const E = S.babEdit, dr = E.dr, list = S.babSent[E.g].list;
    list.filter(x => String(x.lv) === dr.lv && dr.ids.indexOf(x.id) < 0).forEach(x => dr.ids.push(x.id)); render();
  },
  babremlv(){
    const E = S.babEdit, dr = E.dr, list = S.babSent[E.g].list, rm = new Set(list.filter(x => String(x.lv) === dr.lv).map(x => x.id));
    dr.ids = dr.ids.filter(id => !rm.has(id)); render();
  },
  babblkretry(){ const g = S.babEdit && S.babEdit.g; if(!g) return; delete S.babBlk[g]; baBlocks(g); render(); },
  babblkadd(){
    if(!S.a.plan.active){ needSub(); return; }
    const E = S.babEdit, d = E && baBlocks(E.g); if(!E || !d) return;
    const dr = E.dr, max = baSentMax(), r = blkCompose(d, blkSel(E, d)); if(!r) return;
    if(dr.dirty){ S.babMsg = T('baDirty'); render(); return; }
    if(dr.custom.some(c => c.bl && (r.key ? c.tk.map(t => t.tc).join('') === r.key : c.bl === r.bl))){ S.babMsg = T('baBlkDup'); render(); return; }
    if(baTot(dr) >= max){ S.babMsg = T('baErrMax', { max, n: baTot(dr) + 1 }); render(); return; }
    dr.custom.push(blkEntry(r)); dr.text = dr.custom.map(baLineOf).join('\n'); S.babMsg = ''; render();
  },
  babblkrand(){
    const E = S.babEdit, d = E && baBlocks(E.g); if(!E || !d) return;
    const pick = a => a[Math.floor(Math.random() * a.length)], b = blkSel(E, d);
    if(E.g === 'bei'){ const ev = pick(d.ev); b.vb = ev.vb; b.ev = ev.k; b.who = ev.nw ? '' : pick([{ k: '' }].concat(d.who)).k; render(); return; }
    b.who = pick(d.who).k; const ob = pick(d.ob); b.ob = ob.k; b.pl = pick(Object.keys(ob.to)); render();
  },
  babcdel(el){ const dr = S.babEdit.dr; const gone = dr.custom.splice(+el.dataset.k, 1); if(gone[0] && gone[0].im) dr.imgDirty = true; dr.text = dr.custom.map(baLineOf).join('\n'); render(); },
  babgen(){ return run(async () => {
    const E = S.babEdit; if(!E) return;
    const g = E.g, dr = E.dr, lines = dr.text.split(/\r?\n/).map(x => x.trim()).filter(Boolean), parsed = [], errs = [], seen = new Set();
    lines.forEach((ln, i) => {
      const parts = ln.split(/[｜|]/).map(x => x.trim()), words = parts[0].replace(/[。．.！!？?，,\s]+$/, '').split(/[\s\u3000]+/).filter(Boolean), es = parts[1] || '', en = parts[2] || '';
      const bad = m => errs.push(T('baLine', { n: i + 1, m: T(m) }));
      if(!words.length) return bad('baLErrHan');
      if(words.some(w => !/^[㐀-鿿]+$/.test(w))) return bad('baLErrHan');
      if(words.length > 8) return bad('baLErrWords');
      if(words.some(w => Array.from(w).length > 6)) return bad('baLErrWordLen');
      if(Array.from(words.join('')).length > 25) return bad('baLErrChars');
      if(words.join('').indexOf(BA_CH(g)) < 0) return bad(g === 'bei' ? 'baLErrBei' : 'baLErrBa');
      if(!es) return bad('baLErrEs');
      if(es.length > 200 || en.length > 200) return bad('baLErrTr');
      const key = words.join(' '); if(seen.has(key)) return; seen.add(key);
      parsed.push({ words, key, es, en });
    });
    if(errs.length){ S.babMsg = errs.slice(0, 3).join('　'); render(); return; }
    try{ await CORRE.ready(); await GTR.ready(); }catch(e){ console.error(e); S.babMsg = T('baGtFail'); render(); return; }
    const prev = new Map(dr.custom.map(c => [c.tk.map(t => t.tc).join(' '), c]));
    dr.custom = parsed.map(p => {
      const old = prev.get(p.key);
      if(old){ prev.delete(p.key); return { tk: old.tk, es: p.es, en: p.en, im: old.im, n: old.n, bl: old.bl }; }
      const m = CORRE.makeTokens(p.key), py = GTR.apply(m.trad, m.pinyin);
      return { tk: m.trad.map((tc, j) => ({ tc, sc: m.simp[j], py: py[j], zy: CORRE.ZY.conv(py[j]), py0: py[j] })), es: p.es, en: p.en };
    });
    if(Array.from(prev.values()).some(c => c.im)) dr.imgDirty = true;   // 改了詞的句子，原本的圖片不再保留
    dr.text = dr.custom.map(baLineOf).join('\n'); dr.dirty = false; S.babMsg = ''; render();
  }); },
  babimg(el){
    if(!S.a.plan.active){ needSub(); return; }
    const E = S.babEdit; if(!E) return; const dr = E.dr, i = +el.dataset.k, c = dr.custom[i]; if(!c) return;
    if(dr.imgLoad === 'loading' || dr.imgLoad === 'fail'){ S.babMsg = T(dr.imgLoad === 'fail' ? 'baImgLoadFail' : 'baImgWait'); render(); return; }
    if(!(c.im && dr.imgs[c.im]) && baImgCount(dr) >= baImgMax()){ S.babMsg = T('baImgMax', { max: baImgMax() }); render(); return; }
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'babFile'; inp.style.display = 'none'; document.body.appendChild(inp);
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; inp.remove(); if(!f || S.babEdit !== E) return;
      try{
        const url = await baImgCompress(f);
        if(c.im) delete dr.imgs[c.im];
        c.im = baNewImgKey(); c.n = 0; dr.imgs[c.im] = url; dr.imgDirty = true; S.babMsg = ''; render();
      }catch(err){ console.warn(err); S.babMsg = T('baImgFail'); render(); }
    });
    inp.click();
  },
  babcfg(el){
    if(!S.a.plan.active){ needSub(); return; }
    const dr = S.babEdit.dr, f = el.dataset.f; dr.cfg[f] = f === 'n' ? +el.dataset.v : el.dataset.v; render();
  },
  babimgdel(el){
    if(!S.a.plan.active){ needSub(); return; }
    const dr = S.babEdit.dr, c = dr.custom[+el.dataset.k]; if(!c || !c.im) return;
    delete dr.imgs[c.im]; c.im = ''; c.n = 0; dr.imgDirty = true; render();
  },
  babrm(el){ const dr = S.babEdit.dr, i = dr.ids.indexOf(+el.dataset.k); if(i >= 0) dr.ids.splice(i, 1); render(); },
  babsave(){ return run(async () => {
    const E = S.babEdit; if(!E) return;
    const g = E.g, dr = E.dr, A = S.a, max = baSentMax(), n = baTot(dr);
    if(dr.dirty){ S.babMsg = T('baDirty'); render(); return; }
    if(dr.custom.some(c => c.im) && (dr.imgLoad === 'loading' || dr.imgLoad === 'fail')){ S.babMsg = T(dr.imgLoad === 'fail' ? 'baImgLoadFail' : 'baImgWait'); render(); return; }
    if(n < BA_MIN){ S.babMsg = T('baErrMin', { min: BA_MIN, n }); render(); return; }
    if(n > max){ S.babMsg = T('baErrMax', { max, n }); render(); return; }
    if(!E.sid && A.babanks[g].length >= baSlotsMax()){ S.babMsg = T(A.plan.active ? 'baFullPro' : 'baFullFree'); render(); return; }
    const name = (dr.name || '').trim().slice(0, 20) || T('baDefaultName', { n: E.i + 1 });
    // 句子編號依遊戲清單排序、去掉清單裡已經沒有的編號
    const order = new Map(S.babSent[g].list.map((x, k) => [x.id, k]));
    const ids = dr.ids.filter(id => order.has(id)).sort((a, b) => order.get(a) - order.get(b));
    try{
      // 圖片：每份最多 10 張；原本在哪一份就留在哪一份，新的放進還有空位的那份
      const nDocs = baImgDocsN(), cnt = {}; for(let k = 1; k <= nDocs; k++) cnt[k] = 0;
      const withImg = dr.custom.filter(c => c.im && dr.imgs[c.im]);
      withImg.forEach(c => { if(c.n >= 1 && c.n <= nDocs) cnt[c.n]++; else c.n = 0; });
      withImg.forEach(c => { if(!c.n){ let k = 1; while(k < nDocs && cnt[k] >= BA_IMG_PER_DOC) k++; c.n = k; cnt[k]++; } });
      const imgDocs = Array.from({ length: nDocs }, () => ({})); withImg.forEach(c => { imgDocs[c.n - 1][c.im] = dr.imgs[c.im]; });
      const custom = dr.custom.map(c => { const o = baEncEntry(c); if(c.im && dr.imgs[c.im]) o.im = c.n + c.im; return o; });
      const r = await DATA.saveBaBank(g, A.babslots, E.i, E.sid, { name, ids, custom, cfg: (A.plan.active && !(dr.cfg.n === 10 && dr.cfg.mix === 'orig')) ? { n: dr.cfg.n, mix: dr.cfg.mix } : null, imgDocs: dr.imgDirty ? imgDocs : null, hadImgDocs: dr.hadN });
      A.babslots = r.slots;
      const rec = { slot: E.i, sid: r.sid, name, ids, custom, cfg: (A.plan.active && !(dr.cfg.n === 10 && dr.cfg.mix === 'orig')) ? { n: dr.cfg.n, mix: dr.cfg.mix } : null };
      const at = A.babanks[g].findIndex(x => x.sid === r.sid);
      if(at >= 0) A.babanks[g][at] = rec; else A.babanks[g].push(rec);
      A.babanks[g].sort((a, b) => a.slot - b.slot);
      S.babEdit = null; S.babMsg = ''; render(); toast(T('saved'));
    }catch(e){ console.error(e); S.babMsg = err(e); render(); }
  }); },
  babdel(el){ return run(async () => {
    const g = S.g, i = +el.dataset.k, b = S.a.babanks[g].find(x => x.slot === i);
    if(!b || !confirm(T('baConfirmDel', { name: b.name || ('#' + (i + 1)) }))) return;
    try{
      S.a.babslots = await DATA.deleteBaBank(g, S.a.babslots, i, b.sid);
      S.a.babanks[g] = S.a.babanks[g].filter(x => x.sid !== b.sid);
      if(S.baSrc[g] === b.sid) S.baSrc[g] = '';
      S.babMsg = '';
    }catch(e){ console.error(e); S.babMsg = err(e); }
    render();
  }); },
  // ---- 色數設定組 ----
  colnew(){ S.colEdit = { i: -1, dr: COL.draftFrom(null) }; S.colMsg = ''; render(); },
  coledit(el){ const it = S.a.configs[+el.dataset.k]; S.colEdit = { i: +el.dataset.k, dr: COL.draftFrom(it && it.cfg) }; S.colMsg = ''; render(); },
  colcancel(){ S.colEdit = null; S.colMsg = ''; render(); },
  colmode(el){ S.colEdit.dr.mode = el.dataset.k; render(); },
  colhearts(el){ S.colEdit.dr.hearts = +el.dataset.k; render(); },
  colstep(el){ const [k, d] = el.dataset.k.split(','), lim = k === 'rows' ? [3, 8] : [3, 6], dr = S.colEdit.dr; dr[k] = Math.min(lim[1], Math.max(lim[0], dr[k] + (+d))); render(); },
  colid(el){ toggleIn(S.colEdit.dr.ids, el.dataset.k); render(); },
  colquick(el){ const k = el.dataset.k; S.colEdit.dr.ids = k === 'basic' ? COL.SETS.basic.slice() : k === 'adv' ? COL.SETS.adv.slice() : k === 'all' ? Object.keys(COL.COLORS) : []; render(); },
  colcadd(){ if(!S.a.plan.active){ needSub(); return; } const dr = S.colEdit.dr; if(dr.custom.length >= 12) return; dr.custom.push({ n: '', s: '', h: '#43a047' }); render(); },
  colcdel(el){ S.colEdit.dr.custom.splice(+el.dataset.k, 1); render(); },
  colsay(el){ const c = S.colEdit.dr.custom[+el.dataset.k], t = ((c && (c.s || c.n)) || '').trim(); if(!t || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; u.rate = 0.85; speechSynthesis.speak(u); },
  colnmode(el){ if(el.dataset.k === 'list' && !S.a.plan.active){ needSub(); return; } S.colEdit.dr.nmode = el.dataset.k; render(); },
  colsave(){ return run(async () => {
    const E = S.colEdit; if(!E) return;
    const r = COL.draftToCfg(E.dr);
    if(r.err){ S.colMsg = T(r.err); render(); return; }
    const c = r.cfg;
    if(!S.a.plan.active && COL.usesPro(c)){ S.colMsg = T('colProOnly'); render(); return; }
    if(E.i < 0 && S.a.configs.length >= DATA.coloresMax(S.a.plan)){ S.colMsg = T(S.a.plan.active ? 'bbkFullPro' : 'bbkFullFree'); render(); return; }
    if(!c.name) c.name = T('colDefaultName', { n: E.i < 0 ? S.a.configs.length + 1 : E.i + 1 }).slice(0, 20);
    try{ S.a.configs = await DATA.saveColoresCfg(S.a.configs, E.i, c); S.colEdit = null; S.colMsg = ''; render(); toast(T('saved')); }
    catch(e){ console.error(e); S.colMsg = err(e); render(); }
  }); },
  coldel(el){ return run(async () => {
    const i = +el.dataset.k, it = S.a.configs[i]; if(!it || !confirm(T('colConfirmDel', { name: (it.cfg && it.cfg.name) || ('#' + (i + 1)) }))) return;
    try{ S.a.configs = await DATA.deleteColoresCfg(S.a.configs, i); S.colMsg = ''; S.colCfg = ''; }
    catch(e){ console.error(e); S.colMsg = err(e); }
    render();
  }); },
  colpractice(el){ return run(async () => {
    const i = +el.dataset.k;
    try{ const r = await DATA.ensureColoresSid(S.a.configs, i); S.a.configs = r.items; S.colMsg = ''; render(); await copyText(DATA.linkColoresPractice(r.sid)); }
    catch(e){ console.error(e); S.colMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  // ---- 色數學習單 ----
  wskind(el){ S.ws.kind = el.dataset.k; S.ws.prev = null; render(); },
  wsread(el){ S.ws.read = el.dataset.k === '1'; S.ws.prev = null; render(); },
  wscount(el){ S.ws.count = +el.dataset.k; S.ws.prev = null; render(); },
  wslegend(){ S.ws.legend = !S.ws.legend; S.ws.prev = null; render(); },
  wssimp(el){ S.ws.simp = el.dataset.k === '1'; S.ws.prev = null; render(); },
  wsphon(el){ S.ws.phon = el.dataset.k; S.ws.prev = null; render(); },
  wshelp(el){ S.ws.help = el.dataset.k; S.ws.prev = null; render(); },
  wsans(){ S.ws.answers = !S.ws.answers; S.ws.prev = null; render(); },
  async wsBuild(){
    const W = S.ws, raw = wsCfgOf(W); if(!raw || !S.a.plan.active) return null;
    const c = COL.normalizeCfg(raw); if(!c) return null;
    let rd = null;
    if(W.phon && W.phon !== 'off'){ try{ rd = await colReadings(); }catch(e){ console.error(e); W.phon = 'off'; } }
    return COL.worksheet(c, Object.assign({}, W, { title: c.name, rd }), COL.makeBoard(c), k => I18N.D[k]);
  },
  async wspreview(){ const h = await actions.wsBuild(); if(h){ S.ws.prev = h; render(); } },
  wsprevclose(){ S.ws.prev = null; render(); },
  wssize(el){ S.ws.size = +el.dataset.k; render(); },
  // 輸出PDF：用預覽的同一張（看到什麼印什麼），沒預覽就現做一張，再叫出列印
  async wsexport(){
    const h = S.ws.prev || await actions.wsBuild(); if(!h) return;
    S.ws.prev = h; S.wsKind = 'colores'; S.wsSheet = h; render(); window.scrollTo(0, 0);
    setTimeout(() => window.print(), 400);
  },
  async wsmake(){
    const h = await actions.wsBuild(); if(!h) return;
    S.wsKind = 'colores'; S.wsSheet = h; S.ws.prev = h;
    render(); window.scrollTo(0, 0);
  },
  wsback(){ S.wsSheet = null; S.wsKind = ''; render(); },
  bwsn(el){ S.bws.n = +el.dataset.k; S.bws.prev = null; render(); },
  bwssimp(el){ S.bws.simp = el.dataset.k === '1'; S.bws.prev = null; render(); },
  bwslang(el){ S.bws.lang = el.dataset.k; S.bws.prev = null; render(); },
  bwsphon(el){ S.bws.phon = el.dataset.k; S.bws.prev = null; render(); },
  bwsans(){ S.bws.answers = !S.bws.answers; S.bws.prev = null; render(); },
  bwsmake(){ return bwsMake(); },
  bwspreview(){ return bwsPreview(); },
  bwsexport(){ return bwsExport(); },
  bwsprevclose(){ S.bws.prev = null; render(); },
  bwssize(el){ S.bws.size = +el.dataset.k; render(); },
  wsprint(){ window.print(); },
  colmake(){ return run(async () => {
    try{
      const r = await DATA.ensureColoresSid(S.a.configs, +S.colCfg); S.a.configs = r.items; S.msg = '';
    }catch(e){ console.error(e); S.msg = T('configFail', { m: err(e) }); }
    render();
  }); },
  // ---- 墨龍：快速連結、自訂主題、範圍、學習單 ----
  dqk(el){ toggleIn(S.dragonQuick, el.dataset.k); render(); },
  dragonqr(el){ qrModal(qrCanvas(el.dataset.url), T('gameDragon'), 'dragon-qr.png', el.dataset.url); },
  dgnew(){ if(S.a.dragon.themes.length >= DR.MAX_T) return; S.dragonEdit = { i: -1, tab: 'basic', dr: DR.draftFrom(null) }; S.dragonMsg = ''; render(); const el = document.getElementById('dgName'); if(el) el.focus(); },
  dgedit(el){ const t = S.a.dragon.themes[+el.dataset.k]; S.dragonEdit = { i: +el.dataset.k, tab: 'basic', dr: DR.draftFrom(t) }; S.dragonMsg = ''; render(); },
  dgcancel(){ S.dragonEdit = null; S.dragonMsg = ''; render(); },
  dgrowdel(el){ const dr = S.dragonEdit.dr; dr.rows.splice(+el.dataset.k, 1); dr.text = DR.rowsToText(dr.rows); render(); },
  dggen(){ return run(async () => {
    const dr = S.dragonEdit && S.dragonEdit.dr; if(!dr) return;
    S.dragonMsg = T('dragonGenerating'); render();
    let r;
    try{ r = await DR.generate(dr); }catch(e){ console.error(e); r = { err: T('dragonGenFail') }; }
    if(r.err){ S.dragonMsg = r.err; render(); return; }
    dr.rows = r.rows; S.dragonMsg = ''; render();
  }); },
  dgsave(){ return run(async () => {
    const E = S.dragonEdit; if(!E) return;
    if(E.dr.text && E.dr.text.trim()){ const r = await DR.generate(E.dr); if(r.err){ S.dragonMsg = r.err; render(); return; } E.dr.rows = r.rows; }
    const bad = DR.draftValid(E.dr); if(bad){ S.dragonMsg = bad; render(); return; }
    if(E.i < 0 && S.a.dragon.themes.length >= DR.MAX_T){ S.dragonMsg = T(S.a.plan.active ? 'dragonThemeFull' : 'dragonThemeFullFree', { n: DR.MAX_T }); render(); return; }
    try{ S.a.dragon = await DATA.saveDragonTheme(S.a.dragon, E.i, DR.toTheme(E.dr)); S.dragonEdit = null; S.dragonMsg = ''; render(); toast(T('saved')); }
    catch(e){ console.error(e); S.dragonMsg = err(e); render(); }
  }); },
  dgdel(el){ return run(async () => {
    const i = +el.dataset.k, t = S.a.dragon.themes[i]; if(!t || !confirm(T('dragonConfirmDelTheme', { name: t.name }))) return;
    try{ S.a.dragon = await DATA.deleteDragonTheme(S.a.dragon, i); S.dragonMsg = ''; if(S.dws) S.dws.sel = S.dws.sel.filter(id => id !== t.id); }
    catch(e){ console.error(e); S.dragonMsg = err(e); }
    render();
  }); },
  dsnew(){ S.dragonSetEdit = { i: -1, tab: 'basic', dr: { name: '', builtin: [], custom: [] } }; S.dragonMsg = ''; render(); const el = document.getElementById('dsName'); if(el) el.focus(); },
  dsedit(el){ const it = S.a.dragon.sets[+el.dataset.k]; S.dragonSetEdit = { i: +el.dataset.k, tab: 'basic', dr: { name: it.name, builtin: it.builtin.slice(), custom: it.custom.slice() } }; S.dragonMsg = ''; render(); },
  dscancel(){ S.dragonSetEdit = null; S.dragonMsg = ''; render(); },
  dsb(el){ toggleIn(S.dragonSetEdit.dr.builtin, el.dataset.k); render(); },
  dsc(el){ toggleIn(S.dragonSetEdit.dr.custom, el.dataset.k); render(); },
  dssave(){ return run(async () => {
    const E = S.dragonSetEdit; if(!E) return;
    if(!E.dr.builtin.length && !E.dr.custom.length){ S.dragonMsg = T('dragonSetNeedPick'); render(); return; }
    if(E.i < 0 && S.a.dragon.sets.length >= DR.MAX_SETS){ S.dragonMsg = T(S.a.plan.active ? 'bbkFullPro' : 'bbkFullFree', { n: DR.MAX_SETS }); render(); return; }
    const name = (E.dr.name || '').trim() || T('dragonSetDefault', { n: E.i < 0 ? S.a.dragon.sets.length + 1 : E.i + 1 });
    const order = DR.IDS.filter(id => E.dr.builtin.indexOf(id) >= 0);
    try{ S.a.dragon = await DATA.saveDragonSet(S.a.dragon, E.i, { name: name.slice(0, 40), builtin: order, custom: E.dr.custom.slice() }); S.dragonSetEdit = null; S.dragonMsg = ''; render(); toast(T('saved')); }
    catch(e){ console.error(e); S.dragonMsg = err(e); render(); }
  }); },
  dsdel(el){ return run(async () => {
    const i = +el.dataset.k, it = S.a.dragon.sets[i]; if(!it || !confirm(T('dragonConfirmDelSet', { name: it.name }))) return;
    try{ S.a.dragon = await DATA.deleteDragonSet(S.a.dragon, i); S.dragonMsg = ''; S.dragonSel = ''; }
    catch(e){ console.error(e); S.dragonMsg = err(e); }
    render();
  }); },
  dspractice(el){ return run(async () => {
    const i = +el.dataset.k;
    try{ S.a.dragon = await DATA.ensureDragonSid(S.a.dragon, i); S.dragonMsg = ''; render(); await copyText(DATA.linkDragonSet(S.a.dragon.sets[i].sid)); }
    catch(e){ console.error(e); S.dragonMsg = T('configFail', { m: err(e) }); render(); }
  }); },
  dragonmake(){ return run(async () => {
    try{ S.a.dragon = await DATA.ensureDragonSid(S.a.dragon, +S.dragonSel); S.msg = ''; }
    catch(e){ console.error(e); S.msg = T('configFail', { m: err(e) }); }
    render();
  }); },
  rwssrc(el){ S.rws.src = el.dataset.k; S.rws.msg = ''; S.rws.prev = null; render(); },
  rwsbank(el){ S.rws.bank = el.dataset.k; S.rws.prev = null; render(); },
  rwslv(el){ toggleIn(S.rws.lvs, el.dataset.k); S.rws.prev = null; render(); },
  rwscount(el){ S.rws.n = +el.dataset.k; S.rws.prev = null; render(); },
  rwstype(el){ const W = S.rws; W.types[el.dataset.k] = !W.types[el.dataset.k]; W.prev = null; render(); },
  rwslist(){ S.rws.list = !S.rws.list; S.rws.prev = null; render(); },
  rwsans(){ S.rws.answers = !S.rws.answers; S.rws.prev = null; render(); },
  rwsphon(el){ phonSet(S.rws, el.dataset.k); S.rws.prev = null; render(); },
  rwssimp(el){ S.rws.simp = el.dataset.k === '1'; S.rws.prev = null; render(); },
  rwslang(el){ S.rws.lang = el.dataset.k; S.rws.prev = null; render(); },
  rwssize(el){ S.rws.size = +el.dataset.k; S.rws.prev = null; render(); },
  rwsprevclose(){ S.rws.prev = null; render(); },
  async rwsprev(){ return actions.rwsmake(null, true); },
  async rwsmake(_el, preview){
    const W = S.rws; if(!W || W.busy || !S.a.plan.active || !RY.ready() || !rwsHas(W)) return;
    W.busy = true; W.msg = ''; render();
    try{
      let words = await rwsWords(W);
      if(W.src !== 'pick' && words.length > W.n) words = words.slice().sort(() => Math.random() - 0.5).slice(0, W.n);
      if(!words.length) throw new Error(T('rwsNone'));
      const r = await RAYO_WS.makeWorksheet(words, { lang: W.lang, simp: W.simp, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, list: W.list, answers: W.answers, scale: sizeK(W.size), preview: !!preview });
      if(r.err) throw new Error(T('rwsNone'));
      if(preview){ W.prev = r.previews; W.busy = false; render(); return; }
      saveBlob(r.blob, 'rayo-worksheet.pdf');
      W.msg = CORRE.tr('pdfDone', { n: r.pages }); W.ok = true;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  dwst(el){ toggleIn(S.dws.sel, el.dataset.k); S.dws.msg = ''; S.dws.prev = null; render(); },
  dwssimp(el){ S.dws.simp = el.dataset.k === '1'; S.dws.prev = null; render(); },
  dwslang(el){ S.dws.lang = el.dataset.k; S.dws.prev = null; render(); },
  dwsphon(el){ phonSet(S.dws, el.dataset.k); S.dws.prev = null; render(); },
  dwstype(el){ const W = S.dws; W.types[el.dataset.k] = !W.types[el.dataset.k]; W.prev = null; render(); },
  dwsmix(){ S.dws.mix = !S.dws.mix; S.dws.prev = null; render(); },
  dwslist(){ S.dws.list = !S.dws.list; S.dws.prev = null; render(); },
  dwsans(){ S.dws.answers = !S.dws.answers; S.dws.prev = null; render(); },
  dwsprevclose(){ S.dws.prev = null; render(); },
  dwssize(el){ S.dws.size = +el.dataset.k; S.dws.prev = null; render(); },
  async dwsprev(){ return actions.dwsmake(null, true); },
  async dwsmake(_el, preview){
    const W = S.dws; if(!W || W.busy || !W.sel.length || !S.a.plan.active || !DR.ready()) return;
    W.busy = true; W.msg = ''; render();
    try{
      let built = null;
      if(W.sel.some(id => DR.IDS.indexOf(id) >= 0)){
        try{ built = await DR.loadBuiltin(); }catch(e){ console.error(e); throw new Error(T('dragonLibFail')); }
      }
      const themes = W.sel.map(id => {
        if(DR.IDS.indexOf(id) >= 0){ const b = (built || []).find(x => x.id === id); return b ? { name: DR.builtinName(id), words: b.words } : null; }
        const t = S.a.dragon.themes.find(x => x.id === id); return t ? { name: t.name, words: t.words } : null;
      }).filter(Boolean);
      if(!themes.length) throw new Error(T('dragonLibFail'));
      const r = await DR.makeWorksheet(themes, { lang: W.lang, simp: W.simp, pinyin: W.pinyin, zhuyin: W.zhuyin, types: W.types, mix: W.mix, list: W.list, answers: W.answers, count: 10, scale: sizeK(W.size), preview: !!preview });
      if(r.err) throw new Error(T('dragonWsNone'));
      if(preview){ W.prev = r.previews; W.busy = false; render(); return; }
      saveBlob(r.blob, 'dragon-worksheet.pdf');
      W.msg = CORRE.tr('pdfDone', { n: r.pages }); W.ok = true;
    }catch(e){ console.error(e); W.msg = (e && e.message) || String(e); W.ok = false; }
    W.busy = false; render();
  },
  game(el){ S.game = el.dataset.g; S.sel = null; S.setK = ''; render(); },
  days(el){ S.days = +el.dataset.d; render(); },
  tab(el){ S.tab = el.dataset.tab; render(); },
  stu(el){ S.sel = el.dataset.h; render(); toBook(); },
  stuback(){ S.sel = null; render(); toBook(); },
  studel(el){ return run(async () => {
    if(!confirm(T('confirmStudent', { nick: el.dataset.nick }))) return;
    const ids = S.plays.filter(r => r.h === el.dataset.h).map(r => r.id);
    await DATA.deleteDocs('class_plays', ids); S.plays = S.plays.filter(r => r.h !== el.dataset.h); S.sel = null; render();
  }); },
  rowdel(el){ return run(async () => {
    if(!confirm(T('confirmRow', { nick: el.dataset.nick }))) return;
    await DATA.deleteDocs('class_scores', [el.dataset.id]); S.scores = S.scores.filter(r => r.id !== el.dataset.id); render();
  }); },
  // ---- 天打雷劈：自訂字庫 ----
  rynew(){ const A = S.a; if(A.rayo.banks.length >= RY.maxBanks(A.plan.active)) return; S.rayoEdit = { i: -1, dr: RY.draftFrom(null) }; S.rayoMsg = ''; render(); },
  ryedit(el){ const b = S.a.rayo.banks[+el.dataset.k]; if(!b) return; S.rayoEdit = { i: +el.dataset.k, dr: RY.draftFrom(b) }; S.rayoMsg = ''; render(); },
  rycancel(){ S.rayoEdit = null; S.rayoMsg = ''; render(); },
  ryreload(){ S.rayoLoadErr = false; render(); },
  rylv(el){ S.rayoEdit.dr.lv = el.dataset.k; render(); },
  rytog(el){
    const dr = S.rayoEdit.dr, c = el.dataset.c, max = RY.maxChars(S.a.plan.active), w = RY.builtinOf(c);
    if(dr.chars.some(x => x.c === c)) RY.removeChar(dr, c);
    else if(dr.chars.length >= max){ S.rayoMsg = T('rayoBankFull', { n: max }); render(); return; }
    else if(w) RY.addBuiltin(dr, w);
    S.rayoMsg = ''; render();
  },
  rypaste(){
    const dr = S.rayoEdit.dr, max = RY.maxChars(S.a.plan.active);
    const r = RY.pickFromText(dr, dr.text, max); dr.missing = r.missing;
    S.rayoMsg = r.full ? T('rayoBankFull', { n: max }) : ''; if(!r.added.length && !r.missing.length && !r.full) S.rayoMsg = T('rayoPasteNone');
    render();
  },
  rypickmiss(el){ const dr = S.rayoEdit.dr; dr.outC = el.dataset.c; dr.outR = ''; render(); const i = document.getElementById('ryOutR'); if(i) i.focus(); },
  ryout(){ return run(async () => {
    const dr = S.rayoEdit.dr, msg = await RY.addOutside(dr, dr.outC, dr.outR, RY.maxChars(S.a.plan.active));
    S.rayoMsg = msg;
    if(!msg){ dr.missing = (dr.missing || []).filter(c => c !== dr.outC); dr.outC = ''; dr.outR = ''; }
    render();
  }); },
  ryrm(el){ RY.removeChar(S.rayoEdit.dr, el.dataset.c); render(); },
  ryreset(el){ RY.resetReading(S.rayoEdit.dr, el.dataset.c); S.rayoMsg = ''; render(); },
  rysave(){ return run(async () => {
    const E = S.rayoEdit; if(!E) return;
    const bad = RY.draftValid(E.dr, S.a.plan.active); if(bad){ S.rayoMsg = bad; render(); return; }
    if(E.i < 0 && S.a.rayo.banks.length >= RY.maxBanks(S.a.plan.active)){ S.rayoMsg = T('rayoFullFree', { n: RY.maxBanks(S.a.plan.active) }); render(); return; }
    try{ S.a.rayo = await DATA.saveRayoBank(S.a.rayo, E.i, RY.toBank(E.dr)); S.rayoEdit = null; S.rayoMsg = ''; render(); toast(T('saved')); }
    catch(e){ console.error(e); S.rayoMsg = err(e); render(); }
  }); },
  rydel(el){ return run(async () => {
    const i = +el.dataset.k, b = S.a.rayo.banks[i]; if(!b || !confirm(T('rayoConfirmDel', { name: b.name }))) return;
    try{ S.a.rayo = await DATA.deleteRayoBank(S.a.rayo, i); S.rayoMsg = ''; if(S.rayoLk.b !== '') S.rayoLk.b = ''; S.rayoPrac = ''; }
    catch(e){ console.error(e); S.rayoMsg = err(e); }
    render();
  }); },
  rymake(){ return run(async () => {
    const i = +S.rayoLk.b;
    try{ S.a.rayo = await DATA.ensureRayoSid(S.a.rayo, i); S.rayoMsg = ''; }catch(e){ console.error(e); S.rayoMsg = T('configFail', { m: err(e) }); }
    render();
  }); },
  ryprmake(){ return run(async () => {
    const i = +S.rayoPrac;
    try{ S.a.rayo = await DATA.ensureRayoSid(S.a.rayo, i); S.rayoMsg = ''; }catch(e){ console.error(e); S.rayoMsg = T('configFail', { m: err(e) }); }
    render();
  }); },
  refresh(){ return loadBook(); },
  bstu(el){ S.bst = el.dataset.h; render(); },
  bstuback(){ S.bst = null; render(); },
  csvq(){
    const c = clsC(), g = S.game, sk = curSetK(BOOKS.setKeys(g, S.scores));
    saveBlob(new Blob([BOOKS.toCsv(BOOKS.csvBab(S.bplays || [], g, S.days, sk, k => setLabel(g, k)))], { type: 'text/csv;charset=utf-8' }), g + '_questions_' + safeName(c.data.name) + '_' + fdate(Date.now()).replace(/\//g, '') + '.csv');
  },
  csv(){
    const c = clsC(), g = S.game, lab = k => setLabel(g, k);
    const sk = curSetK(BOOKS.setKeys(g, g === 'bbk' ? S.plays : S.scores));
    if(g === 'rayo'){ saveBlob(new Blob([BOOKS.toCsv(RY.csvRows(S.scores, S.rplays || [], S.days, sk, S.a.rayo.banks))], { type: 'text/csv;charset=utf-8' }), g + '_' + safeName(c.data.name) + '_' + fdate(Date.now()).replace(/\//g, '') + '.csv'); return; }
    const rows = g === 'bbk' ? BOOKS.csvBbk(sk ? S.plays.filter(r => BOOKS.setKeyOf('bbk', r) === sk) : S.plays, S.days, lab) : BOOKS.csvScores(g, S.scores, S.days, sk, lab);
    saveBlob(new Blob([BOOKS.toCsv(rows)], { type: 'text/csv;charset=utf-8' }), g + '_' + safeName(c.data.name) + '_' + fdate(Date.now()).replace(/\//g, '') + '.csv');
  },
  cleargame(){ return run(async () => {
    const g = S.game; if(!confirm(T('confirmClear', { game: T(GAME_KEY[g]) }))) return;
    if(g === 'bbk'){ await DATA.deleteDocs('class_plays', S.plays.map(r => r.id)); S.plays = []; }
    else{
      await DATA.deleteDocs('class_scores', S.scores.filter(r => r.game === g).map(r => r.id)); S.scores = S.scores.filter(r => r.game !== g);
      if(g === 'rayo'){ await DATA.deleteDocs('class_plays', (S.rplays || []).map(r => r.id)); S.rplays = []; }
      if(isBaBei(g)){ await DATA.deleteDocs('class_plays', (S.bplays || []).filter(r => r.game === g).map(r => r.id)); S.bplays = (S.bplays || []).filter(r => r.game !== g); }
    }
    render();
  }); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if(!el || el.closest('.modal')) return;
  const act = el.dataset.act;
  if(/^col/.test(act) && act !== 'colsave') S.colMsg = '';   // 改了設定就把舊的錯誤訊息拿掉
  const f = actions[act]; if(f) f(el);
});
document.addEventListener('change', e => {
  const pl = e.target.closest('[data-admplan]'); if(pl){ ADMSUB.changePlan(pl.dataset.admplan, pl.value); return; }
  const sw = e.target.closest('[data-admsw]'); if(sw){ ADMINUI.setSwitch(sw.dataset.admsw, sw.checked); return; }
  const gs = e.target.closest('[data-admgeo]'); if(gs){ ADMINUI.setGeo(gs.dataset.admgeo, gs.checked); return; }
  const s = e.target.closest('[data-sel]'); if(!s) return;
  { const m = /^(corre|pub)(src|lv)$/.exec(s.dataset.sel || '');
    if(m){
      const key = m[1] === 'corre' ? ['correSrc', 'correLv'] : ['pubSrc', 'pubLv'];
      if(m[2] === 'src'){
        if(srcLocked(s.value)) needSub();                      // 免費版選到 B1／題包：跳建議訂閱，選項維持原樣
        else{ S[key[0]] = s.value; if(s.value.slice(0, 2) !== 'P:') S[key[1]] = ''; }
      }else{
        if(!S.a.plan.active && !PUB.isFreeLevel(s.value) && s.value) needSub(); else S[key[1]] = s.value;
      }
    } }
  if(s.dataset.sel === 'colcfg') S.colCfg = s.value;
  if(s.dataset.sel === 'basrc') S.baSrc[S.g] = s.value;
  if(s.dataset.sel === 'babblk' && S.babEdit && S.babEdit.blk){ S.babEdit.blk[s.dataset.f] = s.value; render(); return; }
  if(s.dataset.sel === 'rayoprac'){ S.rayoPrac = s.value; S.rayoMsg = ''; }
  if(s.dataset.sel === 'rayobank'){ S.rayoLk.b = s.value; S.rayoMsg = ''; }
  if(s.dataset.sel === 'rayolv') S.rayoLk.lv = s.value;
  if(s.dataset.sel === 'rayon') S.rayoLk.n = s.value;
  if(s.dataset.sel === 'rayokb') S.rayoLk.kb = s.value;
  if(s.dataset.sel === 'colprac') S.colPrac = s.value;
  if(s.dataset.sel === 'bbkprac') S.bbkPrac = s.value;
  if(s.dataset.sel === 'bbksel'){ S.bbkSel = s.value; S.msg = ''; }
  if(s.dataset.sel === 'dragonsel'){ S.dragonSel = s.value; S.msg = ''; }
  if(s.dataset.sel === 'setk'){ S.setK = s.value; S.sel = null; }
  if(s.dataset.sel === 'wscfg'){ S.ws.cfg = s.value; S.ws.prev = null; }
  if(s.dataset.sel === 'bwssel'){
    S.bws.sel = s.value; S.bws.msg = ''; S.bws.prev = null;
    const it = s.value[0] !== 'L' && S.a.bbk[+s.value]; if(it && it.n) S.bws.n = [5, 10, 15, 20].indexOf(it.n) >= 0 ? it.n : S.bws.n;   // 題數預設跟範圍一樣
  }
  if(s.dataset.sel === 'bawsrc'){ bawW().src = s.value; bawLoadPool(); return; }
  if(s.dataset.sel === 'cwssrc'){ S.cws.src = s.value; S.cws.lv = ''; cwsLoadPool(); return; }
  if(s.dataset.sel === 'cwslv'){ S.cws.lv = s.value; cwsLoadPool(); return; }
  render();
});
document.addEventListener('input', e => {
  if(e.target.matches('[data-admq]')){ ADMSUB.search(e.target.value); return; }
  if(e.target.matches('[data-admpr]')){ ADMSUB.draft(e.target.dataset.admpr, e.target.value); return; }
  if(e.target.id === 'rwsText' && S.rws){ S.rws.text = e.target.value; S.rws.prev = null; }
  if(e.target.id === 'bbkName' && S.bbkEdit) S.bbkEdit.dr.name = e.target.value;
  if(S.dragonEdit){
    const dr = S.dragonEdit.dr;
    if(e.target.id === 'dgName') dr.name = e.target.value;
    if(e.target.id === 'dgText') dr.text = e.target.value;
    if(e.target.dataset && e.target.dataset.dgr != null && dr.rows && dr.rows[+e.target.dataset.dgr]) { dr.rows[+e.target.dataset.dgr][e.target.dataset.f] = e.target.value; dr.text = DR.rowsToText(dr.rows); }
  }
  if(S.rayoEdit){
    const dr = S.rayoEdit.dr;
    if(e.target.id === 'ryName') dr.name = e.target.value;
    if(e.target.id === 'ryText') dr.text = e.target.value;
    if(e.target.id === 'ryOutC') dr.outC = e.target.value;
    if(e.target.id === 'ryOutR') dr.outR = e.target.value;
  }
  if(e.target.id === 'dsName' && S.dragonSetEdit) S.dragonSetEdit.dr.name = e.target.value;
  if(S.babEdit){
    if(e.target.id === 'babName') S.babEdit.dr.name = e.target.value;
    if(e.target.id === 'babText'){ S.babEdit.dr.text = e.target.value; S.babEdit.dr.dirty = true; }
    if(e.target.dataset && e.target.dataset.bc != null){
      const c = S.babEdit.dr.custom[+e.target.dataset.bc], t = c && c.tk[+e.target.dataset.bt];
      if(t){
        t.py = e.target.value.replace(/[|<>&"']/g, ''); t.zy = CORRE.ZY.conv(t.py);
        const z = document.getElementById('bz-' + e.target.dataset.bc + '-' + e.target.dataset.bt), m = document.getElementById('be-' + e.target.dataset.bc + '-' + e.target.dataset.bt);
        if(z) z.textContent = t.zy; if(m) m.hidden = t.py === t.py0;
      }
    }
    if(e.target.id === 'babQ'){   // 只更新下面的句子列表，輸入框不重畫（才不會掉游標）
      S.babEdit.dr.q = e.target.value;
      const L = document.getElementById('babList'), st = S.babSent[S.babEdit.g];
      if(L && st && st.list) L.innerHTML = babPickListHtml(S.babEdit, st.list);
    }
  }
  if(S.colEdit){
    if(e.target.id === 'colName') S.colEdit.dr.name = e.target.value;
    if(e.target.id === 'colList') S.colEdit.dr.list = e.target.value;
    if(e.target.dataset && e.target.dataset.cc != null){ const c = S.colEdit.dr.custom[+e.target.dataset.cc]; if(c) c[e.target.dataset.f] = e.target.value; }
  }
});
// 天打雷劈：改讀音（離開欄位時檢查；不合法就退回原本的）
document.addEventListener('change', e => {
  const d = e.target.dataset; if(!S.rayoEdit || !d || d.ryr == null) return;
  S.rayoMsg = RY.setReading(S.rayoEdit.dr, d.ryr, e.target.value); render();
});
// 自訂顏色：打完名稱（離開欄位）就自動帶出台灣讀音拼音；老師改過的拼音不會被蓋掉
document.addEventListener('change', async e => {
  const d = e.target.dataset;
  if(!S.colEdit || !d || d.cc == null || d.f !== 'n') return;
  const c = S.colEdit.dr.custom[+d.cc]; if(!c) return;
  const name = String(c.n || '').trim();
  if(c.p && c.p !== c._autoP) return;
  let py = '';
  try{ py = name ? await window.CORRE.pinyinOf(name) : ''; }catch(err){ return; }
  if(String(c.n || '').trim() !== name) return;   // 等待時名稱又被改了
  c.p = py; c._autoP = py;
  const inp = document.querySelector('input[data-cc="' + d.cc + '"][data-f="p"]'); if(inp) inp.value = py;
});
window.addEventListener('hashchange', onRoute);

// ---- 啟動 ----
render();
let r0 = parseHash();
if(r0.redirect){ location.replace(r0.redirect); r0 = parseHash(); }
S.route = r0.route; S.cur = r0.cur;
if(r0.route === 'game'){ S.g = r0.g; S.gt = r0.gt; S.game = r0.g; }
try{
  DATA.onUser(u => {
    S.user = u; S.authSeen = true;
    if(DATA.isRealUser(u)){ loadAccount(); }
    else{ S.acct = ''; S.a = null; render(); }
  });
}catch(e){ console.error(e); S.authSeen = true; S.msg = err(e); render(); }
window.__profesor = { S, go };
})();
