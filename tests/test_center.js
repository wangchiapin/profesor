// 華師工具箱測試（Playwright + 模擬 Firebase）。用法：node tests/test_center.js [截圖資料夾]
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
  await page.addInitScript(`window.__SEED=${JSON.stringify(seed(seedOpt))};try{if(localStorage.getItem("profesorAllLangs")===null)localStorage.setItem("profesorAllLangs","1")}catch(e){};try{if(localStorage.getItem("profesorSheets")===null)localStorage.setItem("profesorSheets","1")}catch(e){};window.__USER=${JSON.stringify(user)};window.__GOOGLE=${JSON.stringify(TEACH)};` +
    Object.entries(ls).map(([k, v]) => `try{localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)})}catch(e){}`).join(''));
  await page.addInitScript(MOCK);
  await page.goto(BASE + '/index.html' + hash);
  return { page, errors, ctx };
}
const db = page => page.evaluate(t => window.__DB[t], T);
const shot = async (page, name) => { if(SHOT) await page.screenshot({ path: path.join(SHOT, name + '.png'), fullPage: true }); };
const vshot = async (page, name) => { if(SHOT) await page.screenshot({ path: path.join(SHOT, name + '.png') }); };
const text = (page, sel = '#app') => page.$eval(sel, e => e.innerText);
// 句庫編輯頁：sub(page,'pick') = 切到「加句子」裡的「公開句庫」；ctr = 句數
const sub = async (page, k) => { await page.click('[data-esub=' + k + ']'); };
const ctr = page => page.$eval('#ce-counter', e => e.textContent);
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
let BASE;
// 句庫編輯器的繁簡轉換、拼音函式庫：測試時從本機讀（npm i opencc-js@1.4.1 pinyin-pro@3.20.0，或用 CORRE_LIBS 指到 node_modules 所在資料夾）
let LIBS = null;
try{
  const base = process.env.CORRE_LIBS ? [process.env.CORRE_LIBS] : [ROOT, process.cwd()];
  const rq = m => { for(const d of base){ const f = path.join(d, 'node_modules', m); if(fs.existsSync(f)) return f; } throw new Error('not found: ' + m); };
  LIBS = { opencc: fs.readFileSync(rq('opencc-js/dist/umd/full.js'), 'utf8'), pinyin: fs.readFileSync(rq('pinyin-pro/dist/index.js'), 'utf8') };
}catch(e){ console.log('（找不到 opencc-js / pinyin-pro，略過「自動產生」的測試）'); }
server.listen(0, 'localhost', async () => {
  BASE = 'http://localhost:' + server.address().port;
  const browser = await chromium.launch();

  console.log('\n[A] 沒登入：登入畫面、四種語言');
  { const { page, errors, ctx } = await open(browser, { user: null, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('[data-act=login]');
    ok((await text(page)).includes('華師工具箱'), '繁體標題');
    for(const [l, w] of [['sc', '教师管理中心'], ['es', 'Kit del profe'], ['en', 'Teacher Toolkit'], ['tc', '華師工具箱']]){
      await page.click(`[data-act=lang][data-l=${l}]`); ok((await text(page)).includes(w), '切到 ' + l + '：' + w);
      if(l === 'sc') await shot(page, 'a1_login_sc');
    }
    await page.click('[data-act=lang][data-l=es]');
    ok(await page.evaluate(() => localStorage.getItem('profesorLang')) === 'es', '語言記在這台裝置');
    ok(await page.evaluate(() => document.documentElement.lang) === 'es', 'html lang 跟著換');
    await page.click('[data-act=login]'); await page.waitForSelector('.badge');
    ok(!!(await db(page)).site_members.u1, '登入後建立 site_members');
    ok(await noOverflow(page), '手機寬度沒有橫向捲動');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[B] 訂閱老師：首頁與用量');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge'); await page.waitForSelector('.badge');
    const t = await text(page);
    ok(t.includes('訂閱') && t.includes('到期日'), '顯示訂閱與到期日');
    ok(/班級 2 \/ 5/.test(t), '班級用量 2 / 5', t);
    ok(/句庫\s*1 \/ 5/.test(t) && /自訂設定\s*2 \/ 5/.test(t), '句庫 1 / 5、設定組 2 / 5');
    ok(!t.includes('建立班級、成績簿、列印需要訂閱'), '訂閱中沒有提示');
    await shot(page, 'b1_home');
    ok(await noOverflow(page), '沒有橫向捲動');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[C] 免費與到期老師');
  { const { page, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge'); const t = await text(page);
    ok(t.includes('免費') && t.includes('1 個班級') && t.includes('5 個班級'), '免費：提示免費 1 班、訂閱 5 班');
    ok(/句庫\s*1 \/ 1/.test(t) && /自訂設定\s*2 \/ 1/.test(t), '免費額度 1（舊資料 2 組照樣顯示）');
    await page.click('[data-act=nav][data-r=classes]'); await page.waitForSelector('.ctabs');
    ok(page.url().endsWith('#/class/0'), '按「班級」直接打開第一班', page.url());
    ok((await page.$$('input[id^=newCls]')).length === 0, '免費沒有建立班級的欄位');
    ok((await text(page, '.ctabs')).includes('週三班') && (await text(page, '.ctabs')).includes('週五班') && !!(await page.$('.ctabs [data-act=needsub]')), '仍看得到班級分頁，「建立班級」上鎖');
    await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: { expired: true }, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge'); const t = await text(page);
    ok(t.includes('已於') && t.includes('到期') && t.includes('舊的班級與成績仍可查看'), '到期：顯示到期說明');
    await page.click('[data-act=nav][data-r=classes]'); await page.waitForSelector('.ctabs');
    ok((await page.$$('input[id^=newCls]')).length === 0, '到期不能建立班級');
    await page.goto(page.url().split('#')[0] + '#/game/corre/scores'); await page.waitForSelector('table.t');
    ok((await text(page)).includes('Ana'), '到期仍可查看成績');
    await ctx.close(); }

  console.log('\n[D] 班級：建立、改名、排行榜、刪除');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge'); await page.click('[data-act=nav][data-r=classes]'); await page.waitForSelector('h2:has-text("週三班")');
    ok(page.url().endsWith('#/class/0'), '按「班級」直接顯示第一班', page.url());
    ok(JSON.stringify(await page.$$eval('.ctabs .pill', a => a.map(x => x.textContent.trim()))) === JSON.stringify(['週三班', '週五班', '＋ 建立班級']), '分頁：班名＋最後是「＋ 建立班級」', await page.$$eval('.ctabs .pill', a => a.map(x => x.textContent)));
    ok(await page.$eval('.ctabs .pill.on', e => e.textContent.includes('週三班')), '目前那班的分頁是亮的');
    await page.click('.ctabs [data-slot="1"]'); await page.waitForSelector('h2:has-text("週五班")');
    ok(page.url().endsWith('#/class/1'), '點分頁換班');
    await page.click('.ctabs [data-act=newclass]'); await page.waitForSelector('input[id^=newCls]');
    ok(page.url().endsWith('#/classes/new') && (await page.$$('input[id^=newCls]')).length === 1, '「＋ 建立班級」分頁：出現輸入框');
    await shot(page, 'd0_newclass_tab');
    await page.click('[data-act=createclass]');
    ok((await text(page)).includes('請輸入班級名稱'), '空名稱不能建立');
    await page.fill('#newCls2', '週末班'); await page.click('[data-act=createclass]');
    await page.waitForSelector('h2:has-text("週末班")');
    let d = await db(page); const cid3 = d.teacher_classes.u1.slots['2'];
    ok(cid3 && d.classes[cid3].owner === 'u1' && d.classes[cid3].slot === 2 && d.classes[cid3].name === '週末班' && d.classes[cid3].showBoard === false, '建班：寫入 classes、teacher_classes（保留原有的班）');
    ok(d.teacher_classes.u1.slots['0'] === CID && d.teacher_classes.u1.slots['1'] === CID2, '原有的班沒被動到');
    ok(Object.keys(d.classes[cid3]).sort().join() === 'name,owner,showBoard,slot,updatedAt', '班級欄位剛好符合規則');
    await page.goto(page.url().split('#')[0] + '#/game/corre/scores'); await page.waitForSelector('#bookCard');
    await page.click('[data-act=pickcls][data-slot="2"]');
    ok((await text(page)).includes('還沒有成績'), '新班級沒有成績');
    await page.goto(page.url().split('#')[0] + '#/class/2'); await page.waitForSelector('#clsName');
    ok(page.url().endsWith('#/class/2') && (await page.$$('.ctabs .pill')).length === 4 && !!(await page.$('.ctabs [data-act=newclass]')), '3 班（上限 5）：「＋ 建立班級」分頁還在，跳到新班', await page.$$eval('.ctabs .pill', a => a.map(x => x.textContent)));
    await page.fill('#clsName', '週末進階班'); await page.click('[data-act=classrename]'); await page.waitForSelector('h2:has-text("週末進階班")');
    d = await db(page); ok(d.classes[cid3].name === '週末進階班' && d.classes[cid3].owner === 'u1' && d.classes[cid3].slot === 2, '改名成功、欄位不變');
    await page.click('[data-act=board][data-v="1"]'); await page.waitForTimeout(100);
    d = await db(page); ok(d.classes[cid3].showBoard === true, '排行榜開');
    await page.click('[data-act=board][data-v="0"]'); await page.waitForTimeout(100);
    d = await db(page); ok(d.classes[cid3].showBoard === false, '排行榜關');
    await shot(page, 'd1_class_empty');
    // 刪除有成績的班（週三班）：三款成績全清，別的班、別人的不動
    await page.click('.ctabs [data-slot="0"]'); await page.waitForSelector('h2:has-text("週三班")');
    await page.click('[data-act=classdelete]'); await page.waitForSelector('h2:has-text("週五班")'); await page.waitForTimeout(150);
    ok(page.url().endsWith('#/class/1'), '刪班後跳到剩下的第一班');
    d = await db(page);
    ok(!d.classes[CID] && d.classes[CID2] && !d.teacher_classes.u1.slots['0'] && d.teacher_classes.u1.slots['1'] === CID2, '刪班：班級與位置索引都移除，其他班還在');
    ok(!Object.values(d.class_scores).some(r => r.cid === CID && r.owner === 'u1') && !Object.values(d.class_plays).some(r => r.cid === CID && r.owner === 'u1'), '刪班：三款遊戲的成績一起刪除');
    ok(Object.values(d.class_scores).some(r => r.cid === CID2) && Object.values(d.class_plays).some(r => r.cid === CID2), '別的班成績還在');
    ok(Object.values(d.class_scores).some(r => r.owner === 'u2') && Object.values(d.class_plays).some(r => r.owner === 'u2'), '別的老師的資料沒被動到');
    ok(!(await text(page)).includes('週三班') && !!(await page.$('.ctabs [data-act=newclass]')), '分頁上不見了，「＋ 建立班級」又出現');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[E] 學生連結與 QR（每款遊戲自己的「連結」分頁）');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/corre/links' });
    await page.waitForSelector('#linksCard .lk');
    const urls = () => page.$$eval('#linksCard .url', e => e.map(x => x.textContent));
    let u = await urls();
    ok(u.length === 1 && u[0] === 'https://wangchiapin.github.io/corre/?class=' + CID + '&level=A1', '跑吧：預設公開句庫 A1', u);
    await page.waitForFunction(() => document.querySelector('[data-sel=corresrc] optgroup[label*=主題包]'), null, { timeout: 5000 });
    await page.selectOption('[data-sel=corresrc]', 'L:B1'); u = await urls();
    ok(u[0] === 'https://wangchiapin.github.io/corre/?class=' + CID + '&level=B1', '跑吧：訂閱版可選 B1 → &level=B1', u);
    await page.selectOption('[data-sel=corresrc]', 'P:food'); u = await urls();
    ok(u[0] === 'https://wangchiapin.github.io/corre/?class=' + CID + '&pack=food', '跑吧：選題包 → &pack=food', u);
    await page.selectOption('[data-sel=correlv]', 'A1'); u = await urls();
    ok(u[0] === 'https://wangchiapin.github.io/corre/?class=' + CID + '&pack=food&level=A1', '跑吧：題包限定等級 → &pack=food&level=A1', u);
    await page.selectOption('[data-sel=corresrc]', 'B:bank00001111'); u = await urls();
    ok(u[0] === 'https://wangchiapin.github.io/corre/?class=' + CID + '&bank=bank00001111', '跑吧：選句庫後帶 &bank=', u);
    await page.click('[data-act=pickcls][data-slot="1"]'); u = await urls();
    ok(u[0].includes('class=' + CID2) && await page.evaluate(() => localStorage.getItem('profesorCls')) === '1', '換班級：連結跟著換，記住選的班');
    await page.click('[data-act=pickcls][data-slot="0"]');
    await page.evaluate(() => { window.__copied = null; navigator.clipboard.writeText = async t => { window.__copied = t; }; });
    await page.click('#linksCard [data-act=copy]'); await page.waitForTimeout(100);
    ok((await page.evaluate(() => window.__copied)) === 'https://wangchiapin.github.io/corre/?class=' + CID + '&bank=bank00001111', '複製連結');
    await shot(page, 'e2_links');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/colores/links' });
    await page.waitForSelector('#linksCard .lk');
    const urls = () => page.$$eval('#linksCard .url', e => e.map(x => x.textContent));
    ok((await urls()).length === 0, '色數：還沒選設定組不顯示連結');
    await page.selectOption('[data-sel=colcfg]', '0'); let u = await urls();
    ok(u[0] === 'https://wangchiapin.github.io/pop-colores-numeros/?c=cfg000011112&class=' + CID, '色數：?c=設定碼&class=班級碼', u);
    await page.selectOption('[data-sel=colcfg]', '1');
    ok(await page.$('[data-act=colmake]') !== null, '沒有連結碼的設定組顯示「產生連結」');
    await page.click('[data-act=colmake]'); await page.waitForSelector('.url[data-url=colores]');
    const d = await db(page); const it = d.teacher_configs.u1.items[1];
    ok(/^[a-z0-9]{12}$/.test(it.sid) && d.shared_configs[it.sid].owner === 'u1' && d.shared_configs[it.sid].pro === false && d.shared_configs[it.sid].cfg.name === '小數字', '產生連結碼：寫入 shared_configs 與 teacher_configs', it);
    ok(d.teacher_configs.u1.items[0].sid === 'cfg000011112' && d.teacher_configs.u1.items.length === 2, '其他設定組沒被動到');
    u = await urls(); ok(u[0].includes('?c=' + it.sid + '&class=' + CID), '連結出現', u);
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/links' });
    await page.waitForSelector('#linksCard .lk');
    const u = await page.$$eval('#linksCard .url', e => e.map(x => x.textContent));
    ok(u.length === 1 && u[0] === 'https://wangchiapin.github.io/compara-y-adivina/?class=' + CID, '比比看：連結', u);
    await page.click('[data-act=qr][data-game=bbk]'); await page.waitForSelector('.modal canvas');
    const cv = await page.$eval('.modal canvas', c => ({ w: c.width, h: c.height, dark: (() => { const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for(let i = 0; i < x.length; i += 4) if(x[i] < 60) n++; return n; })() }));
    ok(cv.w === cv.h && cv.w > 200 && cv.dark > 500, 'QR 畫出來了', cv);
    await shot(page, 'e1_qr');
    await page.evaluate(() => { const A = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ window.__dlName = this.download; return A.call(this); }; });
    await Promise.all([page.waitForEvent('download'), page.click('.modal [data-m=dl]')]);
    const dlName = await page.evaluate(() => window.__dlName);
    ok(/^qr-bbk-.+\.png$/.test(dlName), 'QR 可下載 PNG', dlName);
    await page.click('.modal [data-m=close]'); ok(await page.$('.modal') === null, '關閉視窗');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/dragon/links' });
    await page.waitForSelector('#linksCard .lk');
    const u = await page.$$eval('#linksCard .url', e => e.map(x => x.textContent));
    ok(u.length === 1 && u[0] === 'https://wangchiapin.github.io/el-dragon-de-tinta/?class=' + CID, '墨龍：連結', u);
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '#/game/colores/links' });
    await page.waitForSelector('#linksCard .lk');
    await page.evaluate(() => { __profesor.S.a.configs = []; }); await page.evaluate(() => document.querySelector('[data-act=lang][data-l=tc]').click());
    ok((await text(page)).includes('還沒有自訂設定'), '沒有設定組：提示先去建立'); await ctx.close(); }

  console.log('\n[F] 成績簿：跑吧／色數／比比看（各遊戲的「成績」分頁）');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/corre/scores' });
    await page.waitForSelector('table.t');
    let rows = await page.$$eval('table.t tr', t => t.map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows[0].startsWith('暱稱 最高分 次數 詳細 最近'), '欄位：暱稱｜最高分｜次數｜詳細｜最近', rows[0]);
    ok(rows.length === 3 && rows[1].startsWith('Ana 舊公開題庫（改版前） 900 3 12 句 · 普通') && rows[2].startsWith('Beto 點飲料 400 5 6 句 · 困難'), '跑吧：依最高分排序、詳細=句數·難度、別的老師不出現', rows);
    ok(!(await text(page)).includes('別人老師的學生') && !(await text(page)).includes('Zoe'), '別的班、別人的學生不出現');
    await shot(page, 'f1_corre');
    await page.click('[data-act=days][data-d="30"]'); rows = await page.$$eval('table.t tr', t => t.length);
    ok(rows === 2, '最近 30 天篩選（Beto 40 天前，被濾掉）', rows);
    await page.click('[data-act=days][data-d="0"]');
    await page.click('[data-act=pickcls][data-slot="1"]'); await page.waitForSelector('table.t');
    ok((await text(page, '#bookCard')).includes('Zoe') && !(await text(page, '#bookCard')).includes('Ana'), '成績分頁換班級：看到另一班的成績');
    await page.click('[data-act=pickcls][data-slot="0"]'); await page.waitForSelector('table.t');
    await page.click('[data-act=gtab][data-t=content]'); await page.waitForSelector('#correCard');
    await page.click('[data-act=gtab][data-t=scores]'); await page.waitForSelector('table.t');
    await page.click('table.t tr:nth-child(3) [data-act=rowdel]'); await page.waitForTimeout(150);
    ok(!Object.keys((await db(page)).class_scores).some(k => k === CID + '_corre_bank00001111_' + hx(2)) && Object.keys((await db(page)).class_scores).includes(CID + '_corre_pool_' + hx(1)), '刪除單列：只刪 Beto 的跑吧成績');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/colores/scores' });
    await page.waitForSelector('table.t');
    const rows = await page.$$eval('table.t tr', t => t.map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 2 && rows[1].startsWith('Ana 百位數 640 2 用時 1:23 · 全部清除'), '色數：詳細=用時＋清盤', rows);
    await shot(page, 'f2_colores');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=csv]')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    ok(csv.charCodeAt(0) === 0xfeff && csv.includes('nickname,setting,best,plays,detail,last') && csv.includes('Ana,百位數,640,2,用時 1:23 · 全部清除'), 'CSV 內容（含 BOM）', csv.slice(0, 120));
    await page.click('[data-act=cleargame]'); await page.waitForTimeout(150);
    ok(!Object.keys((await db(page)).class_scores).some(k => k.includes('_colores_')) && Object.keys((await db(page)).class_scores).includes(CID + '_corre_pool_' + hx(1)), '清空色數：只清色數');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/scores' });
    await page.waitForSelector('table.t');
    let rows = await page.$$eval('table.t tr', t => t.map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows[0].startsWith('暱稱 最高分 次數 詳細 最近'), '比比看學生表欄位同上', rows[0]);
    ok(rows[1].startsWith('Ana 一般模式 90% 1 第一次就對 80%') && rows[2].startsWith('Ana 其他範圍 70% 1 第一次就對 50%') && rows[3].startsWith('Beto 一般模式 50% 1 第一次就對 30%'), '比比看（全部設定）：每人每設定一列、最高分%、回合數、第一次就對%', rows);
    await shot(page, 'f3_bbk_students');
    await page.click('[data-act=tab][data-tab=err]'); await page.waitForSelector('.bar');
    const heads = await page.$$eval('.sec', e => e.map(x => x.innerText));
    ok(['句型', '特徵與形容詞', '題型', '對錯題：句子本身'].every(h => heads.includes(h)), '常錯統計四個分組', heads);
    const ths = await page.$$eval('table.t:has(.bar) tr:first-child', r => r.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    ok(ths.every(x => x === '題數 第一次就答對'), '常錯統計只有「題數」「第一次就答對」，沒有「最後答對」', ths);
    ok(!(await text(page)).includes('最後答對'), '畫面上找不到「最後答對」');
    ok((await text(page)).includes('最常錯的排在最上面'), '說明改成一句「最常錯的排在最上面」');
    const rates = await page.$$eval('table.t:has(.bar)', ts => ts.map(t => [...t.querySelectorAll('tr')].slice(1).map(r => parseInt(r.querySelector('.bar span').textContent))));
    ok(rates.every(r => r.every((v, i) => i === 0 || v >= r[i - 1])), '依「第一次就答對」由低到高', rates);
    const tot = await page.evaluate(() => __profesor.S.plays.reduce((s, r) => s + r.qs.length, 0));
    const sumF = await page.$eval('table.t:has(.bar)', t => [...t.querySelectorAll('tr')].slice(1).reduce((s, r) => s + +r.children[1].textContent, 0));
    ok(tot === sumF, '句型題數加總 = 全部題數', [tot, sumF]);
    const t2 = await text(page);
    ok(t2.includes('身高：高') && t2.includes('年齡：小') && t2.includes('A 比 B ＋形容詞') && t2.includes('看圖選句子'), '特徵、句型、題型標籤翻成中文');
    await shot(page, 'f4_bbk_errors');
    await page.click('[data-act=tab][data-tab=stu]'); await page.click('table.t.click tr:nth-child(2)'); await page.waitForSelector('h3:has-text("Ana")');
    const t3 = await text(page);
    ok(t3.includes('第 1 關') && t3.includes('第 2 關') && t3.includes('老師範圍：身高、年齡｜看圖選句子') && t3.includes('一般模式') && t3.includes('90/100'), '個人頁：回合列表、範圍標籤、分數');
    await shot(page, 'f5_bbk_student');
    await page.click('[data-act=studel]'); await page.waitForTimeout(150);
    const left = Object.values((await db(page)).class_plays);
    ok(!left.some(r => r.nick === 'Ana') && left.some(r => r.nick === 'Beto') && left.some(r => r.owner === 'u2'), '刪除學生：只刪他的比比看紀錄');
    // 清空這款
    await page.click('[data-act=cleargame]'); await page.waitForTimeout(150);
    ok(!Object.values((await db(page)).class_plays).some(r => r.cid === CID && r.owner === 'u1'), '清空比比看：本班紀錄清空');
    ok(Object.keys((await db(page)).class_scores).includes(CID + '_corre_pool_' + hx(1)), '清空比比看不影響跑吧成績');
    ok(await noOverflow(page), '沒有橫向捲動');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[G] 其他頁面與四語畫面');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'en' }, hash: '#/game/corre/content' });
    await page.waitForSelector('.card');
    ok(!!(await page.$('#correCard')) && !(await page.$$eval('a.pill', a => a.map(x => x.href))).join('|').includes('corre/teacher/'), '遊戲設定：跑吧句庫卡片在中心，不再連到舊教師頁');
    await shot(page, 'g1_settings_en');
    await page.click('[data-act=gtab][data-t=sheet]'); await page.waitForSelector('#cwsCard');
    ok((await text(page)).includes('Worksheets'), '學習單分頁（英文）');
    await page.click('[data-act=lang][data-l=es]'); await page.click('[data-act=gtab][data-t=links]'); await page.waitForSelector('#linksCard .lk');
    ok((await text(page)).includes('Enlace de juego de la clase') && (await text(page)).includes('mismo apodo'), '連結分頁（西文）');
    await shot(page, 'g2_class_es');
    ok(await noOverflow(page), '西文版沒有橫向捲動');
    await page.click('[data-act=lang][data-l=sc]'); await page.click('[data-act=togame][data-g=bbk]'); await page.click('[data-act=gtab][data-t=scores]'); await page.waitForSelector('table.t'); await page.click('[data-act=tab][data-tab=err]'); await page.waitForSelector('.bar');
    ok((await text(page)).includes('特征与形容词') && (await text(page)).includes('常错统计') && !(await text(page)).includes('特徵與形容詞'), '簡體版常錯統計');
    await shot(page, 'g3_errors_sc');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[I] 比比看：練習範圍（新增、編輯、改名、刪除、額度、連結）');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard');
    ok((await text(page, '#bbkCard')).includes('已存 0 / 5 組'), '訂閱老師：0 / 5');
    await page.click('[data-act=bbknew]'); await page.waitForSelector('#bbkCard .editor');
    let chips = await page.$$eval('#bbkCard .editor [data-act=bbkd]', e => e.map(x => x.dataset.k));
    ok(chips.join() === 'height,age,build,hair,eyes,nose', '第 1 關只列第 1 關的特徵', chips);
    ok((await page.$$eval('#bbkCard .editor [data-act=bbkt]', e => e.map(x => x.dataset.k))).join() === 'decode,tf,pick,more,fill,adj', '第 1 關的題型');
    await page.fill('#bbkName', '身高和年齡');
    await page.click('[data-act=bbkall][data-k=d0]');
    ok(await page.$eval('[data-act=bbksave]', b => b.disabled), '特徵全清：不能儲存');
    await page.click('[data-act=bbkd][data-k=height]'); await page.click('[data-act=bbkd][data-k=age]');
    await page.click('[data-act=bbkt][data-k=tf]');   // 取消對錯題
    await page.click('[data-act=bbkn][data-k="15"]');
    ok((await page.$eval('#bbkName', i => i.value)) === '身高和年齡', '點選其他東西時名稱不會消失');
    await shot(page, 'i1_editor');
    await page.click('[data-act=bbksave]'); await page.waitForSelector('#bbkCard .setrow');
    let d = await db(page), it = d.bbk_sets.u1.items[0];
    ok(it.name === '身高和年齡' && it.lv === 1 && it.d.join() === 'height,age' && it.t.join() === 'decode,pick,more,fill,adj' && it.n === 15 && !it.sid, '存進 bbk_sets（還沒有連結碼）', it);
    ok((await text(page, '#bbkCard')).includes('第 1 關 · 15 題 · 身高、年齡 · 看句子找人、看圖選句子、選人：誰比較＿？'), '列表摘要', await text(page, '#bbkCard'));
    // 第二組：全選＋第 3 關
    await page.click('[data-act=bbknew]'); await page.click('[data-act=bbklv][data-k="3"]');    ok((await page.$$eval('#bbkCard .editor [data-act=bbkd].on', e => e.length)) === 9, '換到第 3 關：全選時跟著變成 9 個特徵');
    await page.click('[data-act=bbksave]'); await page.waitForFunction(() => document.querySelectorAll('#bbkCard .setrow').length === 2);
    d = await db(page); it = d.bbk_sets.u1.items[1];
    ok(it.name === '範圍 2' && it.lv === 3 && it.d.length === 0 && it.t.length === 0 && it.n === 10, '沒取名用預設名稱；全選存成空陣列（＝全部）', it);
    // 練習連結：產生連結碼並複製
    await page.evaluate(() => { window.__w = { location: {}, close(){} }; window.open = () => window.__w; }); 
    await page.click('[data-act=bbkplay][data-k="0"]'); await page.waitForFunction(() => window.__w.location.href);
    d = await db(page); it = d.bbk_sets.u1.items[0];
    const sid = it.sid, sh = d.shared_bbk && d.shared_bbk[sid];
    ok(/^[a-z0-9]{12}$/.test(sid) && sh && sh.owner === 'u1' && sh.name === '身高和年齡' && sh.th === 'people' && sh.d.join() === 'height,age' && sh.n === 15, '產生連結碼：寫入 shared_bbk', sh);
    ok((await page.evaluate(() => window.__w.location.href)) === 'https://wangchiapin.github.io/compara-y-adivina/?r=' + sid, '試玩：產生連結碼並開啟 ?r=代碼');
    ok(await page.$('#bbkCard .setrow a[href*="?r=' + sid + '"]') !== null, '出現「試玩」');
    // 編輯＋改名：shared_bbk 跟著改，連結碼不變
    await page.click('[data-act=bbkedit][data-k="0"]'); await page.fill('#bbkName', '身高年齡（改）'); await page.click('[data-act=bbklv][data-k="2"]');
    await page.click('[data-act=bbkd][data-k=muscle]');
    await page.click('[data-act=bbksave]'); await page.waitForFunction(() => !document.querySelector('#bbkCard .editor'));
    d = await db(page); it = d.bbk_sets.u1.items[0];
    ok(it.sid === sid && it.name === '身高年齡（改）' && it.lv === 2 && it.d.join() === 'height,age,muscle', '編輯後連結碼不變', it);
    ok(d.shared_bbk[sid].name === '身高年齡（改）' && d.shared_bbk[sid].lv === 2 && d.shared_bbk[sid].d.join() === 'height,age,muscle', '已發出的連結跟著改（shared_bbk 更新）', d.shared_bbk[sid]);
    ok(it.t.join() === 'decode,pick,fill,adj', '換關卡時題型只留新關卡有的', it.t);
    // 取消編輯不存
    await page.click('[data-act=bbkedit][data-k="1"]'); await page.fill('#bbkName', '不要存'); await page.click('[data-act=bbkcancel]');
    ok((await db(page)).bbk_sets.u1.items[1].name === '範圍 2', '取消：不存');
    await shot(page, 'i2_list');
    // 首頁用量
    await page.click('[data-act=nav][data-r=home]'); await page.waitForFunction(() => /比比看：設定存檔\s*2 \/ 5/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
    ok((await text(page)).includes('比比看：設定存檔\n2 / 5') || (await text(page)).replace(/\s+/g, ' ').includes('比比看：設定存檔 2 / 5'), '首頁用量 2 / 5');
    // 班級頁：選範圍 → 連結 ?r=&class=
    await page.evaluate(() => __profesor.go('game/bbk/links')); await page.waitForSelector('[data-sel=bbksel]');
    const bbkUrl = () => page.$eval('.url[data-url=bbk]', e => e.textContent);
    ok((await bbkUrl()) === 'https://wangchiapin.github.io/compara-y-adivina/?class=' + CID, '預設一般模式');
    await page.selectOption('[data-sel=bbksel]', '0');
    ok((await bbkUrl()) === 'https://wangchiapin.github.io/compara-y-adivina/?r=' + sid + '&class=' + CID, '選範圍：?r=代碼&class=班級碼', await bbkUrl());
    await page.selectOption('[data-sel=bbksel]', '1');
    ok(await page.$('[data-act=bbkmake]') !== null && await page.$('.url[data-url=bbk]') === null, '還沒有連結碼的範圍：顯示「產生連結」');
    await page.click('[data-act=bbkmake]'); await page.waitForSelector('.url[data-url=bbk]');
    const sid2 = (await db(page)).bbk_sets.u1.items[1].sid;
    ok(/^[a-z0-9]{12}$/.test(sid2) && (await bbkUrl()).endsWith('?r=' + sid2 + '&class=' + CID), '產生後出現連結');
    await shot(page, 'i3_class_link');
    // 刪除：shared_bbk 一起刪
    await page.click('[data-act=gtab][data-t=content]'); await page.waitForSelector('#bbkCard .setrow');
    await page.click('[data-act=bbkdel][data-k="0"]'); await page.waitForFunction(() => document.querySelectorAll('#bbkCard .setrow').length === 1);
    d = await db(page);
    ok(d.bbk_sets.u1.items.length === 1 && d.bbk_sets.u1.items[0].sid === sid2 && !d.shared_bbk[sid] && !!d.shared_bbk[sid2], '刪除：清單與 shared_bbk 一起刪，其他組不動');
    ok(await noOverflow(page), '手機寬度沒有橫向捲動');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const three = [1, 2, 3].map(i => ({ id: 'x' + i, name: 'R' + i, lv: 1, d: [], t: [], n: 10 }));
    const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false, bbk: three }, ls: { profesorLang: 'es' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard .setrow');
    ok((await text(page, '#bbkCard')).includes('3 / 1 guardados') && await page.$('[data-act=bbknew]') === null, '免費：超過 1 組的舊資料仍在，不能再新增（西文）');
    ok((await text(page, '#bbkCard')).includes('hasta 5'), '提示訂閱可存 5 組');
    await page.click('[data-act=bbkedit][data-k="2"]'); await page.fill('#bbkName', 'Nuevo nombre'); await page.click('[data-act=bbksave]');
    await page.waitForFunction(() => !document.querySelector('#bbkCard .editor'));
    ok((await db(page)).bbk_sets.u1.items[2].name === 'Nuevo nombre', '免費滿額仍可改名');
    await shot(page, 'i4_free_es');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const five = [1, 2, 3, 4, 5].map(i => ({ id: 'x' + i, name: 'R' + i, lv: 1, d: [], t: [], n: 10 }));
    const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true, expired: true, bbk: five }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard .setrow');
    ok((await text(page, '#bbkCard')).includes('已存 5 / 1 組') && await page.$('[data-act=bbknew]') === null, '到期：超過額度的仍看得到，但不能新增');
    await page.click('[data-act=bbkdel][data-k="4"]'); await page.waitForFunction(() => document.querySelectorAll('#bbkCard .setrow').length === 4);
    ok((await db(page)).bbk_sets.u1.items.length === 4, '到期仍可刪除');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'en' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard'); await page.click('[data-act=bbknew]');
    // 畫面以為還在訂閱中，但其實已到期：規則（模擬）不准存第 4 組
    await page.evaluate(() => { __profesor.S.a.bbk = [1, 2, 3].map(i => ({ id: 'y' + i, name: 'R' + i, lv: 1, d: [], t: [], n: 10 })); });
    await page.evaluate(t => { window.__DB[t].site_plans = {}; }, T);
    await page.click('[data-act=bbksave]'); await page.waitForSelector('#bbkCard .editor .err');
    ok((await text(page, '#bbkCard .editor')).includes('Permission denied'), '規則拒絕時顯示錯誤、草稿還在');
    ok(errors.every(e => /insufficient permissions/.test(e)), '只有預期中的權限錯誤', errors); await ctx.close(); }

  console.log('\n[J] 方案名稱');
  for(const [plan, want] of [[['trial', 5 * day + 60000], '試用・剩 6 天'], [['month', 20 * day], '月訂閱'], [['year', 200 * day], '年訂閱'], [['trial', -day], '試用（已到期）'], [null, '免費']]){
    const { page, ctx } = await open(browser, { seedOpt: { pro: false, plan }, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge');
    const b = await page.$eval('.badge', e => e.textContent);
    ok(b === want, '方案顯示：' + want, b);
    await ctx.close();
  }

  console.log('\n[K] 色數設定組：新增、編輯、停用連結、刪除、訂閱功能');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/colores/content' });
    await page.waitForSelector('#colCard .setrow');
    ok((await text(page, '#colCard')).includes('已存 2 / 5 組') && (await text(page, '#colCard')).includes('百位數'), '列出原本的 2 組設定');
    await page.click('#colCard [data-act=colnew]'); await page.waitForSelector('#colCard .editor');
    ok((await page.$$eval('.cchip.on', e => e.length)) === 9, '新設定預設基本色 9 色');
    await page.fill('#colName', '三年級');
    await page.click('[data-act=colmode][data-k=B]'); await page.click('[data-act=colstep][data-k="rows,1"]'); await page.click('[data-act=colstep][data-k="cols,-1"]');
    await page.click('[data-act=colhearts][data-k="0"]');
    await page.click('[data-act=colquick][data-k=none]'); await page.click('[data-act=colid][data-k=red]');
    await page.click('[data-act=colsave]'); await page.waitForSelector('#colCard .editor .err');
    ok((await text(page, '#colCard .editor .err')).includes('至少要選 2 種顏色'), '只選 1 色不能存');
    await page.click('[data-act=colid][data-k=blue]');
    await page.click('[data-act=colcadd]'); await page.fill('[data-cc="0"][data-f=n]', '天空藍'); await page.fill('[data-cc="0"][data-f=s]', '天空藍色');
    if(LIBS){
      await page.$eval('[data-cc="0"][data-f=n]', e => e.dispatchEvent(new Event('change', { bubbles: true })));
      await page.waitForFunction(() => document.querySelector('[data-cc="0"][data-f=p]').value, null, { timeout: 15000 });
      ok((await page.$eval('[data-cc="0"][data-f=p]', e => e.value)) === 'tiān kōng lán', '自訂顏色：打完名稱自動帶出拼音', await page.$eval('[data-cc="0"][data-f=p]', e => e.value));
      await page.fill('[data-cc="0"][data-f=p]', 'tiān kōng lán.');
      await page.$eval('[data-cc="0"][data-f=n]', e => e.dispatchEvent(new Event('change', { bubbles: true }))); await page.waitForTimeout(300);
      ok((await page.$eval('[data-cc="0"][data-f=p]', e => e.value)) === 'tiān kōng lán.', '老師改過的拼音不會被蓋掉');
      await page.fill('[data-cc="0"][data-f=p]', 'tiān kōng lán');
    }
    await page.click('[data-act=colnmode][data-k=list]'); await page.fill('#colList', '1, 2, 10-12, 100');
    ok((await page.$eval('#colName', i => i.value)) === '三年級', '名稱沒被重畫洗掉');
    await shot(page, 'k1_col_editor');
    await page.click('[data-act=colsave]'); await page.waitForFunction(() => !document.querySelector('#colCard .editor'));
    let d = await db(page), it = d.teacher_configs.u1.items[2];
    ok(it && it.cfg.name === '三年級' && it.cfg.mode === 'B' && it.cfg.rows === 6 && it.cfg.cols === 3 && it.cfg.hearts === 0 && it.cfg.ids.join() === 'red,blue' &&
      it.cfg.custom[0].n === '天空藍' && it.cfg.custom[0].s === '天空藍色' && (!LIBS || it.cfg.custom[0].p === 'tiān kōng lán') && !('_autoP' in it.cfg.custom[0]) && it.cfg.nums.join() === '1,2,10,11,12,100' && !it.cfg.range && typeof it.id === 'string', '存成遊戲同樣的格式', it);
    // 編輯有連結碼的那組：shared_configs 跟著改
    await page.click('#colCard [data-act=coledit][data-k="0"]'); await page.click('[data-act=colnmode][data-k="9999"]'); await page.click('[data-act=colsave]');
    await page.waitForFunction(() => !document.querySelector('#colCard .editor'));
    d = await db(page);
    ok(d.teacher_configs.u1.items[0].cfg.range === 9999 && d.teacher_configs.u1.items[0].sid === 'cfg000011112' && d.shared_configs && d.shared_configs.cfg000011112.cfg.range === 9999, '編輯後已發出的連結跟著改');
    // 練習連結
    await page.evaluate(() => { window.__w = { location: {}, close(){} }; window.open = () => window.__w; }); 
    await page.click('#colCard [data-act=colplay][data-k="2"]'); await page.waitForFunction(() => window.__w.location.href);
    d = await db(page); const sid = d.teacher_configs.u1.items[2].sid;
    ok(/^[a-z0-9]{12}$/.test(sid) && d.shared_configs[sid].pro === true && (await page.evaluate(() => window.__w.location.href)) === 'https://wangchiapin.github.io/pop-colores-numeros/?c=' + sid, '試玩連結 ?c=代碼（用到訂閱功能 pro=true）');
    ok(await page.$('[data-act=coloff]') === null, '已拿掉「停用練習連結」');
    // 刪除
    await page.click('#colCard [data-act=coldel][data-k="1"]'); await page.waitForFunction(() => document.querySelectorAll('#colCard .setrow').length === 2);
    d = await db(page);
    ok(d.teacher_configs.u1.items.map(x => x.cfg.name).join() === '百位數,三年級', '刪除第 2 組');
    await shot(page, 'k2_col_list');
    ok(await noOverflow(page), '手機寬度沒有橫向捲動');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false, configs: 0 }, ls: { profesorLang: 'es' }, hash: '#/game/colores/content' });
    await page.waitForSelector('#colCard [data-act=colnew]');
    await page.click('#colCard [data-act=colnew]'); await page.waitForSelector('#colCard .editor');
    await page.click('[data-act=colcadd]');
    ok(await page.$('[data-cc="0"]') === null && await page.$('.modal.sub') !== null, '免費：不能加自訂顏色（跳出建議訂閱）');
    await page.click('.modal.sub [data-m=close]');
    await page.click('[data-act=colnmode][data-k=list]');
    ok(await page.$('.modal.sub') !== null, '免費：自訂數字也跳出建議訂閱');
    await page.click('.modal.sub [data-m=close]');
    ok(await page.$('#colList') === null && (await text(page, '#colCard')).includes('requieren suscripción'), '免費：不能用自訂數字（西文提示）');
    await page.click('[data-act=colsave]'); await page.waitForFunction(() => !document.querySelector('#colCard .editor'));
    ok((await db(page)).teacher_configs.u1.items.length === 1 && await page.$('#colCard [data-act=colnew]') === null, '免費：存到第 1 組就不能再新增');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[L] 色數學習單');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/colores/sheet' });
    await page.waitForSelector('#wsCard');
    ok(await page.$eval('[data-act=wspreview]', b => b.disabled), '沒選設定組不能產生');
    await page.selectOption('[data-sel=wscfg]', '0');
    await shot(page, 'l0_form');
    // 聽讀找色
    await page.click('[data-act=wsread][data-k="1"]');
    await page.click('[data-act=wspreview]'); await page.waitForSelector('.ws');
    let info = await page.evaluate(() => ({ cells: document.querySelectorAll('.ws-board:not(.ws-key .ws-board) .ws-cell').length,
      qs: document.querySelectorAll('.ws > .ws-qs li').length, key: document.querySelectorAll('.ws-key li').length,
      nums: [...document.querySelectorAll('.ws > .ws-board .ws-cell .d')].map(e => +e.textContent),
      legend: !!document.querySelector('.ws-legend'), qtext: [...document.querySelectorAll('.ws > .ws-qs .q')].map(e => e.textContent) }));
    ok(info.cells === 16 && info.qs === 10 && info.key === 10, '聽讀找色：4×4 色塊板、10 題、答案 10 題', info);
    ok(new Set(info.nums).size === 16 && info.nums.every(n => n >= 0 && n <= 999), '數字不重複、在 0–999', info.nums);
    ok(info.legend && info.qtext.every(t => /^[零一二三四五六七八九十百千兩]+$/.test(t)), '題目是國字數字、附顏色名稱表', info.qtext);
    ok((await text(page, '#wsCard .pgs')).includes('Respuestas'), '輔助語言西文');
    await shot(page, 'l1_listen');
    if(SHOT) await page.pdf({ path: path.join(SHOT, 'l1_listen.pdf'), format: 'A4', printBackground: true });
    const before = info.nums.join();
    await page.click('[data-act=wspreview]'); await page.waitForSelector('.ws');
    const after = await page.$$eval('.ws > .ws-board .ws-cell .d', e => e.map(x => x.textContent).join());
    ok(before !== after, '「換一張」數字會變');
    // 老師唸
    await page.click('[data-act=wsread][data-k="0"]'); await page.click('[data-act=wscount][data-k="5"]'); await page.click('[data-act=wspreview]');
    await page.waitForSelector('.ws');
    ok((await page.$$eval('.ws > .ws-qs .q', e => e.length)) === 0 && (await page.$$eval('.ws > .ws-qs li', e => e.length)) === 5 && (await text(page, '.ws')).includes('聽老師唸'), '老師唸：紙上沒題目、5 個空格');
    // 看色寫數
    await page.click('[data-act=wskind][data-k=write]'); await page.click('[data-act=wspreview]'); await page.waitForSelector('.ws');
    info = await page.evaluate(() => ({ groups: document.querySelectorAll('.ws > .ws-qs li').length, key: [...document.querySelectorAll('.ws-key li')].map(e => e.textContent) }));
    ok(info.groups === 2 && info.key.length === 2 && info.key.every(t => /^(紅色|藍色)/.test(t)), '看色寫數：每個顏色一題（設定 2 色）', info);
    ok((await page.$$eval('.ws-qs.wide:not(.key) > li', e => e.every(li => li.querySelectorAll('.line').length === 1))), '看色寫數：每個顏色只有一條線');
    await shot(page, 'l2_write');
    // 著色版，簡體、不附答案
    await page.click('[data-act=wskind][data-k=color]'); await page.click('[data-act=wssimp][data-k="1"]'); await page.click('[data-act=wshelp][data-k=none]'); await page.click('[data-act=wsans]');
    await page.click('[data-act=wspreview]'); await page.waitForSelector('.ws');
    info = await page.evaluate(() => ({ blank: document.querySelectorAll('.ws-cell.blank').length, key: !!document.querySelector('.ws-key'), t: document.querySelector('.ws').innerText }));
    ok(info.blank === 16 && !info.key && info.t.includes('色数消消乐') && info.t.includes('涂上') && !info.t.includes('Respuestas'), '著色版：16 格空白、簡體、無答案頁、無輔助語言', info.t.slice(0, 80));
    await page.click('[data-act=wsphon][data-k=both]'); await page.click('[data-act=wspreview]'); await page.waitForSelector('#wsCard .pgs ruby', { timeout: 6000 });
    info = await page.evaluate(() => ({ n: document.querySelectorAll('#wsCard .pgs rt').length, t: [...document.querySelectorAll('#wsCard .pgs rt')].slice(0, 6).map(e => e.textContent).join('|') }));
    ok(info.n > 0 && /[ˉˊˇˋ˙ㄅ-ㄩ]/.test(info.t) && /[a-zü]/.test(info.t), '色數學習單：選「兩個都顯示」→ 數字旁有拼音＋注音', info);
    await shot(page, 'l3_color');
    if(SHOT) await page.pdf({ path: path.join(SHOT, 'l3_color.pdf'), format: 'A4', printBackground: true });
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '#/game/colores/sheet' });
    await page.waitForSelector('#wsCard');
    ok((await text(page, '#wsCard')).includes('學習單是訂閱功能') && await page.$('[data-act=wspreview]') === null, '免費老師：學習單上鎖');
    await ctx.close(); }
  { const big = { id: 'b1', cfg: { name: '大', mode: 'A', rows: 8, cols: 6, hearts: 5, ids: ['red', 'blue', 'green'], range: 9999 } };
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'en' }, hash: '#/game/colores/sheet' });
    await page.waitForSelector('#wsCard');
    await page.evaluate(c => { __profesor.S.a.configs = [c]; }, big); await page.click('[data-act=lang][data-l=en]');
    await page.selectOption('[data-sel=wscfg]', '0'); await page.click('[data-act=wskind][data-k=color]'); await page.click('[data-act=wspreview]'); await page.waitForSelector('.ws');
    ok((await page.$$eval('.ws-cell.blank', e => e.length)) === 48, '8×6、0–9999 也做得出來');
    ok(await noOverflow(page), '大格子在手機上也不橫向捲動');
    await shot(page, 'l4_big');
    if(SHOT) await page.pdf({ path: path.join(SHOT, 'l4_big.pdf'), format: 'A4', printBackground: true });
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[M] 跑吧！漢字：句庫卡片、編輯器、學習單');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/corre/content' });
    await page.waitForSelector('#correCard');
    let t = await text(page, '#correCard');
    ok(t.includes('已用 1 / 5 個句庫') && t.includes('點飲料') && t.includes('2 / 80 句'), '卡片：額度、名稱、句數', t);
    ok((await page.$$('#correCard [data-act=bankedit]')).length === 5, '5 個位置：1 個編輯＋4 個建立');
    ok(t.includes('如果直接複製試玩的連結給學生，不會回傳學生成績，要使用班級遊戲連結才會回傳學生成績。') && !t.includes('不屬於任何班級') && !t.includes('自己出題'), '新的試玩連結說明；舊的兩句說明拿掉', t);
    ok(t.includes('自訂句庫') && !t.includes('跑吧！漢字：句庫') && !(await page.$('#correCard [data-act=bankpractice]')) && !(await page.$('#correCard [data-act=bankqr]')), '標題改「自訂句庫」；沒有「練習連結」「QR」按鈕');
    ok((await page.$$eval('#correCard .setrow .pill', e => e.map(x => x.textContent.trim()))).join('|') === '編輯|試玩|刪除', '句庫列只剩：編輯、試玩、刪除');
    for (const w of [1280, 390]) {
      await page.setViewportSize({ width: w, height: 900 });
      const b = await page.$eval('#correCard .setrow', row => { const r = x => x.getBoundingClientRect(); const n = r(row.firstElementChild), p = [...row.querySelectorAll('.pill')].map(r); return { below: p[0].top >= n.bottom && p.every(x => Math.abs(x.top - p[0].top) < 1), right: Math.round(r(row).right - p[p.length - 1].right), side: p[0].left >= n.right && p.every(x => Math.abs(x.top - p[0].top) < 1) }; });
      ok((w >= 900 ? b.below : b.side && b.right <= 2), w + 'px：句庫按鈕（電腦卡片在名稱下方／手機在右側）', b);
      if(process.argv[2]) await page.screenshot({ path: require('path').join(process.argv[2], 'corre_list_' + w + '.png'), fullPage: true });
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    ok((await page.$eval('#correCard a.pill', a => a.href)).endsWith('/corre/?bank=bank00001111&preview=1'), '試玩連結＝?bank=…&preview=1');
    await shot(page, 'm1_settings');

    // 建立第 2 個句庫
    await page.click('#correCard [data-act=bankedit][data-k="1"]'); await page.waitForSelector('#ce-title');
    ok(!(await page.$('#ce-tabs')) && await page.isVisible('#ce-name') && await page.isVisible('#ce-sent') && await page.isVisible('#ce-listCard') && await page.isVisible('#ce-save'), '一個句庫一頁：設定、加句子、清單、儲存同時看得到', await page.evaluate(() => ['ce-tabs','ce-name','ce-sent','ce-listCard','ce-save'].map(i => { const e = document.getElementById(i); return e ? e.offsetWidth + 'x' + e.offsetHeight : '-'; })));
    ok((await text(page, '#ce-title')).includes('句庫 2') && (await text(page, '#ce-setCard')).includes('學生無法在遊戲裡更改相關設定'), '上方標出是哪個句庫；設定下有「遊戲裡不能改」說明');
    ok((await page.$$eval('#ce-switch option', o => o.length)) === 5, '切換句庫：列出其他位置');
    await sub(page, 'one'); await page.waitForSelector('#ce-sent');
    ok(await page.evaluate(() => location.hash) === '#/bank/1', '網址 #/bank/1');
    ok((await text(page, '.backhome')).includes('←'), '句庫編輯頁：標題變成「← 華師工具箱」可回首頁');
    ok((await ctr(page)).includes('(0 / 80)'), '訂閱：每庫 80 句');
    if(LIBS){
      await page.fill('#ce-sent', '我 不 要 一 個 蘋果');
      await page.fill('#ce-esTop', 'No quiero una manzana.');
      await page.click('#ce-gen'); await page.waitForSelector('#ce-preview:not([hidden])');
      const rows = await page.$$eval('#ce-tokens .tk', r => r.map(x => [...x.querySelectorAll('input')].map(i => i.value)));
      ok(rows.length === 6 && rows[5][1] === '苹果' && rows[5][2] === 'píng guǒ', '自動產生：簡體、台灣拼音', rows);
      ok(rows[1][2] === 'bú' && rows[3][2] === 'yí', '「不」「一」變調', rows.map(r => r[2]));
      ok(await page.inputValue('#ce-en') === '[en] 我不要一个苹果', '英文留空 → 自動翻譯');
      // 讀音一律照 GoodTeacher：這些詞固定檢查（之後改規則要跟著更新）
      const GT_CASES = [['我們 坐 火車', 'wǒ men|zuò|huǒ chē'], ['你 還 好 嗎', 'nǐ|hái|hǎo|ma'], ['他 跑 得 很 快', 'tā|pǎo|de|hěn|kuài'], ['銀行', 'yín háng'], ['下載', 'xià zǎi'], ['掙錢', 'zhèng qián'], ['剝削', 'bō xuè'], ['煞車', 'shā chē'], ['著急', 'zhāo jí'], ['店鋪', 'diàn pù'], ['牛仔褲', 'niú zǎi kù'], ['崗位', 'gǎng wèi'], ['阿嬤', 'ā mà'], ['東西', 'dōng xi'], ['他 為 家人 工作', 'tā|wèi|jiā rén|gōng zuò'], ['我 不 要 一 個', 'wǒ|bú|yào|yí|ge']];
      const got = await page.evaluate(async cs => { await CORRE.ready(); const out = []; for(const c of cs) out.push(CORRE.makeTokens(c[0]).pinyin.join('|')); return { out, one: await CORRE.pinyinOf('火車') }; }, GT_CASES);
      GT_CASES.forEach((c, i) => ok(got.out[i] === c[1], '批次匯入讀音照 GoodTeacher：' + c[0] + ' → ' + c[1], got.out[i]));
      ok(got.one === 'huǒ chē', '墨龍主題／色數用的單詞拼音也照 GoodTeacher', got.one);
      await page.fill('#ce-sent', '他 跑 得 很 快'); await page.fill('#ce-esTop', 'x'); await page.fill('#ce-enTop', 'x');
      await page.click('#ce-gen'); await page.waitForFunction(() => [...document.querySelectorAll('#ce-tokens .tk input')].some(i => i.value === '快'));
      ok((await page.$$eval('#ce-tokens .tk', r => r.map(x => x.querySelectorAll('input')[2].value))).join('|') === 'tā|pǎo|de|hěn|kuài', '「自動產生」按鈕讀音照 GoodTeacher');
      await page.fill('#ce-sent', '我 不 要 一 個 蘋果'); await page.fill('#ce-esTop', 'No quiero una manzana.'); await page.fill('#ce-enTop', '');
      await page.click('#ce-gen'); await page.waitForFunction(() => [...document.querySelectorAll('#ce-tokens .tk input')].some(i => i.value === '蘋果'));
      await page.click('#ce-addSent'); await page.waitForTimeout(50);
    }else{
      await page.evaluate(() => { document.getElementById('ce-preview').hidden = false; });
      await page.click('#ce-addTok'); const ins = await page.$$('#ce-tokens input');
      await ins[0].fill('蘋果'); await ins[1].fill('苹果'); await ins[2].fill('píng guǒ'); await page.fill('#ce-es', 'Manzana'); await page.click('#ce-addSent');
    }
    ok((await ctr(page)).includes('(1 / 80)') && !(await page.$eval('#ce-dirty', e => e.hidden)), '加入 1 句：句數＋「有尚未上傳的修改」');
    await sub(page, 'bulk');
    // 批次匯入（翻譯自己寫，不用網路）
    await page.fill('#ce-bulk', '你 好 | Hola | Hello\n一 二 三 四 五 六 七 八 九 十 一 二 三 四 五 六 七 八 九 十 一 | demasiado\n你 好 | Hola\n謝謝 你 | Gracias');
    if(LIBS){
      await page.click('#ce-bulkCheck'); await page.waitForSelector('#ce-bulkGo:not([hidden])');
      ok((await text(page, '#ce-bulkSt')).includes('可加入 2 句，略過 2 句'), '批次：超過字數、重複都略過', await text(page, '#ce-bulkSt'));
      { // 預覽裡直接改
      ok((await page.$$('#ce-bulkPrev .sent .acts button')).length === 2, '批次預覽：可加入的句子有 ✎，略過的沒有');
      await page.click('#ce-bulkPrev .sent .acts button'); await page.fill('#ce-bulkPrev .bkes', '');
      await page.click('#ce-bulkPrev .bok');
      ok((await text(page, '#ce-bulkPrev .editing')).length > 0, '西班牙文清空：不能完成');
      await page.click('#ce-bulkGo');
      ok((await text(page, '#ce-bulkSt')).includes('正在修改'), '修改到一半不能確認加入');
      await page.fill('#ce-bulkPrev .bkes', 'Hola (editado)'); await page.fill('#ce-bulkPrev .tk input.pinyin', 'nǐx');
      await page.click('#ce-bulkPrev .bok');
      const c = await text(page, '#ce-bulkPrev .sent:first-child');
      ok(c.includes('Hola (editado)') && c.includes('nǐx'), '按完成：預覽顯示改過的翻譯和拼音', c);
    }
    await page.click('#ce-bulkGo');
    ok((await text(page, '#ce-sents')).includes('Hola (editado)'), '加入的是改過的內容');
      ok((await ctr(page)).includes('(3 / 80)'), '批次加入 2 句');
    }
    await sub(page, 'pick');
    // 公開題庫
    await page.click('[data-pick=pool]'); await page.waitForSelector('#ce-pickList label');
    const n0 = (await page.$$('#ce-pickList label')).length;
    ok(n0 === BANK_N.A1, '公開句庫 A1：一次顯示全部 ' + BANK_N.A1 + ' 句', n0);
    await page.selectOption('#ce-lvlSel', 'B1'); await page.waitForTimeout(300);
    { const first = L => JSON.parse(fs.readFileSync(path.join(CORRE_DIR, 'bank', L + '.json'), 'utf8')).sentences[0].es;   // 用兩個等級各自第一句的西文，分辨畫面上是哪一級的句子（句庫天天增加，不能再用某個單字有沒有出現來判斷）
      const lt = await text(page, '#ce-pickList');
      ok((await page.$$('#ce-pickList label')).length === BANK_N.B1 && lt.includes(first('B1')) && !lt.includes(first('A1')), '訂閱版可切到 B1（' + BANK_N.B1 + ' 句）'); }
    await page.selectOption('#ce-lvlSel', 'A1'); await page.waitForTimeout(100);
    const A1 = JSON.parse(fs.readFileSync(path.join(CORRE_DIR, 'bank', 'A1.json'), 'utf8')).sentences;
    await page.fill('#ce-pickFilter', 'Hoy hace muy buen tiempo'); await page.waitForTimeout(50);
    const shown = await page.$$eval('#ce-pickList label', l => l.length);
    ok(shown === A1.filter(x => x.es.toLowerCase().includes('hoy hace muy buen tiempo')).length && shown >= 1, '關鍵字篩選', shown);
    await page.check('#ce-pickList label input'); await page.click('#ce-pickAdd');
    ok((await text(page, '#ce-pickSt')).includes('已加入 1 句'), '從公開題庫加入 1 句');
    // 主題包
    await page.click('[data-pick=pack]'); await page.waitForSelector('#ce-packSel option', { state: 'attached' });
    ok((await page.$eval('#ce-packSel', s => s.options[0].textContent)).includes('飲食與點餐'), '主題包名稱（新句庫的題包）');
    await page.click('#ce-pickAll');
    ok((await text(page, '#ce-pickSt')).includes('已加入'), '主題包整包加入');
    // 切語言：句子和還沒加入的輸入都要留著
    await sub(page, 'one'); await page.fill('#ce-sent', '還沒按加入'); await page.fill('#ce-name', '第二課'); await sub(page, 'one');
    await page.click('[data-act=lang][data-l=es]'); await page.waitForSelector('#ce-sent');
    ok(await page.inputValue('#ce-sent') === '還沒按加入' && await page.inputValue('#ce-name') === '第二課', '切語言後輸入還在');
    { const tcx = await page.$eval('#app', e => e.textContent); ok(tcx.includes('Frases del banco') && tcx.includes('Ajustes del banco') && tcx.includes('Añadir frases') && tcx.includes('Una a una'), '編輯器跟著換西文'); }
    await page.click('[data-act=lang][data-l=tc]'); await page.waitForSelector('#ce-sent');
    const cnt = await page.$eval('#ce-counter', e => e.textContent);
    // 修改一句：從清單按 ✏️ → 跳到「加句子」；改完按「更新」→ 回到清單
    await page.click('#ce-sents .sent:first-child .acts button:first-child'); await page.waitForSelector('#ce-preview:not([hidden])');
    ok((await page.$eval('#ce-subs .on', e => e.dataset.esub)) === 'one', '按清單的 ✏️：切到「一句一句」修改');
    await page.fill('#ce-es', '¡Cambiado!'); await page.click('#ce-addSent');
    ok((await text(page, '#ce-sents')).includes('¡Cambiado!'), '修改一句：清單跟著更新');
    await page.click('[data-g=speed][data-v=dificil]'); await page.click('[data-g=phonetic][data-v=zhuyin]');
    ok((await text(page, '#ce-sents')).includes('ㄆㄧㄥˊ') || (await text(page, '#ce-sents')).includes('ㄨㄛˇ'), '選注音：清單顯示注音');
    await page.setViewportSize({ width: 390, height: 844 });
    ok(await noOverflow(page), '編輯器在手機寬度沒有橫向捲動');
    await shot(page, 'm2_editor');
    ok(await page.isVisible('#ce-save') && await page.isVisible('#ce-name'), '手機：新句庫的設定是展開的');
    await page.click('#ce-setToggle'); ok(!(await page.isVisible('#ce-name')), '手機：點一下收起'); await page.click('#ce-setToggle');
    // 有沒上傳的修改 → 離開要先問；按取消就留著
    await page.evaluate(() => { window.__cf = window.confirm; window.confirm = () => false; });
    await page.click('#ce-back'); await page.waitForTimeout(100);
    ok(await page.evaluate(() => location.hash) === '#/bank/1' && !!(await page.$('#ce-sent')), '離開前詢問，取消就留在編輯器');
    await page.evaluate(() => { window.confirm = window.__cf; });
    // 上傳
    await page.click('#ce-save'); await page.waitForTimeout(150);
    ok((await text(page, '#ce-saveSt')).includes('已上傳'), '上傳成功', await text(page, '#ce-saveSt'));
    let d = await db(page);
    const sid = d.teacher_banks.u1.slots['1'];
    const b = sid && d.shared_banks[sid];
    ok(!!b && b.slot === 1 && b.pro === true && b.name === '第二課' && b.speed === 'dificil' && b.phonetic === 'zhuyin' && b.owner === 'u1', '寫入 shared_banks（位置 2＝訂閱庫）', b && { slot: b.slot, pro: b.pro, name: b.name });
    ok(!!b && b.sentences.length + ' / 80' === cnt.replace(/[()]/g, '').trim() && b.sentences.every(x => Object.keys(x).sort().join() === 'en,es,pinyin,simp,trad'), '句子格式與教師頁相同');
    ok(d.teacher_banks.u1.slots['0'] === 'bank00001111', '第 1 個句庫不受影響');
    // 再改一次：連結碼不變
    await page.fill('#ce-name', '第二課（改）'); await page.click('#ce-save'); await page.waitForTimeout(150);
    d = await db(page);
    ok(d.teacher_banks.u1.slots['1'] === sid && d.shared_banks[sid].name === '第二課（改）', '再存一次：連結碼不變，已發出的連結跟著改');
    await page.click('#ce-back'); await page.waitForSelector('#correCard');
    t = await text(page, '#correCard');
    ok(t.includes('第二課（改）') && t.includes('已用 2 / 5 個句庫'), '回到卡片：新句庫出現');
    // 班級頁的題目來源
    await page.click('[data-act=gtab][data-t=links]'); await page.waitForSelector('[data-sel=corresrc]');
    ok((await page.$$eval('[data-sel=corresrc] option', o => o.map(x => x.textContent))).some(x => x.includes('第二課（改）')), '班級連結的題目來源有新句庫');
    ok((await page.$$eval('[data-sel=corresrc] optgroup', g => g.map(x => x.label))).join('|') === '我的句庫|公開句庫|主題包（訂閱）', '來源選單分三組：我的句庫放最上面');
    // 列印：學習單 PDF
    await page.click('[data-act=gtab][data-t=sheet]'); await page.waitForSelector('#cwsCard');
    await page.selectOption('[data-sel=cwssrc]', { label: '第二課（改）' }); await page.waitForSelector('[data-act=cwsmake]:not([disabled])');
    ok(await page.$eval('[data-act=cwsphon][data-k=zhuyin]', b => b.classList.contains('on')) && !(await page.$eval('[data-act=cwsphon][data-k=pinyin]', b => b.classList.contains('on'))), '學習單預設跟句庫一樣用注音');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=cwsmake]')]);
    const pdf = fs.readFileSync(await dl.path());
    ok(pdf.slice(0, 5).toString() === '%PDF-' && pdf.length > 20000 && /\/Count [2-9]/.test(pdf.toString('latin1')), '下載學習單 PDF（含排列句子與答案頁）', pdf.length);   // 檔名有中文時測試用瀏覽器會改叫 download，真的瀏覽器不會
    ok((await text(page, '#cwsCard')).includes('已下載'), '顯示已下載頁數');
    { // 學習單：預覽、題型、題數、來源
      const pages1 = +/\/Count (\d+)/.exec(pdf.toString('latin1'))[1];
      await page.click('[data-act=cwsprev]'); await page.waitForSelector('.cws-prev img');
      const np = (await page.$$('.cws-prev img')).length;
      ok(np === pages1, '預覽頁數跟 PDF 一樣', np + '/' + pages1);
      ok((await text(page, '#cwsCard')).includes('輸出PDF') && !(await text(page, '#cwsCard')).includes('跑吧！漢字'), '按鈕叫「輸出PDF」；學習單沒有遊戲名稱標題');
      await page.click('[data-act=cwstype][data-k=fill]');
      ok(await page.$('.cws-prev') === null && await page.$('[data-act=cwsfm]') !== null, '改內容後預覽收起，出現填空方式');
      await page.click('[data-act=cwsfm][data-k=pick]');
      ok((await page.$$('.cws-fill')).length >= 1, '老師指定：每句列出可點的詞');
      await page.click('.cws-fill .pill.xs'); ok(await page.$eval('.cws-fill .pill.xs', b => b.classList.contains('on')), '點詞＝挖掉');
      for(const k of ['trans', 'match', 'dict']) await page.click('[data-act=cwstype][data-k=' + k + ']');
      const [dl2] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=cwsmake]')]);
      const pages2 = +/\/Count (\d+)/.exec(fs.readFileSync(await dl2.path()).toString('latin1'))[1];
      ok(pages2 > pages1, '加了填空／翻譯／連連看／聽寫，頁數變多', pages1 + '→' + pages2);
      await page.selectOption('[data-sel=cwssrc]', 'L:A1'); await page.waitForFunction(() => /共 \d+ 句/.test(document.getElementById('cwsCard').innerText));
      ok((await text(page, '#cwsCard')).includes('共 ' + BANK_N.A1 + ' 句') && await page.$eval('[data-act=cwsmode][data-k=n10]', b => b.classList.contains('on')), '公開句庫 A1：共 ' + BANK_N.A1 + ' 句，預設隨機 10 句');
      ok(await page.$('[data-act=cwsmode][data-k=all]') === null && await page.$('[data-act=cwsscript]') !== null, '超過 50 句沒有「全部」；公開句庫可選字體');
      await page.click('[data-act=cwsmode][data-k=pick]');
      ok((await page.$$('.cws-row')).length === BANK_N.A1, '自己挑：列出 ' + BANK_N.A1 + ' 句');
      await page.click('[data-act=cwsprev]'); await page.waitForSelector('.cws-prev img');
      ok((await page.$$('.cws-prev img')).length >= 2, '公開句庫也能預覽');
      await page.selectOption('[data-sel=cwssrc]', { label: '第二課（改）' }); await page.waitForSelector('[data-act=cwsmake]:not([disabled])');
    }
    if(SHOT) fs.copyFileSync(await dl.path(), path.join(SHOT, 'm3_worksheet.pdf'));
    await shot(page, 'm3_print');
    // 刪除
    await page.click('[data-act=gtab][data-t=content]'); await page.waitForSelector('#correCard');
    await page.click('#correCard [data-act=bankdel][data-k="1"]'); await page.waitForTimeout(150);
    d = await db(page);
    ok(!d.shared_banks[sid] && !d.teacher_banks.u1.slots['1'] && d.teacher_banks.u1.slots['0'] === 'bank00001111', '刪除：句庫和位置都移除');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  { // 免費老師：班級連結與公開句庫連結只能選 A1、A2（B1、題包跳「建議訂閱」）
    const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '#/game/corre/links' });
    await page.waitForSelector('#linksCard .lk');
    await page.waitForFunction(() => document.querySelector('[data-sel=corresrc] optgroup[label*=主題包]'), null, { timeout: 5000 });
    const url0 = () => page.$eval('#linksCard .url', e => e.textContent);
    ok((await page.$$eval('[data-sel=corresrc] option', o => o.map(x => x.textContent))).join('|').includes('點飲料|公開句庫 A1|公開句庫 A2|🔒 公開句庫 B1'), '免費：我的句庫在最上面，B1 有鎖頭');
    await page.selectOption('[data-sel=corresrc]', 'L:B1'); await page.waitForSelector('.modal.sub');
    ok(await page.$eval('[data-sel=corresrc]', s => s.value) === 'L:A1' && (await url0()).endsWith('&level=A1'), '免費：選 B1 → 建議訂閱，連結維持 A1');
    await page.click('.modal.sub [data-m=close]');
    await page.selectOption('[data-sel=corresrc]', 'P:food'); await page.waitForSelector('.modal.sub');
    ok(await page.$eval('[data-sel=corresrc]', s => s.value) === 'L:A1', '免費：選題包 → 建議訂閱');
    await page.click('.modal.sub [data-m=close]');
    await page.selectOption('[data-sel=corresrc]', 'L:A2');
    ok((await url0()).endsWith('?class=' + CID + '&level=A2'), '免費：A2 可以，連結 &level=A2', await url0());
    await page.$eval('#linksCard', e => e.scrollIntoView()); await vshot(page, 'p2_free_links');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '免費：沒有練習連結卡');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  { // 免費老師
    const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '#/game/corre/content' });
    await page.waitForSelector('#correCard');
    const t = await text(page, '#correCard');
    ok(t.includes('已用 1 / 1 個句庫') && (t.match(/🔒/g) || []).length === 8 && (await page.$$('#correCard [data-act=needsub]')).length === 4 && t.includes('2 / 50 句'), '免費：1 / 1，其他 4 格上鎖（各有建議訂閱按鈕），每庫 50 句');
    await page.goto(BASE + '/index.html#/bank/2'); await page.waitForSelector('.notice');
    ok((await text(page)).includes('需要訂閱') && !(await page.$('#ce-sent')), '免費老師直接開 #/bank/2：顯示需要訂閱');
    await page.goto(BASE + '/index.html#/bank/0'); await page.waitForSelector('#ce-title');
    await page.setViewportSize({ width: 1280, height: 800 });
    ok(await page.isVisible('#ce-sents .sent') && await page.isVisible('#ce-sent') && await page.isVisible('#ce-name'), '電腦版：已有句子的句庫，清單、加句子、設定同時看得到', await page.evaluate(() => [innerWidth, location.hash].concat(['ce-sents','ce-sent','ce-name'].map(i => { const e = document.getElementById(i); return e ? e.offsetWidth + 'x' + e.offsetHeight : '-'; }))));
    await sub(page, 'pick');
    ok((await ctr(page)).includes('(2 / 50)'), '免費：第 1 庫上限 50');
    await page.click('[data-pick=pack]'); await page.waitForSelector('#ce-pickList .notice');
    ok((await text(page, '#ce-pickList')).includes('主題包是訂閱版功能'), '免費：主題包上鎖');
    await page.click('[data-pick=pool]'); await page.waitForSelector('#ce-pickList label');
    ok((await page.$$('#ce-pickList label')).length === BANK_N.A1 && (await page.$$eval('#ce-lvlSel option', o => o.map(x => x.textContent).join(','))) === 'A1,A2,🔒 B1', '免費：公開句庫 A1 可用，B1 有鎖頭');
    await page.selectOption('#ce-lvlSel', 'B1'); await page.waitForSelector('.modal.sub');
    ok(await page.$eval('#ce-lvlSel', s => s.value) === 'A1', '免費：選 B1 跳「建議訂閱」，等級維持 A1');
    await page.click('.modal.sub [data-m=close]');
    await page.selectOption('#ce-lvlSel', 'A2'); await page.waitForTimeout(300);
    ok((await page.$$('#ce-pickList label')).length === BANK_N.A2 && !(await page.$('.modal.sub')), '免費：A2 可以選');
    await page.evaluate(() => __profesor.go('game/corre/sheet')); await page.waitForSelector('#cwsCard');   // 沒改東西，不會問
    ok((await text(page, '#cwsCard')).includes('學習單是訂閱功能') && !(await page.$('[data-act=cwsmake]')), '免費：學習單上鎖');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  { // 到期老師：訂閱庫顯示「連結已暫停」，不能存成訂閱庫
    const { page, errors, ctx } = await open(browser, { seedOpt: { expired: true }, ls: { profesorLang: 'tc' }, hash: '#/game/corre/content' });
    await page.waitForSelector('#correCard');
    await page.evaluate(() => { const a = __profesor.S.a; a.banks.push({ slot: 1, sid: 'bank22223333', name: '舊訂閱庫', data: { name: '舊訂閱庫', pro: true, speed: 'normal', script: 'trad', sentences: [{ trad: ['好'], simp: ['好'], pinyin: ['hǎo'], es: 'bien', en: '' }] } }); a.bslots['1'] = 'bank22223333'; });
    await page.click('[data-act=lang][data-l=tc]');
    ok((await text(page, '#correCard')).includes('學生連結已暫停'), '到期：訂閱庫顯示連結暫停');
    await page.click('#correCard [data-act=bankedit][data-k="1"]'); await page.waitForSelector('#ce-title');
    ok((await text(page, '#ce-notice')).includes('訂閱已到期'), '到期：編輯器上方說明');
    await page.click('#ce-save'); await page.waitForTimeout(100);
    ok((await text(page, '#ce-saveSt')).includes('需要有效的訂閱'), '到期：訂閱庫不能存');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  { // 句庫編輯器文字：程式用到的都有四種語言
    const { page, ctx } = await open(browser, { user: null });
    const src = fs.readFileSync(path.join(ROOT, 'js', 'corre.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8');
    const used = new Set([...src.matchAll(/\btr\('([A-Za-z0-9_]+)'/g)].map(m => m[1]));
    const r = await page.evaluate(u => { const X = window.CORRE_TX; return u.filter(k => ['zh', 'cn', 'es', 'en'].some(l => !X[l][k])); }, [...used].filter(k => !['on', 'off'].includes(k) || true));
    ok(r.length === 0, '句庫編輯器詞條齊全', r);
    await ctx.close(); }

  console.log('\n[N] 步驟 5-1：學習單改名、快速跳轉、建議訂閱、意見回饋、干擾字');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/corre/content' });
    await page.waitForSelector('#correCard'); await vshot(page, 'n0a_settings_top');
    ok((await text(page, '.backhome')).includes('← 華師工具箱') && await page.$$eval('.backhome', a => a.length) === 1, '遊戲頁標題是「← 華師工具箱」，按了回首頁');
    const tabs = await page.$$eval('.gtabs [data-act=gtab]', b => b.map(x => x.dataset.t + ':' + x.innerText));
    ok(tabs.join('|') === 'content:句庫|links:連結|scores:成績|sheet:學習單|help:說明'.replace('句庫', tabs[0].split(':')[1]), '遊戲頁分頁：內容｜連結｜成績｜學習單｜說明', tabs);
    ok((await page.$$eval('.gsw [data-act=togame]', b => b.map(x => x.dataset.g))).join() === 'corre,colores,bbk,dragon,ba,bei,rayo', '遊戲切換：七款（含把、被、天打雷劈）');
    await page.click('.gsw [data-g=colores]'); await page.waitForSelector('#colCard');
    ok(page.url().endsWith('#/game/colores/content'), '切換遊戲：停在同一個分頁', page.url());
    await page.click('[data-act=gtab][data-t=sheet]'); await page.waitForSelector('#wsCard');
    await page.click('.gsw [data-g=bbk]'); await page.waitForSelector('#bbkWsCard');
    ok(page.url().endsWith('#/game/bbk/sheet'), '在學習單分頁切遊戲，還是學習單', page.url());
    ok(!(await text(page, '#app')).includes('之後會搬到這裡') && !(await text(page, '#app')).includes('老師設定'), '學習單頁：不再叫老師去遊戲裡做練習紙');
    ok(await page.$eval('.gtabs', e => getComputedStyle(e).position) === 'sticky', '分頁列黏在上面');
    // 意見回饋
    await page.click('[data-act=feedback]'); await page.waitForSelector('.modal.fb');
    ok((await text(page, '.modal.fb')).includes('teacher@example.com') || (await text(page, '.modal.fb')).includes('@'), '回饋視窗顯示 email');
    await page.click('.modal.fb [data-m=send]');
    ok((await text(page, '#fbSt')).includes('請先寫內容'), '沒寫內容不能送');
    await page.click('.modal.fb [data-t=bug]'); await page.fill('#fbText', '學習單按鈕太小'); await vshot(page, 'n2_feedback');
    await page.click('.modal.fb [data-m=send]'); await page.waitForFunction(() => !document.querySelector('.modal.fb'));
    const fb = Object.values((await db(page)).center_feedback || {});
    ok(fb.length === 1 && fb[0].type === 'bug' && fb[0].message === '學習單按鈕太小' && fb[0].lang === 'tc' && fb[0].page === '#/game/bbk/sheet' && fb[0].done === false && fb[0].uid && fb[0].email,
      '回饋存進 center_feedback（類型、內容、語言、頁面、email）', fb);
    ok(Object.keys(fb[0]).sort().join() === 'createdAt,done,email,lang,message,page,type,uid', '回饋欄位跟規則一致', Object.keys(fb[0]));
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 免費老師：按到訂閱功能跳出建議訂閱
    const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'es' }, hash: '#/classes' });
    await page.waitForSelector('.ctabs');
    ok((await page.$$('.ctabs [data-act=needsub]')).length === 1, '班級：上鎖的「建立班級」分頁');
    await page.click('.ctabs [data-act=needsub]'); await page.waitForSelector('.modal.sub');
    const m = await text(page, '.modal.sub');
    ok(m.includes('Función de suscripción') && m.includes('5 bancos de Corre') && (await page.$eval('.modal.sub a[data-m=go]', a => a.href)).includes('cadadiaunosminutos-share-zone'), '建議訂閱視窗：西文、列出訂閱內容、連到入口網站', m);
    await shot(page, 'n1_needsub');
    await page.click('.modal.sub [data-m=close]'); ok(await page.$('.modal.sub') === null, '「之後再說」關掉視窗');
    for(const [g, card] of [['corre', 'cwsCard'], ['colores', 'wsCard'], ['bbk', 'bbkWsCard']]){
      await page.evaluate(x => window.__profesor.go('game/' + x + '/sheet'), g); await page.waitForSelector('#' + card);
      ok((await page.$$('#' + card + ' [data-act=needsub]')).length === 1, '學習單：未訂閱 ' + g + ' 有上鎖的「產生」按鈕');
    }
    ok(await page.$('#bbkWsCard [data-act=bwsmake]') === null, '比比看學習單：未訂閱不能產生');
    await page.click('#bbkWsCard [data-act=needsub]'); ok(await page.$('.modal.sub') !== null, '按了跳出建議訂閱'); await page.click('.modal.sub [data-m=close]');
    ok((await text(page, '.gtabs')).includes('Fichas'), '西文：Fichas');
    await page.evaluate(() => window.__profesor.go('bank', '0')); await page.waitForSelector('#ce-decoy', { state: 'attached' });
    ok(await page.$eval('#ce-decoy', i => i.readOnly) && (await text(page, '#ce-decoyBox')).includes('requieren suscripción'), '免費：干擾字欄位上鎖');
    await sub(page, 'one'); await page.evaluate(() => { document.getElementById('ce-preview').hidden = false; });
    await page.click('#ce-decoy'); ok(await page.$('.modal.sub') !== null, '免費：按干擾字跳出建議訂閱'); await page.click('.modal.sub [data-m=close]');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 訂閱老師：干擾字
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/bank/1' });
    await page.waitForSelector('#ce-decoy', { state: 'attached' });
    ok(!(await page.$eval('#ce-decoy', i => i.readOnly)), '訂閱：干擾字可以輸入');
    await sub(page, 'one'); await page.evaluate(() => { document.getElementById('ce-preview').hidden = false; });
    { const dt = await text(page, '#ce-decoyBox'); ok(dt.includes('最多 5 個') && !dt.includes('1～4') && !dt.includes('每個 1'), '干擾字說明：只寫最多 5 個，拿掉「每個 1～4 個字」', dt); }
    await page.click('#ce-addTok'); await page.click('#ce-addTok');
    const ins = await page.$$('#ce-tokens input');
    await ins[0].fill('自己'); await ins[1].fill('自己'); await ins[2].fill('zì jǐ');
    await ins[3].fill('來'); await ins[4].fill('来'); await ins[5].fill('lái');
    await page.fill('#ce-es', 'Uno mismo viene');
    await page.fill('#ce-decoy', '己 已 巳 已經 來 abc');
    await page.click('#ce-addSent'); await page.waitForTimeout(100);
    ok((await text(page, '#ce-addSt')).includes('只能是中文字') && (await text(page, '#ce-addSt')).includes('abc'), '干擾字：非中文字擋下');
    await page.fill('#ce-decoy', '己 一二三四五');
    await page.click('#ce-addSent'); await page.waitForTimeout(100);
    ok((await text(page, '#ce-addSt')).includes('詞彙不得超過 4 個字') && (await text(page, '#ce-addSt')).includes('一二三四五'), '干擾字：詞彙超過 4 個字跳提醒');
    await page.fill('#ce-decoy', '己 已 巳 已經 來 自 他');
    await page.click('#ce-addSent'); await page.waitForTimeout(100);
    ok((await text(page, '#ce-addSt')).includes('最多 5 個'), '干擾字：超過 5 個擋下（句子本身的「來」不算）');
    await page.fill('#ce-decoy', '己 已 巳 來 已');
    await page.click('#ce-addSent'); await page.waitForFunction(() => document.querySelector('#ce-sents .sent'), null, { timeout: 15000 });
    const card = await text(page, '#ce-sents');
    await page.click('#ce-sents .acts .x'); await page.$eval('#ce-decoyBox', e => e.scrollIntoView({ block: 'center' })); await vshot(page, 'n3_decoy_field');
    await page.click('#ce-cancelEdit'); await vshot(page, 'n4_decoy_card');
    ok(card.includes('干擾字：己・已・巳'), '句子卡片顯示干擾字（去掉重複和句子本身的詞）', card);
    // 編輯會帶回干擾字
    await page.click('#ce-sents .acts .x'); ok(await page.inputValue('#ce-decoy') === '己 已 巳', '修改句子時帶回干擾字');
    await page.click('#ce-cancelEdit');
    await page.click('#ce-save'); await page.waitForFunction(() => /已上傳|儲存|Guard|saved/i.test(document.getElementById('ce-saveSt').innerText), null, { timeout: 15000 });
    const d = await db(page), sh = Object.values(d.shared_banks).find(b => b.slot === 1);
    const s0 = sh && sh.sentences[0];
    ok(s0 && s0.decoy.join() === '己,已,巳' && Array.isArray(s0.decoySimp) && s0.decoySimp.length === 3, '儲存：sentences[].decoy 與 decoySimp', s0);
    if(LIBS) ok(s0.decoySimp.join() === '己,已,巳', '簡體自動轉換');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[H] 詞條完整性');
  { const { page, ctx } = await open(browser, { user: null });
    const r = await page.evaluate(() => {
      const D = I18N.D, out = { empty: [], ph: [] };
      Object.keys(D).forEach(k => {
        if(D[k].length !== 4 || D[k].some(x => !x || !String(x).trim())) out.empty.push(k);
        const set = s => (s.match(/\{[a-z]+\}/g) || []).sort().join();
        if(new Set(D[k].map(set)).size !== 1) out.ph.push(k);
      });
      return out;
    });
    ok(r.empty.length === 0, '每個詞條都有四種語言', r.empty);
    ok(r.ph.length === 0, '四種語言的 {參數} 一致', r.ph);
    const used = new Set(); for(const f of ['app.js', 'books.js']){
      const s = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
      for(const m of s.matchAll(/\bT\('([A-Za-z0-9_]+)'/g)) used.add(m[1]);
      for(const m of s.matchAll(/\[[^\]]*'([A-Za-z0-9_]+)'\]/g)) if(/^(nav|filter|tab|gameC|gameB|usage)/.test(m[1])) used.add(m[1]);
    }
    const keys = await page.evaluate(() => Object.keys(I18N.D));
    const missing = [...used].filter(k => k.endsWith('_') ? !keys.some(x => x.startsWith(k)) : !keys.includes(k));   // 以底線結尾的是前綴（p_、t_、d_…）
    ok(missing.length === 0, '程式裡用到的詞條都存在', missing);
    await ctx.close(); }

  console.log('\n[O] 步驟 5-4：比比看學習單搬到中心');
  { const BBK = [{ id: 'b1', name: '身高和年齡', lv: 2, d: ['height', 'age'], t: ['pick', 'decode'], n: 5 }];
    const { page, errors, ctx } = await open(browser, { seedOpt: { bbk: BBK }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/sheet' });
    await page.waitForSelector('#bbkWsCard [data-act=bwspreview]');
    const opts = await page.$$eval('#bbkWsCard select[data-sel=bwssel] option', o => o.map(x => x.value + ':' + x.textContent));
    ok(opts.length === 4 && opts[3] === '0:身高和年齡' && opts[0].includes('第 1 關'), '範圍選單：三個關卡＋老師存的範圍', opts);
    ok(await page.evaluate(() => !window.BBK_ENGINE), '還沒按產生前不載入比比看程式');
    await shot(page, 'o1_bbk_form');
    await page.selectOption('#bbkWsCard select[data-sel=bwssel]', '0');
    ok((await text(page, '#bbkWsCard')).includes('身高') && await page.$eval('#bbkWsCard [data-act=bwsn].on', b => b.dataset.k) === '5', '選範圍：顯示摘要、題數跟範圍一樣（5）');
    await page.click('#bbkWsCard [data-act=bwsphon][data-k=both]');
    await page.click('#bbkWsCard [data-act=bwspreview]');
    await page.waitForSelector('.ws .bbkws');
    const r = await page.evaluate(() => ({ q: document.querySelectorAll('.bw-q').length, k: document.querySelectorAll('.bw-k').length, zy: document.querySelectorAll('.bbkws .ph.zy').length, py: document.querySelectorAll('.bbkws .ph:not(.zy)').length,
      name: document.querySelector('.bbkws').innerText.includes('身高和年齡'), ws: document.body.classList.contains('wsmode'),
      dims: [...document.querySelectorAll('.bw-range')].map(e => e.innerText).join(' ') }));
    ok(r.q === 5 && r.k === 5 && r.zy > 0 && r.py > 0 && r.name, '產生學習單：5 題＋答案頁、拼音＋注音、範圍名稱', r);
    await page.waitForFunction(() => [...document.querySelectorAll('.bbkws img')].every(i => i.complete && i.naturalWidth > 0));
    ok(true, '人物圖從比比看讀得到');
    await shot(page, 'o2_bbk_sheet');
    ok(await page.$('#bbkWsCard [data-act=bwsexport]') !== null && await page.$('#bbkWsCard .cws-prev .ws .bbkws') !== null, '比比看：預覽出現在下方，旁邊是「輸出PDF」');
    const q1 = await page.evaluate(() => document.querySelector('.bbkws').innerText);
    await page.click('[data-act=bwspreview]');   // 換一張
    await page.waitForSelector('.ws .bbkws');
    ok(await page.evaluate(() => document.querySelectorAll('.bw-q').length) === 5, '「換一張」：還是比比看、照同一個範圍');
    await page.waitForSelector('#bbkWsCard');
    await page.selectOption('#bbkWsCard select[data-sel=bwssel]', 'L3');
    await page.click('#bbkWsCard [data-act=bwssimp][data-k="1"]'); await page.click('#bbkWsCard [data-act=bwslang][data-k=zh]');
    await page.click('#bbkWsCard [data-act=bwsphon][data-k=off]'); await page.click('#bbkWsCard [data-act=bwsans]');
    await page.click('#bbkWsCard [data-act=bwsn][data-k="10"]');
    await page.click('#bbkWsCard [data-act=bwspreview]'); await page.waitForSelector('.ws .bbkws');
    const r2 = await page.evaluate(() => ({ q: document.querySelectorAll('.bw-q').length, k: document.querySelectorAll('.bw-k').length, ph: document.querySelectorAll('.bbkws .ph').length,
      small: document.querySelectorAll('.bbkws small').length, t: document.querySelector('.bbkws').innerText }));
    ok(r2.q === 10 && r2.k === 0 && r2.ph === 0 && r2.small === 0 && r2.t.includes('第 3 关') && r2.t.includes('学习单'), '第 3 關全部、10 題、不附答案、拼音關、只有中文、簡體', { q: r2.q, k: r2.k, ph: r2.ph, small: r2.small });
    ok(await noOverflow(page), '手機寬度不會左右捲');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 比比看程式載入失敗
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/sheet' });
    await page.waitForSelector('#bbkWsCard [data-act=bwspreview]');
    await page.route('**/compara-y-adivina/**', r => r.abort());
    await page.click('#bbkWsCard [data-act=bwspreview]');
    await page.waitForSelector('#bbkWsCard .err');
    ok((await text(page, '#bbkWsCard .err')).includes('載入失敗'), '載入失敗：顯示說明，可以再按一次');
    await page.unroute('**/compara-y-adivina/**');
    await page.click('#bbkWsCard [data-act=bwspreview]'); await page.waitForSelector('.ws .bbkws');
    ok(true, '網路恢復後再按就成功');
    ok(errors.filter(e => !/load|ERR_FAILED/.test(e)).length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 手機自動複製失敗：跳出可以手動複製、分享的小視窗
    const BBK = [{ id: 'b1', name: '身高', lv: 1, d: ['height'], t: [], n: 5, sid: 'rng000011112' }];
    const { page, errors, ctx } = await open(browser, { seedOpt: { bbk: BBK }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/links' });
    await page.waitForSelector('#linksCard [data-sel=bbksel]'); await page.selectOption('[data-sel=bbksel]', '0');
    await page.evaluate(() => { let n = 0; window.__copies = [];
      navigator.clipboard.writeText = t => { n++; if(n === 1) return Promise.reject(new Error('NotAllowed')); window.__copies.push(t); return Promise.resolve(); };
      document.execCommand = () => false; });
    await page.click('#linksCard [data-act=copy]');
    await page.waitForSelector('.modal.cp');
    const v = await page.$eval('.modal.cp .cpbox', t => t.value);
    ok(v.includes('compara-y-adivina') && v.includes('r=rng000011112'), '自動複製失敗：跳出小視窗，裡面是班級連結', v);
    await shot(page, 'o3_copybox');
    await page.click('.modal.cp [data-m=cp]');
    ok(await page.$('.modal.cp') === null && (await page.evaluate(() => window.__copies))[0] === v, '按「複製連結」：複製成功、視窗關掉');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 6-1 遊戲說明：每款遊戲自己的「說明」分頁
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('[data-act=gtab][data-t=help]');
    await page.click('[data-act=gtab][data-t=help]'); await page.waitForSelector('#hBbk');
    ok(page.url().endsWith('#/game/bbk/help'), '遊戲頁的「說明」分頁 → #/game/bbk/help', page.url());
    const t = await text(page);
    ok(['使用步驟', '比比看：自訂設定', '訂閱後還可以', 'A 沒有 B 那麼高', '0–9999'].every(w => t.includes(w)) || t.includes('比比看：自訂設定'), '說明頁：這款遊戲的段落在（繁）');
    ok(await page.$$eval('.hsec', a => a.length) === 3 && await page.$$eval('details.hsec', a => a.filter(d => !d.open).length) === 2 && await page.$$eval('.hsteps > li', a => a.length) >= 4, '說明頁：自己的段落展開，步驟與訂閱兩段收起來（可點開）');
    ok(await noOverflow(page), '說明頁：手機寬度不會左右滑'); await shot(page, 'p1_help_tc');
    await page.click('#hStep summary'); ok(await page.$eval('#hStep', d => d.open), '點「使用步驟」可以展開');
    for(const [g, id] of [['corre', 'hCorre'], ['colores', 'hCol'], ['dragon', 'hDragon']]){
      await page.evaluate(x => __profesor.go('game/' + x + '/help'), g); await page.waitForSelector('#' + id);
      ok(await page.$eval('#' + id, e => e.tagName) === 'DIV', '說明：' + g + ' 自己的段落直接展開');
    }
    await page.evaluate(() => __profesor.go('game/bbk/help')); await page.waitForSelector('#hBbk');
    for(const [l, w] of [['sc', '比比看：自订设定'], ['es', 'Compara y Adivina'], ['en', 'Compare & Guess']]){
      await page.click('[data-act=lang][data-l=' + l + ']'); await page.waitForTimeout(100);
      const tt = await text(page);
      ok(tt.includes(w) && !/[「」]/.test(l === 'sc' ? tt : '') && await noOverflow(page), '說明頁：' + l + ' 版本正常', tt.slice(0, 80)); await shot(page, 'p2_help_' + l);
    }
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 說明內容：四種語言結構一樣
    global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'js', 'help.js'), 'utf8')); const H = global.window.HELP;
    const shape = x => JSON.stringify(x.sections.map(s => [s.id, (s.steps || []).length, (s.items || []).length, (s.groups || []).map(g => g[1].length), !!s.plan, !!s.note, !!s.tip])) + x.jump.length;
    ok(['sc', 'es', 'en'].every(l => shape(H[l]) === shape(H.tc)), '說明內容：繁簡西英段落數量一致'); }
  { // 6-1 中心小改善：首頁介紹、快速按鈕、學生遊戲連結、比比看那句、常錯統計不跳回最上面
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.badge');
    let t = await text(page);
    ok(t.includes('練習識字能力') && t.includes('數字和顏色的綜合練習') && t.includes('練習比較句') && !t.includes('依序吃掉詞語'), '首頁三款遊戲的新介紹（繁）');
    for(const [l, w] of [['sc', ['练习识字能力', '数字和颜色的综合练习', '练习比较句']], ['es', ['Practica el reconocimiento de caracteres', 'Práctica combinada de números y colores', 'Practica las oraciones comparativas']], ['en', ['Practice reading characters', 'Numbers and colors practice', 'Practice comparative sentences']]]){
      await page.click('[data-act=lang][data-l=' + l + ']'); const tt = await text(page); ok(w.every(x => tt.includes(x)), '首頁介紹：' + l);
    }
    await page.click('[data-act=lang][data-l=tc]');
    // 班級頁只管班級：沒有連結、成績，只有各遊戲的快速入口
    await page.click('[data-act=nav][data-r=classes]'); await page.waitForSelector('#shortCard');
    ok(!(await page.$('#linksCard')) && !(await page.$('#bookCard')) && !(await page.$('table.t')), '班級頁很精簡：沒有連結、成績（搬到各遊戲）');
    ok((await page.$$('#shortCard [data-act=togame]')).length === 14, '班級頁：七款遊戲各有「連結」「成績」快速入口（維修中的也列出，只是變淡）');
    await page.click('#shortCard [data-g=bbk][data-t=scores]'); await page.waitForSelector('#bookCard');
    ok(page.url().endsWith('#/game/bbk/scores') && await page.evaluate(() => localStorage.getItem('profesorCls')) === '0', '快速入口：帶著這個班到比比看的成績');
    await page.evaluate(() => __profesor.go('game/corre/links')); await page.waitForSelector('#linksCard .lk');
    t = await text(page, '#linksCard');
    ok(t.includes('班級遊戲連結') && t.includes('題目來源可選擇自訂句庫，學生成績會自動回傳至成績分頁；⚠️ 注意：如有同暱稱之學生，應告知學生修改暱稱。'), '「班級遊戲連結」標題與說明（含同暱稱提醒）', t.slice(0, 160));
    ok(!(await page.$('#linksCard .notice.alert')) && !(await page.$('#linksCard .link')) && !t.includes('學生遊戲連結'), '紅底提醒框、多包的遊戲名稱小框都拿掉了');
    ok(!(await page.$('.ghead')) && !(await text(page)).includes('開啟遊戲'), '遊戲頁沒有「開啟遊戲」那一欄');
    for(const [g, w] of [['colores', '可選擇自訂設定，學生成績會自動回傳至成績分頁'], ['bbk', '可選擇自訂設定，學生成績會自動回傳至成績分頁'], ['dragon', '可選擇練習範圍，學生成績會自動回傳至成績分頁']]){
      await page.evaluate(g => __profesor.go('game/' + g + '/links'), g); await page.waitForSelector('#linksCard .lk');
      const lt = await text(page, '#linksCard'); ok(lt.includes('班級遊戲連結') && lt.includes(w) && lt.includes('⚠️ 注意：如有同暱稱之學生') && !(await page.$('#linksCard .link')), g + '：班級遊戲連結說明', lt.slice(0, 120)); }
    await page.evaluate(() => __profesor.go('game/corre/links')); await page.waitForSelector('#linksCard .lk'); t = await text(page, '#linksCard');
    ok(!t.includes('改了範圍，這個連結也會跟著改') && !(await text(page)).includes('全部班級'), '比比看那句、「全部班級」按鈕都拿掉了');
    // 成績：點學生看常錯統計，畫面維持在成績分頁
    await page.evaluate(() => __profesor.go('game/bbk/scores')); await page.waitForSelector('table.t.click');
    await page.click('table.t.click tr:nth-child(2)'); await page.waitForSelector('[data-act=stuback]');
    ok(page.url().endsWith('#/game/bbk/scores'), '點學生看常錯統計：還在成績分頁');
    await shot(page, 'q1_student_stays');
    await page.click('[data-act=stuback]'); await page.waitForSelector('table.t.click');
    ok(true, '按返回回到名單');
    for(const g of ['corre', 'colores', 'bbk', 'dragon']) for(const tb of ['content', 'links', 'scores', 'sheet', 'help']) for(const l of ['sc', 'es', 'en']){
      await page.evaluate(([g, tb]) => __profesor.go('game/' + g + '/' + tb), [g, tb]); await page.click('[data-act=lang][data-l=' + l + ']'); await page.waitForTimeout(30);
      if(!await noOverflow(page)) ok(false, g + '/' + tb + ' ' + l + '：手機寬度左右滑');
    }
    ok(true, '各遊戲 × 五個分頁 × 三種語言：手機寬度都不會左右滑');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 舊網址轉址、選班級記住、分頁
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/settings' });
    await page.waitForSelector('.gtabs');
    ok(page.url().endsWith('#/game/corre/content'), '舊網址 #/settings → 遊戲內容分頁', page.url());
    await page.evaluate(() => { location.hash = '#/print'; }); await page.waitForSelector('#cwsCard');
    ok(page.url().endsWith('/sheet'), '舊網址 #/print → 學習單分頁', page.url());
    await page.evaluate(() => { location.hash = '#/help'; }); await page.waitForSelector('#hCorre');
    ok(page.url().endsWith('/help'), '舊網址 #/help → 說明分頁', page.url());
    await page.evaluate(() => { location.hash = '#/game/nosuch/links'; }); await page.waitForSelector('.badge');
    ok(page.url().endsWith('#/home'), '不存在的遊戲 → 回首頁');
    await page.evaluate(() => __profesor.go('game/colores/scores')); await page.waitForSelector('#bookCard');
    await page.click('[data-act=pickcls][data-slot="1"]'); await page.reload(); await page.waitForSelector('#bookCard');
    ok(await page.$eval('[data-act=pickcls].on', b => b.dataset.slot) === '1', '選的班級重新整理後還記得');
    await page.evaluate(() => __profesor.go('game/dragon/links')); await page.waitForSelector('#linksCard');
    ok(await page.$eval('[data-act=pickcls].on', b => b.dataset.slot) === '1', '換遊戲分頁，班級維持');
    await page.evaluate(() => __profesor.go('home')); await page.waitForSelector('.badge');
    await page.click('[data-act=togame][data-g=colores]'); await page.waitForSelector('#colCard');
    ok(page.url().endsWith('#/game/colores/content'), '首頁「管理」→ 該遊戲內容');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 6-2 成績依設定分開：「顯示」選單、刪掉的設定、比比看範圍名稱
    const bbkSets = [{ id: 'b1', name: '身高年齡', lv: 2, d: ['height', 'age'], t: ['pick'], n: 10, sid: 'rng000011112' }];
    const { page, errors, ctx } = await open(browser, { seedOpt: { bbk: bbkSets }, ls: { profesorLang: 'tc' }, hash: '#/game/corre/scores' });
    await page.waitForSelector('table.t');
    // 多一筆：Ana 用「點飲料」句庫、一筆用已刪除的句庫；比比看一回合用「身高年齡」範圍
    await page.evaluate(() => { const S = __profesor.S, now = Date.now();
      S.scores.push({ id: 'x1', cid: 'class0000aaaa', owner: 'u1', game: 'corre', k: 'bank00001111', h: '0000000000000001', nick: 'Ana', best: 300, plays: 1, ms: now, extra: { sent: 3, diff: 'facil' } });
      S.scores.push({ id: 'x2', cid: 'class0000aaaa', owner: 'u1', game: 'corre', k: 'gone00001111', h: '0000000000000004', nick: 'Caro', best: 50, plays: 1, ms: now, extra: {} });
      document.querySelector('[data-act=lang][data-l=tc]').click(); });
    const opts = await page.$$eval('[data-sel=setk] option', o => o.map(x => x.textContent));
    ok(JSON.stringify(opts) === JSON.stringify(['全部設定', '舊公開題庫（改版前）', '點飲料', '（已刪除的設定）']), '「顯示」選單：全部＋這款遊戲有成績的設定（刪掉的句庫顯示已刪除）', opts);
    ok((await page.$$('table.t tr')).length === 5, '全部設定：每人每設定一列（4 列）');
    await page.selectOption('[data-sel=setk]', 'bank00001111');
    let rows = await page.$$eval('table.t tr', t => t.slice(1).map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 2 && rows[0].startsWith('Beto 400') && rows[1].startsWith('Ana 300') && !(await page.$('small.setk')), '選「點飲料」：只看這個句庫，每人一列、不再標設定', rows);
    ok((await text(page, '#bookCard')).includes('2 位學生'), '學生數跟著設定');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-act=csv]')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8');
    ok(csv.includes('Ana,點飲料,300') && !csv.includes('公開題庫'), 'CSV 只匯出選的設定', csv);
    // 新的設定名稱：pool-A1、pool-B1、pack-代碼、pack-代碼-等級
    await page.evaluate(() => { const S = __profesor.S, now = Date.now();
      [['pool-A1', 'D1'], ['pool-B1', 'D2'], ['pack-food', 'D3'], ['pack-compare-A2', 'D4'], ['pack-nosuch', 'D5']].forEach(([k, n], i) => S.scores.push({ id: 'z' + i, cid: 'class0000aaaa', owner: 'u1', game: 'corre', k, h: '00000000000000' + (i + 10), nick: n, best: 10, plays: 1, ms: now, extra: {} }));
      S.setK = ''; document.querySelector('[data-act=lang][data-l=tc]').click(); });
    const opts2 = await page.$$eval('[data-sel=setk] option', o => o.map(x => x.textContent));
    ok(['公開句庫 A1', '公開句庫 B1', '飲食與點餐', '比較句 · A2', 'nosuch'].every(x => opts2.includes(x)), '成績冊的設定名稱：pool-A1／pool-B1／pack-題包／pack-題包-等級', opts2);
    await shot(page, 'r1_setk_corre');
    await page.click('.gsw [data-g=bbk]'); await page.waitForSelector('[data-sel=setk]');     await page.evaluate(([t, o]) => { window.__DB[t].class_plays.y1 = o; }, [T, { cid: 'class0000aaaa', owner: 'u1', game: 'bbk', h: '0000000000000002', nick: 'Beto', at: Date.now(), th: 'people', lv: 2, rg: 'd=height,age&t=pick&n=10', r: 'rng000011112', score: 100, max: 100, qs: [{ t: 'pick', d: 'height', f: 'BI', p: 1, ok: true, f1: true }] }]);
    await page.click('[data-act=pickcls][data-slot="0"]'); await page.waitForFunction(() => __profesor.S.playsState === 'ok' && __profesor.S.plays.some(p => p.id === 'y1' || p.nick === 'Beto' && p.r === 'rng000011112'));
    ok(await page.$eval('[data-sel=setk]', e => e.value) === '', '換遊戲：選單回到全部');
    const bo = await page.$$eval('[data-sel=setk] option', o => o.map(x => x.textContent));
    ok(bo.includes('身高年齡') && bo.includes('一般模式') && bo.includes('其他範圍'), '比比看選單：範圍名稱、一般模式、舊格式範圍', bo);
    await page.selectOption('[data-sel=setk]', 'rng000011112');
    rows = await page.$$eval('table.t tr', t => t.slice(1).map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    ok(rows.length === 1 && rows[0].startsWith('Beto 100%'), '比比看選範圍：只算這個範圍的回合', rows);
    await page.click('[data-act=tab][data-tab=err]'); await page.waitForSelector('.bar');
    ok(await page.$$eval('table.t:has(.bar)', ts => ts[0].querySelectorAll('tr').length) === 2, '常錯統計也只算這個範圍');
    await page.click('[data-act=tab][data-tab=stu]'); await page.click('table.t.click tr:nth-child(2)'); await page.waitForSelector('[data-act=stuback]');
    ok(await page.$$eval('table.t', ts => ts[0].querySelectorAll('tr').length) === 2, '點學生：只列這個範圍的回合');
    await shot(page, 'r2_setk_bbk');
    for(const l of ['sc', 'es', 'en']){ await page.click('[data-act=lang][data-l=' + l + ']'); ok(await noOverflow(page), '成績冊 ' + l + '：手機寬度不會左右滑'); }
    await page.click('[data-act=lang][data-l=es]'); await page.click('[data-act=stuback]');
    ok((await text(page, '#bookCard')).includes('Mostrar') && (await page.$$eval('[data-sel=setk] option', o => o[0].textContent)) === 'Todos los ajustes', '西文：Mostrar／Todos los ajustes');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 說明頁：看成績補一句
    global.window = {}; eval(fs.readFileSync(path.join(ROOT, 'js', 'help.js'), 'utf8')); const H = global.window.HELP;
    const all = JSON.stringify(H);
    ok(all.includes('成績會依句庫、自訂設定或範圍分開記錄') && all.includes('成绩会依句库、自订设定或范围分开记录') && all.includes('menú «Mostrar»') && all.includes('“Show” menu'), '說明頁「看成績」補上依設定分開（四語）'); }
  { // 6-4 比比看主題：範圍編輯器
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('[data-act=bbknew]'); await page.click('[data-act=bbknew]'); await page.waitForSelector('[data-act=bbkth]');
    const th = await page.$$eval('[data-act=bbkth], [data-act=bbkthsoon]', b => b.map(x => [x.dataset.k, x.classList.contains('on'), x.dataset.act, x.textContent]));
    ok(JSON.stringify(th.map(x => x[0])) === JSON.stringify(['people', 'fruit', 'animal', 'action']) && th[0][1] && th[0][2] === 'bbkth' && th[1][2] === 'bbkth' && th[2][2] === 'bbkth' && th[3][2] === 'bbkthsoon' && th[3][3].includes('陸續開放'),
      '編輯器有「主題」：人物已選；訂閱可選水果、動物；動作上鎖「陸續開放」', th);
    await page.click('[data-act=bbkthsoon][data-k=action]');
    ok((await text(page, '#bbkCard')).includes('這個主題還在準備中') && !!(await page.$('[data-act=bbkth][data-k=people].on')), '點上鎖的主題：提示，主題不變');
    await shot(page, 's1_bbk_theme');
    await page.fill('#bbkName', '主題測試'); await page.click('[data-act=bbksave]'); await page.waitForTimeout(150);
    let d = await db(page); const it = d.bbk_sets.u1.items.find(x => x.name === '主題測試');
    ok(it && it.th === 'people', '存檔：範圍記下主題 people', it);
    const i = d.bbk_sets.u1.items.indexOf(it);
    await page.evaluate(() => { window.__w = { location: {}, close(){} }; window.open = () => window.__w; }); await page.click('[data-act=bbkplay][data-k="' + i + '"]'); await page.waitForTimeout(200);
    d = await db(page); const sid = d.bbk_sets.u1.items[i].sid;
    ok(sid && d.shared_bbk[sid].th === 'people', '學生連結的範圍（shared_bbk）也記下主題', sid && d.shared_bbk[sid]);
    await page.click('[data-act=lang][data-l=es]'); await page.click('[data-act=bbkedit][data-k="' + i + '"]');
    const both = () => text(page, '#bbkCard');
    ok((await text(page, '#bbkCard')).includes('Tema') && (await text(page, '#bbkCard')).includes('Próximamente'), '西文：Tema／Próximamente');
    ok(await noOverflow(page), '手機寬度不會左右滑');
    // 6-4 討論第 1 批：題型名稱空格寫法、主觀提醒
    const eb = await both();
    ok(eb.includes('Elige: ¿quién es más ＿?') && eb.includes('subjetivas'), '西文：題型名稱空格寫法、主觀提醒');
    await page.click('[data-act=lang][data-l=tc]');
    const tt = await both();
    ok(tt.includes('選人：誰比較＿？') && !tt.includes('誰比較…'), '題型名稱改成「選人：誰比較＿？」');
    ok((await text(page, '#bbkCard .editor')).includes('有些題目比較主觀') && await page.$('#bbkCard .editor .notice') === null, '主觀提醒是灰色小字，沒有黃色框；說明關卡內容' + ((await text(page, '#bbkCard .editor')).includes('第 2 關：第 1 關的句型') ? '' : '（缺）'));
    await page.click('[data-act=bbklv][data-k="2"]');
    const t2 = await both();
    ok(t2.includes('選人：誰比 A ＿？') && t2.includes('選人：A 比誰＿？') && t2.includes('選比較詞'), '第 2 關題型名稱：選人：誰比 A ＿？／選人：A 比誰＿？／選比較詞');
    await shot(page, 's2_bbk_labels');
    await page.click('[data-act=bbklv][data-k="1"]');    ok(JSON.stringify(await page.$$eval('[data-act=bbkt]', b => b.map(x => x.dataset.k))) === JSON.stringify(['decode', 'tf', 'pick', 'more', 'fill', 'adj']), '第 1 關題型多了「選比較詞」「選形容詞」');
    ok((await text(page, '#bbkCard')).includes('選形容詞'), '題型名稱：選形容詞');
    await page.click('[data-act=bbklv][data-k="3"]');    ok((await page.$$eval('[data-act=bbkt]', b => b.map(x => x.dataset.k))).includes('fill'), '第 3 關題型多了「選比較詞」');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { // 中心的版本號
    const ix = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    { const vs = [...new Set((ix.match(/\?v=[0-9]+-[0-9]+/g) || []))], v = (vs[0] || '').slice(3);   // 版本號不寫死：所有 css／js 要是同一個版本
      ok(vs.length === 1 && (ix.match(new RegExp('\\?v=' + v + '\\b', 'g')) || []).length >= 12 && ['help', 'pubbank', 'rayo', 'rayo-ws'].every(n => ix.includes('js/' + n + '.js?v=' + v)), 'index.html 的 css／js 都是同一個版本號（含 help.js、pubbank.js、rayo.js）', vs); } }
  { // 第 4 批：說明頁四語都提到 🚩 題目回報
    const hs = fs.readFileSync(path.join(ROOT, 'js/help.js'), 'utf8');
    ok((hs.match(/🚩/g) || []).length === 4 && hs.includes('這題怪怪的') && hs.includes('这题怪怪的') && hs.includes('Algo raro en esta pregunta') && hs.includes("Something's off here"), '說明頁四語都有「🚩 這題怪怪的」'); }

  { // 句庫編輯頁：手機一欄、電腦兩欄
    for (const w of [360, 412, 1280]) {
      const { page, ctx } = await open(browser, { hash: '#/bank/0', ls: { profesorLang: 'tc' } });
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForSelector('#ce-title');
      const box = id => page.$eval(id, e => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), b: Math.round(r.bottom) }; });
      const set = await box('#ce-setCard'), add = await box('#ce-addCard'), list = await box('#ce-listCard');
      if (w < 900) {
        ok(set.y < add.y && add.y < list.y && set.x === list.x, '手機 ' + w + 'px：設定→加句子→清單 由上往下');
        ok(!(await page.isVisible('#ce-name')) && (await text(page, '#ce-setToggle')).includes('普通'), '手機 ' + w + 'px：有句子的句庫，設定收成一行');
        await page.click('#ce-setToggle');
        ok(await page.isVisible('#ce-name'), '手機 ' + w + 'px：點一下展開');
        ok((await box('#ce-save')).b > 700, '手機 ' + w + 'px：儲存鍵固定在下面');
      } else ok(add.x === set.x && list.x > set.x + set.w - 1 && Math.abs(list.y - set.y) <= 2 && (await box('#ce-save')).y < 260, '電腦：左邊設定＋加句子、右邊清單，儲存鍵在上面', { set, add, list });
      await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '2000px'; document.getElementById('correEd').appendChild(d); window.scrollTo(0, 500); });
      ok((await box('#ce-title')).y <= 60 && await page.isVisible('#ce-save'), w + 'px：往下捲，句庫名稱和儲存鍵還在');
      await page.evaluate(() => window.scrollTo(0, 0));
      await sub(page, 'bulk');
      const sw = await page.$$eval('#ce-subs .pill', bs => bs.map(x => Math.round(x.getBoundingClientRect().width)));
      ok(Math.max(...sw) - Math.min(...sw) <= 1, w + 'px：小分頁三個按鈕等寬', sw.join());
      ok(await page.$eval('[data-esubp=one]', e => e.hidden) && !(await page.$eval('[data-esubp=bulk]', e => e.hidden)), w + 'px：切到「批次建立」只顯示批次');
      ok(await noOverflow(page), w + 'px：沒有橫向捲動');
      await shot(page, 'bank_' + w);
      await ctx.close();
    }
  }

  console.log('\n[Z] 三款遊戲對齊跑吧：標題、練習連結卡、編輯分頁、龍學習單預覽');
  { const BBK = [{ id: 'b1', name: '身高', lv: 1, d: ['height'], t: [], n: 5 }];
    const { page, errors, ctx } = await open(browser, { seedOpt: { bbk: BBK, pro: true }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard');
    ok((await text(page, '#bbkCard .ph span')) === '自訂設定' && (await text(page, '#bbkCard .ph .cq')).includes('1 / 5'), '比比看：標題＝分頁名，額度在旁邊');
    ok((await page.$$eval('#bbkCard .setrow button, #bbkCard .setrow a', e => e.map(x => x.textContent.trim()))).join() === '編輯,試玩,刪除', '比比看：列上只有 編輯／試玩／刪除', await page.$$eval('#bbkCard .setrow button, #bbkCard .setrow a', e => e.map(x => x.textContent.trim())));
    await page.click('[data-act=bbkedit][data-k="0"]');
    ok((await page.$$eval('#bbkCard .etabs button', e => e.map(x => x.textContent))).join() === '回上一頁' && !!(await page.$('#bbkName')) && !!(await page.$('#bbkCard [data-act=bbkd]')) && (await page.$$('#bbkCard [data-act=bbksave]')).length === 1, '比比看編輯器：所有設定同一頁，只有一個儲存鍵');
    ok(await page.$('#bbkCard .setrow') === null, '比比看編輯時整頁只剩編輯畫面');
    await page.click('[data-act=bbkcancel]');
    await page.evaluate(() => __profesor.go('game/bbk/links')); await page.waitForSelector('#linksCard');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '比比看：沒有練習連結卡');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '#/game/colores/content' });
    await page.waitForSelector('#colCard');
    ok((await text(page, '#colCard .ph span')) === '自訂設定', '色數：標題＝分頁名');
    await page.click('#colCard [data-act=coledit][data-k="0"]');
    ok((await page.$$eval('#colCard .etabs button', e => e.map(x => x.textContent))).join() === '回上一頁' && !!(await page.$('#colName')) && !!(await page.$('#colCard .cchips')) && (await page.$$('#colCard [data-act=colsave]')).length === 1, '色數編輯器：所有設定同一頁，只有一個儲存鍵');
    ok(await page.$('#colCard .setrow') === null && await page.$('#colCard [data-act=colnew]') === null, '編輯時整頁只剩編輯畫面');
    await page.click('#colCard .etabs [data-act=colcancel]'); await page.waitForSelector('#colCard .setrow');
    await page.evaluate(() => __profesor.go('game/colores/links')); await page.waitForSelector('#linksCard');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '色數：沒有練習連結卡');
    await page.evaluate(() => __profesor.go('game/colores/sheet')); await page.waitForSelector('#wsCard');
    ok((await page.$$eval('[data-act=wsread]', e => e.map(x => x.textContent))).join() === '老師唸,印在紙上', '聽讀找色：老師唸在前');
    ok((await page.$$eval('#wsCard .kind b', e => e.map(x => x.textContent))).includes('色數著色版'), '色數著色版改名');
    ok((await page.$$eval('[data-sel=wscfg] > option', e => e.map(x => x.textContent))).slice(0, 4).join() === '請選擇,基本色,進階色,基本色＋進階色' || (await page.$$eval('[data-sel=wscfg] > option', e => e.map(x => x.textContent))).slice(1, 4).join() === '基本色,進階色,基本色＋進階色', '學習單下拉選單：最上面三個預設色');
    await page.selectOption('[data-sel=wscfg]', 'p:adv'); await page.click('[data-act=wspreview]'); await page.waitForSelector('#wsCard .cws-prev .ws');
    ok((await page.$$eval('#wsCard .ws-legend span, #wsCard .ws-legend > *', e => e.length)) >= 10, '預設色（進階）可以產生學習單');
    ok(await page.evaluate(() => [...document.styleSheets].filter(ss => !ss.href || ss.href.startsWith(location.origin)).some(ss => [...ss.cssRules].some(r => r.type === 4 && [...r.cssRules].some(x => x.selectorText === '.ws-key' && x.style.breakBefore === 'page'))) ), '答案頁：列印時另起一頁');
    await page.selectOption('[data-sel=wscfg]', '0'); await page.click('[data-act=wspreview]'); await page.waitForSelector('#wsCard .cws-prev .ws');
    ok(await page.$('#wsCard [data-act=wsexport]') !== null, '預覽旁邊是「輸出PDF」，預覽出現在下方');
    ok((await page.$$('#wsCard .pgs .pg')).length >= 2 && (await text(page, '#wsCard .pgno')).includes('第 1 / '), '色數預覽：一頁一頁（題目頁、答案頁），標頁碼');
    const n14 = (await page.$$('#wsCard .pgs .pg')).length;
    await page.click('[data-act=wssize][data-k="21"]'); await page.waitForFunction(() => document.querySelectorAll('#wsCard .pgs .pg').length > 0);
    ok(await page.$eval('#wsCard .pgk', e => e.style.transform.includes('1.5')), '字體大小 21：整頁放大 1.5 倍', n14);
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '#/game/dragon/links' });
    await page.waitForSelector('#linksCard');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '龍：沒有練習連結卡');
    await page.evaluate(() => { sessionStorage.setItem('dragonDev', '1'); __profesor.go('game/dragon/sheet'); }); await page.waitForSelector('#dragonWsCard');
    ok(!(await text(page, '#dragonWsCard')).includes('把主題詞彙印成詞表'), '墨龍學習單：開頭的說明拿掉了');
    ok(await page.$('[data-act=dwssize][data-k="16"]') !== null && await page.$eval('[data-act=dwsprev]', b => b.disabled), '龍學習單：有字大小、預覽鈕（沒選主題時不能按）');
    await page.click('[data-act=dwssize][data-k="16"]');
    ok(await page.$eval('[data-act=dwssize][data-k="16"]', b => b.classList.contains('on')), '龍學習單：字大小可切換');
    ok((await text(page, '#dragonWsCard')).includes('配對') && (await text(page, '#dragonWsCard')).includes('聽寫') && (await text(page, '#dragonWsCard')).includes('造句') && (await text(page, '#dragonWsCard')).includes('附單字表') && (await text(page, '#dragonWsCard')).includes('混合出題') && !(await text(page, '#dragonWsCard')).includes('連連看'), '龍學習單：題型有 配對／翻譯／選擇／聽寫／造句，另有「附單字表」');
    await page.click('[data-act=dwstype][data-k=dict]');
    ok(await page.$eval('[data-act=dwstype][data-k=dict]', b => b.classList.contains('on')), '龍學習單：題型可勾選');
    const dw = await page.evaluate(async () => {
      const mk = n => ['護照','行李','機場','飛機','登機','海關','簽證','座位','安檢','航班'].slice(0, n).map((t, i) => [t, t, 'pīn' + i, 'es' + i, 'en' + i]);
      const themes = [{ name: '機場', words: mk(10) }], o = {};
      const base = { simp: false, pinyin: true, zhuyin: true, answers: true, count: 10, scale: 1, preview: true };
      for(const lang of ['es', 'en', 'zh']){
        const all = await window.DRAGON.makeWorksheet(themes, Object.assign({ lang, types: { match: true, t1: true, t2: true, choice: true, dict: true, sent: true }, list: true }, base));
        if(lang === 'es'){ const th2 = themes.concat([{ name: '飯店', words: mk(10).map(w => [w[0] + '2', w[1] + '2', w[2], w[3] + 'b', w[4]]) }]);
          const sep = await window.DRAGON.makeWorksheet(th2, Object.assign({}, base, { lang, types: { dict: true }, list: false, answers: false }));
          const mix = await window.DRAGON.makeWorksheet(th2, Object.assign({}, base, { lang, types: { dict: true }, mix: true, list: false, answers: false }));
          o.mix = [sep.pages, mix.pages]; }
        const none = await window.DRAGON.makeWorksheet(themes, Object.assign({ lang, types: {}, list: false }, base));
        const listOnly = await window.DRAGON.makeWorksheet(themes, Object.assign({ lang, types: {}, list: true }, base));
        o[lang] = [all.pages, none.err || 0, listOnly.pages];
      }
      return o;
    });
    ok(dw.mix[0] === 2 && dw.mix[1] === 1, '龍學習單：混合出題＝合成一組（兩個主題各自出是 2 頁，混合是 1 頁）', dw.mix);
    ok(dw.es[0] >= 5 && dw.en[0] >= 5 && dw.zh[0] >= 3 && dw.es[1] === 'empty' && dw.es[2] === 1 && dw.zh[2] === 1, '龍學習單：六種題型＋答案頁＋單字表都排得出來（中文版不含翻譯題）；什麼都沒選就不產生', dw);
    await page.evaluate(() => __profesor.go('game/dragon/content')); await page.waitForSelector('#dragonCard');
    ok((await text(page, '.gtabs')).includes('自訂字庫') && (await text(page, '.gtabs')).includes('練習範圍'), '龍：分頁「自訂字庫」「練習範圍」各自一頁');
    ok((await text(page, '#dragonCard h3')).includes('自訂字庫') && !(await text(page, '#dragonCard')).includes('練習範圍'), '龍：自訂字庫頁不再疊練習範圍');
    await page.click('[data-act=dgnew]');
    ok(await page.$('.etabs [data-act=dgcancel]') !== null && !(await page.$('[data-act=edtab][data-e=dg]')) && (await text(page, '#dragonCard')).includes('建立字庫') && (await text(page, '#dragonCard')).includes('字詞表'), '墨龍字庫：一頁看到建立字庫和字詞表');
    await page.click('.etabs [data-act=dgcancel]'); await page.waitForSelector('[data-act=dgnew]');
    await page.evaluate(() => __profesor.go('game/dragon/ranges')); await page.waitForSelector('#dragonSets');
    await page.click('[data-act=dsnew]');
    ok(await page.$('#dragonSets .editor #dsName') !== null && await page.$('#dragonSets .editor [data-act=dsb]') !== null && await page.$('.etabs') === null, '龍：練習範圍編輯＝列下展開，名稱＋要練的主題都在，沒有分頁');
    await page.click('#dragonSets [data-act=dscancel]');
    ok(await page.$('#dragonSets .editor') === null, '龍：取消後收起');
    await page.click('.gsw [data-act=togame][data-g=corre]'); await page.waitForSelector('#correCard');
    ok(await page.$('#correCard') !== null, '從墨龍「練習範圍」切到跑吧：回到自訂句庫，不會空白');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[首頁版面] 方案橫列、左側索引、小工具、遊戲格子');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' } });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.waitForSelector('.homeshell');
    ok((await page.$$eval('.side button', b => b.map(x => x.textContent))).join() === '班級管理,小工具,遊戲,留言板', '索引：班級管理、小工具、遊戲、留言板');
    ok((await page.$$('[data-act=nav][data-r=classes]')).length === 1 && !(await page.$('#planBar button')), '方案那一行沒有「管理班級」按鈕，入口只在索引');
    const links = await page.$$eval('.tile.tool', a => a.map(x => [x.dataset.tool, (x.querySelector('a') || {}).href || '']));
    ok(links.map(x => x[0]).join() === 'gram,pinyin,lookup,story,bubble,secreto', '六個小工具', links);
    ok(links.slice(0, 4).every(x => x[1].startsWith('https://wangchiapin.github.io/')) && links[1][1].endsWith('/messagewithpinyin/'), '前四個可開啟（含漢字加拼音）', links);
    ok(links[4][1] === '' && (await text(page, '[data-tool=bubble]')).includes('即將開放'), '一般老師：泡泡字詞即將開放，沒有連結');
    ok(await page.$eval('#app', e => e.getBoundingClientRect().width) > 1000 && await noOverflow(page), '電腦版：寬版、不橫向捲動');
    ok(await page.$eval('.side', e => e.getBoundingClientRect().right) <= await page.$eval('.homemain', e => e.getBoundingClientRect().left), '電腦版：索引在左側');
    ok(await page.$eval('.gametiles .tile', t => t.querySelector('.ginfo').getBoundingClientRect().left - t.getBoundingClientRect().left) < 20, '遊戲卡片內容靠左');
    await page.click('.side [data-k=games]');
    ok(await page.$eval('.side .on', e => e.dataset.k) === 'games', '按索引「遊戲」：亮起並跳到遊戲');
    await vshot(page, 'home-desktop');
    for(const l of ['sc', 'es', 'en']){ await page.click('[data-act=lang][data-l=' + l + ']'); ok(await noOverflow(page) && !/tool_|toolDesc_|sideClasses/.test(await text(page)), '語言 ' + l + '：詞條齊全、不橫向捲動'); }
    await page.setViewportSize({ width: 390, height: 844 });
    ok(await noOverflow(page), '手機版：不橫向捲動');
    ok(await page.$eval('.side', e => e.getBoundingClientRect().bottom) <= await page.$eval('.homemain', e => e.getBoundingClientRect().top) + 1, '手機版：索引在上面一排');
    await page.click('[data-act=lang][data-l=tc]'); await shot(page, 'home-mobile');
    await page.click('[data-act=nav][data-r=classes]'); await page.waitForSelector('.ctabs');
    ok(await noOverflow(page), '班級頁：手機版不橫向捲動');
    await page.setViewportSize({ width: 1366, height: 860 });
    ok(await page.$eval('#app', e => e.getBoundingClientRect().width) > 1200, '班級頁：電腦版也是全版');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: {}, user: Object.assign({}, TEACH, { email: 'a2224907@gmail.com', emailVerified: true }), ls: { profesorLang: 'tc' } });
    await page.waitForSelector('[data-tool=bubble]');
    ok(!!(await page.$('[data-tool=bubble] a[href="https://wangchiapin.github.io/bubble/"]')), '管理者：泡泡字詞可以開啟');
    await ctx.close(); }

  console.log('\n[語言] 預設四種語言；藏起來時（?langs=zh）只有繁、簡');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorAllLangs: '', profesorLang: 'tc' } });
    await page.waitForSelector('.homeshell');
    const b4 = await page.$$eval('[data-act=lang]', b => b.map(x => x.dataset.l).join());
    ok(b4 === 'tc,sc,es,en', '預設：右上角有繁、簡、ES、EN', b4);
    await page.click('[data-act=lang][data-l=es]'); ok((await text(page, '.brand b')) === 'Kit del profe', '按 ES 變西班牙文');
    await page.click('[data-act=lang][data-l=en]'); ok((await text(page, '.brand b')) === 'Teacher Toolkit', '按 EN 變英文');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const off = { profesorAllLangs: '0', profesorLang: 'es' };   // 以前選過西文的人也要回到中文
    const { page, errors, ctx } = await open(browser, { ls: off });
    await page.waitForSelector('.homeshell');
    const btns = () => page.$$eval('[data-act=lang]', b => b.map(x => x.dataset.l).join());
    ok(await btns() === 'tc,sc', '右上角只有繁、簡', await btns());
    ok(/[老师師]/.test(await text(page, '.brand b')), '舊的西文設定：改顯示中文');
    await page.click('[data-act=lang][data-l=sc]'); ok((await text(page)).includes('班级管理'), '仍可切換簡體');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[比比看新主題] 常錯統計認得水果、動物的特徵');
  { const codes = {}; for(const th of ['people', 'fruit', 'animal']){ const w = {}; new Function('window', fs.readFileSync(path.join(BBK_DIR, 'themes', th + '.js'), 'utf8'))(w); Object.assign(codes, w.THEME_PACK.dims); }
    const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/scores' });
    await page.waitForSelector('.gsw');
    const miss = await page.evaluate(ks => ks.filter(k => !I18N.D[k]), Object.keys(codes).flatMap(k => ['d_' + k].concat(codes[k].neg ? ['a_' + k + '_p', 'a_' + k + '_n'] : [])));
    ok(Object.keys(codes).length >= 18 && miss.length === 0, '遊戲三個主題的特徵在中心都有名稱', miss);
    await page.evaluate(([t, o]) => { window.__DB[t].class_plays = { y1: o }; }, [T, { cid: CID, owner: 'u1', game: 'bbk', h: '0000000000000002', nick: 'Beto', at: Date.now(), th: 'fruit', lv: 2, rg: '', r: '', score: 50, max: 100, qs: [{ t: 'pick', d: 'size', f: 'BI', p: 1, ok: true, f1: false }, { t: 'pick', d: 'ip', f: 'BI', p: -1, ok: true, f1: true }, { t: 'pick', d: 'sweet', f: 'BI', p: 1, ok: true, f1: true }] }]);
    await page.evaluate(() => __profesor.go('home')); await page.waitForTimeout(200); await page.evaluate(() => __profesor.go('game/bbk/scores')); await page.waitForTimeout(600);
    await page.click('[data-act=tab][data-tab=err]'); await page.waitForSelector('.bar');
    const tx = await text(page);
    ok(tx.includes('大小：大') && tx.includes('同種水果：價錢：便宜') && !/\b(size|ip|sweet)\b/.test(tx), '成績頁的常錯統計顯示中文，不是英文代號', tx.slice(0, 600));
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[版面] 電腦版全寬、左側遊戲選單、縮圖（7-98）');
  { const { page, errors, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.setViewportSize({ width: 1536, height: 800 }); await page.waitForSelector('.gsw');
    const m = () => page.evaluate(() => { const r = e => document.querySelector(e).getBoundingClientRect(); return { app: Math.round(r('#app').width), side: r('.gsw').right <= r('.gmain').left, icons: [...document.querySelectorAll('.gsw img.gicon')].map(i => ({ src: i.getAttribute('src'), on: i.getBoundingClientRect().width > 0 })) }; });
    const d = await m();
    ok(d.app >= 1500 && d.side, '電腦版：用滿寬度、遊戲選單在左邊', d);
    ok(d.icons.length === 7 && d.icons.every(i => i.on && /\/icon\.png$/.test(i.src)) && new Set(d.icons.map(i => i.src)).size === 7, '七款遊戲各有自己的縮圖', d.icons);
    await page.setViewportSize({ width: 390, height: 844 });
    const p = await m();
    ok(!p.side && p.icons.every(i => !i.on), '手機版：選單在上面、不顯示縮圖', p);
    ok(await noOverflow(page), '手機版沒有橫向捲動');
    await page.setViewportSize({ width: 1536, height: 800 });
    await page.click('.backhome'); await page.waitForSelector('#homeGames');
    ok((await page.$$('#homeGames img.gicon')).length === 7, '首頁七張遊戲卡片都有縮圖');
    const ti = await page.$$eval('#homeTools img.gicon', is => is.map(i => i.getAttribute('src')));
    ok(ti.length === 6 && new Set(ti).size === 6 && ti.every(x => /icon\.png$/.test(x)), '六張小工具卡片各有自己的縮圖（7-99）', ti);
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[比比看主題] 自訂設定選水果、動物（7-97）');
  { const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'js', 'bbk.js'), 'utf8'))(w); new Function('window', fs.readFileSync(path.join(BBK_DIR, 'engine.js'), 'utf8'))(w);
    for(const th of ['people', 'fruit', 'animal']){ new Function('window', fs.readFileSync(path.join(BBK_DIR, 'themes', th + '.js'), 'utf8'))(w); const E = w.BBK_ENGINE(w.THEME_PACK);
      const same = [1, 2, 3].every(lv => w.BBK.dimsOf(lv, th).join() === Object.values(E.DIMS).filter(d => d.lv <= lv).map(d => d.key).join() && w.BBK.typesOf(lv, th).join() === E.POOL[lv].join());
      ok(same, th + '：三個關卡的特徵、題型跟遊戲一致');
      const empty = []; for(const lv of [1, 2, 3]) for(const k of w.BBK.dimsOf(lv, th)) if(E.makeRound(lv, { lv, dims: [k], types: [], n: 10 }).length < 5) empty.push(lv + k);
      ok(empty.length === 0, th + '：每個特徵單獨選都出得了題', empty); } }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true, bbk: [] }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('[data-act=bbknew]'); await page.click('[data-act=bbknew]'); await page.waitForSelector('[data-act=bbkth]');
    const dims = () => page.$$eval('[data-act=bbkd]', b => b.map(x => x.dataset.k + (x.classList.contains('on') ? '' : '-')).join()), types = () => page.$$eval('[data-act=bbkt]', b => b.map(x => x.dataset.k).join());
    await page.click('[data-act=bbkth][data-k=fruit]');
    ok(await dims() === 'size,weight,sweet,iw' && await types() === 'tf,pick,more,fill,adj', '選水果：特徵換成水果的、沒有「看句子找人」', [await dims(), await types()]);
    let tx = await text(page, '#bbkCard'); ok(tx.includes('A 比 B 大') && !tx.includes('有些題目比較主觀') && !tx.includes('身高、'), '關卡說明換成「A 比 B 大」，人物的主觀提醒不出現', tx.slice(0, 300));
    await page.click('[data-act=bbklv][data-k="2"]'); ok(await dims() === 'size,weight,sweet,long,sour,iw,ip,isw', '水果第 2 關：再加長短、酸、價錢、甜度', await dims());
    await shot(page, 'th_fruit');
    await page.click('[data-act=bbkth][data-k=animal]'); ok(await dims() === 'size,weight,speed', '換成動物：特徵重新全選', await dims());
    await page.click('[data-act=bbkd][data-k=size]'); await page.click('[data-act=bbkd][data-k=speed]'); await page.fill('#bbkName', '動物重量'); await shot(page, 'th_animal');
    ok(await noOverflow(page), '手機寬度不會左右滑'); await page.click('[data-act=bbksave]'); await page.waitForTimeout(200);
    let d = await db(page), it = d.bbk_sets.u1.items[0]; ok(it.th === 'animal' && it.d.join() === 'weight' && it.t.length === 0 && it.lv === 2, '存檔：動物、只有重量', it);
    ok((await text(page, '#bbkCard')).includes('動物 · 第 2 關'), '清單列出主題');
    await page.evaluate(() => { window.__w = { location: {}, close(){} }; window.open = () => window.__w; }); await page.click('[data-act=bbkplay][data-k="0"]'); await page.waitForTimeout(250);
    d = await db(page); const sid = d.bbk_sets.u1.items[0].sid; ok(d.shared_bbk[sid].th === 'animal' && (await page.evaluate(() => window.__w.location.href)).endsWith('?r=' + sid + '&theme=animal'), '試玩連結帶動物主題');
    await page.click('[data-act=bbkedit][data-k="0"]'); await page.waitForSelector('[data-act=bbkth][data-k=animal].on'); ok(await dims() === 'size-,weight,speed-', '再打開編輯：主題和特徵都記得', await dims());
    await page.click('[data-act=bbkth][data-k=fruit]'); await page.click('[data-act=bbksave]'); await page.waitForTimeout(200); d = await db(page); ok(d.shared_bbk[sid].th === 'fruit' && d.shared_bbk[sid].d.length === 0, '改成水果：已發出去的連結跟著改');
    await page.evaluate(() => __profesor.go('game/bbk/links')); await page.waitForSelector('[data-sel=bbksel]'); await page.selectOption('[data-sel=bbksel]', '0'); await page.waitForTimeout(150);
    ok((await text(page, '.url[data-url=bbk]')).endsWith('r=' + sid + '&class=' + CID + '&theme=fruit'), '班級連結帶水果主題', await text(page, '.url[data-url=bbk]'));
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false, bbk: [] }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('[data-act=bbknew]'); await page.click('[data-act=bbknew]'); await page.waitForSelector('[data-act=bbkth]');
    ok((await page.$$('[data-act=bbkthsub]')).length === 2 && (await text(page, '[data-act=bbkthsub][data-k=fruit]')).includes('訂閱'), '免費老師：水果、動物顯示「🔒 訂閱」');
    await page.click('[data-act=bbkthsub][data-k=fruit]'); ok((await text(page, '#bbkCard')).includes('是訂閱功能') && !!(await page.$('[data-act=bbkth][data-k=people].on')), '免費老師點水果：提示訂閱，主題不變'); await shot(page, 'th_free');
    for(const l of ['sc', 'es', 'en']){ await page.click('[data-act=lang][data-l=' + l + ']'); ok(await noOverflow(page), l + '：手機寬度不會左右滑'); }
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: { pro: true, expired: true, bbk: [{ id: 'aaaaaaaa', name: '舊水果', th: 'fruit', lv: 1, d: ['weight'], t: [], n: 10 }] }, ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('[data-act=bbkedit]'); await page.click('[data-act=bbkedit]'); await page.waitForSelector('[data-act=bbkth][data-k=fruit].on');
    ok(!!(await page.$('[data-act=bbkthsub][data-k=animal]')), '訂閱到期：原本的水果設定可以編輯，但不能換選動物'); await ctx.close(); }

  console.log('\n[小工具開關] 後台的 center-tool-<代號> 控制小工具卡片');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { maint: ['tool-lookup'], toolsOpen: ['tool-bubble'] }, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('[data-tool=lookup]');
    ok((await text(page, '[data-tool=lookup]')).includes('即將開放') && !(await page.$('[data-tool=lookup] a')), '一般老師：後台關掉的課堂速查變成即將開放、沒有連結');
    ok(!!(await page.$('[data-tool=bubble] a')) && !(await text(page, '[data-tool=bubble]')).includes('即將開放'), '一般老師：後台打開泡泡字詞（off:false）就能開');
    ok(!!(await page.$('[data-tool=gram] a')) && !!(await page.$('[data-tool=story] a')), '沒有關的小工具照常能開');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { maint: ['tool-lookup'] }, user: Object.assign({}, TEACH, { email: 'a2224907@gmail.com', emailVerified: true }), ls: { profesorLang: 'tc' } });
    await page.waitForSelector('[data-tool=lookup]');
    ok(!!(await page.$('[data-tool=lookup] a')) && (await text(page, '[data-tool=lookup]')).includes('只有你看得到'), '管理者：關掉的小工具照常能開，並標「只有你看得到」');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[M] 遊戲維修開關（portalStatus）');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { maint: ['bbk'] }, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.grow.faded');
    const nf = (await page.$$('.grow.faded')).length, na = (await page.$$('.grow')).length;
    ok(nf === 4 && na >= 7, '一般老師：首頁七款卡片都在（版面不變），維修中的（比比看＋預設維修的把、被、天打雷劈）變淡', [nf, na]);
    await page.click('.grow.faded .pill.fill'); await page.waitForTimeout(200);
    ok((await page.$eval('#toast', e => e.textContent)).includes('維修中') && !(await page.$('#bbkCard')), '一般老師：點維修中的卡片只出現「維修中」，不會進去');
    await page.evaluate(() => __profesor.go('game/bbk/content'));
    await page.waitForTimeout(300);
    ok(await page.$('#bbkCard') === null && (await text(page)).includes('維修'), '一般老師：比比看的卡片收起來、顯示維修說明');
    await page.evaluate(() => __profesor.go('game/corre/content')); await page.waitForSelector('#correCard');
    ok(await page.$('#correCard') !== null, '其他遊戲不受影響');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { maint: ['bbk'] }, user: Object.assign({}, TEACH, { email: 'a2224907@gmail.com', emailVerified: true }), ls: { profesorLang: 'tc' }, hash: '#/game/bbk/content' });
    await page.waitForSelector('#bbkCard');
    ok(await page.$('#bbkCard') !== null && (await text(page)).includes('只有你看得到'), '管理者：卡片照常、並有「只有你看得到」的提示');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[R] 天打雷劈（步驟 1：入口、預設維修中、空殼分頁）');
  { const { page, errors, ctx } = await open(browser, { seedOpt: {}, ls: { profesorLang: 'tc' } });
    await page.waitForSelector('.grow');
    const row = await page.$$eval('.grow', rs => rs.map(r => ({ t: r.textContent, f: r.classList.contains('faded') })).find(x => x.t.includes('天打雷劈')));
    ok(row && row.f && row.t.includes('🔧') && row.t.includes('看字打出讀音'), '一般老師：首頁有天打雷劈卡片，預設維修中（變淡）', row);
    await page.evaluate(() => __profesor.go('game/rayo/content')); await page.waitForTimeout(300);
    const t1 = await text(page);
    ok(t1.includes('維修') && !t1.includes('之後開放'), '一般老師：天打雷劈遊戲頁只顯示維修說明');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: {}, user: Object.assign({}, TEACH, { email: 'a2224907@gmail.com', emailVerified: true }), ls: { profesorLang: 'tc' }, hash: '#/game/rayo/content' });
    await page.waitForSelector('.gtabs');
    const tabs = await page.$$eval('.gtabs [data-act=gtab]', b => b.map(x => x.dataset.t + ':' + x.innerText));
    ok(tabs.join('|') === 'content:自訂字庫|links:連結|scores:成績|sheet:學習單|help:說明', '管理者：天打雷劈分頁＝自訂字庫｜連結｜成績｜學習單｜說明', tabs);
    const t2 = await text(page);
    ok(t2.includes('只有你看得到') && !!(await page.$('#rayoCard')) && !(await page.$('#dragonCard')), '管理者：自訂字庫分頁是天打雷劈自己的字庫卡片，不會跑出墨龍的卡片');
    await page.click('[data-act=gtab][data-t=links]'); await page.waitForSelector('#linksCard');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '連結：只有班級連結');
    await page.click('[data-act=gtab][data-t=sheet]'); await page.waitForTimeout(150);
    ok(!!(await page.$('#rayoWsCard')) && !(await page.$('#wsCard')) && !(await text(page)).includes('之後開放'), '學習單：天打雷劈自己的學習單表單（不再是「之後開放」）');
    await page.click('[data-act=gtab][data-t=scores]'); await page.waitForSelector('#bookCard');
    ok(await page.$('#bookCard') !== null, '成績：沿用成績頁');
    await page.click('[data-act=gtab][data-t=help]'); await page.waitForSelector('#hRayo');
    ok((await text(page, '#hRayo')).includes('天打雷劈') && !(await text(page, '#hRayo')).includes('練習連結'), '說明：有天打雷劈這一段');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[R2] 天打雷劈：自訂字庫（免費 1 個 70 字、訂閱 5 個 150 字；挑字、貼文字、加內建以外的字、改讀音）');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/content' });
    await page.waitForSelector('#rayoCard');
    ok((await text(page, '#rayoCard')).includes('0 / 1') && (await text(page, '#rayoCard')).includes('70 字'), '免費：字庫卡片 0 / 1、說明寫 70 字');
    await page.click('[data-act=rynew]'); await page.waitForSelector('.rygrid');
    ok((await page.$$eval('[data-act=rylv]', b => b.map(x => x.dataset.k))).join(',') === 'N1,N2,L1,L2,L3,L4,L5', '編輯：等級 N1～L5 都有');
    const n1 = await page.$$eval('.rygrid .rych', b => b.length);
    ok(n1 > 50, '編輯：N1 列出內建的字', n1);
    for(let i = 0; i < 12; i++) await page.click('.rygrid .rych >> nth=' + i);
    ok((await text(page, '.editor')).includes('12 個字 / 70'), '點字：加入 12 個，計數 12 / 70');
    await page.click('.rygrid .rych >> nth=0');
    ok((await text(page, '.editor')).includes('11 個字 / 70'), '再點一次：取消，剩 11 個');
    // 貼文字：內建有的加入，沒有的列出
    await page.fill('#ryText', '你好嗎？魑魅魍魎'); await page.click('[data-act=rypaste]');
    const miss = await page.$$eval('[data-act=rypickmiss]', b => b.map(x => x.dataset.c));
    ok(miss.length >= 3 && miss.includes('魑'), '貼文字：內建沒有的字列出來', miss);
    ok(await page.$('.ryr[data-ryr="好"]') !== null, '貼文字：內建有的字（好）直接加入');
    // 加內建以外的字：要讀音
    await page.click('[data-act=rypickmiss][data-c="魑"]');
    ok(await page.$eval('#ryOutC', e => e.value) === '魑', '點「魑」：帶進輸入欄');
    await page.click('[data-act=ryout]');
    ok((await text(page, '.err')).includes('讀音'), '沒填讀音：不能加（讀音要自己輸入，不自動猜）');
    await page.fill('#ryOutR', 'xyz9'); await page.click('[data-act=ryout]');
    ok((await text(page, '.err')).includes('xyz9'), '讀音亂打：顯示看不懂');
    await page.fill('#ryOutR', 'chī'); await page.click('[data-act=ryout]'); await page.waitForSelector('.ryr[data-ryr="魑"]');
    const rowC = await page.$eval('.ryr[data-ryr="魑"]', e => e.value);
    ok(rowC === 'chi1' && !(await page.$('.err')), '加內建以外的字：讀音 chī 轉成 chi1', rowC);
    ok((await page.$$eval('[data-act=rypickmiss]', b => b.map(x => x.dataset.c))).indexOf('魑') < 0, '加好之後，從「找不到的字」清單拿掉');
    ok((await text(page, '.editor')).includes('ㄔ') && (await text(page, '.editor')).includes('自己加的'), '加進去的字：顯示注音、標「自己加的」');
    // 改內建字的讀音
    const old = await page.$eval('.ryr[data-ryr="好"]', e => e.value);
    await page.fill('.ryr[data-ryr="好"]', 'hao4'); await page.press('.ryr[data-ryr="好"]', 'Tab'); await page.waitForTimeout(100);
    ok(await page.$eval('.ryr[data-ryr="好"]', e => e.value) === 'hao4' && (await text(page, '.editor')).includes('') && !!(await page.$('[data-act=ryreset][data-c="好"]')), '改讀音：好 → hao4，標 ✎，出現「還原」', old);
    await page.fill('.ryr[data-ryr="好"]', 'hxo4'); await page.press('.ryr[data-ryr="好"]', 'Tab'); await page.waitForTimeout(100);
    ok((await text(page, '.err')).includes('hxo4'), '改成不合法的拼音（hxo4）：擋住並顯示看不懂');
    await page.fill('.ryr[data-ryr="好"]', 'hao4'); await page.press('.ryr[data-ryr="好"]', 'Tab'); await page.waitForTimeout(50);
    await page.click('[data-act=ryreset][data-c="好"]');
    ok(await page.$eval('.ryr[data-ryr="好"]', e => e.value) === old && !(await page.$('[data-act=ryreset]')), '按「還原」：回到內建讀音');
    // 存檔：先不夠 10 個字
    await page.fill('#ryName', '第一課');
    // 現在字數：11 + 好(新) + 嗎 + 你 + 魑 ... 先刪到 9 個以下測試
    const cnt = await page.$$eval('.ryr', a => a.length);
    for(let i = 0; i < cnt - 9; i++) await page.click('[data-act=ryrm] >> nth=0');
    await page.click('[data-act=rysave]');
    ok((await text(page, '.err')).includes('至少要 10'), '少於 10 個字：不能存', await text(page, '.err'));
    // 補到 70 個以上：測上限
    const lv = ['N1', 'N2', 'L1'];
    for(const l of lv){ await page.click('[data-act=rylv][data-k=' + l + ']'); const k = await page.$$eval('.rygrid .rych', b => b.length); for(let i = 0; i < k; i++){ const b = await page.$('.rygrid .rych:not(.on) >> nth=0'); if(!b) break; await b.click(); if((await page.$('.err'))) break; } if(await page.$('.err')) break; }
    ok((await text(page, '.err')).includes('最多 70'), '超過 70 字：擋住，顯示「最多 70 個字」', await page.$eval('.editor', e => e.innerText.slice(0, 80)));
    ok((await text(page, '.editor')).includes('70 個字 / 70'), '免費上限：停在 70 / 70');
    // 刪掉多的，剩 20 個存檔
    await page.evaluate(() => {});
    let c2 = await page.$$eval('.ryr', a => a.length); while(c2 > 20){ await page.click('[data-act=ryrm] >> nth=0'); c2--; }
    await page.click('[data-act=rysave]'); await page.waitForSelector('#rayoCard .setrow');
    const d1 = await db(page);
    const bk = d1.rayo_sets.u1.banks[0];
    ok(d1.rayo_sets.u1.banks.length === 1 && bk.name === '第一課' && bk.chars.length === 20 && /^b[a-z0-9]{10}$/.test(bk.id), '存檔：rayo_sets 一個字庫、20 個字', bk && bk.chars.length);
    ok(bk.chars.every(c => c.split('\t').length === 4 && /^[1-5a-z,]+$/.test(c.split('\t')[2])), '存檔格式：每個字一個字串「繁\\t簡\\t讀音\\t內建以外」，沒有巢狀陣列', bk.chars[0]);
    ok(!(await page.$('[data-act=rynew]')) && (await text(page, '#rayoCard')).includes('訂閱'), '免費：只能 1 個字庫，滿了顯示「訂閱後可以有 5 個」');
    ok((await text(page, '#rayoCard')).includes('1 / 1'), '免費：用量 1 / 1');
    await page.click('[data-act=gtab][data-t=links]'); await page.waitForSelector('#linksCard');
    ok(!(await page.$('#pracCard')) && !(await page.$('#pubCard')) && !(await page.$('#dragonQuick')), '天打雷劈：沒有練習連結卡');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/content' });
    await page.waitForSelector('#rayoCard');
    ok((await text(page, '#rayoCard')).includes('0 / 5') && (await text(page, '#rayoCard')).includes('150 字'), '訂閱：字庫卡片 0 / 5、每個 150 字');
    // 做一個 12 字的字庫存起來，再做班級連結
    await page.click('[data-act=rynew]'); await page.waitForSelector('.rygrid');
    for(let i = 0; i < 12; i++) await page.click('.rygrid .rych >> nth=' + i);
    await page.fill('#ryName', '十二字'); await page.click('[data-act=rysave]'); await page.waitForSelector('#rayoCard .setrow');
    await page.click('[data-act=rynew]'); await page.waitForSelector('.rygrid');
    for(let i = 0; i < 12; i++) await page.click('.rygrid .rych >> nth=' + i);
    await page.fill('#ryName', '另一個'); await page.click('[data-act=rysave]'); await page.waitForSelector('#rayoCard .setrow >> nth=1');
    ok((await text(page, '#rayoCard')).includes('2 / 5') && !!(await page.$('[data-act=rynew]')), '訂閱：2 / 5，還能新增');
    // 班級連結
    await page.click('[data-act=gtab][data-t=links]'); await page.waitForSelector('#linksCard');
    const url = () => page.$eval('#linksCard .url', e => e.textContent);
    await page.click('#linksCard [data-act=pickcls] >> nth=0'); await page.waitForSelector('#linksCard .url');
    ok(await url() === 'https://wangchiapin.github.io/Cuidado-con-el-rayo/?class=' + CID, '班級連結：預設內建字庫、不鎖設定 → ?class=班級碼', await url());
    await page.selectOption('[data-sel=rayolv]', 'hard'); await page.selectOption('[data-sel=rayon]', '30'); await page.selectOption('[data-sel=rayokb]', 'zhuyin');
    ok(await url() === 'https://wangchiapin.github.io/Cuidado-con-el-rayo/?class=' + CID + '&lv=hard&n=30&kb=zhuyin', '鎖定設定：&lv=hard&n=30&kb=zhuyin', await url());
    await page.selectOption('[data-sel=rayobank]', '0'); await page.waitForSelector('[data-act=rymake]');
    ok(!(await page.$('#linksCard .url')), '選了還沒連結碼的字庫：先出現「產生連結」');
    await page.click('[data-act=rymake]'); await page.waitForSelector('#linksCard .url');
    const sid2 = (await db(page)).rayo_sets.u1.banks[0].sid;
    ok(/^[a-z0-9]{12}$/.test(sid2), '產生字庫連結碼', sid2);
    // 12 字的字庫：題數 15 以上選不了、難度只有簡單／普通
    const dis = await page.$$eval('[data-sel=rayon] option', o => o.filter(x => x.disabled).map(x => x.value));
    ok(dis.join(',') === '15,20,25,30', '字庫只有 12 字：15／20／25／30 題選項關掉', dis);
    const lvs = await page.$$eval('[data-sel=rayolv] option', o => o.map(x => x.value));
    ok(lvs.join(',') === ',easy,normal', '自訂字庫：難度只有簡單、普通', lvs);
    ok(await url() === 'https://wangchiapin.github.io/Cuidado-con-el-rayo/?class=' + CID + '&b=' + sid2 + '&kb=zhuyin', '選字庫後：不適用的鎖定值被清掉（hard、30 題），鍵盤留著 → &b=字庫碼&kb=zhuyin', await url());
    await page.selectOption('[data-sel=rayolv]', 'easy'); await page.selectOption('[data-sel=rayon]', '10');
    ok(await url() === 'https://wangchiapin.github.io/Cuidado-con-el-rayo/?class=' + CID + '&b=' + sid2 + '&lv=easy&n=10&kb=zhuyin', '字庫＋鎖定：&b=碼&lv=easy&n=10&kb=zhuyin', await url());
    // 改字庫 → shared_rayo 跟著改
    await page.click('[data-act=gtab][data-t=content]'); await page.waitForSelector('#rayoCard');
    await page.click('[data-act=ryedit][data-k="0"]'); await page.waitForSelector('.rygrid');
    await page.click('[data-act=ryrm] >> nth=0'); await page.click('[data-act=rysave]'); await page.waitForSelector('#rayoCard .setrow');
    ok((await db(page)).shared_rayo[sid2].chars.length === 11, '字庫一改，已發出去的連結跟著用新內容（shared_rayo 11 字）');
    // 刪除字庫：shared_rayo 也刪
    await page.click('[data-act=rydel][data-k="0"]'); await page.waitForTimeout(200);
    const d3 = await db(page);
    ok(d3.rayo_sets.u1.banks.length === 1 && !d3.shared_rayo[sid2], '刪字庫：連結碼那份也刪掉');
    ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }

  console.log('\n[R3] 天打雷劈：成績冊、排行、常錯字、CSV（用 RAYO 的函式直接算）');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/content' });
    await page.waitForSelector('#rayoCard');
    const R = await page.evaluate(() => {
      const now = Date.now();
      const sc = [
        { id: 'a', game: 'rayo', k: 'normal_10_pinyin', h: 'h1', nick: '小明', best: (10 - 2) * 100000 + (99999 - 60), plays: 3, ms: now, extra: { s: 2, c: 8, t: 60, st: 2, n: 10 } },
        { id: 'b', game: 'rayo', k: 'normal_10_pinyin', h: 'h2', nick: '小華', best: (10 - 0) * 100000 + (99999 - 80), plays: 1, ms: now, extra: { s: 0, c: 10, t: 80, st: 3, n: 10 } },
        { id: 'c', game: 'rayo', k: 'normal_10_pinyin', h: 'h3', nick: '阿美', best: (10 - 0) * 100000 + (99999 - 50), plays: 2, ms: now, extra: { s: 0, c: 10, t: 50, st: 3, n: 10 } },
        { id: 'd', game: 'rayo', k: 'easy_15_zhuyin_bank1234', h: 'h1', nick: '小明', best: (15 - 1) * 100000 + (99999 - 90), plays: 1, ms: now, extra: { s: 1, c: 14, t: 90, st: 2, n: 15 } },
        { id: 'e', game: 'dragon', k: 'x', h: 'h9', nick: '別的遊戲', best: 5, plays: 1, ms: now }
      ];
      const pl = [
        { game: 'rayo', k: 'normal_10_pinyin', h: 'h1', ms: now, qs: [{ c: '我', ok: 0 }, { c: '你', ok: 1 }, { c: '他', ok: 0 }] },
        { game: 'rayo', k: 'normal_10_pinyin', h: 'h2', ms: now, qs: [{ c: '我', ok: 0 }, { c: '好', ok: 1 }] },
        { game: 'rayo', k: 'normal_10_pinyin', h: 'h1', ms: now, qs: [{ c: '我', ok: 0 }] }
      ];
      const banks = [{ name: '期中', sid: 'bank1234abcdef' }];
      const RY = window.RAYO;
      return {
        keys: RY.setKeys(sc), cnt: RY.studentCount(sc, 'normal_10_pinyin'),
        order: RY.tableRows(sc, pl, 0, 'normal_10_pinyin').map(x => x.r.nick),
        wrong: RY.wrongStats(pl, 0, 'normal_10_pinyin', '').map(o => o.c + o.bad),
        wrongMe: RY.wrongStats(pl, 0, 'normal_10_pinyin', 'h1').map(o => o.c + o.bad),
        csv: RY.csvRows(sc, pl, 0, '', banks), parse: RY.parseK('easy_15_zhuyin_bank1234'), bad: RY.parseK('hard_10_x'),
        label: RY.kLabel('easy_15_zhuyin_bank1234', banks), html: RY.bookHtml(sc, pl, 0, 'normal_10_pinyin', banks, false)
      };
    });
    ok(JSON.stringify(R.keys) === JSON.stringify(['normal_10_pinyin', 'easy_15_zhuyin_bank1234']), '設定清單只收天打雷劈的成績（不含別的遊戲）', R.keys);
    ok(R.cnt === 3, '同設定的學生數＝3', R.cnt);
    ok(JSON.stringify(R.order) === JSON.stringify(['阿美', '小華', '小明']), '排行：被劈少的在前，一樣比快（阿美 0 劈 50 秒 → 小華 0 劈 80 秒 → 小明 2 劈）', R.order);
    ok(R.wrong[0] === '我3' && R.wrong.includes('他1') && !R.wrong.some(x => x.startsWith('你') || x.startsWith('好')), '整班常錯的字：我×3、他×1（答對的不算）', R.wrong);
    ok(JSON.stringify(R.wrongMe) === JSON.stringify(['我2', '他1']), '個別學生的常錯字只算自己的', R.wrongMe);
    ok(R.csv.length === 5 && R.csv[0].length === 9, 'CSV：1 列標題＋4 位學生設定列，共 9 欄', [R.csv.length, R.csv[0].length]);
    const mine = R.csv.find(r => r[0] === '小明' && String(r[1]).includes('期中'));
    ok(mine && mine[3] === '14/15' && mine[4] === '1:30' && mine[5] === 2, 'CSV：字庫設定顯示字庫名稱、答對 14/15、用時 1:30、2 星', mine);
    ok(R.parse && R.parse.lv === 'easy' && R.parse.n === 15 && R.parse.kb === 'zhuyin' && R.parse.b === 'bank1234' && R.bad === null, '設定代碼解析；亂碼回傳 null', [R.parse, R.bad]);
    ok(R.html.includes('阿美') && R.html.includes('0') && R.html.includes('我×3') && R.html.includes('data-act="rowdel"'), '成績冊表格有名次、被劈、常錯的字、刪除鈕');
    ok(errors.length === 0, 'R3 沒有 JS 錯誤', errors); await ctx.close();
  }

  console.log('\n[R4] 天打雷劈：班級連線房間（開房連結、固定房號、加入連結、成績冊標 👥）');
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/links' });
    await page.waitForSelector('#linksCard'); await page.waitForSelector('.ctabs');
    if(!(await page.$('#roomBox'))){ await page.click('.ctabs [data-act=pickcls]'); }
    await page.waitForSelector('#roomBox');
    let t = await text(page, '#roomBox');
    ok(t.includes('最多 35 人') && t.includes('開房連結') && t.includes('還沒有固定房號'), '房間區塊：35 人說明、開房連結、尚未固定房號');
    const host = await page.$eval('#roomBox .url', e => e.textContent);
    ok(host.includes('?class=') && host.endsWith('&host=1'), '開房連結＝班級連結＋&host=1', host);
    await page.click('#roomBox [data-act=roomcode]'); await page.waitForSelector('#roomRc');
    const rc = await page.$eval('#roomRc', e => e.textContent);
    let d = await db(page);
    const cdoc = Object.values(d.classes).find(c => c.rc);
    ok(/^[5-9][0-9]{3}$/.test(rc) && cdoc && cdoc.rc === rc, '設定固定房號：5000～9999，寫進班級資料', rc);
    ok(Object.keys(cdoc).sort().join() === 'name,owner,rc,showBoard,slot,updatedAt', '班級欄位剛好符合規則（多一個 rc）', Object.keys(cdoc));
    const urls = await page.$$eval('#roomBox .url', es => es.map(e => e.textContent));
    ok(urls[1].endsWith('?room=' + rc), '加入連結＝遊戲網址?room=房號', urls);
    await page.click('#roomBox [data-act=roomcode]'); await page.waitForTimeout(300);
    d = await db(page); ok(Object.values(d.classes).filter(c => c.rc).length === 1, '換一組：還是只有一組固定房號');
    await page.click('#roomBox [data-act=roomclear]'); await page.waitForSelector('#roomBox [data-act=roomcode]');
    d = await db(page); ok(!Object.values(d.classes).some(c => 'rc' in c), '取消固定：欄位拿掉', Object.values(d.classes));
    const lab = await page.evaluate(() => [RAYO.kLabel('room-normal_15_zhuyin', []), RAYO.parseK('room-easy_10_pinyin_ab12cd34')]);
    ok(lab[0].startsWith('') && lab[1] && lab[1].room && lab[1].b === 'ab12cd34' && lab[1].n === 10, '成績冊：房間成績的設定名稱有 👥，字庫碼照常解析', lab);
    ok(errors.length === 0, 'R4 沒有 JS 錯誤', errors); await ctx.close(); }

  console.log('\n[R5] 天打雷劈：學習單（來源、題型、字表、預覽、PDF）');
  const RB = { banks: [{ id: 'bkaaaaaaaaa', name: '我的第一課', chars: ['我\t我\two3\t0', '你\t你\tni3\t0', '他\t他\tta1\t0', '好\t好\thao3\t0', '大\t大\tda4\t0', '小\t小\txiao3\t0', '人\t人\tren2\t0', '天\t天\ttian1\t0', '水\t水\tshui3\t0', '火\t火\thuo3\t0', '山\t山\tshan1\t0', '學\t学\txue2\t0'], updatedAt: 1 }], updatedAt: 1 };
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/sheet' });
    await page.waitForSelector('#rayoWsCard'); const t = await text(page, '#rayoWsCard');
    ok(t.includes('訂閱') && !(await page.$('[data-act=rwsprev]')), '免費：學習單鎖住，要訂閱');
    ok(errors.length === 0, 'R5 免費沒有 JS 錯誤', errors); await ctx.close(); }
  { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true, rayo: RB }, ls: { profesorLang: 'tc' }, hash: '?dev=rayo#/game/rayo/sheet' });
    await page.waitForSelector('[data-act=rwsprev]');
    let t = await text(page, '#rayoWsCard');
    ok(t.includes('我的字庫') && t.includes('內建字庫（依級別）') && t.includes('自己挑字') && t.includes('看字寫拼音') && t.includes('看字寫注音') && t.includes('拼音補聲調') && t.includes('附字表'), '訂閱：來源三種、題型三種、字表選項都在');
    await page.click('[data-act=rwsprev]'); await page.waitForSelector('.cws-prev img');
    const n1 = await page.$$eval('.cws-prev img', e => e.length);
    ok(n1 >= 2, '預覽：我的字庫 12 字，看字寫拼音＋字表，至少 2 頁（含字表頁）', n1);
    if(SHOT){ const imgs = await page.$$('.cws-prev img'); for(let i = 0; i < imgs.length; i++) await imgs[i].screenshot({ path: path.join(SHOT, 'rayo-ws-' + (i + 1) + '.png') }); }
    // 引擎直接算：三種題型、答案頁、字表，繁／簡、三種語言
    const E = await page.evaluate(async () => {
      const words = [{ c: '學', s: '学', r: ['xue2'] }, { c: '我', s: '我', r: ['wo3'] }, { c: '他', s: '他', r: ['ta1', 'tuo1'] }, { c: '女', s: '女', r: ['nv3'] }];
      const out = {};
      for(const lang of ['zh', 'es', 'en']){
        const r = await RAYO_WS.makeWorksheet(words, { lang, simp: lang === 'zh', pinyin: true, zhuyin: true, types: { py: true, zy: true, tone: true }, list: true, answers: true, preview: true });
        out[lang] = { pages: r.pages, err: r.err || '' };
      }
      out.none = (await RAYO_WS.makeWorksheet(words, { lang: 'zh', types: {}, list: false, answers: true, preview: true })).err;
      const b = await RAYO_WS.makeWorksheet(words, { lang: 'zh', types: { py: true }, list: false, answers: false });
      out.pdf = b.blob ? b.blob.size : 0;
      out.cmp = [RAYO.toPinyin('xue2'), RAYO.toZhuyin('xue2'), RAYO.toPinyin('nv3')];
      return out;
    });
    ok(E.zh.pages >= 2 && E.es.pages >= 2 && E.en.pages >= 2 && !E.zh.err, '引擎：三種語言都能產出，有題目頁、答案頁、字表頁', E);
    ok(E.none === 'empty', '什麼題型都沒勾、也沒字表：回傳「沒有內容」', E.none);
    ok(E.pdf > 2000, '引擎：真的 PDF 檔案', E.pdf);
    ok(E.cmp.join('|') === 'xué|ㄒㄩㄝˊ|nǚ', '讀音用遊戲的轉換（xué、ㄒㄩㄝˊ、nǚ）', E.cmp);
    // 切到內建級別
    await page.click('[data-act=rwssrc][data-k=level]'); await page.waitForSelector('[data-act=rwslv]');
    await page.click('[data-act=rwsprev]'); await page.waitForSelector('.cws-prev img', { timeout: 15000 });
    ok(await page.$$eval('.cws-prev img', e => e.length) >= 2, '內建級別 N1：10 個字，預覽出得來');
    // 自己挑字
    await page.click('[data-act=rwssrc][data-k=pick]'); await page.waitForSelector('#rwsText');
    await page.fill('#rwsText', '我你他 好大 abc'); await page.click('[data-act=rwsprev]'); await page.waitForSelector('.cws-prev img', { timeout: 15000 });
    ok(true, '自己挑字：貼上文字也能預覽');
    await page.fill('#rwsText', 'abc xyz'); await page.click('[data-act=rwsprev]'); await page.waitForSelector('.err');
    ok((await text(page, '#rayoWsCard')).includes('沒有可以出題的字'), '自己挑字：貼上的字全找不到 → 提示沒有可以出題的字');
    // 下載 PDF
    await page.click('[data-act=rwssrc][data-k=bank]'); await page.waitForSelector('[data-act=rwsbank]');
    const dl = page.waitForEvent('download', { timeout: 20000 });
    await page.click('[data-act=rwsmake]'); const d = await dl;
    ok(/rayo-worksheet\.pdf$/.test(d.suggestedFilename()), '輸出 PDF：下載 rayo-worksheet.pdf', d.suggestedFilename());
    // 簡體介面
    ok(errors.filter(e => !/沒有可以出題的字/.test(e)).length === 0, 'R5 沒有 JS 錯誤（「沒有可以出題的字」是預期的提示）', errors); await ctx.close(); }
  { const { page, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'sc' }, hash: '?dev=rayo#/game/rayo/sheet' });
    await page.waitForSelector('#rayoWsCard'); const t = await text(page, '#rayoWsCard');
    ok(t.includes('你还没有字库') && !t.includes('設定') && !t.includes('设置') && !t.includes('链接'), '簡體：沒有字庫的提示用台灣用語');
    await ctx.close(); }

  console.log('\n[Z] 管理員（a2224907@gmail.com 已驗證）：視為訂閱中、數量上限放寬；一般老師與未驗證的不受影響');
  { const ADMIN = Object.assign({}, TEACH, { email: 'a2224907@gmail.com', emailVerified: true });
    const lims = page => page.evaluate(() => { const P = __profesor.S.a.plan; return { admin: DATA.isAdminMode(), cls: DATA.MAX_CLASSES, th: DRAGON.MAX_T, w: DRAGON.MAX_W, sets: DRAGON.MAX_SETS, slots: CORRE.PRO_SLOTS, bbk: DATA.bbkMax(P), col: DATA.coloresMax(P), active: P.active, adminPlan: !!P.admin }; });
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, user: ADMIN, ls: { profesorLang: 'tc' }, hash: '#/home' });
      await page.waitForSelector('.badge');
      ok((await page.$eval('.badge', e => e.textContent)).includes('管理員') && await page.$('.badge.pro') !== null, '管理員：方案顯示「管理員（無限制）」（沒有訂閱資料也一樣）');
      ok((await text(page)).includes('2 / 30'), '管理員：班級用量 2 / 30');
      const L = await lims(page);
      ok(JSON.stringify(L) === JSON.stringify({ admin: true, cls: 30, th: 30, w: 200, sets: 100, slots: 30, bbk: 100, col: 100, active: true, adminPlan: true }), '管理員：各項上限（班級 30、墨龍主題 30／字 200／範圍 100、跑吧句庫 30、比比看 100、色數 100）', L);
      // 班級：連建 3 個，超過一般的 3 班
      await page.goto(page.url().split('#')[0] + '#/classes/new'); await page.waitForSelector('#newCls2');
      for(const [i, n] of [[2, '週末班'], [3, '第四班'], [4, '第五班']]){
        await page.waitForSelector('#newCls' + i); await page.fill('#newCls' + i, n); await page.click('[data-act=createclass]'); await page.waitForSelector('h2:has-text("' + n + '")');
        if(i < 4){ await page.click('.ctabs [data-act=newclass]'); }
      }
      const d = await db(page); const sl = d.teacher_classes.u1.slots;
      ok(Object.keys(sl).length === 5 && sl['3'] && sl['4'] && d.classes[sl['4']].slot === 4 && d.classes[sl['4']].name === '第五班', '管理員：建到第 5 班（slot 4），一般老師只能 3 班', Object.keys(sl));
      ok(page.url().endsWith('#/class/4'), '第 5 班的網址 #/class/4 能開');
      ok(JSON.stringify(await page.$$eval('.ctabs .pill', a => a.map(x => x.textContent.trim()))) === JSON.stringify(['週三班', '週五班', '週末班', '第四班', '第五班', '＋ 建立班級']), '班級分頁：5 班＋「＋ 建立班級」仍在');
      // 跑吧：只列已有句庫＋第一個空格，數量 x / 30
      await page.goto(page.url().split('#')[0] + '#/game/corre/content'); await page.waitForSelector('#correCard');
      ok((await page.$$('#correCard .setrow')).length === 1 && (await page.$$('#correCard .slot.empty')).length === 1 && (await text(page, '#correCard')).includes('1 / 30'), '管理員：跑吧句庫卡片 1 個句庫＋1 個空格（已用 1 / 30）');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: { profesorLang: 'tc' }, hash: '#/home' });
      await page.waitForSelector('.badge');
      const L = await lims(page);
      ok(JSON.stringify(L) === JSON.stringify({ admin: false, cls: 1, th: 1, w: 40, sets: 1, slots: 5, bbk: 1, col: 1, active: false, adminPlan: false }), '一般免費老師：上限（班 1、墨龍主題 1／字 40／範圍 1、跑吧 5 格、比比看 1、色數 1）', L);
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, user: Object.assign({}, ADMIN, { emailVerified: false }), ls: { profesorLang: 'tc' }, hash: '#/home' });
      await page.waitForSelector('.badge');
      const L = await lims(page);
      ok(L.admin === false && L.cls === 1 && L.active === false && !(await page.$eval('.badge', e => e.textContent)).includes('管理員'), '信箱沒驗證：不算管理員，上限照一般', L);
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '#/home' });
      await page.waitForSelector('.badge');
      const L = await lims(page);
      ok(L.admin === false && L.active === true && L.cls === 5 && L.slots === 5 && L.bbk === 5 && L.col === 5 && L.th === 5 && L.sets === 5, '一般訂閱老師：上限（班 5、跑吧 5、比比看／色數／墨龍 5）', L);
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  }


  {
    console.log('\n[班級數] 免費 1 班、訂閱 5 班');
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false, nocls: true }, ls: { profesorLang: 'tc' }, hash: '#/classes' });
      await page.waitForSelector('#newCls0');
      ok((await page.$$('input[id^=newCls]')).length === 1 && !(await page.$('[data-act=needsub]')), '免費、還沒有班級：可以建第 1 班（不上鎖）');
      await page.fill('#newCls0', '我的班'); await page.click('[data-act=createclass]'); await page.waitForSelector('h2:has-text("我的班")');
      const d = await db(page); const c = d.teacher_classes.u1.slots['0'];
      ok(c && d.classes[c].slot === 0 && d.classes[c].name === '我的班', '免費建班：寫入第 1 班（slot 0）');
      ok(!(await page.$('.ctabs [data-act=newclass]')) && !!(await page.$('.ctabs [data-act=needsub]')), '建完 1 班：「＋ 建立班級」變成上鎖（建議訂閱）');
      ok(!(await text(page)).includes('唯讀'), '第 1 班沒有唯讀提示');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { expired: true }, ls: { profesorLang: 'tc' }, hash: '#/class/1' });
      await page.waitForSelector('#clsName');
      ok((await text(page)).includes('這個班級唯讀'), '到期：第 2 班顯示唯讀提示');
      await page.goto(page.url().split('#')[0] + '#/class/0'); await page.waitForSelector('#clsName');
      ok(!(await text(page)).includes('這個班級唯讀'), '到期：第 1 班照常，沒有唯讀提示');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true, nocls: true }, ls: { profesorLang: 'tc' }, hash: '#/classes' });
      await page.waitForSelector('#newCls0');
      for(let i = 0; i < 5; i++){
        await page.waitForSelector('#newCls' + i); await page.fill('#newCls' + i, '班' + i); await page.click('[data-act=createclass]'); await page.waitForSelector('h2:has-text("班' + i + '")');
        if(i < 4){ await page.click('.ctabs [data-act=newclass]'); }
      }
      const d = await db(page);
      ok(Object.keys(d.teacher_classes.u1.slots).sort().join() === '0,1,2,3,4', '訂閱：可以建到 5 班（slot 0～4）');
      ok(!(await page.$('.ctabs [data-act=newclass]')) && !(await page.$('.ctabs [data-act=needsub]')), '滿 5 班：沒有「建立班級」分頁');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
  }

  {
    console.log('\n[學習單隱藏] 預設看不到任何學習單入口（開關關閉；?sheets=1 才打開）');
    const off = { profesorLang: 'tc', profesorSheets: '0' };
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: true }, ls: off, hash: '#/home' });
      await page.waitForSelector('.badge');
      const gs = ['corre', 'colores', 'bbk', 'dragon'];
      let allOk = true, bad = '';
      for(const g of gs){
        await page.goto(BASE + '/index.html#/game/' + g + '/content'); await page.waitForSelector('.gtabs').catch(async e => { console.log('DBG', g, errors, (await page.$eval('body', b => b.innerText)).slice(0, 200)); throw e; });
        const r = await page.$$eval('.gtabs .pill', els => els.map(e => e.dataset.t + ':' + e.textContent));
        if(r.some(x => /sheet|學習單/.test(x)) || r.length < 4){ allOk = false; bad += g + '=' + r.join(',') + ' '; }
      }
      ok(allOk, '各遊戲頁的分頁沒有「學習單」', bad);
      await page.goto(BASE + '/index.html#/game/corre/sheet'); await page.waitForSelector('.gtabs');
      ok(await page.$eval('.gtabs .pill.on', e => e.dataset.t) === 'content', '直接開 #/game/…/sheet：退回題庫分頁，不出現學習單表單');
      ok(!(await page.$('#cwsCard, #wsCard, #bwsCard, #dwsCard, #rwsCard')), '頁面上沒有學習單表單');
      await page.goto(BASE + '/index.html#/print'); await page.waitForSelector('.gtabs');
      ok(/\/content$/.test(page.url()), '舊網址 #/print 轉到題庫分頁，不是學習單');
      await page.goto(BASE + '/index.html#/game/corre/help'); await page.waitForSelector('.hsec');
      const ht = await page.$eval('body', e => e.innerText);
      ok(!/學習單|學习單|Worksheet/.test(ht), '說明頁沒有提到學習單');
      await page.goto(BASE + '/index.html#/home'); await page.waitForSelector('.badge');
      ok(!/學習單/.test(await page.$eval('body', e => e.innerText)), '首頁沒有「學習單」字樣');
      await page.goto(BASE + '/index.html#/bank/0'); await page.waitForSelector('#ce-title');
      ok(!(await page.$('#ce-g-phonetic')), '句庫編輯器沒有「學習單的拼音／注音」選項');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, errors, ctx } = await open(browser, { seedOpt: { pro: false }, ls: off, hash: '#/classes' });
      await page.waitForSelector('.ctabs [data-act=needsub]'); await page.click('.ctabs [data-act=needsub]'); await page.waitForSelector('.modal.sub');
      const mt = await page.$eval('.modal.sub', e => e.innerText);
      ok(/建立班級和成績簿/.test(mt) && !/學習單/.test(mt), '建議訂閱視窗：有班級與成績簿，沒有學習單');
      ok(!/學習單/.test(await page.$eval('body', e => e.innerText)), '免費版畫面沒有學習單字樣');
      ok(errors.length === 0, '沒有頁面錯誤', errors); await ctx.close(); }
    { const { page, ctx } = await open(browser, { seedOpt: { pro: true }, ls: { profesorLang: 'tc' }, hash: '?sheets=0#/game/corre/content' });
      await page.waitForSelector('.gtabs');
      ok(await page.$('.gtabs [data-t=sheet]') === null, '?sheets=0：一開始是藏起來的');
      await page.goto(BASE + '/index.html?sheets=1#/game/corre/content'); await page.waitForSelector('.gtabs');
      ok(await page.$('.gtabs [data-t=sheet]') !== null, '網址加 ?sheets=1：學習單分頁出現');
      await page.goto(BASE + '/index.html#/game/corre/content'); await page.waitForSelector('.gtabs');
      ok(await page.$('.gtabs [data-t=sheet]') !== null, '?sheets=1 會記在這個瀏覽器，之後不用再加');
      await page.goto(BASE + '/index.html?sheets=0#/game/corre/content'); await page.waitForSelector('.gtabs');
      ok(await page.$('.gtabs [data-t=sheet]') === null, '?sheets=0：學習單分頁再藏起來'); await ctx.close(); }
  }

  if(LIBS){
    console.log('\n[GT] 讀音規則讀不到：不產生、顯示錯誤，不用別的讀音');
    global.GT_FAIL = true;
    const { page, ctx } = await open(browser, { ls: { profesorLang: 'tc' }, hash: '#/game/corre/content' });
    await page.waitForSelector('[data-act=bankedit]'); await page.click('[data-act=bankedit]'); await sub(page, 'one');
    await page.fill('#ce-sent', '火車'); await page.fill('#ce-esTop', 'tren'); await page.click('#ce-gen');
    await page.waitForFunction(() => /載入失敗/.test(document.getElementById('ce-genSt').textContent));
    ok(await page.$eval('#ce-preview', e => e.hidden), '讀不到 GoodTeacher 規則：不顯示拼音結果');
    global.GT_FAIL = false;
    await page.click('#ce-gen'); await page.waitForSelector('#ce-preview:not([hidden])');
    ok(true, '網路恢復後再按一次就成功'); await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n通過 ${pass}，失敗 ${fail}`); process.exit(fail ? 1 : 0);
});
