/* 管理後台的「寄信」分頁：把信排進 mail_queue（只有管理員讀寫得到），由 Google 程式
   （share-zone 的 apps-script/site-notify.gs 裡的 checkMail）每 5 分鐘用 Ben 的 Gmail 一人寄一封。 */
(function(){
  const GROUPS = [['all', '全部'], ['sub', '訂閱者'], ['free', '非訂閱者'], ['pick', '自己勾選']];
  const blank = () => ({ to: 'all', picked: {}, q: '', subject: '', body: '', list: null, quota: null, err: '', msg: '', busy: false });
  let A = blank(), ctx, loading = false;
  const esc = s => ctx.esc(s);
  const when = ms => ms ? new Date(ms).toLocaleString('zh-TW', { hour12: false }) : '';

  async function load(){
    if(loading) return; loading = true;
    const mine = A;
    try{ const [l, q] = await Promise.all([DATA.loadMails(), DATA.loadMailQuota().catch(() => null)]); if(mine === A){ A.list = l; A.quota = q; A.err = ''; } }
    catch(e){ console.error(e); if(mine === A){ A.list = []; A.err = DATA.explain(e); } }
    loading = false; ctx.render();
  }
  const targets = people => A.to === 'all' ? people : A.to === 'pick' ? people.filter(p => A.picked[p.email]) : people.filter(p => p.sub === (A.to === 'sub'));

  function pickHtml(people){
    const q = A.q.trim().toLowerCase();
    const list = people.filter(p => !q || p.email.toLowerCase().indexOf(q) >= 0 || p.name.toLowerCase().indexOf(q) >= 0);
    return list.length ? list.map(p => '<label class="adm-who-row"><input type="checkbox" data-mailpick="' + esc(p.email) + '"' + (A.picked[p.email] ? ' checked' : '') + '><span>' + esc(p.email) + (p.name ? ' <small class="mut">' + esc(p.name) + '</small>' : '') + '</span><span class="badge">' + esc(p.label) + '</span></label>').join('') : '<p class="hint">沒有符合的人。</p>';
  }
  // 回報超過一天就不算數（額度每天重算）
  const quotaNow = () => A.quota && typeof A.quota.left === 'number' && Date.now() - A.quota.at < 86400000 ? A.quota.left : null;
  const countText = n => { const q = quotaNow(); return '這次寄給 ' + n + ' 人。' + (q !== null ? '今天還能寄 ' + q + ' 人。' : '') + (n > (q !== null ? q : 95) ? '超過的之後繼續寄（一天最多約 95 人）。' : ''); };
  function statusText(m){
    if(m.status === 'sent') return '已寄出 ' + m.sent + ' 人' + (m.failed.length ? '，' + m.failed.length + ' 人失敗' : '');
    if(m.status === 'error') return '寄送失敗';
    return m.sent ? '已寄 ' + m.sent + ' 人，還有 ' + m.to.length + ' 人' : '等待寄出（' + m.total + ' 人）';
  }
  function historyHtml(){
    if(!A.list) return '<p class="hint">讀取中…</p>';
    if(A.err) return '<div class="err">讀不到寄信紀錄：' + esc(A.err) + '</div>';
    const stuck = A.list.some(m => m.status === 'pending' && !m.sent && Date.now() - m.at > 15 * 60000);
    return (stuck ? '<div class="notice">有信超過 15 分鐘還沒寄出。可能是 Google 的寄信程式還沒啟用，或今天的寄信額度用完了。</div>' : '') +
      (A.list.length ? A.list.map(m => '<div class="adm-item"><small><b>' + esc(m.subject) + '</b>' + (m.test ? ' <span class="badge">測試信</span>' : '') + '</small><small class="mut">' + esc(when(m.at)) + '・' + esc(statusText(m)) + '</small>' +
        (m.failed.length ? '<small class="mut">失敗：' + esc(m.failed.join('、')) + '</small>' : '') +
        '<div class="row">' + (m.status === 'pending' ? '<button class="pill xs" data-act="mailcancel" data-id="' + esc(m.id) + '">取消寄送</button>' : '<button class="pill xs" data-act="mailcancel" data-id="' + esc(m.id) + '">刪除紀錄</button>') +
        '<button class="pill xs" data-act="mailcopy" data-id="' + esc(m.id) + '">用這封的內容</button></div></div>').join('') : '<p class="hint">還沒寄過信。</p>');
  }
  function html(){
    const people = ADMSUB.people();
    if(!people) return '<p class="hint">讀取中…</p>';
    if(!A.list) load();
    return (A.msg ? '<p class="adm-msg" role="status">' + esc(A.msg) + '</p>' : '') +
      '<div class="field"><label>寄給誰</label><div class="row" style="margin-top:0">' + GROUPS.map(([k, l]) => '<button class="pill sm ' + (A.to === k ? 'on' : '') + '" data-act="mailto" data-k="' + k + '">' + l + (k === 'pick' ? '' : ' ' + (k === 'all' ? people.length : people.filter(p => p.sub === (k === 'sub')).length)) + '</button>').join('') + '</div></div>' +
      (A.to === 'pick' ? '<input class="adm-q" type="search" data-mailq placeholder="用 email 或名稱搜尋" value="' + esc(A.q) + '"><div id="mailPick" class="adm-picks">' + pickHtml(people) + '</div>' : '') +
      '<div class="field"><label for="mailSubject">主旨</label><input class="adm-q" id="mailSubject" data-mailf="subject" maxlength="150" value="' + esc(A.subject) + '"></div>' +
      '<div class="field"><label for="mailBody">內容</label><textarea id="mailBody" data-mailf="body" rows="8" maxlength="5000">' + esc(A.body) + '</textarea></div>' +
      '<p class="hint" id="mailCount">' + esc(countText(targets(people).length)) + '按送出後幾分鐘內寄出。</p>' +
      '<div class="row"><button class="pill sm" data-act="mailtest"' + (A.busy ? ' disabled' : '') + '>先寄測試信給自己</button><button class="pill sm fill" data-act="mailsend"' + (A.busy ? ' disabled' : '') + '>送出</button></div>' +
      '<p class="sec">寄過的信</p>' + historyHtml() + '<div class="row"><button class="pill sm" data-act="mailreload">重新整理</button></div>';
  }
  async function send(test){
    if(A.busy) return;
    const subject = A.subject.trim(), body = A.body.trim();
    const to = test ? [String(ctx.S.user.email)] : targets(ADMSUB.people() || []).map(p => p.email);
    A.msg = !subject ? '請先寫主旨。' : !body ? '請先寫內容。' : !to.length ? '沒有可以寄的人。' : '';
    if(A.msg){ ctx.render(); return; }
    if(!test && !confirm('確定寄給 ' + to.length + ' 人？\n主旨：' + subject)) return;
    A.busy = true; ctx.render();
    try{
      await DATA.queueMail({ to, subject, body, test });
      A.msg = test ? '測試信已排入，幾分鐘後看你的信箱。' : '已排入 ' + to.length + ' 封，幾分鐘內寄出。';
      if(!test){ A.subject = ''; A.body = ''; A.picked = {}; }
      await load();
    }catch(e){ console.error(e); A.msg = '沒有成功：' + DATA.explain(e); }
    A.busy = false; ctx.render();
  }
  async function cancel(id){
    const m = (A.list || []).find(x => x.id === id); if(!m) return;
    if(!confirm(m.status === 'pending' ? '確定取消？還沒寄出的人就不會收到。' : '確定刪除這筆紀錄？')) return;
    try{ await DATA.deleteMail(id); }catch(e){ console.error(e); ctx.toast('刪除失敗'); }
    await load();
  }
  function copy(id){ const m = (A.list || []).find(x => x.id === id); if(!m) return; A.subject = m.subject; A.body = m.body; A.msg = '已帶入主旨和內容。'; ctx.render(); const el = document.getElementById('adminCard'); if(el) el.scrollIntoView({ block: 'start' }); }

  window.ADMMAIL = {
    setup(c){ ctx = c; }, reset(){ A = blank(); }, html, load, send, cancel, copy,
    setTo(k){ A.to = k; A.msg = ''; ctx.render(); },
    draft(k, v){ A[k] = v; },
    search(v){ A.q = v; const el = document.getElementById('mailPick'); if(el) el.innerHTML = pickHtml(ADMSUB.people()); },
    pick(email, on){ if(on) A.picked[email] = true; else delete A.picked[email]; const el = document.getElementById('mailCount'); if(el) el.textContent = countText(targets(ADMSUB.people()).length) + '按送出後幾分鐘內寄出。'; }
  };
})();
