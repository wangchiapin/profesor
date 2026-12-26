/* 小工具使用次數（五個小工具網頁共用這一份，用 <script src="/profesor/js/usage.js" defer> 載入）。
   寫進 memorma-24dab 的 visits／plays（跟遊戲同一套、同一個裝置代碼 app「hgplays」，所以「我的裝置」直接適用），game＝tool_<代號>：
   開啟＝visits，每台裝置每天每個工具一筆；使用＝plays，做一次主要動作一筆。
   只在正式網站記錄；學生用房間連結（?room=）進來的不算。任何錯誤都不影響工具本身。 */
(function(){
  const me = document.currentScript;
  const tool = me && me.dataset.tool, play = me && me.dataset.game;   // 小工具用 data-tool；遊戲用 data-game（只記是哪位老師，裝置紀錄遊戲自己會記）
  if(!tool && !play) return;
  const live = location.hostname === 'wangchiapin.github.io' && !/[?&](room|local)=/.test(location.search);
  const game = play ? 'game_' + play : 'tool_' + tool;
  const CFG = { apiKey: 'AIzaSyC_YSDn2OH6_GKKwCq0d8QFNl3fYXzTC60', authDomain: 'memorma-24dab.firebaseapp.com', projectId: 'memorma-24dab', appId: '1:806709458465:web:f0d12acb2f911f2f165560' };
  const day = () => new Date().toLocaleDateString('sv-SE');
  let lib = null, last = 0;
  function ready(){
    if(!lib) lib = (async () => {
      const C = 'https://www.gstatic.com/firebasejs/10.12.2/';
      const [A, Au, F] = await Promise.all([import(C + 'firebase-app.js'), import(C + 'firebase-auth.js'), import(C + 'firebase-firestore.js')]);
      const app = A.getApps().find(a => a.name === 'hgplays') || A.initializeApp(CFG, 'hgplays');
      const auth = Au.getAuth(app);
      await auth.authStateReady();
      if(!auth.currentUser) await Au.signInAnonymously(auth);
      return { F, db: F.getFirestore(app), uid: auth.currentUser.uid };
    })().catch(e => { lib = null; throw e; });
    return lib;
  }
  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch(e){ return ''; } };
  async function open(){
    const key = 'usage.open.' + tool, d = day();
    try{ if(localStorage.getItem(key) === d) return; }catch(e){}
    const { F, db, uid } = await ready();
    const v = { game, day: d, uid, at: F.serverTimestamp() };
    if(tz()) v.tz = tz().slice(0, 64);
    await F.setDoc(F.doc(db, 'visits', d + '_' + game + '_' + uid), v);
    try{ localStorage.setItem(key, d); }catch(e){}
  }
  async function add(){
    const { F, db, uid } = await ready();
    const p = { game, level: '', uid, name: '', day: day(), startedAt: F.serverTimestamp(), done: false };
    if(tz()) p.tz = tz().slice(0, 64);
    await F.addDoc(F.collection(db, 'plays'), p);
  }
  // 哪位老師用的：在老師管理中心登入過的瀏覽器才記（localStorage「profesor.teacher」由中心寫入；管理員、學生都沒有）。
  // 寫進 subscription-48d3c 的 teacher_use：{ uid, item, at }。登入狀態和中心共用，所以要用預設的 app 名稱；
  // 版本刻意和小工具（12.17.1）、遊戲（10.12.2）不同，才不會和網頁自己開的 Firebase 撞名。
  const SUB = { apiKey: 'AIzaSyCHZz8Hh7m45bJfZC9aK_f_NvUD-aUeuzU', authDomain: 'subscription-48d3c.firebaseapp.com', projectId: 'subscription-48d3c' };
  const teacher = () => { try{ return localStorage.getItem('profesor.teacher') || ''; }catch(e){ return ''; } };
  let tlib = null;
  function tready(){
    if(!tlib) tlib = (async () => {
      const C = 'https://www.gstatic.com/firebasejs/11.10.0/';
      const [A, Au, F] = await Promise.all([import(C + 'firebase-app.js'), import(C + 'firebase-auth.js'), import(C + 'firebase-firestore.js')]);
      const app = A.getApps().find(a => a.name === '[DEFAULT]') || A.initializeApp(SUB), auth = Au.getAuth(app);
      await auth.authStateReady();
      return { F, auth, db: F.getFirestore(app) };
    })().catch(e => { tlib = null; throw e; });
    return tlib;
  }
  async function addTeacher(){
    const id = teacher(); if(!id) return;
    const { F, auth, db } = await tready(), u = auth.currentUser;
    if(!u || u.isAnonymous || u.uid !== id) return;   // 已經登出，或換了帳號
    await F.addDoc(F.collection(db, 'teacher_use'), { uid: u.uid, item: game, at: F.serverTimestamp() });
  }
  if(play){
    // 遊戲：HGPlays.start＝真的開始一局。老師從中心按「試玩」時遊戲不記 HGPlays，改叫 TEACHPLAY
    const one = window.TEACHPLAY = () => { if(!live || Date.now() - last < 2000) return; last = Date.now(); addTeacher().catch(() => {}); };
    const H = window.HGPlays;
    if(H && H.start){ const s = H.start; H.start = function(){ try{ one(); }catch(e){} return s.apply(this, arguments); }; }
    return;
  }
  window.TOOLUSE = {
    use(){
      if(!live || Date.now() - last < 2000) return;   // 連點兩下只算一次
      last = Date.now();
      add().catch(() => {});
      addTeacher().catch(() => {});
    }
  };
  if(live) setTimeout(() => open().catch(() => {}), 2500);
})();
