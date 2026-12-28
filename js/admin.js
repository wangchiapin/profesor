/* 管理後台（只有管理員看得到；只做繁體）：訂閱管理（admin-sub.js）、老師回饋、遊戲與小工具開關。
   真正擋別人的是 Firestore 規則（isAdmin 才能讀回饋、寫開關），這裡只是不顯示入口。
   開關清單直接用中心的 GAME_IDS、TOOLS，新增遊戲／小工具時不用另外補。 */
(function(){
  const TYPE = { idea: '建議', bug: '問題', other: '其他' };
  const LANG = { tc: '繁中', sc: '簡中', es: '西文', en: '英文' };
  const FILTERS = [['open', '未處理'], ['all', '全部'], ['idea', '建議'], ['bug', '問題'], ['other', '其他']];
  const GEO_GAMES = ['dragon'];   // 已經接上「限台灣」的遊戲（遊戲端要有 game-kit parts/twonly.js）
  const PAGE = { home: '首頁', classes: '班級', 'class': '班級頁', game: '遊戲頁', settings: '遊戲設定', bank: '句庫編輯', print: '學習單', admin: '管理後台' };
  const A = { list: [], state: '', filter: 'open', busy: {}, msg: '' };
  let ctx;   // app.js 給的：S, esc, render, toast, games(), tools()

  const pageName = h => { const k = String(h || '').replace(/^#\/?/, '').split('/')[0]; return PAGE[k] || h || ''; };
  const openCount = () => A.list.filter(x => !x.done).length;
  const num = n => n ? ' <span class="adm-n">' + n + '</span>' : '';
  const badge = () => num(openCount() + ADMSUB.pendingCount() + ADMSUB.newCount());
  const when = ms => ms ? new Date(ms).toLocaleString('zh-TW', { hour12: false }) : '';
  function reset(){ A.list = []; A.state = ''; A.filter = 'open'; A.busy = {}; A.msg = ''; ADMSUB.reset(); ADMUSE.reset(); ADMTEACH.reset(); }

  let lastLoad = 0;
  async function load(){ lastLoad = Date.now(); await Promise.all([loadFb(), ADMSUB.load()]); }
  // 切回這個分頁時重新抓一次（超過 1 分鐘），紅色數字才會跟上
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible' && ctx && ctx.S.a && ctx.S.a.admin && Date.now() - lastLoad > 60000) load(); });
  async function loadFb(){
    if(A.state !== 'ok'){ A.state = 'loading'; A.msg = ''; ctx.render(); }
    try{ A.list = await DATA.loadFeedback(); A.state = 'ok'; }
    catch(e){ console.error(e); A.list = []; A.state = 'error'; A.msg = DATA.explain ? DATA.explain(e) : String(e.message || e); }
    ctx.render();
  }

  function feedbackHtml(){
    const esc = ctx.esc;
    if(A.state === 'loading' || A.state === '') return '<p class="hint">讀取中…</p>';
    const bar = '<div class="adm-bar">' + FILTERS.map(([k, l]) => '<button class="pill sm ' + (A.filter === k ? 'on' : '') + '" data-act="admfilter" data-k="' + k + '">' + l + (k === 'open' ? ' ' + openCount() : '') + '</button>').join('') +
      '<span class="adm-sp"></span><button class="pill sm" data-act="admreload">重新整理</button><button class="pill sm" data-act="admcsv">匯出 CSV</button></div>';
    if(A.state === 'error') return bar + '<div class="err">讀不到老師回饋：' + esc(A.msg) + '</div>';
    const list = A.list.filter(x => A.filter === 'all' || (A.filter === 'open' ? !x.done : x.type === A.filter));
    return bar + (list.length ? list.map(x => '<div class="adm-item' + (x.done ? ' done' : '') + '" data-id="' + esc(x.id) + '"><small><span class="badge">' + esc(TYPE[x.type] || x.type) + '</span> <b>' + esc(x.email || '（沒有 email）') + '</b></small>' +
      '<small class="mut">' + esc(when(x.at)) + (x.lang ? ' · ' + esc(LANG[x.lang] || x.lang) : '') + (x.page ? ' · 在「' + esc(pageName(x.page)) + '」頁' : '') + '</small>' +
      '<p>' + esc(x.message) + '</p><div class="row"><button class="pill sm' + (x.done ? '' : ' fill') + '" data-act="admdone" data-id="' + esc(x.id) + '">' + (x.done ? '改回未處理' : '標記已處理') + '</button>' +
      '<button class="pill sm" data-act="admdel" data-id="' + esc(x.id) + '">刪除</button></div></div>').join('') : '<p class="hint">沒有符合的回饋。</p>');
  }

  function switchHtml(){
    const esc = ctx.esc, m = ctx.S.a.maint;
    const item = (id, name, offLabel) => {
      const off = !!m[id];
      return '<label class="adm-sw' + (off ? ' off' : '') + '"><span>' + esc(name) + (off ? '<em>' + offLabel + '</em>' : '') + '</span>' +
        '<input type="checkbox" role="switch" data-admsw="' + id + '"' + (off ? '' : ' checked') + (A.busy[id] ? ' disabled' : '') + '></label>';
    };
    return '<p class="hint">關掉後，其他老師看不到內容；你自己照常可以用。</p>' +
      (A.msg && A.state !== 'error' ? '<div class="err">' + esc(A.msg) + '</div>' : '') +
      '<p class="sec">遊戲</p><div class="adm-grid">' + ctx.games().map(g => item(g.id, g.name, '維修中')).join('') + '</div>' +
      '<p class="sec">小工具</p><div class="adm-grid">' + ctx.tools().map(t => item('tool-' + t.id, t.name, '未開放')).join('') + '</div>' +
      '<p class="sec">限台灣</p><p class="hint">打開後，台灣以外的人不能玩，會看到鎖頭和「私訊我」。付費期間的老師建立的連結不受限，學生在國外也能玩。</p><div class="adm-grid">' +
      ctx.games().filter(g => GEO_GAMES.indexOf(g.id) >= 0).map(g => {
        const on = !!ctx.S.a.geo[g.id];
        return '<label class="adm-sw"><span>' + esc(g.name) + (on ? '<em>只限台灣</em>' : '') + '</span><input type="checkbox" role="switch" data-admgeo="' + g.id + '"' + (on ? ' checked' : '') + (A.busy['geo-' + g.id] ? ' disabled' : '') + '></label>';
      }).join('') + '</div>';
  }

  function html(tab){
    const body = tab === 'switch' ? switchHtml() : tab === 'feedback' ? feedbackHtml() : tab === 'usage' ? ADMUSE.html() : ADMSUB.html(tab);   // 先算內容：看會員頁會把新會員記成看過
    const t = (k, label, extra) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="admtab" data-k="' + k + '">' + label + (extra || '') + '</button>';
    return '<div class="card" id="adminCard"><h3>管理後台</h3><div class="adm-tabs">' + t('reqs', '訂閱申請', num(ADMSUB.pendingCount())) + t('members', '會員', num(ADMSUB.newCount())) + t('price', '價格') + t('feedback', '回饋', num(openCount())) + t('switch', '遊戲開關') + t('usage', '使用次數') + '</div>' +
      body + '</div>';
  }

  async function toggleDone(id){
    const x = A.list.find(y => y.id === id); if(!x) return;
    try{ await DATA.setFeedbackDone(id, !x.done); x.done = !x.done; ctx.render(); }
    catch(e){ console.error(e); ctx.toast('儲存失敗'); }
  }
  async function remove(id){
    if(!confirm('確定要刪除這則回饋？')) return;
    try{ await DATA.deleteFeedback(id); A.list = A.list.filter(y => y.id !== id); ctx.render(); }
    catch(e){ console.error(e); ctx.toast('刪除失敗'); }
  }
  async function setSwitch(id, on){
    const S = ctx.S; A.busy[id] = true; A.msg = ''; ctx.render();
    try{
      await DATA.setSwitch(id, !on);
      if(on) delete S.a.maint[id]; else S.a.maint[id] = true;
      ctx.toast(on ? '已開啟' : '已關閉');
    }catch(e){ console.error(e); A.msg = '儲存失敗，請確認登入的是管理員帳號。'; }
    delete A.busy[id]; ctx.render();
  }
  async function setGeo(id, on){
    const S = ctx.S, k = 'geo-' + id; A.busy[k] = true; A.msg = ''; ctx.render();
    try{
      await DATA.setGeo(id, on);
      if(on) S.a.geo[id] = true; else delete S.a.geo[id];
      ctx.toast(on ? '已限台灣' : '已取消限制');
    }catch(e){ console.error(e); A.msg = '儲存失敗，請確認登入的是管理員帳號。'; }
    delete A.busy[k]; ctx.render();
  }
  // CSV 開頭是 = + - @ 的內容前面加 '，避免試算表當成公式
  function csv(){
    const q = v => { let s = String(v == null ? '' : v); if(/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const rows = [['時間', '類型', 'email', '語言', '頁面', '內容', '已處理']].concat(A.list.map(x => [when(x.at), TYPE[x.type] || x.type, x.email, LANG[x.lang] || x.lang, pageName(x.page), x.message, x.done ? '是' : '']));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = '老師中心回饋-' + new Date().toLocaleDateString('sv-SE') + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.ADMINUI = { setup(c){ ctx = c; ADMSUB.setup(c); ADMUSE.setup(c); ADMTEACH.setup(c); }, reset, load, html, badge, toggleDone, remove, setSwitch, setGeo, csv, setFilter(k){ A.filter = k; ctx.render(); } };
})();
