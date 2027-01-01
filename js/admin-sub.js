/* 管理後台的訂閱管理：訂閱申請、會員、價格、新會員提醒。只有管理員看得到。
   資料和分享區後台（stats.html）是同一份：site_members / site_plans / site_requests / site_config / site_payments / site_activity。
   admin_state/center.membersSeenAt＝上次看過會員頁的時間（比它晚加入的算新會員）。 */
(function(){
  const TRIAL_DAYS = 7;
  const PLAN = { free: '免費', trial: '試用', month: '月訂', year: '年訂', pro: '舊版 Pro' };
  const METHOD = { paypal: 'PayPal', twd: '台幣銀行轉帳', linepay: 'LINE Pay', mxn: '墨西哥披索' };
  const ACT = { grant: '開通', renew: '續訂', change: '方案變更', reject: '退回', remind: '寄提醒' };
  const FILTERS = [['all', '全部'], ['new', '新會員'], ['attn', '需處理'], ['soon', '7 天內到期'], ['ok', '使用中'], ['expired', '已到期'], ['plan:free', '免費'], ['plan:trial', '試用'], ['plan:month', '月訂'], ['plan:year', '年訂']];
  const blank = () => ({ d: null, state: '', err: '', msg: '', filter: 'all', q: '', fresh: {}, pr: {} });
  let A = blank(), ctx;

  const esc = s => ctx.esc(s);
  const when = ms => ms ? new Date(ms).toLocaleString('zh-TW', { hour12: false }) : '';
  const day = ms => ms ? new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }) : '—';
  const admin = () => String(ctx.S.a && ctx.S.user && ctx.S.user.email || '');
  const planOk = p => !!p && ['month', 'year', 'trial', 'pro'].indexOf(p.plan) >= 0 && !!p.expiresAt && p.expiresAt > Date.now();
  function addMonthsEnd(str, months){
    const [y, m, dd] = str.split('-').map(Number);
    const tt = (m - 1) + months, yy = y + Math.floor(tt / 12), mm = ((tt % 12) + 12) % 12;
    return new Date(yy, mm, Math.min(dd, new Date(yy, mm + 1, 0).getDate()), 23, 59, 59).getTime();
  }
  const expires = (plan, startStr, periods) => addMonthsEnd(startStr, (plan === 'month' ? 1 : 12) * ((periods || 0) + 1));
  function granted(v){
    if(v === 'free') return { plan: 'free', startAt: null, periods: 0, expiresAt: null };
    const now = Date.now();
    if(v === 'trial') return { plan: 'trial', startAt: now, periods: 0, expiresAt: now + TRIAL_DAYS * 864e5, trialUsed: true };
    const today = day(now);
    return { plan: v, startAt: new Date(today + 'T00:00:00').getTime(), periods: 0, expiresAt: expires(v, today, 0) };
  }
  function renewed(p, d){
    if(!p || !p.startAt || ['month', 'year'].indexOf(p.plan) < 0) return null;
    const per = Math.max(0, (p.periods || 0) + d);
    return { periods: per, expiresAt: expires(p.plan, day(p.startAt), per) };
  }

  const member = uid => (A.d && A.d.members.find(m => m.uid === uid)) || { uid, email: '', name: '' };
  const planOfM = uid => (A.d && A.d.plans[uid]) || { plan: 'free', periods: 0, trialUsed: false };
  const pending = () => A.d ? A.d.reqs.filter(r => r.status === 'pending') : [];
  const isNew = m => !!A.d && A.d.seen != null && m.at > A.d.seen && m.email !== admin();
  const pendingCount = () => pending().length;
  const newCount = () => A.d ? A.d.members.filter(isNew).length : 0;

  async function load(){
    const mine = A;
    if(!A.d){ A.state = 'loading'; ctx.render(); }
    try{
      const d = await DATA.loadSubData();
      if(mine !== A) return;
      // 第一次使用：現有會員都當作看過，之後新加入的才提醒
      if(d.seen == null){ d.seen = d.members.reduce((a, m) => Math.max(a, m.at), Date.now()); DATA.setMembersSeen(d.seen).catch(e => console.warn(e)); }
      A.d = d; A.state = 'ok'; A.err = '';
    }catch(e){ console.error(e); if(mine !== A) return; A.state = 'error'; A.err = DATA.explain ? DATA.explain(e) : String(e.message || e); }
    ctx.render();
  }
  // 打開會員頁：把新會員記成看過（這次仍標「新」）
  function markSeen(){
    const list = A.d.members.filter(isNew);
    if(!list.length || document.visibilityState !== 'visible') return;
    list.forEach(m => { A.fresh[m.uid] = 1; });
    A.d.seen = list.reduce((a, m) => Math.max(a, m.at), A.d.seen);
    DATA.setMembersSeen(A.d.seen).catch(e => console.warn(e));
  }

  const loginText = uid => { const l = A.d.logins[uid]; return l && l.n ? '登入 ' + l.n + ' 次・最後登入 ' + when(l.last) : '還沒有登入紀錄'; };
  const cls = m => { const p = planOfM(m.uid); if(p.plan === 'free' || !p.expiresAt) return 'free'; if(p.expiresAt <= Date.now()) return 'expired'; return p.expiresAt <= Date.now() + 7 * 864e5 ? 'soon' : 'ok'; };
  const match = (m, f) => f === 'all' ? true : f === 'new' ? !!A.fresh[m.uid] || isNew(m) : f === 'attn' ? ['soon', 'expired'].indexOf(cls(m)) >= 0
    : f.indexOf('plan:') === 0 ? (planOk(planOfM(m.uid)) ? planOfM(m.uid).plan : 'free') === f.slice(5) : cls(m) === f;

  function mail(email, p){
    const d = day(p.expiresAt), pn = PLAN[p.plan] || p.plan;
    const subj = `Tu suscripción vence el ${d} / 你的訂閱將於 ${d} 到期`;
    const body = `Hola,\n\nTu suscripción (${pn}) vence el ${d}. Si quieres renovarla, entra al sitio, ve a la sección de suscripción y envía una nueva solicitud de pago.\nhttps://wangchiapin.github.io/cadadiaunosminutos-share-zone/\n\n¡Gracias!\nBen\n\n------\n你好，\n\n你的訂閱（${pn}）將於 ${d} 到期。如要續訂，請到網站的訂閱區送出新的付款申請。\n\n謝謝！\nBen`;
    return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  }

  function reqsHtml(){
    const list = pending(), rev = Object.keys(A.d.revenue);
    return (list.length ? list.map(r => { const m = member(r.uid); return '<div class="adm-item" data-id="' + esc(r.id) + '"><small><b>' + esc(m.email || r.uid) + '</b> ' + esc(m.name) + '</small>' +
      '<small><span class="badge">' + esc(PLAN[r.plan] || r.plan) + '</span> ' + esc(METHOD[r.method] || r.method) + '・' + esc(r.currency) + '</small>' +
      '<small class="mut">' + esc(when(r.at)) + '</small>' +
      (r.ref ? '<small>' + (r.method === 'twd' ? '帳號後 5 碼' : '交易編號') + '：<b>' + esc(r.ref) + '</b>' + (r.paidAt ? '・付款時間：' + esc(r.paidAt) : '') + '</small>' : '') +
      '<small class="mut">申請編號 ' + esc(r.id.slice(0, 8).toUpperCase()) + '（截圖在你的信箱裡，用這個編號對照）</small>' + (r.note ? '<p>' + esc(r.note) + '</p>' : '') +
      '<div class="row"><button class="pill sm fill" data-act="admapprove" data-id="' + esc(r.id) + '">✓ 確認收款並開通</button><button class="pill sm" data-act="admreject" data-id="' + esc(r.id) + '">退回</button></div></div>'; }).join('')
      : '<p class="hint">沒有待確認的申請。</p>') +
      '<p class="sec">累計收款（已確認的）</p><p>' + (rev.length ? rev.map(c => '<b>' + A.d.revenue[c].toLocaleString() + ' ' + esc(c) + '</b>').join('　') : '尚無收款紀錄') + '</p>';
  }

  function listHtml(){
    const q = A.q.trim().toLowerCase();
    const list = A.d.members.filter(m => match(m, A.filter) && (!q || m.email.toLowerCase().indexOf(q) >= 0 || m.name.toLowerCase().indexOf(q) >= 0)).sort((a, b) => b.at - a.at);
    if(!list.length) return '<p class="hint">沒有符合的會員。</p>';
    return list.map(m => { const p = planOfM(m.uid), paid = p.plan !== 'free', c = cls(m), id = esc(m.uid);
      const st = c === 'expired' ? '已到期' : c === 'soon' ? '7 天內到期' : c === 'ok' ? '使用中' : '';
      const opt = (v, l) => '<option value="' + v + '"' + (p.plan === v ? ' selected' : '') + '>' + l + '</option>';
      const sel = '<select data-admplan="' + id + '" aria-label="方案">' + (p.plan === 'pro' ? opt('pro', '舊版 Pro') : '') + opt('free', '免費') + opt('trial', '試用（' + TRIAL_DAYS + ' 天）' + (p.trialUsed && p.plan !== 'trial' ? '・已試用過' : '')) + opt('month', '月訂') + opt('year', '年訂') + '</select>';
      const btns = (['month', 'year'].indexOf(p.plan) >= 0 ? '<span class="mut">續訂 ×' + (p.periods || 0) + '</span><button class="pill sm" data-act="admrenew" data-id="' + id + '" data-d="1">＋ 續訂</button><button class="pill sm" data-act="admrenew" data-id="' + id + '" data-d="-1"' + ((p.periods || 0) <= 0 ? ' disabled' : '') + '>－ 撤銷</button>' : '') +
        (paid && m.email && (c === 'soon' || c === 'expired') ? '<button class="pill sm" data-act="admremind" data-id="' + id + '">✉ 寄提醒信</button>' : '');
      return '<div class="adm-item" data-id="' + id + '"><div class="adm-mem"><div class="adm-who"><small><b>' + esc(m.email || m.uid) + '</b> ' + esc(m.name) + (A.fresh[m.uid] ? '<span class="adm-new">新</span>' : '') + (st ? ' <span class="badge">' + st + '</span>' : '') + '</small>' +
        '<small class="mut">加入時間 ' + esc(when(m.at) || '—') + (paid ? '・到期 ' + esc(day(p.expiresAt)) : '') + '</small>' +
        (m.email === admin() ? '' : '<small class="mut adm-login">' + esc(loginText(m.uid)) + '</small>') + '</div>' + sel + '</div>' +
        (m.email === admin() ? '' : ADMTEACH.memberHtml(m.uid)) + (btns ? '<div class="row">' + btns + '</div>' : '') + '</div>'; }).join('');
  }
  function membersHtml(){
    markSeen(); ADMTEACH.ensure();
    return '<div class="adm-bar">' + FILTERS.map(([k, l]) => '<button class="pill sm ' + (A.filter === k ? 'on' : '') + '" data-act="admmf" data-k="' + k + '">' + l + ' ' + A.d.members.filter(m => match(m, k)).length + '</button>').join('') + '</div>' +
      '<input class="adm-q" type="search" data-admq placeholder="用 email 或名稱搜尋" value="' + esc(A.q) + '"><p class="hint">登入次數從 2026-12-26 開始記。打開華師工具箱就算一次，30 分鐘內重開不重複算。</p><div id="admMembers">' + listHtml() + '</div>' +
      '<p class="sec">最近動態（最新 30 筆）</p>' + (A.d.act.length ? A.d.act.slice(0, 30).map(a => '<div class="adm-act"><span class="mut">' + esc(when(a.at)) + '</span> <span class="badge">' + esc(ACT[a.type] || a.type) + '</span> ' + esc(a.email) + ' ' + esc(a.text) + '</div>').join('') : '<p class="hint">還沒有紀錄。</p>');
  }

  const PRICES = [['month.twd', '月訂 台幣'], ['month.usd', '月訂 美金'], ['year.twd', '年訂 台幣'], ['year.usd', '年訂 美金']];
  const price = k => { if(k in A.pr) return A.pr[k]; const [a, b] = k.split('.'), x = A.d.pricing[a]; return x && x[b] != null ? x[b] : ''; };
  function priceHtml(){
    return '<p class="hint">空白＝尚未公布，首頁會顯示「價格即將公布」。</p><div class="adm-pr">' +
      PRICES.map(([k, l]) => '<label>' + l + '<input type="number" min="0" inputmode="decimal" data-admpr="' + k + '" value="' + esc(String(price(k))) + '"></label>').join('') +
      '</div><button class="pill sm fill" data-act="admprsave">儲存價格</button>';
  }

  function html(tab){
    if(!A.d) return A.state === 'error' ? '<div class="err">讀不到訂閱資料：' + esc(A.err) + '</div><button class="pill sm" data-act="admsubreload">重新整理</button>' : '<p class="hint">讀取中…</p>';
    return (A.msg ? '<p class="adm-msg" role="status">' + esc(A.msg) + '</p>' : '') +
      (A.state === 'error' ? '<div class="err">重新讀取失敗，下面是之前的資料：' + esc(A.err) + '</div>' : '') +
      (tab === 'members' ? membersHtml() : tab === 'price' ? priceHtml() : reqsHtml()) +
      '<div class="row" style="margin-top:14px"><button class="pill sm" data-act="admsubreload">重新整理</button></div>';
  }

  // 寫入失敗時顯示原因；紀錄（最近動態）寫不進去不影響主要操作
  async function act(fn){
    A.msg = '';
    try{ await fn(); }
    catch(e){
      console.error(e);
      if(e.code === 'handled'){ await load(); A.msg = '這筆申請已經處理過了，沒有重複開通。'; }
      else A.msg = '沒有成功（' + (e.code || e.message) + '）';
    }
    ctx.render();
  }
  async function log(type, email, text){
    try{ await DATA.addActivity(type, email, text); A.d.act.unshift({ type, email: email || '', text, at: Date.now() }); }catch(e){ console.warn(e); }
  }
  const put = (uid, f) => { A.d.plans[uid] = Object.assign({ plan: 'free', startAt: null, expiresAt: null, periods: 0, trialUsed: false }, A.d.plans[uid], f); };
  const nameOf = uid => member(uid).email || uid;

  async function approve(id){
    const r = pending().find(x => x.id === id); if(!r) return;
    const m = member(r.uid);
    const s = prompt(`確認已收到款項？\n會員：${m.email || r.uid}\n方案：${PLAN[r.plan] || r.plan}・${METHOD[r.method] || r.method}・${r.currency}\n\n請輸入實收金額（數字）：`);
    if(s === null) return;
    const amount = Number(s);
    if(!s.trim() || !isFinite(amount) || amount < 0){ A.msg = '金額不正確，沒有開通。'; ctx.render(); return; }
    await act(async () => {
      const next = await DATA.approveRequest(id, amount, (p, q) => {
        const same = planOk(p) && p.plan === q.plan && !!p.startAt;
        const fields = same ? renewed(p, 1) || granted(q.plan) : granted(q.plan);   // 同方案還沒到期 → 續訂一期
        return { fields, same, email: m.email };
      });
      put(r.uid, next.fields); r.status = 'approved';
      A.d.revenue[r.currency] = (A.d.revenue[r.currency] || 0) + amount;
      await log(next.same ? 'renew' : 'grant', m.email, `${PLAN[r.plan] || r.plan}・收款 ${amount} ${r.currency}・${METHOD[r.method] || r.method}`);
      A.msg = `已開通：${m.email || r.uid}（${PLAN[r.plan] || r.plan}），並記錄收款 ${amount} ${r.currency}。`;
    });
  }
  async function reject(id){
    const r = pending().find(x => x.id === id); if(!r) return;
    if(!confirm('確定要退回這筆申請？（不會開通）')) return;
    await act(async () => {
      await DATA.rejectRequest(id); r.status = 'rejected';
      await log('reject', member(r.uid).email, `${PLAN[r.plan] || r.plan}・${METHOD[r.method] || r.method}`);
      A.msg = '已退回。';
    });
  }
  async function changePlan(uid, v){
    const p = planOfM(uid), before = p.plan;
    if(v === before) return;
    const extra = v === 'trial' && p.trialUsed ? '\n（這位會員已經試用過了）' : '';
    if(!confirm(`確定要改方案嗎？\n會員：${nameOf(uid)}\n${PLAN[before] || before} → ${PLAN[v] || v}${extra}`)){ ctx.render(); return; }
    await act(async () => {
      const f = granted(v); await DATA.saveMemberPlan(uid, f); put(uid, f);
      await log('change', member(uid).email, `${PLAN[before] || before} → ${PLAN[v]}`);
      A.msg = `已更新：${nameOf(uid)} 改為${PLAN[v]}。`;
    });
  }
  async function renew(uid, d){
    const f = renewed(planOfM(uid), d); if(!f) return;
    await act(async () => {
      await DATA.saveMemberPlan(uid, f); put(uid, f);
      await log('renew', member(uid).email, d > 0 ? '手動＋續訂一期' : '撤銷一期');
      A.msg = `${nameOf(uid)}：到期日改為 ${day(f.expiresAt)}。`;
    });
  }
  async function remind(uid){
    const m = member(uid);
    location.href = mail(m.email, planOfM(uid));
    await log('remind', m.email, '開啟提醒信'); ctx.render();
  }
  async function savePrice(){
    const v = k => { const s = String(price(k)).trim(); return s === '' ? null : Number(s); };
    const o = { month: { twd: v('month.twd'), usd: v('month.usd') }, year: { twd: v('year.twd'), usd: v('year.usd') } };
    if(PRICES.some(([k]) => { const n = v(k); return n !== null && (!isFinite(n) || n < 0); })){ A.msg = '價格要是 0 以上的數字。'; ctx.render(); return; }
    await act(async () => { await DATA.savePricing(o); A.d.pricing = o; A.pr = {}; A.msg = '價格已儲存。'; });
  }

  // 寄信用的名單：有信箱的會員（不含管理員自己），訂閱＝方案還沒到期（含試用）
  function people(){
    if(!A.d) return null;
    const seen = {};
    return A.d.members.filter(m => m.email && m.email !== admin() && !seen[m.email] && (seen[m.email] = 1)).sort((a, b) => b.at - a.at).map(m => {
      const p = planOfM(m.uid), on = planOk(p);
      return { email: m.email, name: m.name, sub: on, label: on ? PLAN[p.plan] : p.plan === 'free' ? '免費' : '已到期' };
    });
  }

  window.ADMSUB = {
    people,
    setup(c){ ctx = c; }, reset(){ A = blank(); }, load, html, nameOf, pendingCount, newCount, approve, reject, changePlan, renew, remind, savePrice,
    reload(){ A.msg = ''; A.pr = {}; return Promise.all([load(), ADMTEACH.reload()]); },
    clearMsg(){ A.msg = ''; },
    setFilter(k){ A.filter = k; ctx.render(); },
    search(v){ A.q = v; const el = document.getElementById('admMembers'); if(el && A.d) el.innerHTML = listHtml(); },   // 只重畫清單，打字不會跳掉
    draft(k, v){ A.pr[k] = v; }
  };
})();
