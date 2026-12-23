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
    await page.click('.side [data-r=admin]'); await page.waitForSelector('.adm-item');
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
  for(const [label, user] of [['一般老師', TEACH], ['同信箱但沒驗證', Object.assign({}, BOSS, { emailVerified: false })]]){
    console.log('\\n[' + label + ']');
    const { page, errors, ctx } = await open(browser, { user });
    await page.waitForSelector('.side');
    ok(!(await text(page, '.side')).includes('管理後台'), '看不到管理後台');
    await page.goto(BASE + '/index.html#/admin'); await page.waitForSelector('.side');
    ok(!(await page.$('#adminCard')) && !!(await page.$('#homeGames')), '直接打網址也只看到首頁');
    ok(!(await page.evaluate(t => window.__reads[t + ':fb'], T)) && errors.length === 0, '沒有錯誤', errors); await ctx.close();
  }
  await browser.close(); server.close();
  console.log('\\n通過 ' + pass + '，失敗 ' + fail); process.exit(fail ? 1 : 0);
});`;
const m = new Module(path.join(__dirname, '_admin.js'), module); m.filename = m.id; m.paths = module.paths; m._compile(src, m.filename);
