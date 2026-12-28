/* 管理後台「使用次數」的「所有人」：小工具和遊戲的開啟／使用次數（js/usage.js 記在 memorma-24dab 的 visits／plays，小工具的 game＝tool_<代號>；遊戲是遊戲自己記的）。
   那是另一個資料庫，管理員第一次看要再用 Google 登入一次。
   不計入「我的裝置」：和分享區後台共用同一份清單（同網域 localStorage「ben-my-devices」，在分享區後台「管理 → 我的裝置」登記）。
   2026-12-26 起清單另外備份在雲端 memorma-24dab 的 admin_prefs/devices（管理員才讀得到）：這裡登入後會先拿雲端那份，手機和電腦就看同一份。
   這裡只讀不寫；本機有還沒上傳的改動（ben-my-devices-dirty）時不蓋掉，等分享區後台上傳。 */
(function(){
  const CFG = { apiKey: 'AIzaSyC_YSDn2OH6_GKKwCq0d8QFNl3fYXzTC60', authDomain: 'memorma-24dab.firebaseapp.com', projectId: 'memorma-24dab', appId: '1:806709458465:web:f0d12acb2f911f2f165560' };
  const U = { view: 'teach', state: '', msg: '', busy: false, read: 0, at: 0, visits: [], plays: [], recent: [] };
  let ctx, app = null, authReady = null, no = 0;
  const conn = () => {
    if(!app){
      app = firebase.initializeApp(CFG, 'usage');
      authReady = new Promise(res => { const off = app.auth().onAuthStateChanged(() => { setTimeout(() => { if(off) off(); }, 0); res(); }); });
    }
    return app;
  };
  const myDevices = () => { try{ if(localStorage.getItem('ben-my-devices-show') === '1') return {}; return (JSON.parse(localStorage.getItem('ben-my-devices')) || {}).u || {}; }catch(e){ return {}; } };
  async function pullDevices(db){   // 雲端清單 → 本機（只讀）；失敗就用本機的，不影響統計
    try{
      if(localStorage.getItem('ben-my-devices-dirty') === '1') return;
      const snap = await db.collection('admin_prefs').doc('devices').get();
      if(!snap.exists) return;
      const d = snap.data();
      localStorage.setItem('ben-my-devices', JSON.stringify({ u: d.u || {}, c: d.c || {} }));
    }catch(e){ console.warn('我的裝置：讀雲端失敗', e); }
  }
  const day = back => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv-SE'); };
  const reset = () => { no++; U.state = ''; U.msg = ''; U.busy = false; U.read = 0; U.at = 0; U.visits = []; U.plays = []; U.recent = []; };

  // 上次算出來的結果記在這個瀏覽器：下次打開先顯示，背景再更新。只留畫表格要用的欄位。
  const CACHE = 'profesor.usageAll';
  const readCache = () => { try{
    const c = JSON.parse(localStorage.getItem(CACHE)), rec = a => a.map(x => ({ game: x[0], uid: x[1], day: x[2] }));
    return c ? { at: c.at, visits: rec(c.v), plays: rec(c.p), recent: c.r.map(x => ({ game: x[0], uid: x[1], startedAt: x[2] })) } : null;
  }catch(e){ return null; } };
  const writeCache = () => { try{
    const rec = a => a.map(x => [x.game, x.uid, x.day]);
    localStorage.setItem(CACHE, JSON.stringify({ at: U.at, v: rec(U.visits), p: rec(U.plays), r: U.recent.map(x => [x.game, x.uid, x.startedAt]) }));
  }catch(e){ dropCache(); } };   // 存不下就不存，不留舊的
  const dropCache = () => { try{ localStorage.removeItem(CACHE); }catch(e){} };
  const when = t => new Date(t).toLocaleString('zh-TW', { timeZone: 'Asia/Taipei', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const progress = () => (U.state === 'ok' ? '先顯示 ' + when(U.at) + ' 的結果，更新中…' : '讀取中…') + (U.read ? '已讀 ' + U.read + ' 筆' : '');
  const ms = t => t && t.toMillis ? t.toMillis() : +t || 0;

  // 次數：用分享區 rank.js 的快取（第一次全部讀，之後只讀新的，兩個後台共用同一份）；最近使用另外讀最新 200 筆
  const PLAY = { colores: 'pop', bbk: 'compara' };   // 中心的遊戲代號和遊玩紀錄的代號不同的
  const rows = () => ctx.tools().map(t => ({ id: t.id, name: t.name, key: 'tool_' + t.id, item: 'tool_' + t.id }))
    .concat(ctx.games().map(g => ({ id: g.id, name: g.name, key: PLAY[g.id] || g.id, item: 'game_' + g.id, game: true })));
  const F = { where: (...a) => q => q.where(...a), orderBy: (...a) => q => q.orderBy(...a), startAfter: d => q => q.startAfter(d), limit: n => q => q.limit(n),
    collection: (db, c) => db.collection(c), query: (c, ...p) => p.reduce((q, f) => f(q), c), getDocs: q => q.get() };
  async function load(){
    const n = ++no; U.busy = true; U.msg = ''; U.read = 0;
    if(U.state !== 'ok'){
      const c = readCache();
      if(c) Object.assign(U, c, { state: 'ok' }); else U.state = 'loading';
    }
    ctx.render();
    try{
      const a = conn(); await authReady;
      if(!a.auth().currentUser){ if(n === no){ U.busy = false; U.state = 'login'; ctx.render(); } return; }
      const db = a.firestore(); await pullDevices(db);
      const R = await import('/cadadiaunosminutos-share-zone/rank.js?v=3');
      const keys = new Set(rows().map(r => r.key)), pick = l => l.filter(x => keys.has(x.game));
      const got = {}, count = k => num => {
        if(n !== no) return;
        got[k] = num; U.read = (got.plays || 0) + (got.visits || 0);
        const el = document.getElementById('admuProg'); if(el) el.textContent = progress();
      };
      // 三批同時讀
      const [p, v, r] = await Promise.all([
        R.sync({ F, db }, { whole: true, progress: count('plays') }),
        R.sync({ F, db }, { coll: 'visits', whole: true, progress: count('visits') }),
        db.collection('plays').orderBy('startedAt', 'desc').limit(200).get()]);
      if(n !== no) return;
      U.visits = pick(v.records); U.plays = pick(p.records);
      U.recent = pick(r.docs.map(d => d.data())).map(x => ({ game: x.game, uid: String(x.uid || ''), startedAt: ms(x.startedAt) }));
      U.at = Date.now(); U.state = 'ok'; U.busy = false; writeCache();
    }catch(e){
      console.error(e); if(n !== no) return;
      U.busy = false;
      const denied = e.code === 'permission-denied', why = denied ? '這個帳號沒有權限，請改用管理員帳號登入。' : String(e.code || e.message || e);
      if(denied) dropCache();
      if(U.state === 'ok' && !denied) U.msg = '更新失敗，下面是 ' + when(U.at) + ' 的結果（' + why + '）';
      else { U.state = 'error'; U.msg = why; }
    }
    ctx.render();
  }
  // 要直接接在按鈕點擊後面開登入視窗，中間不能先等別的，否則瀏覽器會擋
  function login(){
    U.msg = '';
    return conn().auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(load, e => {
      console.error(e); U.state = 'login'; U.msg = e.code === 'auth/popup-closed-by-user' ? '' : '登入沒有成功（' + (e.code || e.message) + '）'; ctx.render();
    });
  }

  // 兩種看法：登入的老師（admin-teach.js）／所有人（下面這張，用裝置算）
  function html(){
    const b = (k, l) => '<button class="pill sm ' + (U.view === k ? 'on' : '') + '" data-act="admuview" data-k="' + k + '">' + l + '</button>';
    const teach = U.view === 'teach', busy = teach ? ADMTEACH.busy() : U.busy;
    return '<div class="adm-bar">' + b('teach', '登入的老師') + b('all', '所有人') + '<span class="adm-sp"></span>' + (teach || U.state === 'ok' || U.state === 'loading' ? '<button class="pill sm" data-act="admureload"' + (busy ? ' disabled' : '') + '>' + (busy ? '讀取中…' : '重新整理') + '</button>' : '') + '</div>' +
      (teach ? ADMTEACH.overviewHtml() : allHtml());
  }
  function allHtml(){
    const esc = ctx.esc;
    if(U.state === ''){ setTimeout(load, 0); return '<p class="hint">讀取中…</p>'; }
    if(U.state === 'loading') return '<p class="hint" id="admuProg">' + progress() + '</p>';
    const err = U.msg ? '<div class="err">' + esc(U.msg) + '</div>' : '';
    if(U.state === 'login' || U.state === 'error') return '<p class="hint">使用次數存在遊戲紀錄的資料庫，請用管理員帳號再登入一次（之後會記住）。</p>' + err +
      '<div class="row"><button class="pill fill sm" data-act="admulogin">用 Google 登入</button></div>';
    const mine = myDevices(), other = x => !Object.prototype.hasOwnProperty.call(mine, x.uid);
    const visits = U.visits.filter(other), plays = U.plays.filter(other);
    const froms = [day(0), day(6), ''];
    const cell = (list, id, g) => froms.map((f, i) => '<td class="' + g + (i ? '' : ' first') + '">' + list.filter(x => x.game === id && x.day >= f).length + '</td>').join('');
    const sub = g => ['今天', '7 天', '全部'].map((l, i) => '<th class="' + g + (i ? '' : ' first') + '">' + l + '</th>').join('');
    const all = rows(), tr = r => '<tr data-tool="' + r.id + '"><th>' + esc(r.name) + '</th>' + cell(visits, r.key, 'op') + cell(plays, r.key, 'us') + '</tr>';
    const part = (t, l) => '<tr class="tu-g"><th colspan="7">' + t + '</th></tr>' + l.map(tr).join('');
    const note = U.busy ? '<p class="hint" id="admuProg">' + progress() + '</p>' : err;
    return note + ADMTEACH.cols('<div class="adm-use"><table><thead><tr><th rowspan="2">項目</th><th colspan="3" class="op first head">開啟</th><th colspan="3" class="us first head">使用</th></tr>' +
      '<tr>' + sub('op') + sub('us') + '</tr></thead><tbody>' + part('小工具', all.filter(r => !r.game)) + part('遊戲（使用＝開始一局）', all.filter(r => r.game)) + '</tbody></table></div>',
      U.recent.filter(x => other(x) && all.some(r => r.key === x.game)).map(x => ({ uid: String(x.uid || ''), item: all.find(r => r.key === x.game).item, at: ms(x.startedAt) })).filter(x => x.at), id => '裝置 …' + id.slice(-4));
  }
  window.ADMUSE = { setup(c){ ctx = c; }, reset, login, html, load(){ return U.view === 'teach' ? ADMTEACH.reload() : load(); }, setView(k){ U.view = k; ctx.render(); } };
})();
