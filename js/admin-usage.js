/* 管理後台「使用次數」：五個小工具的開啟／使用次數（js/usage.js 記在 memorma-24dab 的 visits／plays，game＝tool_<代號>）。
   那是另一個資料庫，管理員第一次看要再用 Google 登入一次。
   不計入「我的裝置」：和分享區後台共用同一份清單（同網域 localStorage「ben-my-devices」，在分享區後台「管理 → 我的裝置」登記）。 */
(function(){
  const CFG = { apiKey: 'AIzaSyC_YSDn2OH6_GKKwCq0d8QFNl3fYXzTC60', authDomain: 'memorma-24dab.firebaseapp.com', projectId: 'memorma-24dab', appId: '1:806709458465:web:f0d12acb2f911f2f165560' };
  const U = { view: 'teach', state: '', msg: '', visits: [], plays: [] };
  let ctx, app = null, authReady = null, no = 0;
  const conn = () => {
    if(!app){
      app = firebase.initializeApp(CFG, 'usage');
      authReady = new Promise(res => { const off = app.auth().onAuthStateChanged(() => { setTimeout(() => { if(off) off(); }, 0); res(); }); });
    }
    return app;
  };
  const myDevices = () => { try{ if(localStorage.getItem('ben-my-devices-show') === '1') return {}; return (JSON.parse(localStorage.getItem('ben-my-devices')) || {}).u || {}; }catch(e){ return {}; } };
  const day = back => { const d = new Date(); d.setDate(d.getDate() - back); return d.toLocaleDateString('sv-SE'); };
  const reset = () => { no++; U.state = ''; U.msg = ''; U.visits = []; U.plays = []; };

  async function load(){
    const n = ++no; U.state = 'loading'; U.msg = ''; ctx.render();
    try{
      const a = conn(); await authReady;
      if(!a.auth().currentUser){ if(n === no){ U.state = 'login'; ctx.render(); } return; }
      const ids = ctx.tools().map(t => 'tool_' + t.id), db = a.firestore();
      const get = async c => (await db.collection(c).where('game', 'in', ids).get()).docs.map(d => d.data());
      const [v, p] = await Promise.all([get('visits'), get('plays')]);
      if(n !== no) return;
      U.visits = v; U.plays = p; U.state = 'ok';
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
    const rows = ctx.tools().map(t => '<tr data-tool="' + t.id + '"><th>' + esc(t.name) + '</th>' + cell(visits, 'tool_' + t.id, 'op') + cell(plays, 'tool_' + t.id, 'us') + '</tr>').join('');
    return '<div class="adm-use"><table><thead><tr><th rowspan="2">小工具</th><th colspan="3" class="op first head">開啟</th><th colspan="3" class="us first head">使用</th></tr>' +
      '<tr>' + sub('op') + sub('us') + '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="hint">開啟：每台裝置每天算一次。使用：漢字加拼音＝複製、下載或分享；語法練習單＝輸出 PDF 或 Word；課堂速查＝查一次；造句小劇場＝抽一次句子；泡泡字詞＝開始一輪。</p>' +
      '<p class="hint">不含「我的裝置」（目前登記 ' + Object.keys(mine).length + ' 台，在分享區後台的「管理 → 我的裝置」登記；每個瀏覽器要各自登記）。</p>';
  }
  window.ADMUSE = { setup(c){ ctx = c; }, reset, login, html, load(){ return U.view === 'teach' ? ADMTEACH.reload() : load(); }, setView(k){ U.view = k; ctx.render(); } };
})();
