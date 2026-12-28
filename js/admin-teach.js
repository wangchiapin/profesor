/* 管理後台：每位老師用了哪些小工具／遊戲、什麼時候、幾次。
   資料：subscription-48d3c 的 teacher_use，一次使用一筆 { uid, item, at }，由 js/usage.js 寫入（在中心登入過的老師才有；管理員不記）。
   item＝tool_<工具代號>，或 game_<遊戲代號>（老師自己開始一局，含試玩）。
   會員頁＝每位老師的明細；使用次數頁＝所有老師的總覽。時間一律用台灣時間。 */
(function(){
  const GAP = 30 * 60000, DAY = 864e5, TZ = 8 * 3600e3;
  const U = { busy: false, state: '', msg: '', list: [], capped: false, stu: {}, stuCap: false, stuErr: '', open: {} };
  let ctx, no = 0;

  const dayNo = ms => Math.floor((ms + TZ) / DAY);
  const p2 = n => String(n).padStart(2, '0');
  const md = ms => { const d = new Date(ms + TZ); return p2(d.getUTCMonth() + 1) + '/' + p2(d.getUTCDate()); };
  const hm = ms => { const d = new Date(ms + TZ); return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
  const at = ms => md(ms) + ' ' + hm(ms);
  const range = s => at(s.from) + (hm(s.from) === hm(s.to) && dayNo(s.from) === dayNo(s.to) ? '' : '–' + (dayNo(s.from) === dayNo(s.to) ? '' : md(s.to) + ' ') + hm(s.to));

  const items = () => ctx.tools().map(t => ({ id: 'tool_' + t.id, name: t.name, game: false })).concat(ctx.games().map(g => ({ id: 'game_' + g.id, name: g.name, game: true })));
  const nameOf = id => (items().find(x => x.id === id) || { name: id }).name;
  const isGame = id => id.indexOf('game_') === 0;
  const unit = id => isGame(id) ? ' 局' : ' 次';

  function count(list){
    const today = dayNo(Date.now());
    return { today: list.filter(x => dayNo(x.at) === today).length, week: list.filter(x => dayNo(x.at) > today - 7).length, all: list.length,
      last: list.reduce((a, x) => Math.max(a, x.at), 0), users: new Set(list.map(x => x.uid)).size };
  }
  // 同一位老師、同一個項目，間隔不到 30 分鐘併成一筆；最近的排前面
  function sessions(list){
    const open = {}, out = [];
    list.slice().sort((a, b) => a.at - b.at).forEach(x => {
      const k = x.uid + ' ' + x.item, s = open[k];
      if(s && x.at - s.to < GAP){ s.to = x.at; s.n++; }
      else out.push(open[k] = { uid: x.uid, item: x.item, from: x.at, to: x.at, n: 1 });
    });
    return out.sort((a, b) => b.to - a.to);
  }

  async function load(){
    const n = ++no; U.busy = true; U.msg = '';
    if(U.state !== 'ok') U.state = 'loading';   // 重新整理時舊表格留著，按鈕顯示「讀取中…」
    ctx.render();
    try{
      let se = '';
      const [r, st] = await Promise.all([DATA.loadTeacherUse(), DATA.loadStudentPlays().catch(e => { console.warn(e); se = String(e.code || e.message || e); return { by: {}, capped: false }; })]);   // 學生局數讀不到不影響老師的紀錄
      if(n !== no) return;
      U.stu = st.by; U.stuCap = st.capped; U.stuErr = se;
      U.list = r.list; U.capped = r.capped; U.state = 'ok'; U.busy = false;
    }catch(e){ console.error(e); if(n !== no) return; U.busy = false; U.state = 'error'; U.msg = DATA.explain ? DATA.explain(e) : String(e.message || e); }
    ctx.render();
  }
  const ensure = () => { if(U.state === ''){ U.state = 'loading'; setTimeout(load, 0); } };
  const reset = () => { no++; U.busy = false; U.state = ''; U.msg = ''; U.list = []; U.capped = false; U.stu = {}; U.stuCap = false; U.stuErr = ''; U.open = {}; };
  const reload = () => load();
  const busy = () => U.busy;

  const wait = () => U.state === 'error' ? '<div class="err">讀不到使用紀錄：' + ctx.esc(U.msg) + '</div>' : '<p class="hint">讀取中…</p>';
  const logRow = (s, who) => '<div class="tu-log"><span class="mut">' + range(s) + '</span><b>' + ctx.esc(nameOf(s.item)) + (who ? '<small class="mut">' + ctx.esc(who) + '</small>' : '') + '</b><span>' + s.n + unit(s.item) + '</span></div>';
  function table(rows, users){
    const n = users ? 6 : 5;
    const tr = r => '<tr data-item="' + r.id + '"><th>' + ctx.esc(r.name) + '</th>' + (users ? '<td>' + r.c.users + ' 位</td>' : '') + '<td>' + r.c.today + '</td><td>' + r.c.week + '</td><td>' + r.c.all + '</td><td>' + (r.c.last ? at(r.c.last) : '—') + '</td></tr>';
    const part = (t, l) => l.length ? '<tr class="tu-g"><th colspan="' + n + '">' + t + '</th></tr>' + l.map(tr).join('') : '';
    return '<div class="tu-wrap"><table class="tu"><thead><tr><th>項目</th>' + (users ? '<th>老師</th>' : '') + '<th>今天</th><th>7 天</th><th>全部</th><th>最後使用</th></tr></thead><tbody>' +
      part('小工具', rows.filter(r => !r.game)) + part('遊戲（老師自己玩）', rows.filter(r => r.game)) + '</tbody></table></div>';
  }
  const capNote = () => U.capped ? '<p class="hint">紀錄太多，只讀最近 ' + U.list.length + ' 筆，「全部」會少算。</p>' : '';

  // 會員頁：一位老師
  function memberHtml(uid){
    if(U.state !== 'ok') return U.state === 'error' ? wait() : '';
    const list = U.list.filter(x => x.uid === uid);
    const mine = Object.prototype.hasOwnProperty.call(U.stu, uid) ? U.stu[uid] : {};
    const stu = ctx.games().map(g => Object.assign({ item: 'game_' + g.id }, mine[g.id])).filter(x => x.n).sort((a, b) => b.last - a.last);
    const sn = stu.reduce((a, x) => a + x.n, 0);
    if(!list.length && !sn) return '<small class="mut tu-sum">還沒有使用紀錄' + (U.stuErr ? '（學生的局數讀不到）' : '') + '</small>';
    const tools = count(list.filter(x => !isGame(x.item))), games = count(list.filter(x => isGame(x.item))), on = !!U.open[uid];
    let h = '<small class="mut tu-sum">最近 7 天：小工具 ' + tools.week + ' 次' + (games.all ? '・遊戲 ' + games.week + ' 局' : '') + '</small>' +
      (sn ? '<small class="mut tu-stu">學生透過班級連結玩：共 ' + sn + ' 局</small>' : '') +
      '<button class="tu-open" data-act="admuse" data-id="' + ctx.esc(uid) + '" aria-expanded="' + on + '">' + (on ? '▾' : '▸') + ' 使用明細</button>';
    if(on){
      const today = dayNo(Date.now()), ses = sessions(list.filter(x => dayNo(x.at) > today - 30));
      h += '<div class="tu-detail">' + (list.length ? table(items().map(i => Object.assign({ c: count(list.filter(x => x.item === i.id)) }, i)).filter(r => r.c.all), false) +
        '<p class="sec">時間紀錄（最近 30 天）</p>' + (ses.length ? ses.slice(0, 100).map(s => logRow(s)).join('') : '<p class="hint">最近 30 天沒有使用。</p>') : '') +
        '<p class="sec">學生透過班級連結玩</p>' + (stu.length ? stu.map(x => '<div class="tu-log" data-stu="' + x.item + '"><span class="mut">最後 ' + (x.last ? at(x.last) : '—') + '</span><b>' + ctx.esc(nameOf(x.item)) + '</b><span>' + x.n + ' 局</span></div>').join('') :
          '<p class="hint">' + (U.stuErr ? '讀不到學生的局數（' + ctx.esc(U.stuErr) + '）' : '還沒有學生玩過。') + '</p>') + (U.stuCap ? '<p class="hint">成績筆數太多，局數會少算。</p>' : '') + '</div>';
    }
    return h;
  }
  // 使用次數頁：所有老師
  function overviewHtml(){
    ensure();
    if(U.state !== 'ok') return wait();
    const rows = items().map(i => Object.assign({ c: count(U.list.filter(x => x.item === i.id)) }, i));
    return cols(table(rows, true) + capNote(), U.list, ADMSUB.nameOf);
  }
  // 使用次數頁的版面：左邊表格、右邊「最近使用」（高度固定，超過就上下捲動）；手機改成上下排。「所有人」那張也用這個
  function cols(left, list, who){
    const ses = sessions(list).slice(0, 30);
    return '<div class="tu-cols"><div class="tu-left">' + left + '</div><section class="tu-recent"><h4>最近使用（最新 30 筆）</h4><div class="tu-scroll" tabindex="0" aria-label="最近使用">' +
      (ses.length ? ses.map(x => logRow(x, who(x.uid))).join('') : '<p class="hint">還沒有紀錄。</p>') + '</div></section></div>';
  }
  window.ADMTEACH = { setup(c){ ctx = c; }, reset, ensure, reload, busy, memberHtml, overviewHtml, cols, toggle(uid){ U.open[uid] = !U.open[uid]; ctx.render(); } };
})();
