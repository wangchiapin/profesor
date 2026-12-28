// 管理後台測試（沿用 test_center.js 的環境）。用法：node tests/test_admin.js [截圖資料夾]
const fs = require('fs'), path = require('path'), Module = require('module');
let src = fs.readFileSync(path.join(__dirname, 'test_center.js'), 'utf8');
src = src.slice(0, src.indexOf('server.listen(0')) + `
const BOSS = { uid: 'u1', email: 'a2224907@gmail.com', emailVerified: true, isAnonymous: false };
const FB = { f1: { uid: 'x', email: 'a@example.com', type: 'idea', message: '舊的建議', lang: 'tc', page: '#/home', done: false, createdAt: 1000 },
  f2: { uid: 'y', email: 'b@example.com', type: 'bug', message: '=1+1 新的問題 <img src=x onerror=alert(1)>', lang: 'sc', page: '#/game/corre/links', done: false, createdAt: 2000 },
  f3: { uid: 'z', email: 'c@example.com', type: 'other', message: '處理過的', lang: 'tc', page: '#/classes', done: true, createdAt: 500 } };
const baseSeed = seed;
seed = o => { const s = baseSeed(o); s[T].center_feedback = JSON.parse(JSON.stringify(FB)); return s; };
server.listen(0, 'localhost', async () => {
  BASE = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch();
  for(const [w, h, label] of [[390, 844, '手機'], [1280, 800, '電腦']]){
    console.log('\\n[管理員・' + label + ']');
    const { page, errors, ctx } = await open(browser, { user: BOSS, ls: { profesorLang: 'tc' } });
    await page.setViewportSize({ width: w, height: h });
    await page.waitForSelector('.side .adm-n');
    ok((await text(page, '.side')).includes('管理後台') && (await text(page, '.side .adm-n')) === '2', '左側有管理後台，未處理 2');
    ok(await noOverflow(page), '首頁沒有橫向捲動'); await vshot(page, label + '_home');
    await page.click('.side [data-r=admin]'); await page.click('[data-act=admtab][data-k=feedback]'); await page.waitForSelector('.adm-item');
    let ids = await page.$$eval('.adm-item', e => e.map(x => x.dataset.id));
    ok(ids.join() === 'f2,f1', '未處理、新的在上面', ids);
    ok((await page.$$('.adm-item img')).length === 0, '回饋內容不會被當成網頁語法');
    ok(await noOverflow(page), '回饋頁沒有橫向捲動'); await shot(page, label + '_feedback');
    await page.click('[data-act=admfilter][data-k=all]'); ok((await page.$$('.adm-item')).length === 3, '全部 3 則');
    for(const [k, id] of [['idea', 'f1'], ['bug', 'f2'], ['other', 'f3']]){ await page.click('[data-act=admfilter][data-k=' + k + ']'); ids = await page.$$eval('.adm-item', e => e.map(x => x.dataset.id)); ok(ids.join() === id, '篩選 ' + k, ids); }
    await page.click('[data-act=admfilter][data-k=open]');
    await page.click('[data-act=admdone][data-id=f1]'); await page.waitForFunction(() => document.querySelectorAll('.adm-item').length === 1);
    ok((await db(page)).center_feedback.f1.done === true && (await text(page, '.side .adm-n')) === '1', '標記已處理、數字變 1');
    await page.click('[data-act=admfilter][data-k=all]'); await page.click('[data-act=admdone][data-id=f1]');
    await page.waitForFunction(() => document.querySelector('.side .adm-n').textContent === '2');
    ok((await db(page)).center_feedback.f1.done === false, '改回未處理');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=admcsv]')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    ok(csv.includes('"\\'=1+1') && csv.trim().split('\\r\\n').length === 4, 'CSV 3 筆、公式開頭已處理');
    await page.click('[data-act=admdel][data-id=f3]'); await page.waitForFunction(() => document.querySelectorAll('.adm-item').length === 2);
    ok(!(await db(page)).center_feedback.f3, '刪除');
    await page.click('[data-act=admreload]'); await page.waitForSelector('.adm-item'); ok((await page.$$('.adm-item')).length === 2, '重新整理');
    await page.click('[data-act=admtab][data-k=switch]'); await page.waitForSelector('.adm-sw');
    const sw = await page.$$eval('[data-admsw]', e => e.map(x => [x.dataset.admsw, x.checked]));
    ok(sw.length === 12, '7 個遊戲＋5 個小工具', sw.length);
    ok(sw.filter(x => !x[1]).map(x => x[0]).join() === 'ba,bei,rayo,tool-bubble', '沒設定過時的預設跟原本一樣', sw);
    await shot(page, label + '_switch'); ok(await noOverflow(page), '開關頁沒有橫向捲動');
    for(const [id, was] of sw){
      for(const on of [!was, was]){
        await page.click('[data-admsw="' + id + '"]');
        await page.waitForFunction(a => { const d = (window.__DB['subscription-48d3c'].portalStatus || {})['center-' + a[0]]; const el = document.querySelector('[data-admsw="' + a[0] + '"]'); return d && d.off === !a[1] && el && el.checked === a[1] && !el.disabled; }, [id, on]);
      }
      ok(true, '開關切換兩次都有存：' + id);
    }
    ok(await page.$$eval('[data-admgeo]', e => e.map(x => x.dataset.admgeo + x.checked).join()) === 'dragonfalse', '限台灣：只有墨龍、預設關');
    for(const on of [true, false]){
      await page.click('[data-admgeo=dragon]');
      await page.waitForFunction(v => { const d = window.__DB['subscription-48d3c'].portalStatus['geo-dragon'], el = document.querySelector('[data-admgeo=dragon]'); return d && d.on === v && el && el.checked === v && !el.disabled; }, on);
      ok((await db(page)).portalStatus['center-dragon'].off === false, '限台灣' + (on ? '打開' : '關掉') + '有存、不動維修開關');
      if(on) await shot(page, label + '_geo');
    }
    await page.click('[data-admsw="corre"]'); await page.waitForSelector('[data-admsw="corre"]:not(:checked):not([disabled])');
    await page.click('.side [data-k=games]'); await page.waitForSelector('#homeGames');
    { const t = await text(page, '#homeGames'); ok(t.includes('只有你'), '關掉後首頁卡片立刻標示', t.slice(0, 300)); }
    await page.goto(BASE + '/index.html#/admin/switch'); await page.waitForSelector('.adm-sw');
    ok(true, '直接開 #/admin/switch 可進');
    ok(errors.length === 0, '沒有程式錯誤', errors); await ctx.close();
  }
  const DAY = 864e5, T0 = Date.now();
  const subSeed = s => {
    s[T].admin_state = { center: { membersSeenAt: T0 - 10 * DAY } };
    s[T].site_members = Object.assign({}, s[T].site_members, {
      old: { email: 'old@example.com', name: '舊會員', createdAt: T0 - 90 * DAY },
      new1: { email: 'new1@example.com', name: '<img src=x>新人', createdAt: T0 - 2 * DAY },
      new2: { email: 'new2@example.com', name: '', createdAt: T0 - DAY } });
    s[T].site_logins = { old: { n: 12, last: T0 - 3 * DAY } };
    s[T].site_plans = Object.assign({}, s[T].site_plans, { old: { plan: 'month', startAt: T0 - 27 * DAY, expiresAt: T0 + 3 * DAY, periods: 0, trialUsed: true } });
    s[T].site_requests = { reqAAAAAAAA1: { uid: 'new1', plan: 'month', method: 'twd', currency: 'TWD', ref: '12345', status: 'pending', createdAt: T0 - 1000 },
      reqBBBBBBBB2: { uid: 'old', plan: 'month', method: 'paypal', currency: 'USD', status: 'pending', createdAt: T0 - 500 },
      reqCCCCCCCC3: { uid: 'new2', plan: 'year', method: 'linepay', currency: 'TWD', status: 'pending', createdAt: T0 - 100 } };
    s[T].site_config = { pricing: { month: { twd: 100, usd: 4 }, year: { twd: null, usd: null } } };
    return s;
  };
  const prev = seed; seed = o => subSeed(prev(o));
  for(const [w, h, label] of [[390, 844, '手機'], [1280, 800, '電腦']]){
    console.log('\\n[訂閱・' + label + ']');
    const { page, errors, ctx } = await open(browser, { user: BOSS, ls: { profesorLang: 'tc' } });
    await page.setViewportSize({ width: w, height: h });
    let answer = '150', dialogs = [];
    page.removeAllListeners('dialog'); page.on('dialog', d => { dialogs.push(d.message()); if(answer === null) d.dismiss(); else d.accept(answer); });
    const n = () => text(page, '.side .adm-n');
    const flush = () => page.waitForTimeout(250);
    await page.waitForFunction(() => (document.querySelector('.side .adm-n') || {}).textContent === '7');
    ok(true, '紅色數字＝回饋 2＋申請 3＋新會員 2');
    await page.click('.side [data-r=admin]'); await page.waitForSelector('[data-act=admapprove]');
    ok((await page.$$('.adm-item')).length === 3, '3 筆待確認');
    ok(await noOverflow(page), '申請頁沒有橫向捲動'); await shot(page, label + '_reqs');
    answer = null; await page.click('[data-act=admapprove][data-id=reqAAAAAAAA1]'); await flush();
    ok((await db(page)).site_requests.reqAAAAAAAA1.status === 'pending', '金額視窗按取消：沒變');
    answer = 'abc'; await page.click('[data-act=admapprove][data-id=reqAAAAAAAA1]'); await flush();
    ok((await db(page)).site_requests.reqAAAAAAAA1.status === 'pending' && (await text(page, '.adm-msg')).includes('金額不正確'), '金額亂打：沒開通');
    answer = '150'; await page.evaluate(() => window.__failTx = true);
    await page.click('[data-act=admapprove][data-id=reqAAAAAAAA1]'); await flush();
    let d = await db(page);
    ok(d.site_requests.reqAAAAAAAA1.status === 'pending' && !d.site_plans.new1 && !(d.site_payments || {}).reqAAAAAAAA1, '寫到一半斷線：三樣都沒動');
    await page.evaluate(() => window.__failTx = false);
    await page.click('[data-act=admapprove][data-id=reqAAAAAAAA1]'); await page.waitForFunction(() => document.querySelectorAll('.adm-item').length === 2);
    d = await db(page);
    ok(d.site_requests.reqAAAAAAAA1.status === 'approved' && d.site_plans.new1.plan === 'month' && d.site_plans.new1.expiresAt > T0 + 26 * DAY && d.site_payments.reqAAAAAAAA1.amount === 150, '確認收款：開通、記收款、申請已處理', d.site_plans.new1);
    const before = d.site_plans.old.expiresAt;
    await page.click('[data-act=admapprove][data-id=reqBBBBBBBB2]'); await page.waitForFunction(() => document.querySelectorAll('.adm-item').length === 1);
    d = await db(page);
    ok(d.site_plans.old.periods === 1 && d.site_plans.old.expiresAt > before + 20 * DAY && d.site_plans.old.trialUsed === true, '同方案沒到期＝續訂一期', d.site_plans.old);
    // 別的地方（分享區）先處理掉了
    await page.evaluate(t => { window.__DB[t].site_requests.reqCCCCCCCC3.status = 'approved'; }, T);
    await page.click('[data-act=admapprove][data-id=reqCCCCCCCC3]'); await page.waitForFunction(() => !document.querySelector('[data-act=admapprove]'));
    d = await db(page);
    ok(!d.site_plans.new2 && (await text(page, '.adm-msg')).includes('已經處理過'), '已處理過的申請不會重複開通');
    ok((await text(page, '#adminCard')).includes('150 TWD') && (await text(page, '#adminCard')).includes('150 USD'), '累計收款');

    await page.click('[data-act=admtab][data-k=members]'); await page.waitForSelector('[data-admplan]');
    ok((await page.$$('.adm-new')).length === 2, '兩位新會員標「新」');
    await page.waitForFunction(() => (document.querySelector('.side .adm-n') || {}).textContent === '2');
    ok((await db(page)).admin_state.center.membersSeenAt === T0 - DAY, '看過後數字扣掉、有存起來');
    ok((await page.$$('#admMembers img')).length === 0, '會員名稱不會被當成網頁語法');
    ok((await text(page, '#admMembers [data-id=old] .adm-login')).includes('登入 12 次・最後登入 ' + new Date(T0 - 3 * DAY).getFullYear() + '/'), '會員：登入次數和最後登入', await text(page, '#admMembers [data-id=old] .adm-login'));
    ok((await text(page, '#admMembers [data-id=new1] .adm-login')) === '還沒有登入紀錄', '沒有紀錄的會員');
    ok(!((await db(page)).site_logins || {}).u1, '管理員自己不記');
    ok(await noOverflow(page), '會員頁沒有橫向捲動'); await shot(page, label + '_members');
    await page.click('[data-act=admmf][data-k=new]'); ok((await page.$$('#admMembers .adm-item')).length === 2, '新會員篩選');
    await page.click('[data-act=admmf][data-k=all]');
    await page.fill('[data-admq]', 'new2'); ok((await page.$$('#admMembers .adm-item')).length === 1, '搜尋');
    answer = null; dialogs = []; await page.selectOption('[data-admplan=new2]', 'year'); await flush();
    ok(dialogs[0].includes('new2@example.com') && dialogs[0].includes('免費 → 年訂') && !(await db(page)).site_plans.new2 && (await page.$eval('[data-admplan=new2]', e => e.value)) === 'free', '改方案按取消：沒變、選單跳回', dialogs);
    answer = ''; await page.selectOption('[data-admplan=new2]', 'year'); await page.waitForSelector('[data-act=admrenew][data-id=new2]');
    ok((await db(page)).site_plans.new2.plan === 'year', '改方案確定後生效');
    await page.click('[data-act=admrenew][data-id=new2][data-d="1"]'); await flush(); ok((await db(page)).site_plans.new2.periods === 1, '續訂');
    await page.click('[data-act=admrenew][data-id=new2][data-d="-1"]'); await flush(); ok((await db(page)).site_plans.new2.periods === 0, '撤銷');
    ok((await text(page, '#adminCard')).includes('手動＋續訂一期'), '最近動態');

    await page.click('[data-act=admtab][data-k=price]'); await page.waitForSelector('[data-admpr]');
    await page.fill('[data-admpr="year.twd"]', '-1'); await page.click('[data-act=admprsave]'); await flush();
    ok((await db(page)).site_config.pricing.year.twd === null, '負數價格不存');
    await page.fill('[data-admpr="year.twd"]', '990'); await page.click('[data-act=admprsave]'); await flush();
    const pr = (await db(page)).site_config.pricing;
    ok(pr.year.twd === 990 && pr.month.usd === 4 && pr.year.usd === null, '儲存價格', pr);
    ok(await noOverflow(page), '價格頁沒有橫向捲動'); await shot(page, label + '_price');
    ok(errors.filter(e => !/^Error: (unavailable|handled)/.test(e)).length === 0, '沒有程式錯誤（故意斷線、重複確認的紀錄除外）', errors); await ctx.close();
  }
  seed = prev;
  for(const [label, user] of [['一般老師', TEACH], ['同信箱但沒驗證', Object.assign({}, BOSS, { emailVerified: false })]]){
    console.log('\\n[' + label + ']');
    const { page, errors, ctx } = await open(browser, { user });
    await page.waitForSelector('.side');
    ok(!(await text(page, '.side')).includes('管理後台'), '看不到管理後台');
    await page.goto(BASE + '/index.html#/admin'); await page.waitForSelector('.side');
    ok(!(await page.$('#adminCard')) && !!(await page.$('#homeGames')), '直接打網址也只看到首頁');
    ok(!(await db(page)).admin_state && errors.length === 0, '沒有錯誤', errors); await ctx.close();
  }
  console.log('\\n[登入次數]');
  {
    const s0 = seed, H = 60000;
    for(const [name, before, noRule, want] of [['第一次', null, false, 1], ['29 分鐘前來過：不加', 29, false, 5], ['31 分鐘前來過：加 1', 31, false, 6], ['規則還沒貼', null, true, 0]]){
      seed = o => { const s = s0(o); if(before) s[T].site_logins = { [TEACH.uid]: { n: 5, last: Date.now() - before * H } }; return s; };
      const { page, errors, ctx } = await open(browser, { user: TEACH });
      if(noRule){ await page.addInitScript(() => { window.__noLoginRule = true; }); await page.reload(); }
      await page.waitForSelector('.side'); await page.waitForTimeout(300);
      const d = ((await db(page)).site_logins || {})[TEACH.uid];
      ok((d ? d.n : 0) === want, name, d);
      ok(!!(await page.$('#homeGames')) && errors.length === 0, name + '：首頁照常、沒有錯誤', errors); await ctx.close();
    }
    seed = s0;
  }
  console.log('\\n[老師使用紀錄]');
  {
    const s1 = seed, M = 60000, H8 = 8 * 3600e3, D = 864e5;
    const noon = Math.floor((Date.now() + H8) / D) * D - H8 - 12 * 3600e3;   // 台灣時間昨天中午
    const rec = (uid, item, at) => ({ uid, item, at });
    const use = { a: rec('old', 'tool_lookup', noon), b: rec('old', 'tool_lookup', noon + 20 * M), c: rec('old', 'tool_lookup', noon + 49 * M),   // 每次間隔 <30 分：同一段
      d: rec('old', 'tool_lookup', noon + 80 * M),                    // 隔 31 分：另一段
      e: rec('old', 'tool_gram', noon + 5 * M), f: rec('old', 'tool_gram', noon - 5 * D), g: rec('old', 'tool_gram', noon - 6 * D), h: rec('old', 'tool_gram', noon - 40 * D),
      i: rec('new1', 'tool_lookup', noon + 90 * M), j: rec('new1', 'tool_pinyin', Date.now()) };
    seed = o => { const s = subSeed(s1(o)); s[T].teacher_use = use;
      const sc = (owner, game, plays, lastAt) => ({ cid: 'c', owner, game, k: 'k', h: 'h', nick: 'n', best: 1, plays, lastAt });
      s[T].class_scores = { s1: sc('old', 'corre', 3, noon - D), s2: sc('old', 'corre', 4, noon), s3: sc('old', 'rayo', 2, noon - 2 * D), s4: sc('new2', 'ba', 5, noon) };
      s[T].class_plays = { p1: { owner: 'old', game: 'bbk', at: noon + M }, p2: { owner: 'old', game: 'bbk', at: noon }, p3: { owner: 'old', game: 'rayo', at: noon } };   // rayo 的逐題紀錄不能重複算
      return s; };
    const cells = (page, sel) => page.$$eval(sel + ' td', e => e.map(x => x.textContent));
    for(const [w, h, label] of [[390, 844, '手機'], [1280, 800, '電腦']]){
      const { page, errors, ctx } = await open(browser, { user: BOSS, ls: { profesorLang: 'tc' }, hash: '#/admin/members' });
      await page.setViewportSize({ width: w, height: h });
      await page.waitForSelector('[data-act=admuse][data-id=old]');
      ok((await text(page, '#admMembers [data-id=old] .tu-sum')).includes('小工具 6 次'), label + '：摘要（7 天含今天，6 天前的不算）', await text(page, '#admMembers [data-id=old] .tu-sum'));
      ok((await text(page, '#admMembers [data-id=new1] .tu-sum')).includes('小工具 2 次') && !(await page.$('#admMembers [data-id=new1] .tu-stu')), label + '：沒有學生玩就不顯示');
      ok((await text(page, '#admMembers [data-id=old] .tu-stu')).includes('共 11 局') && (await text(page, '#admMembers [data-id=new2] .tu-stu')).includes('共 5 局'), label + '：學生總局數');
      await page.click('[data-act=admuse][data-id=new2]'); await page.waitForSelector('.tu-detail');
      ok(!(await page.$('.tu-detail table')) && (await page.$$('.tu-detail [data-stu]')).length === 1, label + '：老師自己沒用、只有學生玩'); await page.click('[data-act=admuse][data-id=new2]');
      ok(!(await page.$('.tu-detail')), label + '：明細預設收起');
      await page.click('[data-act=admuse][data-id=old]'); await page.waitForSelector('.tu-detail');
      let c = await cells(page, '.tu-detail tr[data-item=tool_lookup]'); ok(c.slice(0, 3).join() === '0,4,4' && c[3].endsWith('13:20'), label + '：課堂速查', c);
      c = await cells(page, '.tu-detail tr[data-item=tool_gram]'); ok(c.slice(0, 3).join() === '0,2,4', label + '：語法練習單', c);
      const logs = await page.$$eval('.tu-detail .tu-log:not([data-stu])', e => e.map(x => x.innerText.replace(/\\s+/g, ' ')));
      ok(logs.length === 5 && logs[0].includes('13:20 課堂速查 1 次') && logs[1].includes('12:00–12:49 課堂速查 3 次'), label + '：時間紀錄併成一段、超過 30 天的不列', logs);
      const stu = await page.$$eval('.tu-detail [data-stu]', e => e.map(x => x.innerText.replace(/\\s+/g, ' ')));
      ok(stu.length === 3 && stu[0].includes('12:01 比比看 2 局') && stu[1].includes('12:00 跑吧！漢字 7 局') && stu[2].includes('天打雷劈 2 局'), label + '：學生玩的局數、最近的在前、沒有重複算', stu);
      ok(await noOverflow(page), label + '：會員明細沒有橫向捲動'); await shot(page, label + '_teach_member');
      await page.fill('[data-admq]', 'old@'); ok(!!(await page.$('.tu-detail')), label + '：搜尋後明細還開著');
      await page.click('[data-act=admuse][data-id=old]'); ok(!(await page.$('.tu-detail')), label + '：可以收起');
      await page.click('[data-act=admtab][data-k=usage]'); await page.waitForSelector('.tu');
      c = await cells(page, '.tu tr[data-item=tool_lookup]'); ok(c.slice(0, 4).join() === '2 位,0,5,5', label + '：總覽老師數和次數', c);
      c = await cells(page, '.tu tr[data-item=tool_bubble]'); ok(c.join() === '0 位,0,0,0,—', label + '：沒人用的也列', c);
      ok((await page.$$('.tu tbody tr[data-item]')).length === 12 && (await text(page, '.tu-log')).includes('new1@example.com'), label + '：五個工具＋七個遊戲、最近使用有帳號');
      { const g = await page.evaluate(() => { const a = document.querySelector('.tu-left').getBoundingClientRect(), b = document.querySelector('.tu-recent').getBoundingClientRect(), s = document.querySelector('.tu-scroll'); return { right: b.left >= a.right, below: b.top >= a.bottom, h: s.clientHeight, scroll: s.scrollHeight > s.clientHeight, oy: getComputedStyle(s).overflowY }; });
        ok((w > 1000 ? g.right : g.below) && g.h === 320 && g.scroll && g.oy === 'auto', label + '：最近使用的位置、固定高度、可捲動', g); }
      ok(!(await text(page, '#adminCard')).includes('算法') && !(await text(page, '#adminCard')).includes('開始記'), label + '：說明拿掉了');
      ok(await noOverflow(page), label + '：總覽沒有橫向捲動'); await shot(page, label + '_teach_overview');
      await page.evaluate(t => { window.__DB[t].teacher_use.z = { uid: 'old', item: 'tool_bubble', at: Date.now() }; window.__DB[t].teacher_use.y = { uid: 'old', item: 'game_corre', at: Date.now() }; }, T);
      await page.click('[data-act=admureload]'); await page.waitForFunction(() => document.querySelector('.tu tr[data-item=game_corre] td').textContent === '1 位');
      c = await cells(page, '.tu tr[data-item=tool_bubble]'); ok(c.slice(0, 2).join() === '1 位,1', label + '：重新整理', c);
      ok(errors.length === 0, label + '：沒有錯誤', errors); await ctx.close();
    }
    for(const [name, user, want] of [['老師', TEACH, TEACH.uid], ['管理員', BOSS, null], ['沒登入', null, null]]){
      const { page, ctx } = await open(browser, { user, ls: { profesorLang: 'tc', 'profesor.teacher': 'someone' } });
      await page.waitForTimeout(500);
      ok((await page.evaluate(() => localStorage.getItem('profesor.teacher'))) === want, '瀏覽器記號：' + name);
      if(!user) ok(/我們會記錄登入/.test(await text(page)), '登入頁說明'); await ctx.close();
    }
    seed = s1;
    // usage.js：在（模擬的）正式網址上跑，Firebase 換成假的
    const stub = v => ({ 'firebase-app.js': 'export const getApps=()=>[];export const initializeApp=(c,n)=>({p:c.projectId,name:n||"[DEFAULT]"});',
      'firebase-auth.js': 'export const getAuth=a=>({a,currentUser:a.p==="subscription-48d3c"?window.__TU:{uid:"dev",isAnonymous:true},authStateReady:async()=>{}});export const signInAnonymously=async()=>{};',
      'firebase-firestore.js': 'export const getFirestore=a=>a;export const serverTimestamp=()=>"TS";export const doc=(d,c)=>({p:d.p,c});export const collection=(d,c)=>({p:d.p,c});export const setDoc=async()=>{};export const addDoc=async(r,v)=>{(window.__out=window.__out||[]).push([r.p,r.c,v])};' });
    for(const [name, flag, tu, q, n, dev] of [['老師', 't1', { uid: 't1' }, '', 1, 1], ['學生（沒有記號）', '', null, '', 0, 1], ['已登出', 't1', null, '', 0, 1], ['換了帳號', 't1', { uid: 't2' }, '', 0, 1], ['匿名', 't1', { uid: 't1', isAnonymous: true }, '', 0, 1], ['學生房間', 't1', { uid: 't1' }, '?room=1', 0, 0]]){
      const ctx = await browser.newContext(), page = await ctx.newPage(), asked = [];
      await page.route('**/*', r => { const u = new URL(r.request().url()); asked.push(u.href);
        if(u.pathname === '/x/') return r.fulfill({ contentType: 'text/html', body: '<body></body>' });
        if(u.pathname === '/profesor/js/usage.js') return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(ROOT, 'js/usage.js'), 'utf8') });
        const s = stub()[u.pathname.split('/').pop()]; return s ? r.fulfill({ contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: s }) : r.abort(); });
      await page.addInitScript(([f, t]) => { if(f) localStorage.setItem('profesor.teacher', f); window.__TU = t; }, [flag, tu]);
      await page.goto('https://wangchiapin.github.io/x/' + q);
      await page.evaluate(() => new Promise(res => { const s = document.createElement('script'); s.src = '/profesor/js/usage.js'; s.dataset.tool = 'lookup'; s.onload = res; document.body.append(s); }));
      await page.evaluate(() => { TOOLUSE.use(); TOOLUSE.use(); }); await page.waitForTimeout(300);
      const out = await page.evaluate(() => window.__out || []), t = out.filter(x => x[1] === 'teacher_use'), p = out.filter(x => x[1] === 'plays');
      ok(t.length === n && p.length === dev, 'usage.js・' + name, out);
      if(n) ok(t[0][0] === 'subscription-48d3c' && JSON.stringify(t[0][2]) === '{"uid":"t1","item":"tool_lookup","at":"TS"}', '寫入內容正確', t[0]);
      if(!flag) ok(!asked.some(u => u.includes('/11.10.0/')), '沒有記號就不多載入');
      await ctx.close();
    }
  }
  console.log('\\n[遊戲接上老師使用紀錄]');
  {
    const GD = process.env.GAMES_DIR || path.join(ROOT, '..');
    for(const [dir, id] of [['corre', 'corre'], ['pop-colores-numeros', 'colores'], ['compara-y-adivina', 'bbk'], ['el-dragon-de-tinta', 'dragon'], ['practica-de-ba-oracion', 'ba'], ['practica-de-bei-oracion', 'bei'], ['cuidado-con-el-rayo', 'rayo']]){
      if(!fs.existsSync(path.join(GD, dir, 'index.html'))){ console.log('  （沒有 ' + dir + '，跳過）'); continue; }
      for(const flag of ['t1', '']){
        const ctx = await browser.newContext(), page = await ctx.newPage(), asked = [];
        await page.route('**/*', r => { const u = new URL(r.request().url()); asked.push(u.href);
          if(u.pathname === '/profesor/js/usage.js') return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(ROOT, 'js/usage.js'), 'utf8') });
          if(u.hostname === 'wangchiapin.github.io'){ let f = path.join(GD, decodeURIComponent(u.pathname)); if(f.endsWith('/')) f += 'index.html'; return fs.existsSync(f) ? r.fulfill({ contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); }
          const b = u.pathname.includes('firebasejs') && u.pathname.split('/').pop(), head = { 'access-control-allow-origin': '*' };
          if(b === 'firebase-app.js') return r.fulfill({ contentType: 'application/javascript', headers: head, body: 'export const getApps=()=>[];export const initializeApp=(c,n)=>({p:c.projectId,name:n||"[DEFAULT]"});' });
          if(b === 'firebase-auth.js') return r.fulfill({ contentType: 'application/javascript', headers: head, body: 'export const getAuth=a=>({currentUser:a.p==="subscription-48d3c"?{uid:"t1"}:{uid:"dev",isAnonymous:true},authStateReady:async()=>{}});export const signInAnonymously=async()=>{};export const onAuthStateChanged=()=>{};' });
          if(b === 'firebase-firestore.js') return r.fulfill({ contentType: 'application/javascript', headers: head, body: 'export const getFirestore=a=>a;export const serverTimestamp=()=>"TS";export const doc=(d,c)=>({p:d.p,c});export const collection=(d,c)=>({p:d.p,c});export const setDoc=async()=>{};export const updateDoc=async()=>{};export const addDoc=async(r,v)=>{(window.__out=window.__out||[]).push([r.p,r.c,v]);return {id:"x"}};' });
          return r.abort(); });
        await page.addInitScript(f => { if(f) localStorage.setItem('profesor.teacher', f); }, flag);
        await page.goto('https://wangchiapin.github.io/' + dir + '/'); await page.waitForFunction(() => !!window.HGPlays); await page.waitForTimeout(400);
        await page.evaluate(() => HGPlays.start('test', '小明')); await page.waitForTimeout(400);
        const out = await page.evaluate(() => window.__out || []), t = out.filter(x => x[1] === 'teacher_use'), p = out.filter(x => x[1] === 'plays');
        if(flag) ok(t.length === 1 && t[0][2].item === 'game_' + id && t[0][2].uid === 't1' && p.length === 1 && await page.evaluate(() => typeof TEACHPLAY === 'function'), dir + '：老師開始一局記 1 次，原本的紀錄照舊', out);
        else ok(t.length === 0 && p.length === 1 && !asked.some(u => u.includes('/profesor/js/usage.js')), dir + '：學生不記、不多載入', out);
        await ctx.close();
      }
    }
  }
  console.log('\\n[使用次數]');
  {
    const td = new Date().toLocaleDateString('sv-SE'), old = '2026-10-25';
    const rec = (game, day, uid) => ({ game: 'tool_' + game, day, uid });
    const s0 = seed;
    seed = o => { const s = s0(o); s['memorma-24dab'] = { visits: { a: rec('pinyin', td, 'x'), b: rec('pinyin', old, 'y'), c: rec('pinyin', td, 'mine'), g: { game: 'corre', day: td, uid: 'x' }, h: { game: 'pop', day: old, uid: 'x' }, i: { game: 'mole', day: td, uid: 'x' } }, plays: { p1: { game: 'pop', day: td, uid: 'dev-abcd', startedAt: Date.now() - 12e4 }, p2: { game: 'compara', day: old, uid: 'y', startedAt: Date.parse(old) }, p3: { game: 'mole', day: td, uid: 'y', startedAt: Date.now() }, d: Object.assign(rec('bubble', td, 'dev-abcd'), { startedAt: Date.now() - 9e4 }), e: Object.assign(rec('bubble', td, 'dev-abcd'), { startedAt: Date.now() - 6e4 }), f: Object.assign(rec('bubble', td, 'mine'), { startedAt: Date.now() }) } }; return s; };
    for(const [w, h, label] of [[390, 844, '手機'], [1280, 800, '電腦']]){
      const { page, errors, ctx } = await open(browser, { user: BOSS, ls: { profesorLang: 'tc', 'ben-my-devices': JSON.stringify({ u: { mine: '電腦' }, c: {} }) }, hash: '#/admin/usage' });
      await page.setViewportSize({ width: w, height: h });
      await page.route('**/cadadiaunosminutos-share-zone/rank.js*', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.SHARE_DIR || path.join(ROOT, '..', 'cadadiaunosminutos-share-zone'), 'rank.js'), 'utf8') }));
      await page.waitForSelector('[data-act=admuview][data-k=all]'); await page.click('[data-act=admuview][data-k=all]'); await page.waitForSelector('.adm-use table, [data-act=admulogin]');
      if(await page.$('[data-act=admulogin]')){ await page.evaluate(u => { window.__GOOGLE = u; }, BOSS); await page.click('[data-act=admulogin]'); await page.waitForSelector('.adm-use table'); }
      const row = id => page.$$eval('.adm-use tr[data-tool=' + id + '] td', e => e.map(x => x.textContent).join());
      ok(await row('pinyin') === '1,1,2,0,0,0', label + '：開啟次數、不含我的裝置', await row('pinyin'));
      ok(await row('bubble') === '0,0,0,2,2,2', label + '：使用次數', await row('bubble'));
      { const l = await page.$$eval('.tu-recent .tu-log', e => e.map(x => x.innerText.replace(/\\s+/g, ' '))); ok(l.length === 3 && l[0].includes('泡泡字詞') && l[0].includes('裝置 …abcd') && l[0].includes('2 次') && l[1].includes('色數') && l[1].includes('1 局') && l[2].includes('比比看'), label + '：所有人也有最近使用、不含我的裝置', l);
        ok(!(await text(page, '#adminCard')).includes('每台裝置每天算一次'), label + '：所有人的說明拿掉了'); }
      ok(await row('colores') === '0,0,1,1,1,1' && await row('bbk') === '0,0,0,0,0,1' && await row('corre') === '1,1,1,0,0,0', label + '：遊戲的次數（代號有對上）', [await row('colores'), await row('bbk'), await row('corre')]);
      ok((await page.$$('.adm-use tbody tr[data-tool]')).length === 12 && await noOverflow(page), label + '：五個工具＋七個遊戲、沒有橫向捲動');
      await page.click('[data-act=admureload]'); await page.waitForSelector('.adm-use table'); ok(await row('bubble') === '0,0,0,2,2,2', label + '：重新整理不會重複算', await row('bubble'));
      await page.waitForSelector('[data-act=admureload]:not([disabled])');
      ok((await page.evaluate(() => !!localStorage.getItem('profesor.usageAll'))), label + '：所有人的結果有記在瀏覽器');
      // 再打開一次、讓讀取卡住：先看到上次的結果
      await page.route('**/cadadiaunosminutos-share-zone/rank.js*', r => r.fulfill({ contentType: 'application/javascript', body: 'export const sync=()=>new Promise(()=>{});' }));
      await page.reload(); await page.waitForSelector('[data-act=admuview][data-k=all]'); await page.click('[data-act=admuview][data-k=all]'); await page.waitForSelector('#admuProg');
      if(await page.$('.adm-use table')) ok(await row('bubble') === '0,0,0,2,2,2' && (await text(page, '#admuProg')).includes('更新中') && await page.$eval('[data-act=admureload]', b => b.disabled), label + '：更新中先顯示上次的結果、按鈕停用');
      else ok(false, label + '：沒有先顯示上次的結果');
      await shot(page, label + '_usage');
      ok(errors.length === 0, label + '：沒有錯誤', errors); await ctx.close();
    }
    // 我的裝置的雲端備份：這裡只讀；本機沒有待上傳的改動就以雲端為準，有就不蓋掉
    { const s1 = seed; seed = o => { const s = s1(o); s['memorma-24dab'].admin_prefs = { devices: { u: { mine: '電腦' }, c: {} } }; return s; };
      for(const [dirty, label, want] of [[false, '雲端清單帶進來', '1,1,2,0,0,0'], [true, '本機有待上傳的改動就不蓋掉', '2,2,3,0,0,0']]){
        const ls = { profesorLang: 'tc', 'ben-my-devices': JSON.stringify({ u: {}, c: {} }) }; if(dirty) ls['ben-my-devices-dirty'] = '1';
        const { page, errors, ctx } = await open(browser, { user: BOSS, ls, hash: '#/admin/usage' });
        await page.route('**/cadadiaunosminutos-share-zone/rank.js*', r => r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(process.env.SHARE_DIR || path.join(ROOT, '..', 'cadadiaunosminutos-share-zone'), 'rank.js'), 'utf8') }));
        await page.waitForSelector('[data-act=admuview][data-k=all]'); await page.click('[data-act=admuview][data-k=all]'); await page.waitForSelector('.adm-use table, [data-act=admulogin]');
        if(await page.$('[data-act=admulogin]')){ await page.evaluate(u => { window.__GOOGLE = u; }, BOSS); await page.click('[data-act=admulogin]'); await page.waitForSelector('.adm-use table'); }
        const got = await page.$$eval('.adm-use tr[data-tool=pinyin] td', e => e.map(x => x.textContent).join());
        ok(got === want, '我的裝置雲端備份：' + label, got);
        ok(errors.length === 0, '我的裝置雲端備份：沒有錯誤', errors); await ctx.close();
      }
      seed = s1; }
    seed = s0;
  }
  await browser.close(); server.close();
  console.log('\\n通過 ' + pass + '，失敗 ' + fail); process.exit(fail ? 1 : 0);
});`;
const m = new Module(path.join(__dirname, '_admin.js'), module); m.filename = m.id; m.paths = module.paths; m._compile(src, m.filename);
