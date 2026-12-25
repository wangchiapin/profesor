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
  console.log('\\n[使用次數]');
  {
    const td = new Date().toLocaleDateString('sv-SE'), old = '2020-01-01';
    const rec = (game, day, uid) => ({ game: 'tool_' + game, day, uid });
    const s0 = seed;
    seed = o => { const s = s0(o); s['memorma-24dab'] = { visits: { a: rec('pinyin', td, 'x'), b: rec('pinyin', old, 'y'), c: rec('pinyin', td, 'mine'), g: { game: 'corre', day: td, uid: 'x' } }, plays: { d: rec('bubble', td, 'x'), e: rec('bubble', td, 'x'), f: rec('bubble', td, 'mine') } }; return s; };
    for(const [w, h, label] of [[390, 844, '手機'], [1280, 800, '電腦']]){
      const { page, errors, ctx } = await open(browser, { user: BOSS, ls: { profesorLang: 'tc', 'ben-my-devices': JSON.stringify({ u: { mine: '電腦' }, c: {} }) }, hash: '#/admin/usage' });
      await page.setViewportSize({ width: w, height: h });
      await page.waitForSelector('.adm-use table, [data-act=admulogin]');
      if(await page.$('[data-act=admulogin]')){ await page.evaluate(u => { window.__GOOGLE = u; }, BOSS); await page.click('[data-act=admulogin]'); await page.waitForSelector('.adm-use table'); }
      const row = id => page.$$eval('.adm-use tr[data-tool=' + id + '] td', e => e.map(x => x.textContent).join());
      ok(await row('pinyin') === '1,1,2,0,0,0', label + '：開啟次數、不含我的裝置', await row('pinyin'));
      ok(await row('bubble') === '0,0,0,2,2,2', label + '：使用次數', await row('bubble'));
      ok((await page.$$('.adm-use tbody tr')).length === 5 && await noOverflow(page), label + '：五個工具、沒有橫向捲動');
      await shot(page, label + '_usage');
      ok(errors.length === 0, label + '：沒有錯誤', errors); await ctx.close();
    }
    seed = s0;
  }
  await browser.close(); server.close();
  console.log('\\n通過 ' + pass + '，失敗 ' + fail); process.exit(fail ? 1 : 0);
});`;
const m = new Module(path.join(__dirname, '_admin.js'), module); m.filename = m.id; m.paths = module.paths; m._compile(src, m.filename);
