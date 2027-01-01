/* 模擬 Firebase compat SDK（記憶體內），改自 corre/tests/firebase-mock.js（比比看版）。管理中心測試用。
   測試在載入頁面前設定：
     window.__SEED = { projectId: { collection: { docId: data } } }
     window.__USER = null（未登入）或 { uid, email, isAnonymous }
     window.__GOOGLE = 按「用 Google 登入」後變成的使用者
   另外模擬 class_plays 的寫入規則（班級存在、owner 相符、老師訂閱中、欄位格式），用來測試失敗路徑。 */
(function(){
  const SEED = window.__SEED || {};
  const DB = {};
  window.__reads = {}; window.__writes = [];
  const clone = v => JSON.parse(JSON.stringify(v));
  Object.keys(SEED).forEach(pid => { DB[pid] = clone(SEED[pid]); });
  const col = (pid, c) => (DB[pid] = DB[pid] || {}, DB[pid][c] = DB[pid][c] || {});
  let seq = 0;
  const deny = () => { const e = new Error('Missing or insufficient permissions.'); e.code = 'permission-denied'; throw e; };
  const NOW = () => Date.now();
  function stamp(d){ const o = {}; for(const k in d) o[k] = (d[k] && d[k].__ts) ? NOW() : d[k]; return o; }
  const isAdm = u => !!(u && u.email === 'a2224907@gmail.com' && u.emailVerified === true);
  const needAdmin = u => { if(!isAdm(u)) deny(); };
  function checkWrite(pid, c, id, data, user){
    // 管理員：規則最上面有「管理員可讀寫全部」（isAdmin：a2224907@gmail.com 且信箱已驗證），所有集合都放行
    if(user && user.email === 'a2224907@gmail.com' && user.emailVerified === true) return;
    if(c === 'portalStatus') deny();
    // 留言板：照 game-kit firebase-rules/subscription-48d3c.rules.txt 的重點模擬（本人只能新增 uid、name、message、createdAt 四個欄位）
    if(c === 'board_posts'){
      if(!user || user.isAnonymous || data.uid !== user.uid || col(pid, c)[id]) deny();
      if(Object.keys(data).sort().join() !== 'createdAt,message,name,uid') deny();
      if(!(data.name.length >= 1 && data.name.length <= 20 && data.message.length >= 1 && data.message.length <= 500)) deny();
      return;
    }
    if(c === 'board_hidden' || c === 'mail_queue') deny();
    // 登入次數：本人才能寫、每次只能加 1、間隔要超過 30 分鐘（window.__noLoginRule＝模擬規則還沒貼）
    if(c === 'site_logins'){
      const old = col(pid, c)[id];
      if(window.__noLoginRule || !user || user.isAnonymous || user.uid !== id || Object.keys(data).sort().join() !== 'last,n') deny();
      if(old ? !(data.n === old.n + 1 && data.last > old.last + 30 * 60000) : data.n !== 1) deny();
      return;
    }
    // 比比看範圍：照 game-kit firebase-rules/subscription-48d3c.rules.txt 的規則模擬（額度：免費 1、訂閱 5；到期後只能變少或不變）
    if(c === 'bbk_sets'){
      if(!user || user.uid !== id) deny();
      const p = col(pid, 'site_plans')[id], pro = !!(p && p.expiresAt > NOW()), n = data.items.length;
      const before = col(pid, c)[id] ? col(pid, c)[id].items.length : -1;
      if(!(n <= 1 || (pro && n <= 5) || (before >= 0 && n <= before))) deny();
      return;
    }
    if(c === 'shared_bbk'){
      if(!user || data.owner !== user.uid) deny();
      const old = col(pid, c)[id]; if(old && old.owner !== user.uid) deny();
      const keys = Object.keys(data).sort().join();
      if(keys !== ['d','lv','n','name','owner','t','th','updatedAt'].join()) deny();
      return;
    }
    // 跑吧句庫：照 game-kit firebase-rules/subscription-48d3c.rules.txt 的重點模擬（位置 1–4 或超過 50 句要訂閱中；每庫最多 80 句；本人才能寫）
    if(c === 'teacher_banks'){
      if(!user || user.uid !== id) deny();
      const p = col(pid, 'site_plans')[id], pro = !!(p && p.expiresAt > NOW());
      const keys = Object.keys(data.slots || {}), before = col(pid, c)[id] ? Object.keys(col(pid, c)[id].slots || {}) : [];
      if(!pro && keys.some(k => k !== '0' && before.indexOf(k) < 0)) deny();
      return;
    }
    if(c === 'shared_banks'){
      if(!user || data.owner !== user.uid) deny();
      const old = col(pid, c)[id]; if(old && (old.owner !== user.uid || old.slot !== data.slot)) deny();
      const p = col(pid, 'site_plans')[user.uid], pro = !!(p && p.expiresAt > NOW());
      const ok = Object.keys(data).every(k => ['owner','slot','name','speed','script','boss','phonetic','sentences','pro','updatedAt'].indexOf(k) >= 0)
        && data.sentences.length >= 1 && data.sentences.length <= 80 && data.pro === (data.slot > 0 || data.sentences.length > 50) && (!data.pro || pro)
        && ['facil','normal','dificil'].indexOf(data.speed) >= 0 && ['trad','simp'].indexOf(data.script) >= 0 && typeof data.boss === 'boolean'
        && data.name.length >= 1 && data.name.length <= 40;
      if(!ok) deny();
      return;
    }
    // 墨龍：照 game-kit firebase-rules/subscription-48d3c.rules.txt 的重點模擬（自訂主題、範圍各：免費 1、訂閱 5；超過的舊資料只能變少或不變）
    if(c === 'dragon_sets'){
      if(!user || user.uid !== id) deny();
      const p = col(pid, 'site_plans')[id], lim = p && p.expiresAt > NOW() ? 5 : 1;
      const before = col(pid, c)[id], nSets = data.sets.length, nTh = data.themes.length;
      if(!((nTh <= lim || (before && nTh <= before.themes.length)) && (nSets <= lim || (before && nSets <= before.sets.length)))) deny();
      return;
    }
    // 把／被自訂句庫：照新規則的重點模擬（每個遊戲免費只能用位置 0、訂閱 0–4；每庫 10–50 句、訂閱 10–80 句；句子編號是整數；本人才能寫）
    if(c === 'teacher_babanks'){
      if(!user || user.uid !== id) deny();
      const p = col(pid, 'site_plans')[id], pro = !!(p && p.expiresAt > NOW()), old = col(pid, c)[id] || {};
      for(const g of ['ba', 'bei']){
        const keys = Object.keys(data[g] || {}), before = Object.keys(old[g] || {});
        if(keys.some(k => ['0','1','2','3','4'].indexOf(k) < 0)) deny();
        if(!pro && keys.some(k => k !== '0' && before.indexOf(k) < 0)) deny();
      }
      return;
    }
    if(c === 'shared_babanks'){
      if(!user || data.owner !== user.uid) deny();
      const old = col(pid, c)[id]; if(old && (old.owner !== user.uid || old.slot !== data.slot || old.game !== data.game)) deny();
      const p = col(pid, 'site_plans')[user.uid], pro = !!(p && p.expiresAt > NOW());
      const kk = Object.keys(data).filter(k => k !== 'cfg').sort().join(); if(kk !== ['custom','game','ids','name','owner','slot','updatedAt'].join()) deny();
      if('cfg' in data){ const cf = data.cfg; if(!cf || Object.keys(cf).sort().join() !== 'mix,n' || [10,20,30].indexOf(cf.n) < 0 || ['orig','even','A','L','P'].indexOf(cf.mix) < 0) deny(); if(!pro && !(cf.n === 10 && cf.mix === 'orig')) deny(); }
      if(['ba','bei'].indexOf(data.game) < 0 || !(data.slot >= 0 && data.slot <= 4)) deny();
      const tot = data.ids.length + data.custom.length;
      if(!(tot >= 10 && tot <= (pro ? 80 : 50)) || !data.ids.every(Number.isInteger)) deny();
      if(!data.custom.every(c => Array.isArray(c.tk) && c.tk.length >= 1 && c.tk.length <= 8 && typeof c.es === 'string' && c.es.length >= 1 && c.es.length <= 200 && typeof c.en === 'string' && c.en.length <= 200 && c.tk.every(x => typeof x === 'string' && x.length <= 80))) deny();
      if(!pro && data.slot > 0) deny();
      if(!(data.name.length >= 1 && data.name.length <= 40)) deny();
      return;
    }
    // 把／被自訂句子的圖片：只有訂閱老師本人能寫；每份最多 10 張、都是 JPEG；docId = 句庫碼_1 或 _2
    if(c === 'shared_babimgs'){
      if(!user || data.owner !== user.uid) deny();
      const p = col(pid, 'site_plans')[user.uid]; if(!(p && p.expiresAt > NOW())) deny();
      if(!/^[a-z0-9]{8,32}_[12]$/.test(id)) deny();
      if(Object.keys(data).sort().join() !== ['imgs','owner','updatedAt'].join()) deny();
      const ks = Object.keys(data.imgs || {}); if(ks.length < 1 || ks.length > 10) deny();
      if(!ks.every(k => /^[a-z0-9]{3,12}$/.test(k) && /^data:image\/jpeg;base64,/.test(data.imgs[k]))) deny();
      return;
    }
    if(c === 'shared_dragon'){
      if(!user || data.owner !== user.uid) deny();
      const old = col(pid, c)[id]; if(old && old.owner !== user.uid) deny();
      if(!old && !/^[a-z0-9]{12}$/.test(id)) deny();
      if(Object.keys(data).sort().join() !== ['builtin','custom','name','owner','updatedAt'].join()) deny();
      const sp = col(pid, 'site_plans')[user.uid], sub = !!(sp && sp.expiresAt > NOW()), lim = sub ? 5 : 1;
      const free = ['food','animal','color','transport','home'].concat(old ? old.builtin : []);
      if(data.custom.length > lim && !(old && data.custom.length <= old.custom.length)) deny();
      if(!sub && !data.builtin.every(x => free.indexOf(x) >= 0)) deny();
      if(data.builtin.length > 10 || !(data.name.length >= 1 && data.name.length <= 40)) deny();
      return;
    }
    if(c === 'class_scores' && data.game === 'dragon'){
      const cls = col(pid, 'classes')[data.cid]; if(!cls || cls.owner !== data.owner) deny();
      const p = col(pid, 'site_plans')[data.owner]; if(!p || !(p.expiresAt > NOW())) deny();
      if(id !== data.cid + '_dragon_' + data.k + '_' + data.h || !/^[a-z0-9]{1,32}$/.test(data.k)) deny();
      return;
    }
    if(c === 'class_plays' && (data.game === 'ba' || data.game === 'bei')){   // 把／被的逐題紀錄
      const d = data;
      if(Object.keys(d).sort().join() !== ['at','cid','game','h','k','nick','owner','qs','score'].join()) deny();
      const cls = col(pid, 'classes')[d.cid]; if(!cls || cls.owner !== d.owner) deny();
      const p = col(pid, 'site_plans')[d.owner]; if(!p || !(p.expiresAt > NOW())) deny();
      if(!user || !/^[a-f0-9]{16}$/.test(d.h) || !(d.nick.length >= 1 && d.nick.length <= 16) || !/^[A-Za-z0-9_-]{1,32}$/.test(d.k)) deny();
      if(!Number.isInteger(d.score) || d.score < 0 || !Array.isArray(d.qs) || d.qs.length < 1 || d.qs.length > 30) deny();
      return;
    }
    if(c !== 'class_plays') return;
    const d = data, keys = Object.keys(d).sort().join();
    if(keys !== ['at','cid','game','h','lv','max','nick','owner','qs','rg','score','th'].sort().join()) deny();
    const cls = col(pid, 'classes')[d.cid]; if(!cls || cls.owner !== d.owner) deny();
    const p = col(pid, 'site_plans')[d.owner]; if(!p || !(p.expiresAt > NOW())) deny();
    if(!user) deny();
    if(d.game !== 'bbk' || !/^[a-f0-9]{16}$/.test(d.h) || !(d.nick.length >= 1 && d.nick.length <= 16)) deny();
    if(!(d.lv >= 1 && d.lv <= 3) || !(d.score >= 0 && d.score <= d.max) || !(d.qs.length >= 1 && d.qs.length <= 30)) deny();
  }
  function docSnap(pid, c, id){
    const data = col(pid, c)[id];
    return { id, exists: data !== undefined, data: () => (data === undefined ? undefined : clone(data)) };
  }
  let auth = null;
  const OPS = { '==': (a, b) => a === b, '>=': (a, b) => a >= b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, 'in': (a, b) => b.indexOf(a) >= 0 };
  function Query(pid, c, filters, lim, ord, after, dir){
    return {
      where: (f, op, v) => Query(pid, c, filters.concat([[f, op, v]]), lim, ord, after),
      limit: n => Query(pid, c, filters, n, ord, after, dir),
      orderBy: (f, dir) => Query(pid, c, filters, lim, f, after, dir),
      startAfter: d => Query(pid, c, filters, lim, ord, d),
      get: async () => {
        let ids = Object.keys(col(pid, c)).filter(id => filters.every(([f, op, v]) => OPS[op](col(pid, c)[id][f], v)));
        if(ord){ ids.sort((a, b) => { const x = col(pid, c)[a][ord], y = col(pid, c)[b][ord]; return x < y ? -1 : x > y ? 1 : 0; }); if(after) ids = ids.filter(id => col(pid, c)[id][ord] > after.data()[ord]); }
        if(dir === 'desc') ids.reverse();
        if(c === 'center_feedback' || c === 'board_hidden' || c === 'mail_queue') needAdmin(auth.currentUser);
        if(pid === 'memorma-24dab' && (c === 'visits' || c === 'plays')) needAdmin(auth.currentUser);
        if(c === 'class_plays' && !isAdm(auth.currentUser) && !filters.some(([f, , v]) => f === 'owner' && auth.currentUser && v === auth.currentUser.uid)) deny();
        if(lim != null) ids = ids.slice(0, lim);
        window.__reads[pid] = (window.__reads[pid] || 0) + Math.max(1, ids.length);
        const docs = ids.map(id => docSnap(pid, c, id));
        return { docs, empty: !docs.length, size: docs.length, forEach: fn => docs.forEach(fn) };
      }
    };
  }
  function makeFirestore(pid){
    const ref = (c, id) => ({
      id,
      get: async () => { window.__reads[pid] = (window.__reads[pid] || 0) + 1; return docSnap(pid, c, id); },
      set: async (d, opt) => { const v = Object.assign({}, opt && opt.merge ? col(pid, c)[id] : {}, stamp(d)); (function nest(x, inArr){ if(Array.isArray(x)){ if(inArr) throw new Error('Function DocumentReference.set() called with invalid data. Nested arrays are not supported (found in document ' + c + '/' + id + ')'); x.forEach(y => nest(y, true)); } else if(x && typeof x === 'object' && !(x instanceof Date) && typeof x.toMillis !== 'function') Object.keys(x).forEach(k => nest(x[k], false)); })(v, false); checkWrite(pid, c, id, v, auth.currentUser); col(pid, c)[id] = clone(v); window.__writes.push(c + '/' + id); },
      update: async d => { if(c === 'center_feedback' || c === 'board_posts') needAdmin(auth.currentUser); Object.assign(col(pid, c)[id], clone(stamp(d))); window.__writes.push(c + '/' + id); },
      delete: async () => { if(c === 'center_feedback' || c === 'mail_queue' || c === 'board_hidden') needAdmin(auth.currentUser); if(c === 'board_posts' && !isAdm(auth.currentUser) && !(auth.currentUser && (col(pid, c)[id] || {}).uid === auth.currentUser.uid)) deny(); delete col(pid, c)[id]; window.__writes.push('del ' + c + '/' + id); }
    });
    return {
      collection: c => Object.assign(Query(pid, c, [], null), {
        doc: id => ref(c, id),
        add: async d => { const id = 'auto' + (++seq); await ref(c, id).set(d); return { id }; }
      }),
      // 交易：中途出錯就整批不寫（window.__failTx＝模擬寫入時斷線）
      runTransaction: async fn => { const ops = [];
        const out = await fn({ get: r => r.get(), set: (r, d, o) => ops.push(() => r.set(d, o)), update: (r, d) => ops.push(() => r.update(d)), delete: r => ops.push(() => r.delete()) });
        if(window.__failTx){ const e = new Error('unavailable'); e.code = 'unavailable'; throw e; }
        for(const o of ops) await o(); return out; },
      batch: () => { const ops = []; return {
        set: (r, d) => ops.push(() => r.set(d)), delete: r => ops.push(() => r.delete()),
        commit: async () => { for(const o of ops) await o(); } }; }
    };
  }
  function makeAuth(){
    const cbs = [];
    const a = {
      currentUser: window.__USER || null,
      onAuthStateChanged: fn => { cbs.push(fn); setTimeout(() => fn(a.currentUser), 0); },
      signInAnonymously: async () => { a.currentUser = { uid: 'anon' + Math.random().toString(36).slice(2, 7), isAnonymous: true }; cbs.forEach(f => f(a.currentUser)); },
      signInWithPopup: async () => { a.currentUser = window.__GOOGLE; cbs.forEach(f => f(a.currentUser)); },
      signInWithRedirect: async () => {},
      signOut: async () => { a.currentUser = null; cbs.forEach(f => f(null)); }
    };
    return a;
  }
  const apps = {};
  window.firebase = {
    initializeApp(cfg, name){
      const n = name || '[DEFAULT]'; if(apps[n]) throw new Error('app exists: ' + n);
      const fs = makeFirestore(cfg.projectId); auth = auth || makeAuth();   // 第二個 app（公開題庫）不換掉登入
      apps[n] = { name: n, options: cfg, firestore: () => fs, auth: () => auth };
      window.__apps = Object.keys(apps).map(k => k + ':' + apps[k].options.projectId);
      return apps[n];
    },
    auth: Object.assign(() => apps['[DEFAULT]'].auth(), { GoogleAuthProvider: function(){} }),
    firestore: Object.assign(() => apps['[DEFAULT]'].firestore(), { FieldValue: { serverTimestamp: () => ({ __ts: 1 }) }, Timestamp: { fromMillis: ms => ms } })
  };
  window.__DB = DB;
})();
