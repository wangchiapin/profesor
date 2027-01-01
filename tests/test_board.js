// 留言板與寄信測試（Playwright + 模擬 Firebase）。用法：node tests/test_board.js [截圖資料夾]
let chromium; try{ ({ chromium } = require('playwright')); }catch(e){ ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..');
const MOCK = fs.readFileSync(path.join(__dirname, 'firebase-mock.js'), 'utf8');
const SHOT = process.argv[2] || null; if(SHOT) fs.mkdirSync(SHOT, { recursive: true });
let pass = 0, fail = 0;
function ok(c, name, extra){ if(c){ pass++; console.log('  ✓', name); } else { fail++; console.log('  ✗', name, extra !== undefined ? '→ ' + JSON.stringify(extra) : ''); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css', '.webp': 'image/webp' };
// 比比看的學習單會讀遊戲那邊的 engine.js／worksheet.js／人物圖：/compara-y-adivina/ 對到旁邊的資料夾（或用 BBK_DIR 指定）
const CORRE_DIR = process.env.CORRE_DIR || path.join(ROOT, '..', 'corre');
const RAYO_DIR = process.env.RAYO_DIR || path.join(ROOT, '..', 'cuidado-con-el-rayo');
const BBK_DIR = process.env.BBK_DIR || path.join(ROOT, '..', 'compara-y-adivina');
// 公開句庫每天都會增加句子（corre 的 bank/A1／A2／B1.json），所以測試的「共幾句」不寫死，直接讀 corre 資料夾裡實際的句數
const BANK_N = {};
for(const L of ['A1', 'A2', 'B1']) BANK_N[L] = JSON.parse(fs.readFileSync(path.join(CORRE_DIR, 'bank', L + '.json'), 'utf8')).sentences.length;
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if(url.startsWith('/compara-y-adivina/')){
    const g = path.normalize(path.join(BBK_DIR, url.slice('/compara-y-adivina/'.length)));
    if(!g.startsWith(BBK_DIR) || !fs.existsSync(g)){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(g)] || 'application/octet-stream' }); return fs.createReadStream(g).pipe(res);
  }
  let f = path.normalize(path.join(ROOT, url));
  if(fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if(!f.startsWith(ROOT) || !fs.existsSync(f)){ res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const T = 'subscription-48d3c';
const CID = 'class0000aaaa', CID2 = 'class0000bbbb';
const TEACH = { uid: 'u1', email: 'teacher@example.com', displayName: 'T', isAnonymous: false };
const hx = n => ('0000000000000000' + n.toString(16)).slice(-16);
const day = 86400000;
function qs(n, firstOk){ return Array.from({ length: n }, (_, i) => ({ t: ['pick', 'tf', 'decode'][i % 3], d: ['height', 'age', 'hair'][i % 3], f: ['BI', 'MEI', 'SAME'][i % 3], p: i % 2 ? -1 : 1, ok: true, f1: i < firstOk, ids: ['P01', 'P02'], tv: i % 2 === 0 })); }
function seed({ pro = true, expired = false, nocls = false, bbk = null, plan = null, maint = null, rayo = null, toolsOpen = null, configs = null } = {}){
  const s = { [T]: {
    classes: nocls ? {} : { [CID]: { owner: 'u1', slot: 0, name: '週三班', showBoard: false, updatedAt: 1 }, [CID2]: { owner: 'u1', slot: 1, name: '週五班', showBoard: true, updatedAt: 1 } },
    teacher_classes: nocls ? {} : { u1: { slots: { '0': CID, '1': CID2 }, updatedAt: 1 } },
    teacher_banks: { u1: { slots: { '0': 'bank00001111' }, updatedAt: 1 } },
    ...(rayo ? { rayo_sets: { u1: rayo } } : {}),
    shared_banks: { bank00001111: { owner: 'u1', slot: 0, name: '點飲料', speed: 'normal', script: 'trad', boss: true, pro: false, updatedAt: 1,
      sentences: [{ trad: ['你', '好'], simp: ['你', '好'], pinyin: ['nǐ', 'hǎo'], es: 'Hola', en: 'Hello' }, { trad: ['我', '要', '一杯', '紅茶'], simp: ['我', '要', '一杯', '红茶'], pinyin: ['wǒ', 'yào', 'yì bēi', 'hóng chá'], es: 'Quiero un té negro.', en: '' }] } },
    site_content: { corre_pack_food: { kind: 'corre_pack', order: 1, name: { zh: '食物', es: 'Comida' }, desc: { zh: '吃東西', es: 'Comer' },
      sentences: [{ trad: ['我', '吃', '飯'], simp: ['我', '吃', '饭'], pinyin: ['wǒ', 'chī', 'fàn'], es: 'Como.', en: 'I eat.' }, { trad: ['你', '好'], simp: ['你', '好'], pinyin: ['nǐ', 'hǎo'], es: 'Hola', en: 'Hello' }] } },
    teacher_configs: { u1: { items: [
      { id: 'a1', cfg: { name: '百位數', mode: 'A', rows: 4, cols: 4, hearts: 5, ids: ['red', 'blue'], range: 999 }, sid: 'cfg000011112' },
      { id: 'a2', cfg: { name: '小數字', mode: 'B', rows: 3, cols: 3, hearts: 3, ids: ['red', 'blue'], range: 999 } } ], updatedAt: 1 } },
    class_scores: {
      [CID + '_corre_pool_' + hx(1)]: { cid: CID, owner: 'u1', game: 'corre', k: 'pool', h: hx(1), nick: 'Ana', best: 900, plays: 3, lastAt: Date.now() - 1 * day, extra: { sent: 12, diff: 'normal' } },
      [CID + '_corre_bank00001111_' + hx(2)]: { cid: CID, owner: 'u1', game: 'corre', k: 'bank00001111', h: hx(2), nick: 'Beto', best: 400, plays: 5, lastAt: Date.now() - 40 * day, extra: { sent: 6, diff: 'dificil' } },
      [CID + '_colores_cfg000011112_' + hx(1)]: { cid: CID, owner: 'u1', game: 'colores', k: 'cfg000011112', h: hx(1), nick: 'Ana', best: 640, plays: 2, lastAt: Date.now() - 2 * day, extra: { secs: 83, cleared: 1 } },
      [CID2 + '_corre_pool_' + hx(9)]: { cid: CID2, owner: 'u1', game: 'corre', k: 'pool', h: hx(9), nick: 'Zoe', best: 100, plays: 1, lastAt: Date.now(), extra: { sent: 2, diff: 'facil' } },
      [CID + '_corre_pool_' + hx(3)]: { cid: CID, owner: 'u2', game: 'corre', k: 'pool', h: hx(3), nick: '別人老師的學生', best: 5, plays: 1, lastAt: Date.now(), extra: { sent: 1, diff: 'facil' } }
    },
    class_plays: {
      p1: { cid: CID, owner: 'u1', game: 'bbk', h: hx(1), nick: 'Ana', at: Date.now() - 1 * day, th: 'people', lv: 1, rg: '', score: 90, max: 100, qs: qs(10, 8) },
      p2: { cid: CID, owner: 'u1', game: 'bbk', h: hx(1), nick: 'Ana', at: Date.now() - 3 * day, th: 'people', lv: 2, rg: 'd=height,age&t=pick&n=10', score: 70, max: 100, qs: qs(10, 5) },
      p3: { cid: CID, owner: 'u1', game: 'bbk', h: hx(2), nick: 'Beto', at: Date.now() - 45 * day, th: 'people', lv: 1, rg: '', score: 50, max: 100, qs: qs(10, 3) },
      p4: { cid: CID2, owner: 'u1', game: 'bbk', h: hx(9), nick: 'Zoe', at: Date.now(), th: 'people', lv: 1, rg: '', score: 100, max: 100, qs: qs(10, 10) },
      p5: { cid: CID, owner: 'u2', game: 'bbk', h: hx(3), nick: '別人老師的學生', at: Date.now(), th: 'people', lv: 1, rg: '', score: 10, max: 100, qs: qs(10, 1) }
    },
    site_members: {}, site_plans: {} },
    'corre-d16da': { mandarinRunnerSentences: Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['p' + i, { rand: i / 30,
      trad: ['我', '有', String.fromCharCode(0x4e00 + i * 7)], simp: ['我', '有', String.fromCharCode(0x4e00 + i * 7)], pinyin: ['wǒ', 'yǒu', 'x'], es: 'Tengo ' + i, en: 'I have ' + i }])) } };
  if(pro) s[T].site_plans.u1 = { plan: 'year', expiresAt: Date.now() + (expired ? -1 : 1) * 30 * day };
  if(plan) s[T].site_plans.u1 = { plan: plan[0], expiresAt: Date.now() + plan[1] };
  if(maint) s[T].portalStatus = Object.fromEntries(maint.map(g => ['center-' + g, { off: true }]));
  if(toolsOpen) s[T].portalStatus = Object.assign(s[T].portalStatus || {}, Object.fromEntries(toolsOpen.map(g => ['center-' + g, { off: false }])));
  if(bbk) s[T].bbk_sets = { u1: { items: bbk, updatedAt: 1 } };
  if(configs !== null) s[T].teacher_configs.u1.items.splice(configs);
  return s;
}
async function open(browser, { seedOpt, user = TEACH, ls = {}, hash = '' } = {}){
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, acceptDownloads: true });
  const page = await ctx.newPage(); const errors = []; page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if(m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('dialog', d => d.accept());
  await page.route('**/*', r => {
    const u = r.request().url();
    if(u.startsWith('http://localhost')) return r.continue();
    if(u === 'https://wangchiapin.github.io/corre/manager/gt-readings.json'){ if(global.GT_FAIL) return r.fulfill({ status: 500, body: '' }); const f = path.join(CORRE_DIR, 'manager', 'gt-readings.json'); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); }
    if(u.includes('gstatic.com/firebasejs')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    if(LIBS && u.includes('cdn.jsdelivr.net/npm/opencc-js')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: LIBS.opencc });
    if(LIBS && u.includes('cdn.jsdelivr.net/npm/pinyin-pro')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: LIBS.pinyin });
    if(u.includes('api.mymemory.translated.net')){ const q = new URL(u).searchParams; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ responseData: { translatedText: '[' + q.get('langpair').slice(-2) + '] ' + q.get('q') } }) }); }
    { const m = u.match(/^https:\/\/wangchiapin\.github\.io\/corre\/bank\/([A-Za-z0-9]+\.json)$/);   // 公開句庫：讀本機 corre 資料夾（CORRE_DIR 可指定）
      if(m){ const f = path.join(CORRE_DIR, 'bank', m[1]); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: 'no' }); } }
    { if(u === 'https://wangchiapin.github.io/Cuidado-con-el-rayo/data/words.json'){ const f = path.join(RAYO_DIR, 'data', 'words.json'); return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: 'no' }); } }   // 天打雷劈內建字庫：讀本機 cuidado-con-el-rayo 資料夾（RAYO_DIR 可指定）
    return r.abort();
  });
  await page.addInitScript(`window.__SEED=${JSON.stringify(seedOpt || seed())};try{if(localStorage.getItem("profesorAllLangs")===null)localStorage.setItem("profesorAllLangs","1")}catch(e){};try{if(localStorage.getItem("profesorSheets")===null)localStorage.setItem("profesorSheets","1")}catch(e){};window.__USER=${JSON.stringify(user)};window.__GOOGLE=${JSON.stringify(TEACH)};` +
    Object.entries(ls).map(([k, v]) => `try{localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)})}catch(e){}`).join(''));
  await page.addInitScript(MOCK);
  await page.goto(BASE + '/index.html' + hash);
  return { page, errors, ctx };
}

const ADMIN = { uid: 'adm', email: 'a2224907@gmail.com', emailVerified: true, displayName: 'Ben', isAnonymous: false };
const LIBS = null;
const text = (p, s) => p.locator(s).innerText();
const writes = p => p.evaluate(() => window.__writes);
function base(){
  const s = seed();
  s[T].site_members = { u1: { email: 'teacher@example.com', name: 'Ana', createdAt: 3 }, u2: { email: 'old@example.com', name: '', createdAt: 2 }, u3: { email: 'free@example.com', name: 'Free', createdAt: 1 }, adm: { email: ADMIN.email, name: 'Ben', createdAt: 0 } };
  s[T].site_plans = { u1: { plan: 'trial', expiresAt: Date.now() + 5 * day }, u2: { plan: 'month', expiresAt: Date.now() - day } };
  s[T].board_posts = { a1: { uid: 'adm', name: 'Ben', message: '公告內容', admin: true, pinned: true, createdAt: 1000 }, m1: { uid: 'u9', name: '別人', message: '<img src=x onerror=alert(1)> 請問', createdAt: 2000 } };
  s[T].mail_queue = {};
  s[T].mail_status = { quota: { left: 80, at: Date.now() } };
  return s;
}
const dbGet = (p, c) => p.evaluate(([c]) => { const out = []; return firebase.firestore().collection(c).get().then(s => { s.docs.forEach(d => out.push(Object.assign({ id: d.id }, d.data()))); return out; }); }, [c]);

(async () => {
  await new Promise(r => server.listen(0, r));
  global.BASE = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch();
  const shot = async (p, n) => { if(SHOT) await p.screenshot({ path: path.join(SHOT, n + '.png'), fullPage: true }); };

  console.log('老師：留言板');
  let { page, errors } = await open(browser, { seedOpt: base(), hash: '#/board' });
  await page.click('[data-act="lang"][data-k="tc"]').catch(() => {});
  await page.waitForSelector('#boardCard .bd-post');
  let t = await text(page, '#boardCard');
  ok(t.includes('公告內容') && t.includes('📌') && t.indexOf('公告內容') < t.indexOf('請問'), '公告在最上面');
  ok(t.includes('<img src=x'), '留言內容不會被當成 HTML');
  ok(await page.locator('[data-act="bdhide"], [data-act="bdpin"], [data-act="bdreply"], [data-act="bddel"]').count() === 0, '老師看不到別人留言的任何管理按鈕');
  await page.click('[data-act="bdwrite"]');
  ok(await page.inputValue('#bdName') === 'T', '暱稱預設帳號名稱');
  ok(await page.locator('#bdPin').count() === 0, '老師沒有公告選項');
  await page.click('.modal.bd [data-m="send"]');
  ok((await text(page, '#bdSt')).length > 0, '空白內容不能送');
  await page.fill('#bdName', '小王'); await page.fill('#bdText', '大家好\n第二行');
  await page.click('.modal.bd [data-m="send"]');
  await page.waitForSelector('.modal.bd', { state: 'detached' });
  await page.waitForSelector('text=小王');
  let posts = await dbGet(page, 'board_posts');
  const mine = posts.find(x => x.name === '小王');
  ok(mine && mine.uid === 'u1' && !('email' in mine) && mine.message === '大家好\n第二行', '寫入內容正確、沒有 email', mine);
  ok(await page.locator('[data-act="bddel"]').count() === 1, '只有自己的留言有刪除');
  await shot(page, 'board-teacher');
  await page.click('[data-act="bddel"]');
  await page.waitForSelector('text=小王', { state: 'detached' });
  ok((await dbGet(page, 'board_posts')).length === 2, '刪掉自己的留言');
  ok(await page.locator('.side [data-r="board"].on').count() === 1 && await page.locator('[data-act="feedback"]').count() === 1, '側邊有留言板、意見回饋還在');
  ok(!errors.length, '沒有錯誤', errors);
  await page.context().close();

  console.log('管理員：留言板');
  ({ page, errors } = await open(browser, { seedOpt: base(), user: ADMIN }));
  await page.click('.side [data-r="board"]');
  await page.waitForSelector('#boardCard .bd-post');
  await page.click('.bd-post[data-id="m1"] [data-act="bdreply"]');
  await page.fill('#bdText', '可以的'); await page.click('.modal.bd [data-m="send"]');
  await page.waitForSelector('.bd-reply');
  ok((await text(page, '.bd-post[data-id="m1"]')).includes('可以的'), '回覆顯示在留言下面');
  await shot(page, 'board-admin');
  await page.click('.bd-post[data-id="m1"] [data-act="bdpin"]');
  await page.waitForFunction(() => /取消置頂/.test(document.querySelector('.bd-post[data-id="m1"]').innerText));
  ok(true, '置頂');
  await page.click('.bd-post[data-id="m1"] [data-act="bdhide"]');
  await page.waitForSelector('[data-act="bdhidden"]');
  ok((await dbGet(page, 'board_posts')).length === 1 && (await dbGet(page, 'board_hidden')).length === 1, '隱藏＝搬到 board_hidden');
  await page.click('[data-act="bdhidden"]'); await page.click('[data-act="bdshow"]');
  await page.waitForSelector('[data-act="bdhidden"]', { state: 'detached' });
  posts = await dbGet(page, 'board_posts');
  ok(posts.length === 2 && posts.find(x => x.id === 'm1').reply === '可以的', '取消隱藏後回覆還在');
  await page.click('[data-act="bdwrite"]'); await page.fill('#bdText', '新公告'); await page.check('#bdPin'); await page.click('.modal.bd [data-m="send"]');
  await page.waitForSelector('text=新公告');
  const np = (await dbGet(page, 'board_posts')).find(x => x.message === '新公告');
  ok(np.pinned === true && np.admin === true && np.name === 'Ben', '管理員發公告');
  ok(!errors.length, '沒有錯誤', errors);

  console.log('管理員：寄信');
  await page.click('.side [data-r="admin"]');
  await page.click('[data-act="admtab"][data-k="mail"]');
  await page.waitForSelector('text=還沒寄過信');
  let g = await page.locator('[data-act="mailto"]').allInnerTexts();
  ok(g.join() === '全部 3,訂閱者 1,非訂閱者 2,自己勾選', '人數：試用算訂閱、到期算非訂閱、不含自己', g);
  await page.waitForFunction(() => /今天還能寄 80 人/.test(document.querySelector('#mailCount').innerText));
  ok(true, '顯示今天還能寄幾人');
  await page.click('[data-act="mailsend"]');
  ok((await text(page, '.adm-msg')).includes('主旨'), '沒主旨不能寄');
  await page.fill('#mailSubject', '新年快樂'); await page.fill('#mailBody', '內容一');
  await page.click('[data-act="mailtest"]');
  await page.waitForSelector('text=測試信已排入');
  let q = await dbGet(page, 'mail_queue');
  ok(q.length === 1 && q[0].to.join() === ADMIN.email && q[0].test === true, '測試信只寄給自己', q);
  ok(await page.inputValue('#mailSubject') === '新年快樂', '測試後內容保留');
  await page.click('[data-act="mailto"][data-k="free"]'); await page.click('[data-act="mailsend"]');
  await page.waitForSelector('text=已排入 2 封');
  q = await dbGet(page, 'mail_queue');
  const real = q.find(x => !x.test);
  ok(real.to.slice().sort().join() === 'free@example.com,old@example.com' && real.status === 'pending' && real.total === 2, '非訂閱者名單', real);
  await page.fill('#mailSubject', '第二封'); await page.fill('#mailBody', '內容二');
  await page.click('[data-act="mailto"][data-k="pick"]');
  await page.fill('[data-mailq]', 'teach');
  ok(await page.locator('[data-mailpick]').count() === 1, '搜尋');
  await page.check('[data-mailpick="teacher@example.com"]');
  await page.fill('[data-mailq]', '');
  await page.check('[data-mailpick="free@example.com"]');
  ok((await text(page, '#mailCount')).includes('寄給 2 人'), '勾選人數');
  await shot(page, 'mail');
  await page.click('[data-act="mailsend"]');
  await page.waitForSelector('text=已排入 2 封');
  await page.waitForFunction(() => document.querySelectorAll('[data-act="mailcancel"]').length === 3);
  ok(true, '寄信紀錄 3 筆');
  await page.locator('[data-act="mailcancel"]').first().click();
  await page.waitForFunction(() => document.querySelectorAll('[data-act="mailcancel"]').length === 2);
  ok((await dbGet(page, 'mail_queue')).length === 2, '取消寄送');
  ok(!errors.length, '沒有錯誤', errors);
  await page.context().close();

  console.log('老師進不了寄信、讀不到佇列');
  ({ page, errors } = await open(browser, { seedOpt: base(), hash: '#/admin/mail' }));
  await page.waitForTimeout(400);
  ok(await page.locator('#mailSubject').count() === 0, '老師看不到寄信畫面');
  const denied = await page.evaluate(() => firebase.firestore().collection('mail_queue').get().then(() => false, () => true));
  ok(denied, '讀 mail_queue 被拒絕（模擬規則）');
  await page.context().close();

  await browser.close(); server.close();
  console.log(`\n通過 ${pass}，失敗 ${fail}`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
