/* 管理後台「使用次數」的「所有人」：小工具和遊戲的開啟／使用次數（js/usage.js 記在 memorma-24dab 的 visits／plays，小工具的 game＝tool_<代號>；遊戲是遊戲自己記的）。
   那是另一個資料庫，管理員第一次看要再用 Google 登入一次。
   不計入「我的裝置」：和分享區後台共用同一份清單（同網域 localStorage「ben-my-devices」，在分享區後台「管理 → 我的裝置」登記）。
   2026-12-26 起清單另外備份在雲端 memorma-24dab 的 admin_prefs/devices（管理員才讀得到）：這裡登入後會先拿雲端那份，手機和電腦就看同一份。
   這裡只讀不寫；本機有還沒上傳的改動（ben-my-devices-dirty）時不蓋掉，等分享區後台上傳。 */
(function(){
  const CFG = { apiKey: 'AIzaSyC_YSDn2OH6_GKKwCq0d8QFNl3fYXzTC60', authDomain: 'memorma-24dab.firebaseapp.com', projectId: 'memorma-24dab', appId: '1:806709458465:web:f0d12acb2f911f2f165560' };
  const U = { view: 'teach', state: '', msg: '', visits: [], plays: [], recent: [] };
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
  const reset = () => { no++; U.state = ''; U.msg = ''; U.visits = []; U.plays = []; U.recent = []; };

  // 次數：用分享區 rank.js 的快取（第一次全部讀，之後只讀新的，兩個後台共用同一份）；最近使用另外讀最新 200 筆
  const PLAY = { colores: 'pop', bbk: 'compara' };   // 中心的遊戲代號和遊玩紀錄的代號不同的
  const rows = () => ctx.tools().map(t => ({ id: t.id, name: t.name, key: 'tool_' + t.id, item: 'tool_' + t.id }))
    .concat(ctx.games().map(g => ({ id: g.id, name: g.name, key: PLAY[g.id] || g.id, item: 'game_' + g.id, game: true })));
  const F = { where: (...a) => q => q.where(...a), orderBy: (...a) => q => q.orderBy(...a), startAfter: d => q => q.startAfter(d), limit: n => q => q.limit(n),
    collection: (db, c) => db.collection(c), query: (c, ...p) => p.reduce((q, f) => f(q), c), getDocs: q => q.get() };
  async function load(){
    const n = ++no; U.state = 'loading'; U.msg = ''; ctx.render();
    try{
      const a = conn(); await authReady;
      if(!a.auth().currentUser){ if(n === no){ U.state = 'login'; ctx.render(); } return; }
      const db = a.firestore(); await pullDevices(db);
      const R = await import('/cadadiaunosminutos-share-zone/rank.js?v=3');
      const keys = new Set(rows().map(r => r.key)), pick = l => l.filter(x => keys.has(x.game));
      const p = await R.sync({ F, db }, { whole: true }), v = await R.sync({ F, db }, { coll: 'visits', whole: true });
      const r = await db.collection('plays').orderBy('startedAt', 'desc').limit(200).get();
      if(n !== no) return;
      U.visits = pick(v.records); U.plays = pick(p.records); U.recent = pick(r.docs.map(d => d.data())); U.state = 'ok';
    }catch(e){
      console.error(e); if(n !== no) return;
      U.state = 'error'; U.msg = e.code === 'permission-denied' ? '這個帳號沒有權限，請改用管理員帳號登入。' : String(e.code || e.message || e);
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
    const teach = U.view === 'teach';
    return '<div class="adm-bar">' + b('teach', '登入的老師') + b('all', '所有人') + '<span class="adm-sp"></span>' + (teach || U.state === 'ok' ? '<button class="pill sm" data-act="admureload">重新整理</button>' : '') + '</div>' +
      (teach ? ADMTEACH.overviewHtml() : allHtml());
  }
  function allHtml(){
    const esc = ctx.esc;
    if(U.state === ''){ setTimeout(load, 0); return '<p class="hint">讀取中…</p>'; }
    if(U.state === 'loading') return '<p class="hint">讀取中…</p>';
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
    const ms = t => t && t.toMillis ? t.toMillis() : +t || 0;
    return ADMTEACH.cols('<div class="adm-use"><table><thead><tr><th rowspan="2">項目</th><th colspan="3" class="op first head">開啟</th><th colspan="3" class="us first head">使用</th></tr>' +
      '<tr>' + sub('op') + sub('us') + '</tr></thead><tbody>' + part('小工具', all.filter(r => !r.game)) + part('遊戲（使用＝開始一局）', all.filter(r => r.game)) + '</tbody></table></div>',
      U.recent.filter(other).map(x => ({ uid: String(x.uid || ''), item: all.find(r => r.key === x.game).item, at: ms(x.startedAt) })).filter(x => x.at), id => '裝置 …' + id.slice(-4));
  }
  window.ADMUSE = { setup(c){ ctx = c; }, reset, login, html, load(){ return U.view === 'teach' ? ADMTEACH.reload() : load(); }, setView(k){ U.view = k; ctx.render(); } };
})();
