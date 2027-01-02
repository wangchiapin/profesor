// 資料層：全部連到「中心專案」subscription-48d3c（跟跑吧、色數、比比看同一個）。
// 這裡不做畫面，只管 Firebase：登入、方案、班級、成績。
(function(){
'use strict';
const CENTRAL = {
  apiKey: 'AIzaSyCHZz8Hh7m45bJfZC9aK_f_NvUD-aUeuzU',
  authDomain: 'subscription-48d3c.firebaseapp.com',
  projectId: 'subscription-48d3c',
  storageBucket: 'subscription-48d3c.firebasestorage.app',
  messagingSenderId: '276281656991',
  appId: '1:276281656991:web:de242ba22373816c3044aa'
};
const PORTAL_URL = 'https://wangchiapin.github.io/cadadiaunosminutos-share-zone/';
const GAME_URL = {
  corre: 'https://wangchiapin.github.io/corre/',
  colores: 'https://wangchiapin.github.io/pop-colores-numeros/',
  bbk: 'https://wangchiapin.github.io/compara-y-adivina/',
  dragon: 'https://wangchiapin.github.io/el-dragon-de-tinta/',
  ba: 'https://wangchiapin.github.io/practica-de-ba-oracion/',
  bei: 'https://wangchiapin.github.io/practica-de-bei-oracion/',
  rayo: 'https://wangchiapin.github.io/Cuidado-con-el-rayo/'
};
const TEACHER_URL = { corre: GAME_URL.corre + 'teacher/', colores: GAME_URL.colores, bbk: GAME_URL.bbk, dragon: GAME_URL.dragon, ba: GAME_URL.ba, bei: GAME_URL.bei, rayo: GAME_URL.rayo };
const MAX_CLASSES = 5, FREE_CLASSES = 1;   // 訂閱 5 班、免費 1 班（規則：slot 0 免費，1～4 要訂閱）
let planOn = false;
const ADMIN_EMAIL = 'a2224907@gmail.com';   // 管理員（Firestore 規則也是這個信箱）；管理員看得到維修中的遊戲
const PLAN_OK = ['month', 'year', 'trial', 'pro'];
// 管理員（ADMIN_EMAIL 已驗證登入）：視為訂閱中，班級、句庫、句數、主題、範圍等數量上限全部放寬到 ADM 的數字
// （Firestore 規則本來就放行管理員的所有寫入，所以這裡只是畫面與程式端的限制）。
// 注意：學生端寫成績、讀訂閱句庫時，規則會查「老師自己的 site_plans」，所以管理員帳號也要有一筆長期有效的訂閱資料。
const ADM = { classes: 30, bank: 30, sent: 300, sets: 100, themes: 30, words: 200, imgDocs: 9 };
let adminMode = false;
const isAdminMode = () => adminMode;
let auth = null, db = null;

const tsMs = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (typeof v === 'number' ? v : null);
const isRealUser = u => !!(u && !u.isAnonymous && u.email);
const planActive = p => !!p && PLAN_OK.indexOf(p.plan) >= 0 && !!p.expiresAt && p.expiresAt > Date.now();
const serverTs = () => firebase.firestore.FieldValue.serverTimestamp();
function newId(n){
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789', r = new Uint8Array(n || 12);
  (window.crypto || window.msCrypto).getRandomValues(r);
  return Array.from(r, x => a[x % a.length]).join('');
}

function init(){
  if(auth) return { auth, db };
  firebase.initializeApp(CENTRAL);
  auth = firebase.auth(); db = firebase.firestore();
  return { auth, db };
}
// 記住「這個瀏覽器有老師登入」，小工具的 js/usage.js 看到才會去確認是哪個帳號（學生的瀏覽器不用多載入東西）
const TEACHER_KEY = 'profesor.teacher';
function markTeacher(u){ try{ u ? localStorage.setItem(TEACHER_KEY, u) : localStorage.removeItem(TEACHER_KEY); }catch(e){} }
function onUser(cb){ init(); auth.onAuthStateChanged(u => { if(!isRealUser(u)) markTeacher(''); cb(u); }); }
async function login(){
  init();
  const provider = new firebase.auth.GoogleAuthProvider();
  try{ await auth.signInWithPopup(provider); }
  catch(e){
    if(e && e.code === 'auth/popup-blocked'){ await auth.signInWithRedirect(provider); return; }
    if(e && (e.code === 'auth/cancelled-popup-request' || e.code === 'auth/popup-closed-by-user')) return;
    throw e;
  }
}
function logout(){ return auth.signOut(); }
// 登入次數（管理後台「會員」頁看）：site_logins/{uid} = { n 次數, last 最後一次 }。用已登入的狀態打開中心也算，30 分鐘內重開只算一次。
// 記不進去（例如規則還沒貼）不影響老師使用。管理員自己不記。
const LOGIN_GAP = 30 * 60000;
async function countLogin(u){
  try{
    const ref = db.collection('site_logins').doc(u), s = await ref.get(), d = s.exists ? s.data() : null;
    if(d && Date.now() - (tsMs(d.last) || 0) <= LOGIN_GAP) return;
    await ref.set({ n: (d ? d.n : 0) + 1, last: serverTs() });
  }catch(e){ console.warn('login count failed', e.code || e); }
}
const uid = () => auth.currentUser.uid;

// ---- 帳號：會員資料、方案、班級、跑吧句庫、色數設定組 ----
async function loadAccount(user){
  const mref = db.collection('site_members').doc(user.uid);
  const m = await mref.get();
  if(!m.exists) await mref.set({ email: user.email || '', name: user.displayName || '', createdAt: serverTs() });
  const p = await db.collection('site_plans').doc(user.uid).get();
  const d = p.exists ? p.data() : {};
  const plan = { plan: d.plan || 'free', expiresAt: tsMs(d.expiresAt) };
  plan.active = planActive(plan);
  const acct = { admin: !!(user.email === ADMIN_EMAIL && user.emailVerified), maint: {}, plan, cslots: {}, classes: {}, clsReady: true, banks: [], bslots: {}, configs: [], extrasReady: true, babanks: { ba: [], bei: [] }, babslots: { ba: {}, bei: {} }, baReady: true, bbk: [], bbkReady: true, dragon: { themes: [], sets: [] }, dragonReady: true, rayo: { banks: [] }, rayoReady: true };
  adminMode = acct.admin;
  markTeacher(acct.admin ? '' : user.uid);
  if(!acct.admin) countLogin(user.uid);   // 不等它
  if(acct.admin){ plan.plan = 'pro'; plan.admin = true; plan.active = true; plan.expiresAt = null; }
  planOn = !!plan.active;   // 管理員：視為訂閱中，不顯示到期日
  try{
    const ix = await db.collection('teacher_classes').doc(user.uid).get();
    acct.cslots = ix.exists ? (ix.data().slots || {}) : {};
    await Promise.all(Object.keys(acct.cslots).map(async k => {
      try{ const s = await db.collection('classes').doc(acct.cslots[k]).get(); if(s.exists) acct.classes[k] = { cid: s.id, data: s.data() }; }
      catch(e){ console.warn('class read failed', k, e); }
    }));
  }catch(e){ console.warn('classes unavailable', e); acct.clsReady = false; }
  // 遊戲開關：portalStatus 裡 center-<遊戲代號>，off:true＝維修中、off:false＝開放（在 stats.html「華師工具箱遊戲開關」設定）。
  // 沒有文件時：把、被、天打雷劈、泡泡字詞（tool-bubble）、終極密碼（tool-secreto）預設維修中（要 Ben 在後台打開才開放），其他遊戲和小工具預設開放；讀不到開關資料時照預設
  // 小工具的開關代號是 tool-<工具代號>（center-tool-gram、center-tool-pinyin、center-tool-lookup、center-tool-story、center-tool-bubble、center-tool-secreto）
  ['ba', 'bei', 'rayo', 'tool-bubble', 'tool-secreto'].forEach(g => { acct.maint[g] = true; });
  try{
    const ps = await db.collection('portalStatus').get();
    ps.docs.forEach(d => {
      if(d.id.indexOf('center-') !== 0) return;
      const g = d.id.slice(7), off = d.data().off;
      if(off === true) acct.maint[g] = true; else if(off === false) delete acct.maint[g];
    });
  }catch(e){ console.warn('game switches unavailable', e); }
  // 用量與連結來源：失敗不影響其他功能
  try{
    const bx = await db.collection('teacher_banks').doc(user.uid).get();
    const slots = bx.exists ? (bx.data().slots || {}) : {};
    acct.bslots = slots;
    await Promise.all(Object.keys(slots).sort().map(async k => {
      try{ const s = await db.collection('shared_banks').doc(slots[k]).get(); if(s.exists) acct.banks.push({ slot: +k, sid: s.id, name: s.data().name || '', data: s.data() }); }
      catch(e){ console.warn('bank read failed', k, e); }
    }));
    acct.banks.sort((a, b) => a.slot - b.slot);
  }catch(e){ console.warn('banks unavailable', e); acct.extrasReady = false; }
  // 把／被：自訂句庫（teacher_babanks/{uid} = { ba:{ '0'..'4': sid }, bei:{…} }；shared_babanks/{sid} = { owner, game, slot, name, ids[], custom[] }）
  try{
    const ax = await db.collection('teacher_babanks').doc(user.uid).get();
    const ad = ax.exists ? ax.data() : {};
    for(const g of ['ba', 'bei']){
      const sl = (ad[g] && typeof ad[g] === 'object') ? ad[g] : {};
      acct.babslots[g] = sl;
      await Promise.all(Object.keys(sl).sort().map(async k => {
        try{ const s = await db.collection('shared_babanks').doc(sl[k]).get(); if(s.exists){ const d = s.data(); acct.babanks[g].push({ slot: +k, sid: s.id, name: d.name || '', ids: Array.isArray(d.ids) ? d.ids : [], custom: Array.isArray(d.custom) ? d.custom : [], cfg: (d.cfg && typeof d.cfg === 'object') ? d.cfg : null }); } }
        catch(e){ console.warn('babank read failed', g, k, e); }
      }));
      acct.babanks[g].sort((a, b) => a.slot - b.slot);
    }
  }catch(e){ console.warn('babanks unavailable', e); acct.baReady = false; }
  try{
    const cx = await db.collection('teacher_configs').doc(user.uid).get();
    acct.configs = cx.exists ? (cx.data().items || []) : [];
  }catch(e){ console.warn('configs unavailable', e); acct.extrasReady = false; }
  try{
    const bx = await db.collection('bbk_sets').doc(user.uid).get();
    acct.bbk = bx.exists ? (bx.data().items || []).filter(validBbk) : [];
  }catch(e){ console.warn('bbk sets unavailable', e); acct.bbkReady = false; }
  try{
    const dx = await db.collection('dragon_sets').doc(user.uid).get();
    if(dx.exists){ const d = dx.data(); acct.dragon = { themes: Array.isArray(d.themes) ? dragonThemesDec(d.themes.filter(validDragonTheme)) : [], sets: Array.isArray(d.sets) ? d.sets.filter(validDragonSet) : [] }; }
  }catch(e){ console.warn('dragon sets unavailable', e); acct.dragonReady = false; }
  try{
    const rx = await db.collection('rayo_sets').doc(user.uid).get();
    if(rx.exists){ const d = rx.data(); acct.rayo = { banks: Array.isArray(d.banks) ? d.banks.filter(validRayoBank).map(rayoDec) : [] }; }
  }catch(e){ console.warn('rayo sets unavailable', e); acct.rayoReady = false; }
  return acct;
}

// ---- 班級 ----
async function createClass(slot, name, cslots){
  const ts = serverTs(), cid = newId(12), slots = Object.assign({}, cslots, { [String(slot)]: cid });
  const b = db.batch();
  b.set(db.collection('teacher_classes').doc(uid()), { slots, updatedAt: ts });
  b.set(db.collection('classes').doc(cid), { owner: uid(), slot, name, showBoard: false, updatedAt: ts });
  await b.commit();
}
async function saveClass(cls, patch){
  const data = Object.assign({}, cls.data, patch, { updatedAt: serverTs() });
  await db.collection('classes').doc(cls.cid).set({ owner: data.owner, slot: data.slot, name: data.name, showBoard: !!data.showBoard, ...(data.rc ? { rc: data.rc } : {}), updatedAt: data.updatedAt });
}
async function deleteAllOf(coll, cid){
  for(let i = 0; i < 30; i++){
    const snap = await db.collection(coll).where('owner', '==', uid()).where('cid', '==', cid).limit(400).get();
    if(snap.empty) return;
    const b = db.batch(); snap.docs.forEach(d => b.delete(db.collection(coll).doc(d.id))); await b.commit();
  }
}
// 刪班：先刪各遊戲的成績（class_scores＝跑吧／色數、class_plays＝比比看），最後才刪班級本身
async function deleteClass(slot, cls, cslots){
  await deleteAllOf('class_scores', cls.cid);
  await deleteAllOf('class_plays', cls.cid);
  const slots = Object.assign({}, cslots); delete slots[String(slot)];
  const b = db.batch();
  b.delete(db.collection('classes').doc(cls.cid));
  b.set(db.collection('teacher_classes').doc(uid()), { slots, updatedAt: serverTs() });
  await b.commit();
}

// ---- 成績 ----
async function loadScores(cid){
  const snap = await db.collection('class_scores').where('owner', '==', uid()).where('cid', '==', cid).limit(2000).get();
  return snap.docs.map(d => { const x = d.data(); return Object.assign({ id: d.id }, x, { ms: tsMs(x.lastAt) || 0 }); });
}
async function loadPlays(cid){
  const snap = await db.collection('class_plays').where('owner', '==', uid()).where('cid', '==', cid).limit(3000).get();
  return snap.docs.map(d => { const x = d.data(); return Object.assign({ id: d.id }, x, { ms: tsMs(x.at) || 0 }); })
    .sort((a, b) => b.ms - a.ms);   // 比比看（bbk）與把／被（ba、bei）的逐題紀錄都在這裡，畫面再依遊戲分開
}
async function deleteDocs(coll, ids){
  for(let i = 0; i < ids.length; i += 400){
    const b = db.batch(); ids.slice(i, i + 400).forEach(id => b.delete(db.collection(coll).doc(id))); await b.commit();
  }
}

// ---- 色數：設定組要有「連結碼」才能做班級連結。做法跟色數教師區的「複製連結」完全一樣 ----
async function ensureColoresSid(items, i){
  const it = items[i]; if(!it) return null;
  const c = it.cfg, pro = !!(c.custom || c.nums);
  if(it.sid){
    await db.collection('shared_configs').doc(it.sid).set({ owner: uid(), cfg: c, pro, updatedAt: serverTs() });
    return { sid: it.sid, items };
  }
  const sid = newId(12);
  const next = items.map((x, k) => k === i ? Object.assign({}, x, { sid }) : x);
  await db.collection('shared_configs').doc(sid).set({ owner: uid(), cfg: c, pro, updatedAt: serverTs() });
  await db.collection('teacher_configs').doc(uid()).set({ items: next, updatedAt: serverTs() });
  return { sid, items: next };
}

// ---- 比比看：老師存的範圍設定 ----
// bbk_sets/{uid} = { items:[{id, name, th, lv, d, t, n, sid?}], updatedAt }   d／t 空陣列 = 全部；th = 主題 people／fruit／animal（後兩個訂閱才能選）
// shared_bbk/{sid} = { owner, name, th, lv, d, t, n, updatedAt }          學生連結 ?r=<sid> 讀這份（任何人可讀）
// 有連結碼（sid）的設定一改，shared_bbk 跟著改，已發出去的連結就會用新的範圍。
const BBK_FREE = 1, BBK_PRO = 5;
const bbkMax = plan => plan && plan.admin ? ADM.sets : plan && plan.active ? BBK_PRO : BBK_FREE;
function validBbk(x){ return x && typeof x.id === 'string' && [1, 2, 3].indexOf(x.lv) >= 0 && Array.isArray(x.d) && Array.isArray(x.t) && typeof x.n === 'number'; }
const bbkItem = x => { const o = { id: x.id, name: x.name, th: x.th || 'people', lv: x.lv, d: x.d.slice(), t: x.t.slice(), n: x.n }; if(x.sid) o.sid = x.sid; return o; };
const bbkShared = x => ({ owner: uid(), name: x.name, th: x.th || 'people', lv: x.lv, d: x.d.slice(), t: x.t.slice(), n: x.n, updatedAt: serverTs() });
async function writeBbkList(items){
  const clean = items.map(bbkItem);
  await db.collection('bbk_sets').doc(uid()).set({ items: clean, updatedAt: serverTs() });
  return clean;
}
// 新增（i < 0）或修改第 i 組
async function saveBbkSet(items, i, set){
  const next = items.slice();
  if(i < 0) next.push(Object.assign({ id: newId(8) }, set));
  else next[i] = Object.assign({}, items[i], set, { id: items[i].id, sid: items[i].sid });
  const it = next[i < 0 ? next.length - 1 : i];
  if(it.sid) await db.collection('shared_bbk').doc(it.sid).set(bbkShared(it));
  return writeBbkList(next);
}
async function deleteBbkSet(items, i){
  const it = items[i]; if(!it) return items;
  if(it.sid){ try{ await db.collection('shared_bbk').doc(it.sid).delete(); }catch(e){ console.warn('shared_bbk delete failed', e); } }
  return writeBbkList(items.filter((_, k) => k !== i));
}
// 確保這組有連結碼；沒有就產生一個
async function ensureBbkSid(items, i){
  const it = items[i]; if(!it) return items;
  if(it.sid) return items;
  const sid = newId(12);
  const next = items.map((x, k) => k === i ? Object.assign({}, x, { sid }) : x);
  await db.collection('shared_bbk').doc(sid).set(bbkShared(next[i]));
  return writeBbkList(next);
}

// ---- 墨龍飛天：自訂主題與練習範圍（訂閱功能）----
// dragon_sets/{uid} = { themes:[{id,name,words:["繁\t簡\t拼音\t西\t英"]}]（每詞一個字串，Tab 隔開；Firestore 不收巢狀陣列）, sets:[{id,name,builtin:[內建主題id],custom:[自訂主題id],sid?}], updatedAt }
// shared_dragon/{sid} = { owner, name, builtin, custom:[{id,name,words}], updatedAt }   學生連結 ?d=<sid> 讀這份（任何人可讀單筆）
// 有連結碼（sid）的範圍，只要範圍或它用到的自訂主題一改，shared_dragon 就跟著改，已發出去的連結用新內容。
const DRAGON_THEMES_MAX = 5, DRAGON_WORDS_MAX = 40, DRAGON_WORDS_MIN = 6, DRAGON_SETS_MAX = 5;
const DRAGON_FREE_THEMES = 1, DRAGON_FREE_SETS = 1;   // 免費版：1 個自訂字庫、1 組練習範圍
function validDragonTheme(x){ return x && typeof x.id === 'string' && /^c[a-z0-9]{1,31}$/.test(x.id) && typeof x.name === 'string' && Array.isArray(x.words); }
function validDragonSet(x){ return x && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.builtin) && Array.isArray(x.custom); }
// Firestore 不允許「陣列裡再放陣列」，所以每個詞存成一個字串（五欄用 Tab 隔開）；讀進來再拆回五欄
const dwEnc = w => w.map(x => String(x == null ? '' : x).replace(/[\t\r\n]+/g, ' ')).join('\t');
const dwDec = w => Array.isArray(w) ? w : String(w == null ? '' : w).split('\t');
const dragonThemesEnc = themes => themes.map(t => ({ id: t.id, name: t.name, words: t.words.map(dwEnc) }));
const dragonThemesDec = themes => themes.map(t => Object.assign({}, t, { words: Array.isArray(t.words) ? t.words.map(dwDec) : [] }));
const dragonSetClean = x => { const o = { id: x.id, name: x.name, builtin: x.builtin.slice(), custom: x.custom.slice() }; if(x.sid) o.sid = x.sid; return o; };
const dragonShared = (set, themes) => ({ owner: uid(), name: set.name, builtin: set.builtin.slice(),
  custom: set.custom.map(id => themes.find(t => t.id === id)).filter(Boolean).map(t => ({ id: t.id, name: t.name, words: t.words.map(dwEnc) })), updatedAt: serverTs() });
// 寫入整份（自訂主題＋範圍），再把有連結碼的範圍同步到 shared_dragon
async function writeDragon(themes, sets){
  const cleanSets = sets.map(dragonSetClean);
  await db.collection('dragon_sets').doc(uid()).set({ themes: dragonThemesEnc(themes), sets: cleanSets, updatedAt: serverTs() });
  await Promise.all(cleanSets.filter(x => x.sid).map(x =>
    db.collection('shared_dragon').doc(x.sid).set(dragonShared(x, themes)).catch(e => console.warn('shared_dragon update failed', e))));
  return { themes, sets: cleanSets };
}
async function saveDragonTheme(cur, i, theme){
  const themes = cur.themes.slice();
  if(i < 0) themes.push(Object.assign({ id: 'c' + newId(10) }, theme)); else themes[i] = Object.assign({}, themes[i], theme, { id: themes[i].id });
  return writeDragon(themes, cur.sets);
}
async function deleteDragonTheme(cur, i){
  const t = cur.themes[i]; if(!t) return cur;
  const sets = cur.sets.map(x => Object.assign({}, x, { custom: x.custom.filter(id => id !== t.id) }));
  return writeDragon(cur.themes.filter((_, k) => k !== i), sets);
}
async function saveDragonSet(cur, i, set){
  const sets = cur.sets.slice();
  if(i < 0) sets.push(Object.assign({ id: newId(8) }, set)); else sets[i] = Object.assign({}, cur.sets[i], set, { id: cur.sets[i].id, sid: cur.sets[i].sid });
  return writeDragon(cur.themes, sets);
}
async function deleteDragonSet(cur, i){
  const it = cur.sets[i]; if(!it) return cur;
  if(it.sid){ try{ await db.collection('shared_dragon').doc(it.sid).delete(); }catch(e){ console.warn('shared_dragon delete failed', e); } }
  return writeDragon(cur.themes, cur.sets.filter((_, k) => k !== i));
}
async function ensureDragonSid(cur, i){
  const it = cur.sets[i]; if(!it) return cur;
  if(it.sid) return cur;
  const sid = newId(12);
  const sets = cur.sets.map((x, k) => k === i ? Object.assign({}, x, { sid }) : x);
  await db.collection('shared_dragon').doc(sid).set(dragonShared(sets[i], cur.themes));
  return writeDragon(cur.themes, sets);
}
// 內建主題練習連結（?th=，不用存資料庫）；範圍連結（?d=）；班級連結（?class=，可再帶 &d=）
// o＝老師 uid：分享區後台打開「限台灣」時，遊戲用它查老師是不是付費中（付費老師的學生在國外也能玩）
const linkDragonQuick = ids => GAME_URL.dragon + '?th=' + ids.join('-') + '&o=' + uid();
// 沒有班級碼、也沒有題庫碼的連結帶上 ?o=老師uid：付費老師的學生在國外不受「國外免費次數」限制（遊戲端：分享區的 geo.js）
const withOwner = u => u + (u.includes('?') ? '&' : '?') + 'o=' + uid();
const openUrl = g => withOwner(GAME_URL[g]);   // 不帶任何設定的遊戲連結
const linkDragonSet = sid => GAME_URL.dragon + '?d=' + sid;
const linkDragon = (cid, sid) => GAME_URL.dragon + '?class=' + cid + (sid ? '&d=' + sid : '');

// ---- 天打雷劈：自訂字庫 ----
// rayo_sets/{uid} = { banks:[{id,name,chars:["繁\t簡\t讀音代碼(逗號隔開)\t內建以外=1"],sid?}], updatedAt }   免費 1 個（70 字）、訂閱 5 個（150 字）
// shared_rayo/{sid} = { owner, name, chars, updatedAt }    學生連結 ?b=<sid> 讀這份（任何人可讀單筆）；字庫一改，已發出去的連結用新內容。
// Firestore 不收「陣列裡再放陣列」，所以每個字存成一個字串（四欄用 Tab 隔開）。
function validRayoBank(x){ return x && typeof x.id === 'string' && /^b[a-z0-9]{1,31}$/.test(x.id) && typeof x.name === 'string' && Array.isArray(x.chars); }
const rayoCharEnc = c => [c.c, c.s || c.c, (c.r || []).join(','), c.x ? '1' : '0'].join('\t');
function rayoCharDec(str){
  const p = String(str == null ? '' : str).split('\t');
  return { c: p[0] || '', s: p[1] || p[0] || '', r: (p[2] || '').split(',').filter(Boolean), x: p[3] === '1' ? 1 : 0 };
}
const rayoDec = b => ({ id: b.id, name: b.name, chars: b.chars.map(rayoCharDec).filter(x => x.c && x.r.length), sid: b.sid });
const rayoBankClean = b => { const o = { id: b.id, name: b.name, chars: b.chars.map(rayoCharEnc) }; if(b.sid) o.sid = b.sid; return o; };
const rayoShared = b => ({ owner: uid(), name: b.name, chars: b.chars.map(rayoCharEnc), updatedAt: serverTs() });
async function writeRayo(banks){
  const clean = banks.map(rayoBankClean);
  await db.collection('rayo_sets').doc(uid()).set({ banks: clean, updatedAt: serverTs() });
  await Promise.all(banks.filter(x => x.sid).map(x =>
    db.collection('shared_rayo').doc(x.sid).set(rayoShared(x)).catch(e => console.warn('shared_rayo update failed', e))));
  return { banks };
}
async function saveRayoBank(cur, i, bank){
  const banks = cur.banks.slice();
  if(i < 0) banks.push(Object.assign({ id: 'b' + newId(10) }, bank)); else banks[i] = Object.assign({}, banks[i], bank, { id: banks[i].id, sid: banks[i].sid });
  return writeRayo(banks);
}
async function deleteRayoBank(cur, i){
  const it = cur.banks[i]; if(!it) return cur;
  if(it.sid){ try{ await db.collection('shared_rayo').doc(it.sid).delete(); }catch(e){ console.warn('shared_rayo delete failed', e); } }
  return writeRayo(cur.banks.filter((_, k) => k !== i));
}
// 字庫要有連結碼（sid）才能做連結；第一次做連結時產生
async function ensureRayoSid(cur, i){
  const it = cur.banks[i]; if(!it) return cur;
  if(it.sid) return cur;
  const sid = newId(12);
  const banks = cur.banks.map((x, k) => k === i ? Object.assign({}, x, { sid }) : x);
  await db.collection('shared_rayo').doc(sid).set(rayoShared(banks[i]));
  return writeRayo(banks);
}
// 練習連結（?b=）；班級連結（?class=，可再帶 &b=字庫碼，和鎖定的設定 lv／n／kb；空的不帶＝學生自己選）
const linkRayoPractice = sid => GAME_URL.rayo + '?b=' + sid;
const linkRayoJoin = code => GAME_URL.rayo + '?room=' + code;
function linkRayo(cid, sid, o){
  o = o || {};
  let u = GAME_URL.rayo + '?class=' + cid + (sid ? '&b=' + sid : '');
  if(o.lv) u += '&lv=' + o.lv;
  if(o.n) u += '&n=' + o.n;
  if(o.kb) u += '&kb=' + o.kb;
  return u;
}

// ---- 色數：設定組（teacher_configs/{uid}.items[{id,cfg,sid?}]），格式與遊戲教師區完全相同 ----
async function writeColoresList(items){
  const clean = items.map(x => { const o = { id: x.id, cfg: x.cfg }; if(x.sid) o.sid = x.sid; return o; });
  await db.collection('teacher_configs').doc(uid()).set({ items: clean, updatedAt: serverTs() });
  return clean;
}
// 新增（i < 0）或修改第 i 組；有連結碼的一起更新 shared_configs（已發出的連結跟著改）
async function saveColoresCfg(items, i, cfg){
  const next = items.slice();
  if(i < 0) next.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cfg });
  else next[i] = Object.assign({}, items[i], { cfg });
  const it = next[i < 0 ? next.length - 1 : i];
  const saved = await writeColoresList(next);
  if(it.sid){ try{ await db.collection('shared_configs').doc(it.sid).set({ owner: uid(), cfg, pro: !!(cfg.custom || cfg.nums), updatedAt: serverTs() }); }catch(e){ console.warn('shared_configs update failed', e); } }
  return saved;
}
async function deleteColoresCfg(items, i){
  const it = items[i]; if(!it) return items;
  if(it.sid){ try{ await db.collection('shared_configs').doc(it.sid).delete(); }catch(e){ console.warn('shared_configs delete failed', e); } }
  return writeColoresList(items.filter((_, k) => k !== i));
}
// 停用連結：刪掉 shared_configs，設定組本身留著
async function coloresLinkOff(items, i){
  const it = items[i]; if(!it || !it.sid) return items;
  await db.collection('shared_configs').doc(it.sid).delete();
  return writeColoresList(items.map((x, k) => { if(k !== i) return x; const y = Object.assign({}, x); delete y.sid; return y; }));
}
function linkColoresPractice(sid){ return GAME_URL.colores + '?c=' + sid; }
const coloresMax = plan => plan && plan.admin ? ADM.sets : plan && plan.active ? 5 : 1;

// ---- 跑吧！漢字：句庫（格式與 corre/teacher/ 完全相同，規則見 game-kit firebase-rules/subscription-48d3c.rules.txt）----
// teacher_banks/{uid} = { slots: { '0'..'4': sid }, updatedAt }
// shared_banks/{sid}  = { owner, slot, name, speed, script, boss, phonetic?, sentences[], pro, updatedAt }
// 連結碼建立後就不換，所以改了句子，已發出去的連結會跟著變。
async function saveCorreBank(bslots, slot, sid, data){
  const ts = serverTs(), b = db.batch();
  let slots = bslots;
  if(!sid){
    sid = newId(14); slots = Object.assign({}, bslots, { [String(slot)]: sid });
    b.set(db.collection('teacher_banks').doc(uid()), { slots, updatedAt: ts });
  }
  b.set(db.collection('shared_banks').doc(sid), Object.assign({}, data, { owner: uid(), slot, updatedAt: ts }));
  await b.commit();
  return { sid, slots };
}
async function deleteCorreBank(bslots, slot, sid){
  const slots = Object.assign({}, bslots); delete slots[String(slot)];
  const b = db.batch();
  b.delete(db.collection('shared_banks').doc(sid));
  b.set(db.collection('teacher_banks').doc(uid()), { slots, updatedAt: serverTs() });
  await b.commit();
  return slots;
}
// ---- 把／被：自訂句庫（只存句子編號；句庫碼建立後不換，改了句子已發出的連結會跟著變）----
async function saveBaBank(game, bslots, slot, sid, data){
  const ts = serverTs(), b = db.batch();
  let slots = bslots;
  if(!sid){
    sid = newId(14); slots = Object.assign({}, bslots, { [game]: Object.assign({}, bslots[game], { [String(slot)]: sid }) });
    b.set(db.collection('teacher_babanks').doc(uid()), Object.assign({}, slots, { updatedAt: ts }));
  }
  b.set(db.collection('shared_babanks').doc(sid), Object.assign({ owner: uid(), game, slot, name: data.name, ids: data.ids, custom: data.custom || [], updatedAt: ts }, data.cfg ? { cfg: data.cfg } : {}));
  // 圖片：shared_babimgs/{句庫碼}_{1|2}，每份最多 10 張；只有圖片有增減（imgDocs 有值）才寫
  if(data.imgDocs){
    for(let n = 1; n <= 9; n++){
      const imgs = data.imgDocs[n - 1] || {}, ref = db.collection('shared_babimgs').doc(sid + '_' + n);
      if(Object.keys(imgs).length) b.set(ref, { owner: uid(), imgs, updatedAt: ts });
      else if(data.hadImgDocs && data.hadImgDocs.indexOf(n) >= 0) b.delete(ref);
    }
  }
  await b.commit();
  return { sid, slots };
}
async function deleteBaBank(game, bslots, slot, sid){
  const g = Object.assign({}, bslots[game]); delete g[String(slot)];
  const slots = Object.assign({}, bslots, { [game]: g });
  const b = db.batch();
  b.delete(db.collection('shared_babanks').doc(sid));
  for(let n = 1; n <= (adminMode ? ADM.imgDocs : 2); n++) b.delete(db.collection('shared_babimgs').doc(sid + '_' + n));
  b.set(db.collection('teacher_babanks').doc(uid()), Object.assign({}, slots, { updatedAt: serverTs() }));
  await b.commit();
  return slots;
}
// 讀句庫的圖片：回傳 { 圖片代號: dataURL }；custom[].im = 「1或2」＋圖片代號，數字是圖片在哪一份
async function loadBaImgs(sid, custom){
  const need = new Set((custom || []).filter(c => c.im).map(c => String(c.im).charAt(0)).filter(n => /^[1-9]$/.test(n)));
  const out = {};
  await Promise.all(Array.from(need).map(async n => {
    const s = await db.collection('shared_babimgs').doc(sid + '_' + n).get();
    if(s.exists){ const m = (s.data() || {}).imgs || {}; Object.keys(m).forEach(k => { out[k] = m[k]; }); }
  }));
  return out;
}
// 句子清單檔（遊戲 repo 的 sentences.json，由 tools/make_sentences.py 從遊戲產生）
const _sent = {};
function loadSentences(game){
  if(!_sent[game]) _sent[game] = fetch(GAME_URL[game] + 'sentences.json', { cache: 'no-cache' })
    .then(r => { if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(j => { if(!j || !Array.isArray(j.sentences)) throw new Error('bad json'); return j.sentences; })
    .catch(e => { delete _sent[game]; throw e; });
  return _sent[game];
}
// 含逐詞拼音／注音的句子（學習單用）：{ id: ['繁|簡|拼音|注音', …] }
const _sentTk = {};
function loadSentenceTokens(game){
  if(!_sentTk[game]) _sentTk[game] = fetch(GAME_URL[game] + 'sentences-tk.json', { cache: 'no-cache' })
    .then(r => { if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(j => { if(!j || !Array.isArray(j.sentences)) throw new Error('bad json'); const m = {}; j.sentences.forEach(x => { m[x.id] = x.tk; }); return m; })
    .catch(e => { delete _sentTk[game]; throw e; });
  return _sentTk[game];
}
// 積木組句的選項：blocks.json（把＝人物／物品／地點；被＝事件／人物）
const _blk = {};
function loadBlocks(game){
  if(!_blk[game]) _blk[game] = fetch(GAME_URL[game] + 'blocks.json', { cache: 'no-cache' })
    .then(r => { if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(j => {
      const okBa = j && Array.isArray(j.ob) && Array.isArray(j.pl) && Array.isArray(j.who) && j.vb && j.ba && Array.isArray(j.ev);
      const okBei = j && j.g === 'bei' && Array.isArray(j.ev) && j.ev.length && Array.isArray(j.who) && j.bei && j.le;
      if(!(game === 'bei' ? okBei : okBa)) throw new Error('bad json');
      return j;
    })
    .catch(e => { delete _blk[game]; throw e; });
  return _blk[game];
}
function linkBaBankPractice(game, sid){ return GAME_URL[game] + '?bank=' + sid + '&preview=1'; }
function linkCorrePractice(sid){ return GAME_URL.corre + '?bank=' + sid; }

// ---- 學生連結 ----
// 跑吧班級連結：o = { bank } 老師句庫｜{ pack, level? } 題包（可再指定等級）｜{ level } 公開句庫某等級（沒給＝A1）
function linkCorre(cid, o){
  o = typeof o === 'string' ? { bank: o } : (o || {});
  const u = GAME_URL.corre + '?class=' + cid;
  if(o.bank) return u + '&bank=' + o.bank;
  if(o.pack) return u + '&pack=' + o.pack + (o.level ? '&level=' + o.level : '');
  return u + '&level=' + (o.level || 'A1');
}
// 公開句庫練習連結（不收成績）：公開頁本來就只有 A1／A2；B1、題包用隱藏參數
function linkCorrePublic(o){
  o = o || {};
  if(o.pack) return withOwner(GAME_URL.corre + '?pack=' + o.pack + (o.level ? '&level=' + o.level : ''));
  return withOwner(GAME_URL.corre + '?level=' + (o.level || 'A1'));
}
function linkColores(cid, sid){ return GAME_URL.colores + '?c=' + sid + '&class=' + cid; }
const bbkTh = th => th && th !== 'people' ? '&theme=' + th : '';   // 先帶主題，學生少載入一次；之後改主題，舊連結由遊戲自動換
function linkBbk(cid, sid, th){ return GAME_URL.bbk + '?' + (sid ? 'r=' + sid + '&' : '') + 'class=' + cid + (sid ? bbkTh(th) : ''); }
// 把／被：班級連結只帶班級碼（句庫碼要等「自訂句庫」做好才有）；g = 'ba' 或 'bei'
function linkBaBei(g, cid, sid){ return GAME_URL[g] + '?class=' + cid + (sid ? '&bank=' + sid : ''); }
function linkBbkPractice(sid, th){ return GAME_URL.bbk + '?r=' + sid + bbkTh(th); }

function explain(e, t){
  const c = e && e.code;
  if(c === 'permission-denied') return t('permDenied');
  if(c === 'unavailable' || c === 'network-request-failed') return t('network');
  return (e && e.message) || String(e);
}

// ---- 意見回饋：老師寫給 Ben（只有管理員讀得到；規則見 game-kit firebase-rules/subscription-48d3c.rules.txt）----
function sendFeedback(f){
  const u = auth.currentUser;
  return db.collection('center_feedback').add({
    uid: u.uid, email: u.email || '', type: f.type, message: f.message, lang: f.lang, page: f.page,
    done: false, createdAt: serverTs()
  });
}

// ---- 管理後台（只有管理員；Firestore 規則 isAdmin 擋其他人）----
// ---- 管理後台：訂閱管理與新會員提醒（和分享區 stats.html 用同一份資料；只有管理員讀得到、寫得進） ----
const toTs = ms => ms ? firebase.firestore.Timestamp.fromMillis(ms) : null;
const planOf = d => ({ plan: (d && d.plan) || 'free', startAt: tsMs(d && d.startAt), expiresAt: tsMs(d && d.expiresAt), periods: (d && d.periods) || 0, trialUsed: !!(d && d.trialUsed) });
const planDoc = f => { const o = {}; ['plan', 'periods', 'trialUsed'].forEach(k => { if(k in f) o[k] = f[k]; }); ['startAt', 'expiresAt'].forEach(k => { if(k in f) o[k] = toTs(f[k]); }); return o; };
async function loadSubData(){
  const [mem, pl, rq, cfg, pay, act, seen, lg] = await Promise.all([
    db.collection('site_members').get(), db.collection('site_plans').get(),
    db.collection('site_requests').orderBy('createdAt', 'desc').limit(100).get(),
    db.collection('site_config').doc('pricing').get(), db.collection('site_payments').limit(2000).get(),
    db.collection('site_activity').orderBy('createdAt', 'desc').limit(30).get(),
    db.collection('admin_state').doc('center').get(),
    db.collection('site_logins').get().catch(e => { console.warn(e); return { docs: [] }; })
  ]);
  const plans = {}; pl.docs.forEach(d => { plans[d.id] = planOf(d.data()); });
  const logins = {}; lg.docs.forEach(d => { const x = d.data(); logins[d.id] = { n: x.n || 0, last: tsMs(x.last) }; });
  const revenue = {}; pay.docs.forEach(d => { const x = d.data(); if(isFinite(x.amount)) revenue[x.currency] = (revenue[x.currency] || 0) + x.amount; });
  return {
    members: mem.docs.map(d => { const x = d.data(); return { uid: d.id, email: x.email || '', name: x.name || '', at: tsMs(x.createdAt) || 0 }; }),
    plans, logins, revenue, pricing: cfg.exists ? cfg.data() : {},
    reqs: rq.docs.map(d => Object.assign({}, d.data(), { id: d.id, at: tsMs(d.data().createdAt) })),
    act: act.docs.map(d => { const x = d.data(); return { type: x.type, email: x.email || '', text: x.text || '', at: tsMs(x.createdAt) }; }),
    seen: seen.exists && typeof seen.data().membersSeenAt === 'number' ? seen.data().membersSeenAt : null
  };
}
// 老師使用小工具／遊戲的紀錄（js/usage.js 寫的），最近 5000 筆
async function loadTeacherUse(){
  const MAX = 5000, s = await db.collection('teacher_use').orderBy('at', 'desc').limit(MAX).get();
  return { list: s.docs.map(d => { const x = d.data(); return { uid: x.uid, item: String(x.item || ''), at: tsMs(x.at) || 0 }; }), capped: s.docs.length >= MAX };
}
// 學生透過班級連結玩的局數（成績有傳回的），算在班級的老師名下：{ 老師uid: { 遊戲代號: { n, last } } }
// class_scores 每位學生每個設定一筆，plays＝玩了幾局；比比看沒有 class_scores，改數 class_plays（一局一筆）
async function loadStudentPlays(){
  const MAX = 5000, by = {};
  const [sc, pl] = await Promise.all([db.collection('class_scores').limit(MAX).get(), db.collection('class_plays').where('game', '==', 'bbk').limit(MAX).get()]);
  const add = (o, g, n, at) => { if(!o || !g) return; const t = by[o] = by[o] || {}, x = t[g] = t[g] || { n: 0, last: 0 }; x.n += n; x.last = Math.max(x.last, at || 0); };
  sc.docs.forEach(d => { const x = d.data(); if(x.game !== 'bbk') add(x.owner, x.game, +x.plays || 0, tsMs(x.lastAt)); });
  pl.docs.forEach(d => { const x = d.data(); add(x.owner, 'bbk', 1, tsMs(x.at)); });
  return { by, capped: sc.docs.length >= MAX || pl.docs.length >= MAX };
}
function setMembersSeen(ms){ return db.collection('admin_state').doc('center').set({ membersSeenAt: ms }); }
function saveMemberPlan(u, f){ return db.collection('site_plans').doc(u).set(planDoc(f), { merge: true }); }
// 確認收款：開通方案、記收款、申請改成已處理，三件事一次寫完（全部成功或全部沒動）。已經處理過的申請不會再加一期。
async function approveRequest(rid, amount, nextPlan){
  const rref = db.collection('site_requests').doc(rid);
  return db.runTransaction(async tx => {
    const rs = await tx.get(rref), r = rs.exists ? rs.data() : null;
    if(!r || r.status !== 'pending'){ const e = new Error('handled'); e.code = 'handled'; throw e; }
    const pref = db.collection('site_plans').doc(r.uid);
    const ps = await tx.get(pref);
    const next = nextPlan(planOf(ps.exists ? ps.data() : {}), r);
    tx.set(pref, planDoc(next.fields), { merge: true });
    tx.set(db.collection('site_payments').doc(rid), { uid: r.uid, email: next.email || '', plan: r.plan, method: r.method, currency: r.currency, amount, requestId: rid, createdAt: serverTs() });
    tx.update(rref, { status: 'approved', approvedAt: serverTs() });
    return next;
  });
}
async function rejectRequest(rid){
  const rref = db.collection('site_requests').doc(rid);
  return db.runTransaction(async tx => {
    const rs = await tx.get(rref);
    if(!rs.exists || rs.data().status !== 'pending'){ const e = new Error('handled'); e.code = 'handled'; throw e; }
    tx.update(rref, { status: 'rejected' });
  });
}
function addActivity(type, email, text){ return db.collection('site_activity').add({ type, email: email || '', text: text || '', createdAt: serverTs() }); }
function savePricing(o){ return db.collection('site_config').doc('pricing').set(o); }

async function loadFeedback(){
  const s = await db.collection('center_feedback').orderBy('createdAt', 'desc').limit(500).get();
  return s.docs.map(d => { const x = d.data(); return Object.assign({}, x, { id: d.id, at: tsMs(x.createdAt) }); });
}
const setFeedbackDone = (id, done) => db.collection('center_feedback').doc(id).update({ done });
const deleteFeedback = id => db.collection('center_feedback').doc(id).delete();
const setSwitch = (id, off) => db.collection('portalStatus').doc('center-' + id).set({ off });

// ---- 留言板（公開）：登入的人都讀得到；隱藏的搬到 board_hidden（只有管理員讀得到）----
const rows = s => s.docs.map(d => { const x = d.data(); return Object.assign({}, x, { id: d.id, at: tsMs(x.createdAt) || 0 }); });
async function loadBoard(admin){
  const c = db.collection('board_posts');
  const [pin, last, hid] = await Promise.all([c.where('pinned', '==', true).get(), c.orderBy('createdAt', 'desc').limit(100).get(),
    admin ? db.collection('board_hidden').limit(200).get() : { docs: [] }]);
  const all = {}; rows(pin).concat(rows(last)).forEach(p => { all[p.id] = p; });
  const desc = (a, b) => b.at - a.at;
  return { list: Object.values(all).sort(desc), hidden: rows(hid).sort(desc) };
}
const addPost = o => db.collection('board_posts').add(Object.assign({ uid: auth.currentUser.uid, createdAt: serverTs() }, o));
const replyPost = (id, reply) => db.collection('board_posts').doc(id).update({ reply, replyAt: serverTs() });
const pinPost = (id, pinned) => db.collection('board_posts').doc(id).update({ pinned });
const deletePost = (id, col) => db.collection(col).doc(id).delete();
// 隱藏／取消隱藏：寫到另一邊、刪掉原本的，兩件事一起成功或一起沒動
async function moveRow(id, from, to){
  const ref = db.collection(from).doc(id), s = await ref.get();
  if(!s.exists) return;
  const b = db.batch(); b.set(db.collection(to).doc(id), s.data()); b.delete(ref); await b.commit();
}

// ---- 寄信（只有管理員）：排進 mail_queue，Google 程式寄出 ----
async function loadMails(){
  const s = await db.collection('mail_queue').orderBy('createdAt', 'desc').limit(30).get();
  return rows(s).map(m => Object.assign(m, { to: m.to || [], failed: m.failed || [], sent: m.sent || 0, total: m.total || 0 }));
}
// Google 寄信程式每次執行都會回報今天還能寄幾人
async function loadMailQuota(){
  const s = await db.collection('mail_status').doc('quota').get();
  return s.exists ? { left: s.data().left, at: tsMs(s.data().at) || 0 } : null;
}
const queueMail = m => db.collection('mail_queue').add({ to: m.to, total: m.to.length, sent: 0, failed: [], subject: m.subject, body: m.body, test: !!m.test, status: 'pending', createdAt: serverTs() });
const deleteMail = id => db.collection('mail_queue').doc(id).delete();

window.DATA = { loadBoard, addPost, replyPost, pinPost, deletePost, moveRow, loadMails, loadMailQuota, queueMail, deleteMail, loadTeacherUse, loadStudentPlays, loadSubData, setMembersSeen, saveMemberPlan, approveRequest, rejectRequest, addActivity, savePricing, loadFeedback, setFeedbackDone, deleteFeedback, setSwitch, openUrl, withOwner, isAdminMode, ADM, get MAX_CLASSES(){ return adminMode ? ADM.classes : planOn ? MAX_CLASSES : FREE_CLASSES; }, get DRAGON_THEMES_MAX(){ return adminMode ? ADM.themes : planOn ? DRAGON_THEMES_MAX : DRAGON_FREE_THEMES; }, get DRAGON_WORDS_MAX(){ return adminMode ? ADM.words : DRAGON_WORDS_MAX; }, get DRAGON_SETS_MAX(){ return adminMode ? ADM.sets : planOn ? DRAGON_SETS_MAX : DRAGON_FREE_SETS; }, init, onUser, login, logout, loadAccount, createClass, saveClass, deleteClass, loadScores, loadPlays, deleteDocs, sendFeedback,
  ensureColoresSid, saveColoresCfg, deleteColoresCfg, coloresLinkOff, linkColoresPractice, coloresMax, saveBbkSet, deleteBbkSet, ensureBbkSid, bbkMax, saveRayoBank, deleteRayoBank, ensureRayoSid, linkRayoPractice, linkRayoJoin, linkRayo, saveDragonTheme, deleteDragonTheme, saveDragonSet, deleteDragonSet, ensureDragonSid, linkDragonQuick, linkDragonSet, linkDragon, DRAGON_WORDS_MIN, saveCorreBank, deleteCorreBank, saveBaBank, loadBaImgs, deleteBaBank, loadSentences, loadSentenceTokens, loadBlocks, linkBaBankPractice, linkCorrePractice, linkCorre, linkCorrePublic, linkColores, linkBbk, linkBbkPractice, linkBaBei, explain, isRealUser, PORTAL_URL, GAME_URL, TEACHER_URL, tsMs };
})();
