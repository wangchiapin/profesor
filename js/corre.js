// 跑吧！漢字：句庫編輯器、句庫 QR 圖、學習單 PDF。從 corre/teacher/index.html 搬過來，資料格式完全相同。
// 編輯器自己畫自己的畫面（句子格子很多，不跟著整頁重畫），app.js 只負責把它放進 #correEd。
(function(){
'use strict';
const TX = window.CORRE_TX;
const LMAP = { tc: 'zh', sc: 'cn', es: 'es', en: 'en' };
const lang = () => LMAP[I18N.getLang()] || 'zh';
function tr(key, vars){
  let s = (TX[lang()] && TX[lang()][key]) || TX.zh[key] || key;
  if(vars) Object.keys(vars).forEach(k => { s = s.split('{' + k + '}').join(vars[k]); });
  return s;
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById('ce-' + id);
function mk(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
function setSt(el, msg, cls){ if(!el) return; el.textContent = msg || ''; el.className = 'st' + (cls ? ' ' + cls : ''); }
const explainError = e => DATA.explain(e, k => tr(k));

const MAX_CHARS = 20, FREE_SENT = 50, PRO_SENT = 80, FREE_SLOTS = 1, PRO_SLOTS = 5;
const MAX_DECOY = 5, DECOY_LEN = 4;   // 每句干擾字：最多 5 個，每個 1～4 個字（訂閱功能）

// ================= 繁簡轉換與拼音（台灣讀音）：兩個函式庫只在編輯器裡用到，第一次用時才載入 =================
const LIBS = ['https://cdn.jsdelivr.net/npm/opencc-js@1.4.1/dist/umd/full.js', 'https://cdn.jsdelivr.net/npm/pinyin-pro@3.20.0/dist/index.js'];
// 讀音一律照 GoodTeacher：pinyin-pro＋下面的台灣讀音例外表只是底稿，最後都用 GoodTeacher 多音字規則（js/gtread.js 的 GTR）校正。
// GoodTeacher 規則讀不到就丟錯，不退回底稿讀音。
const TW_PINYIN = {
  '還是': 'hái shì', '還有': 'hái yǒu', '還要': 'hái yào', '還沒': 'hái méi', '還差': 'hái chā',
  '嗎': 'ma', '誰': 'shéi', '幾': 'jǐ', '喔': 'ō', '唷': 'yō', '耶': 'ye', '啦': 'la', '囉': 'luo',
  '什麼': 'shén me', '謝謝': 'xiè xie', '麻煩': 'má fan', '我們': 'wǒ men', '你們': 'nǐ men',
  '東西': 'dōng xi', '朋友': 'péng yǒu', '覺得': 'jué de', '著': 'zhe', '只': 'zhǐ',
  '著急': 'zháo jí',
  '同事': 'tóng shì', '冰塊': 'bīng kuài', '加料': 'jiā liào', '找您': 'zhǎo nín',
  '會不會': 'huì bú huì', '算啊': 'suàn a', '了啦': 'le la', '做得': 'zuò de', '時候': 'shí hou', '記得': 'jì de',
  '蘋果': 'píng guǒ', '名字': 'míng zi', '這個': 'zhè ge',
  '垃圾': 'lè sè', '星期': 'xīng qí',
  '睡覺': 'shuì jiào', '公車': 'gōng chē', '公車站': 'gōng chē zhàn', '休息': 'xiū xí', '衣服': 'yī fú',
  '意思': 'yì si', '媽媽': 'mā ma', '對不起': 'duì bu qǐ', '有空': 'yǒu kòng', '便宜': 'pián yí'
};
const TW_WHOLE_CELL = { '和': 'hàn', '了': 'le', '為': 'wèi' };   // 整格只有這一個字時才套用
let libsP = null;
function loadLibs(){
  return Promise.all([loadConvLibs(), GTR.ready().catch(e => { console.error(e); throw new Error(tr('libFail')); })]).then(() => {});
}
function loadConvLibs(){
  if(!libsP){
    libsP = Promise.all(LIBS.map(src => (src.includes('opencc') ? window.OpenCC : window.pinyinPro) ? Promise.resolve() : new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error(tr('libFail')));
      document.head.appendChild(s);
    }))).then(() => {
      if(!window.OpenCC || !window.pinyinPro) throw new Error(tr('libFail'));
      if(typeof pinyinPro.customPinyin === 'function') pinyinPro.customPinyin(TW_PINYIN);
    }).catch(e => { libsP = null; throw e; });
  }
  return libsP;
}
let conv = null;
const toSimplified = text => { if(!conv) conv = OpenCC.Converter({ from: 'tw', to: 'cn' }); return conv(text); };
const isDigits = s => /^[零一二三四五六七八九]+$/.test(s);
const HAS_HAN = /[㐀-鿿]/;
function toPinyinTW(trad, simp){
  if(Object.prototype.hasOwnProperty.call(TW_WHOLE_CELL, trad)) return TW_WHOLE_CELL[trad];
  const opt = { toneType: 'symbol', toneSandhi: !isDigits(trad) };
  let py = pinyinPro.pinyin(trad, opt);
  if(HAS_HAN.test(py)) py = pinyinPro.pinyin(simp, opt);   // 冷僻繁體字函式庫不認得時，改用簡體字再算一次
  return py;
}
async function translateZh(text, target){
  const resp = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=zh-CN|' + target);
  if(!resp.ok) throw new Error('翻譯服務暫時無法使用，請自行輸入翻譯。');
  const data = await resp.json();
  const t = data && data.responseData && data.responseData.translatedText;
  if(!t || /MYMEMORY WARNING/i.test(t)) throw new Error('翻譯額度暫時用完或失敗，請自行輸入翻譯。');
  return t;
}
// 「一」「不」單獨成一格時，要看後面的字自己補變調
function toneOf(py){
  const m = (py || '').split(' ')[0];
  if(/[āēīōūǖ]/.test(m)) return 1; if(/[áéíóúǘ]/.test(m)) return 2; if(/[ǎěǐǒǔǚ]/.test(m)) return 3; if(/[àèìòùǜ]/.test(m)) return 4;
  return 0;
}
function fixYiBu(trad, arr){
  return arr.map((py, i) => {
    const t = trad[i], next = arr[i + 1];
    if((t !== '不' && t !== '一') || !next) return py;
    const nt = toneOf(next);
    if(t === '不') return nt === 4 ? 'bú' : 'bù';
    if(isDigits(trad[i + 1])) return py;
    return nt === 4 ? 'yí' : 'yì';
  });
}
// 一句話的逐詞拼音：底稿（例外表、一／不變調）→ 整句套 GoodTeacher 規則。呼叫前要先 await loadLibs()
const pinyinList = (trad, simp) => GTR.apply(trad, fixYiBu(trad, trad.map((t, i) => toPinyinTW(t, simp[i]))));
function makeTokens(raw){
  const trad = raw.trim().split(/\s+/).filter(Boolean);
  const simp = trad.map(t => toSimplified(t));
  return { trad, simp, pinyin: pinyinList(trad, simp) };
}
const countHan = arr => Array.from((arr || []).join('')).filter(c => HAS_HAN.test(c)).length;
const keyOf = trad => (trad || []).join('');

// 拼音（帶聲調符號）→ 注音
const ZY = (function(){
  const INI = { b:'ㄅ',p:'ㄆ',m:'ㄇ',f:'ㄈ',d:'ㄉ',t:'ㄊ',n:'ㄋ',l:'ㄌ',g:'ㄍ',k:'ㄎ',h:'ㄏ',j:'ㄐ',q:'ㄑ',x:'ㄒ',zh:'ㄓ',ch:'ㄔ',sh:'ㄕ',r:'ㄖ',z:'ㄗ',c:'ㄘ',s:'ㄙ' };
  const FIN = { a:'ㄚ',o:'ㄛ',e:'ㄜ',ê:'ㄝ',ai:'ㄞ',ei:'ㄟ',ao:'ㄠ',ou:'ㄡ',an:'ㄢ',en:'ㄣ',ang:'ㄤ',eng:'ㄥ',er:'ㄦ',
    i:'ㄧ',ia:'ㄧㄚ',io:'ㄧㄛ',ie:'ㄧㄝ',iao:'ㄧㄠ',iu:'ㄧㄡ',iou:'ㄧㄡ',ian:'ㄧㄢ',in:'ㄧㄣ',iang:'ㄧㄤ',ing:'ㄧㄥ',
    u:'ㄨ',ua:'ㄨㄚ',uo:'ㄨㄛ',uai:'ㄨㄞ',ui:'ㄨㄟ',uei:'ㄨㄟ',uan:'ㄨㄢ',un:'ㄨㄣ',uen:'ㄨㄣ',uang:'ㄨㄤ',ong:'ㄨㄥ',ueng:'ㄨㄥ',
    v:'ㄩ',ve:'ㄩㄝ',van:'ㄩㄢ',vn:'ㄩㄣ',iong:'ㄩㄥ' };
  const MARK = ['', '', 'ˊ', 'ˇ', 'ˋ'];
  function one(syl){
    let s = syl.normalize('NFD'), tone = 5;
    if(/̄/.test(s)) tone = 1; else if(/́/.test(s)) tone = 2; else if(/̌/.test(s)) tone = 3; else if(/̀/.test(s)) tone = 4;
    s = s.replace(/ü/g, 'v').replace(/Ü/g, 'v').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'v').toLowerCase();
    if(!/^[a-zê]+$/.test(s)) return syl;
    let ini = '', rest = s, m;
    if(s === 'n' || s === 'm'){ const zz = s === 'n' ? 'ㄣ' : 'ㄇㄨ'; return tone === 5 ? '˙' + zz : zz + MARK[tone]; }
    if(s === 'er' || s === 'r') rest = 'er';
    else if((m = s.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/))){ ini = m[1]; rest = s.slice(ini.length); }
    else if(s[0] === 'y'){
      rest = s.slice(1);
      if(/^u/.test(rest)) rest = rest.replace(/^u/, 'v');
      else if(!(rest === 'i' || rest === 'in' || rest === 'ing')) rest = 'i' + rest;
    }else if(s[0] === 'w'){ rest = s.slice(1); rest = rest === 'u' ? 'u' : 'u' + rest; }
    if(ini && /^[jqx]$/.test(ini)) rest = rest.replace(/^u/, 'v');
    if(/^(zh|ch|sh|r|z|c|s)$/.test(ini) && rest === 'i') rest = '';
    const f = rest === '' ? '' : FIN[rest];
    if(f === undefined) return syl;
    const z = (ini ? INI[ini] : '') + f;
    return tone === 5 ? '˙' + z : z + MARK[tone];
  }
  return { conv: py => String(py || '').trim().split(/\s+/).filter(Boolean).map(one).join(' ') };
})();
const phText = (py, kind) => kind === 'zhuyin' ? ZY.conv(py) : kind === 'both' ? py + '  ' + ZY.conv(py) : py;

// ================= 狀態 =================
let ACC = null;        // app.js 的帳號資料（S.a）：plan、bslots、banks
let ED = null;         // 編輯中的句庫 { slot, sid, name, speed, script, boss, phonetic, sentences, dirty }
let FORM = null;       // 畫面重畫（例如切換語言）時暫存還沒加入的輸入
let editingIdx = -1, bulkReady = [];
const planOn = () => !!(ACC && ACC.plan && ACC.plan.active);
const adm = () => !!(window.DATA && window.DATA.isAdminMode && window.DATA.isAdminMode());   // 管理員：句庫數與句數上限放寬（見 data.js 的 ADM）
const proSent = () => adm() ? window.DATA.ADM.sent : PRO_SENT;
const maxSent = () => planOn() ? proSent() : FREE_SENT;
const cap = () => ED && ED.slot === 0 ? maxSent() : proSent();
const bankOf = (acct, slot) => (acct.banks || []).find(b => b.slot === slot);

// 打開某個位置。回傳 null = 可以編輯；否則回傳原因（i18n 的 key）
function open(acct, slot){
  ACC = acct;
  if(!acct.extrasReady) return 'unavailable';
  const b = bankOf(acct, slot);
  if(!b && slot >= FREE_SLOTS && !acct.plan.active) return 'locked';
  if(ED && ED.slot === slot) return null;
  const d = b ? b.data || {} : null;
  ED = d
    ? { slot, sid: b.sid, name: d.name || '', speed: d.speed || 'normal', script: d.script || 'trad', boss: d.boss !== false, phonetic: d.phonetic || 'pinyin',
        sentences: (d.sentences || []).filter(s => s && Array.isArray(s.trad)).map(s => Object.assign({}, s)), dirty: false }
    : { slot, sid: null, name: '', speed: 'normal', script: 'trad', boss: true, phonetic: 'pinyin', sentences: [], dirty: false };
  ED.sub = 'one'; ED.setOpen = !ED.sentences.length;   // 手機上「句庫設定」收成一行：新句庫先展開
  FORM = null; editingIdx = -1; bulkReady = []; resetPick();
  return null;
}
function close(){ ED = null; FORM = null; editingIdx = -1; bulkReady = []; resetPick(); }
const isDirty = () => !!(ED && ED.dirty);
window.addEventListener('beforeunload', e => { if(isDirty()){ e.preventDefault(); e.returnValue = ''; } });

// ================= 畫面 =================
const groupHtml = (g, cur, list) => '<div class="row" style="margin-top:0">' + list.map(x =>
  '<button class="pill sm ' + (cur === x[0] ? 'on' : '') + '" data-g="' + g + '" data-v="' + x[0] + '">' + esc(x[1]) + '</button>').join('') + '</div>';
function shellHtml(){
  const sel = (g, cur) => ({
    speed: groupHtml('speed', cur, [['facil', tr('facil')], ['normal', tr('normal')], ['dificil', tr('dificil')]]),
    script: groupHtml('script', cur, [['trad', tr('trad')], ['simp', tr('simp')]]),
    phonetic: groupHtml('phonetic', cur, [['pinyin', tr('phPinyin')], ['zhuyin', tr('phZhuyin')], ['both', tr('phBoth')]]),
    boss: groupHtml('boss', cur, [['1', tr('on')], ['0', tr('off')]])
  })[g];
  return '<div id="ce-notice"></div>' +
    '<div class="ebar"><div class="ehead"><button class="pill sm" id="ce-back">' + esc(tr('back')) + '</button>' +
        '<b class="etitle" id="ce-title"></b>' + switchHtml() + '</div>' +
      '<div class="esave"><span class="dirty" id="ce-dirty" hidden>' + esc(tr('unsaved')) + '</span><span class="st" id="ce-saveSt"></span>' +
        '<button class="pill fill" id="ce-save">' + esc(tr('saveBank')) + '</button></div></div>' +
    '<div class="egrid"><div class="ecol">' +
    '<div class="card" id="ce-setCard"><h3>' + esc(tr('bankSettings')) + '</h3>' +
      '<button class="esum" id="ce-setToggle"></button><div class="esetbody">' +
      '<div class="field"><label for="ce-name">' + esc(tr('bankName')) + '</label><input type="text" id="ce-name" maxlength="40" placeholder="' + esc(tr('autoNameDefault')) + '"></div>' +
      '<div class="optgrid">' +
      '<div class="field"><label>' + esc(tr('speed')) + '</label><div id="ce-g-speed"></div></div>' +
      '<div class="field"><label>' + esc(tr('script')) + '</label><div id="ce-g-script"></div></div>' +
      (window.SHEETS_ON ? '<div class="field"><label>' + esc(tr('phonetic')) + '</label><div id="ce-g-phonetic"></div></div>' : '') +
      '<div class="field"><label>' + esc(tr('boss')) + '</label><div id="ce-g-boss"></div></div></div>' +
      '<p class="hint">' + esc(tr('lockHint')) + '</p></div></div>' +
    '<div class="card" id="ce-addCard"><h3>' + esc(tr('tabAdd')) + '</h3><div class="ctabs esubs" id="ce-subs">' +
      '<button class="pill sm" data-esub="one">' + esc(tr('subOne')) + '</button>' +
      '<button class="pill sm" data-esub="bulk">' + esc(tr('subBulk')) + '</button>' +
      '<button class="pill sm" data-esub="pick">' + esc(tr('subPick')) + '</button></div>' +
    '<div data-esubp="one"><div class="card"><h3>' + esc(tr('sec1')) + '</h3><p class="hint">' + esc(tr('inputHint', { n: MAX_CHARS })) + '</p>' +
      '<textarea id="ce-sent" rows="2" placeholder="我 喜歡 吃 蘋果"></textarea>' +
      '<div class="field"><label for="ce-esTop">' + esc(tr('esLabel')) + '</label><textarea id="ce-esTop" rows="2" placeholder="Me gusta comer manzanas."></textarea></div>' +
      '<div class="field"><label for="ce-enTop">' + esc(tr('enLabel')) + '</label><textarea id="ce-enTop" rows="2" placeholder="I like eating apples."></textarea></div>' +
      '<p class="hint">' + esc(tr('autoHint')) + '</p>' +
      '<div class="row"><button class="pill fill" id="ce-gen">' + esc(tr('gen')) + '</button></div><div class="st" id="ce-genSt"></div></div>' +
    '<div class="card" id="ce-preview" hidden><h3>' + esc(tr('sec2')) + '</h3><p class="hint">' + esc(tr('checkHint')) + '</p>' +
      '<div class="tk-head"><span></span><span>' + esc(tr('cTrad')) + '</span><span>' + esc(tr('cSimp')) + '</span><span>' + esc(tr('cPy')) + '</span><span></span></div>' +
      '<div id="ce-tokens"></div><div class="row"><button class="pill sm" id="ce-addTok">' + esc(tr('addCell')) + '</button></div>' +
      '<div class="field"><label for="ce-es">' + esc(tr('esLabel')) + '</label><textarea id="ce-es" rows="2"></textarea></div>' +
      '<div class="field"><label for="ce-en">' + esc(tr('enLabel')) + '</label><textarea id="ce-en" rows="2"></textarea></div>' +
      '<div class="field decoy-field' + (planOn() ? '' : ' locked') + '" id="ce-decoyBox"><label for="ce-decoy">' + esc(tr('decoyLabel')) + '</label>' +
        '<input type="text" id="ce-decoy" maxlength="40" placeholder="' + esc(tr('decoyPh')) + '"' + (planOn() ? '' : ' readonly') + '>' +
        '<p class="hint">' + esc(planOn() ? tr('decoyHint', { n: MAX_DECOY, len: DECOY_LEN }) : tr('decoyLocked')) + '</p></div>' +
      '<div class="row"><button class="pill fill" id="ce-addSent"></button><button class="pill" id="ce-cancelEdit" hidden>' + esc(tr('cancelEdit')) + '</button></div>' +
      '<div class="st" id="ce-addSt"></div></div></div>' +
    '<div data-esubp="bulk"><div class="card"><h3>' + esc(tr('bulk')) + '</h3><p class="hint">' + esc(tr('bulkHint', { n: MAX_CHARS })) + '</p>' +
      '<textarea id="ce-bulk" rows="5" placeholder="我 喜歡 吃 蘋果 | Me gusta comer manzanas. | I like eating apples."></textarea>' +
      '<div class="row"><button class="pill" id="ce-bulkCheck">' + esc(tr('bulkCheck')) + '</button><button class="pill fill" id="ce-bulkGo" hidden>' + esc(tr('bulkGo')) + '</button></div>' +
      '<div class="st" id="ce-bulkSt"></div><div id="ce-bulkPrev"></div></div></div>' +
    '<div data-esubp="pick"><div class="card"><h3>' + esc(tr('pickTitle')) + '</h3><p class="hint">' + esc(tr('pickHint', { n: MAX_CHARS })) + '</p>' +
      '<div class="row" id="ce-pickSrc"></div>' +
      '<div id="ce-pickPanel" hidden>' +
        '<div id="ce-lvlBox" hidden><select id="ce-lvlSel"></select></div>' +
        '<div id="ce-packBox" hidden><select id="ce-packSel"></select><p class="hint" id="ce-packDesc"></p></div>' +
        '<input type="text" id="ce-pickFilter" style="margin-top:8px">' +
        '<div class="row"><button class="pill fill sm" id="ce-pickAdd">' + esc(tr('pickAddSel')) + '</button><button class="pill sm" id="ce-pickAll" hidden>' + esc(tr('pickAddAll')) + '</button><span class="mut" id="ce-pickCount"></span></div>' +
        '<div class="st" id="ce-pickSt"></div><div id="ce-pickList"></div>' +
      '</div></div></div></div>' +
    '</div>' +
    '<div class="ecol"><div class="card" id="ce-listCard"><h3>' + esc(tr('inBank')) + ' <span class="mut" id="ce-counter"></span></h3><div id="ce-sents"></div></div></div></div>';
}
// 上方的「切換句庫」：換到別的位置走網址（有沒上傳的修改會先問）
function switchHtml(){
  let o = '<option value="">' + esc(tr('switchBank')) + '</option>';
  const max = window.CORRE.PRO_SLOTS;
  for(let i = 0; i < max; i++){
    if(i === ED.slot) continue;
    const b = bankOf(ACC, i), locked = !b && i >= FREE_SLOTS && !planOn();
    o += '<option value="' + i + '"' + (locked ? ' disabled' : '') + '>' + esc(tr('slotN', { n: i + 1 }) + (b ? '：' + bankName(b) : locked ? ' 🔒' : '（' + tr('newBank') + '）')) + '</option>';
  }
  return '<select class="eswitch" id="ce-switch" aria-label="' + esc(tr('switchBank')) + '">' + o + '</select>';
}
function renderTitle(){
  const n = (ED.name || '').trim();
  $('title').textContent = tr('slotN', { n: ED.slot + 1 }) + (n ? '：' + n : '');
}
function renderSummary(){
  $('setToggle').textContent = [tr(ED.speed), tr(ED.script), 'Boss ' + tr(ED.boss ? 'on' : 'off')].join('・') + (ED.setOpen ? ' ▴' : ' ▾');
  $('setCard').classList.toggle('open', ED.setOpen);
}
// 一個句庫一頁：左邊「句庫設定」「加句子」，右邊句子清單。「加句子」裡的三種方式用小切換，只藏沒選到的，輸入框都還在
function applyTabs(){
  if(!ED) return;
  document.querySelectorAll('#ce-subs [data-esub]').forEach(x => x.classList.toggle('on', x.dataset.esub === ED.sub));
  document.querySelectorAll('[data-esubp]').forEach(p => { p.hidden = p.dataset.esubp !== ED.sub; });
}
function setSub(sub){ if(!ED) return; ED.sub = sub; applyTabs(); }
function renderGroups(){
  $('g-speed').innerHTML = groupHtml('speed', ED.speed, [['facil', tr('facil')], ['normal', tr('normal')], ['dificil', tr('dificil')]]);
  $('g-script').innerHTML = groupHtml('script', ED.script, [['trad', tr('trad')], ['simp', tr('simp')]]);
  if($('g-phonetic')) $('g-phonetic').innerHTML = groupHtml('phonetic', ED.phonetic, [['pinyin', tr('phPinyin')], ['zhuyin', tr('phZhuyin')], ['both', tr('phBoth')]]);
  $('g-boss').innerHTML = groupHtml('boss', ED.boss ? '1' : '0', [['1', tr('on')], ['0', tr('off')]]);
  renderSummary();
}
function markDirty(){ if(ED){ ED.dirty = true; const d = $('dirty'); if(d) d.hidden = false; } }
function renderMeta(){
  const n = ED.sentences.length, max = cap();
  const c = $('counter'); c.textContent = '(' + n + ' / ' + max + ')';
  c.className = n >= max ? 'err' : n > FREE_SENT ? 'warn' : 'mut';
  const note = $('notice'); note.textContent = '';
  if(n > FREE_SENT) note.appendChild(mk('div', 'notice', tr('over50')));
  if(ED.slot > 0 && !planOn()) note.appendChild(mk('div', 'notice', tr('expiredNotice')));
  $('addSent').textContent = editingIdx >= 0 ? tr('updSent') : tr('addSent');
  $('cancelEdit').hidden = editingIdx < 0;
  $('dirty').hidden = !ED.dirty;
  renderPick();
}
function renderSents(){
  const box = $('sents'); box.textContent = '';
  const sc = ED.script === 'simp' ? 'simp' : 'trad';
  ED.sentences.forEach((s, i) => {
    const card = mk('div', 'sent');
    const info = mk('div', 'info');
    info.appendChild(mk('div', 'hz', (i + 1) + '. ' + (s[sc] || s.trad || []).join(' · ')));
    info.appendChild(mk('div', 'py', phText((s.pinyin || []).join('  '), ED.phonetic)));
    info.appendChild(mk('div', 'tl', s.es || ''));
    info.appendChild(mk('div', 'tl mut', s.en || tr('noEn')));
    if(s.decoy && s.decoy.length) info.appendChild(mk('div', 'dc', tr('decoyShow', { w: (ED.script === 'simp' && s.decoySimp ? s.decoySimp : s.decoy).join('・') })));
    info.appendChild(mk('small', null, tr('sentCount', { n: countHan(s.trad) })));
    const acts = mk('div', 'acts');
    const e = mk('button', 'x', '✎'); e.title = tr('updSent'); e.addEventListener('click', () => startEdit(i));
    const d = mk('button', 'x', '✕'); d.title = I18N.t('del');
    d.addEventListener('click', () => {
      ED.sentences.splice(i, 1);
      if(editingIdx === i) resetForm(); else if(editingIdx > i) editingIdx--;
      markDirty(); renderSents();
    });
    acts.appendChild(e); acts.appendChild(d);
    card.appendChild(info); card.appendChild(acts); box.appendChild(card);
  });
  renderMeta();
}
// ---- 逐詞微調表 ----
function tokenRows(data){
  $('tokens').textContent = '';
  const n = Math.max(data.trad.length, data.simp.length, data.pinyin.length);
  for(let i = 0; i < n; i++) addRow(data.trad[i] || '', data.simp[i] || '', data.pinyin[i] || '');
}
function addRow(trad, simp, py){
  const row = mk('div', 'tk');
  row.appendChild(mk('span', 'idx'));
  [['trad', trad], ['simp', simp], ['pinyin', py]].forEach(([cls, v]) => { const inp = document.createElement('input'); inp.type = 'text'; inp.className = cls; inp.value = v; row.appendChild(inp); });
  const rm = mk('button', 'x', '✕'); rm.addEventListener('click', () => { row.remove(); reindex(); });
  row.appendChild(rm); $('tokens').appendChild(row); reindex();
}
function reindex(){ document.querySelectorAll('#ce-tokens .tk').forEach((r, i) => { r.querySelector('.idx').textContent = i + 1; }); }
function collect(){
  const rows = [...document.querySelectorAll('#ce-tokens .tk')];
  const g = c => rows.map(r => r.querySelector('.' + c).value.trim()).filter(Boolean);
  return { trad: g('trad'), simp: g('simp'), pinyin: g('pinyin') };
}
function resetForm(){
  editingIdx = -1;
  ['sent', 'esTop', 'enTop', 'es', 'en', 'decoy'].forEach(k => { $(k).value = ''; });
  $('tokens').textContent = ''; $('preview').hidden = true;
  setSt($('genSt'), ''); setSt($('addSt'), '');
  renderMeta();
}
function startEdit(i){
  const s = ED.sentences[i]; editingIdx = i;
  $('sent').value = (s.trad || []).join(' '); $('esTop').value = s.es || ''; $('enTop').value = s.en || '';
  tokenRows({ trad: s.trad || [], simp: s.simp || [], pinyin: s.pinyin || [] });
  $('es').value = s.es || ''; $('en').value = s.en || ''; $('decoy').value = (s.decoy || []).join(' ');
  $('preview').hidden = false; setSt($('addSt'), '');
  setSub('one');
  renderMeta();
  $('preview').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function runGenerate(){
  const raw = $('sent').value.trim(), st = $('genSt');
  if(!raw){ setSt(st, tr('needInput'), 'err'); return; }
  const trad = raw.split(/\s+/).filter(Boolean), han = countHan(trad);
  if(han > MAX_CHARS){ setSt(st, tr('tooLong', { n: han, max: MAX_CHARS }), 'err'); return; }
  const btn = $('gen'); btn.disabled = true; setSt(st, tr('genWorking'));
  try{
    await loadLibs();
    const simp = trad.map(t => toSimplified(t));
    const py = pinyinList(trad, simp);
    let es = $('esTop').value.trim(), en = $('enTop').value.trim(), auto = false, enFailed = false;
    if(!es){ setSt(st, tr('genTranslating')); es = await translateZh(simp.join(''), 'es'); $('esTop').value = es; auto = true; }
    if(!en){ try{ en = await translateZh(simp.join(''), 'en'); $('enTop').value = en; auto = true; }catch(e){ enFailed = true; } }
    if(!ED) return;
    tokenRows({ trad, simp, pinyin: py });
    $('es').value = es; $('en').value = en;
    $('preview').hidden = false;
    setSt(st, (auto ? tr('genDone') : tr('genDoneNoAuto')) + (enFailed ? ' ' + tr('enFailed') : ''), 'ok');
  }catch(e){ console.error(e); setSt(st, (e && e.message) || 'error', 'err'); }
  finally{ if($('gen')) $('gen').disabled = false; }
}
// 干擾字：空格（或逗號、頓號）分開；去掉重複和句子本身用到的詞
function parseDecoys(text, tokens){
  const list = [];
  String(text || '').split(/[\s,，、]+/).filter(Boolean).forEach(w => { if(list.indexOf(w) < 0 && (tokens || []).indexOf(w) < 0) list.push(w); });
  const bad = list.find(w => !/^[\u3400-\u9fff]+$/.test(w));
  if(bad) return { err: tr('decoyBad', { w: bad }) };
  const long = list.find(w => w.length > DECOY_LEN);
  if(long) return { err: tr('decoyLong', { len: DECOY_LEN, w: long }) };
  if(list.length > MAX_DECOY) return { err: tr('decoyTooMany', { n: MAX_DECOY }) };
  return { list };
}
async function addSentence(){
  const st = $('addSt'), tk = collect(), es = $('es').value.trim(), en = $('en').value.trim(), wasEdit = editingIdx >= 0;
  if(!tk.trad.length || !tk.simp.length || !tk.pinyin.length){ setSt(st, tr('emptyCells'), 'err'); return; }
  if(tk.trad.length !== tk.simp.length || tk.trad.length !== tk.pinyin.length){ setSt(st, tr('mismatch'), 'err'); return; }
  const han = countHan(tk.trad);
  if(han > MAX_CHARS){ setSt(st, tr('tooLong', { n: han, max: MAX_CHARS }), 'err'); return; }
  if(han < 1){ setSt(st, tr('needInput'), 'err'); return; }
  if(!es){ setSt(st, tr('needEs'), 'err'); return; }
  const k = keyOf(tk.trad);
  if(ED.sentences.some((s, i) => i !== editingIdx && keyOf(s.trad) === k)){ setSt(st, tr('dup'), 'err'); return; }
  const dc = parseDecoys($('decoy').value, tk.trad);
  if(dc.err){ setSt(st, dc.err, 'err'); return; }
  const obj = { trad: tk.trad, simp: tk.simp, pinyin: tk.pinyin, es, en };
  if(dc.list.length){
    try{ await loadLibs(); }catch(e){ setSt(st, (e && e.message) || 'error', 'err'); return; }
    if(!ED) return;
    obj.decoy = dc.list; obj.decoySimp = dc.list.map(w => toSimplified(w));
  }
  let msg;
  if(editingIdx >= 0){ ED.sentences[editingIdx] = obj; msg = tr('updated'); }
  else{
    if(ED.sentences.length >= cap()){ setSt(st, tr('full', { max: cap() }), 'err'); return; }
    ED.sentences.push(obj); msg = tr('added');
  }
  resetForm(); markDirty(); renderSents();
  setSt($('genSt'), msg, 'ok');
  if(wasEdit) $('listCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); else $('sent').focus();
}
// ---- 批次匯入 ----
async function bulkCheck(){
  bulkReady = []; $('bulkGo').hidden = true; $('bulkPrev').textContent = '';
  const lines = $('bulk').value.split('\n').map(l => l.trim()).filter(Boolean), st = $('bulkSt');
  if(!lines.length){ setSt(st, tr('needInput'), 'err'); return; }
  $('bulkCheck').disabled = true; setSt(st, tr('genWorking'));
  try{
    await loadLibs();
    const have = new Set(ED.sentences.map(s => keyOf(s.trad)));
    let room = cap() - ED.sentences.length, ok = 0, skip = 0;
    for(let i = 0; i < lines.length; i++){
      const parts = lines[i].split('|'), tk = makeTokens(parts[0]);
      if(!tk.trad.length) continue;
      let es = (parts[1] || '').trim(), en = (parts[2] || '').trim(), note = '', bad = false;
      const han = countHan(tk.trad), key = keyOf(tk.trad);
      if(han < 1 || han > MAX_CHARS){ note = tr('skipLong', { max: MAX_CHARS }); bad = true; }
      else if(have.has(key)){ note = tr('skipDup'); bad = true; }
      else if(room <= 0){ note = tr('skipFull'); bad = true; }
      else{
        if(!es){
          setSt(st, tr('genTranslating') + ' (' + (i + 1) + '/' + lines.length + ')');
          try{ es = await translateZh(tk.simp.join(''), 'es'); note = tr('autoTr'); }catch(e){ note = tr('skipTr'); bad = true; }
        }
        if(!bad && !en){ try{ en = await translateZh(tk.simp.join(''), 'en'); note = tr('autoTr'); }catch(e){ en = ''; } }
      }
      if(!ED) return;
      if(!bad){ have.add(key); room--; ok++; bulkReady.push({ trad: tk.trad, simp: tk.simp, pinyin: tk.pinyin, es, en }); } else skip++;
      // 可加入的、和只差翻譯沒翻成功的，都可以按 ✎ 直接改
      const obj = !bad ? bulkReady[bulkReady.length - 1] : { trad: tk.trad, simp: tk.simp, pinyin: tk.pinyin, es, en };
      const card = mk('div', 'sent');
      bulkCard(card, obj, note, !bad, !bad || note === tr('skipTr'));
      $('bulkPrev').appendChild(card);
    }
    setSt(st, tr('bulkRes', { ok, skip }), 'ok');
    $('bulkGo').hidden = bulkReady.length === 0;
  }catch(e){ console.error(e); setSt(st, (e && e.message) || 'error', 'err'); }
  finally{ if($('bulkCheck')) $('bulkCheck').disabled = false; }
}
// 批次預覽的一句：平常顯示內容，按 ✎ 變成可以改的欄位
function bulkCard(card, obj, note, ready, editable){
  card.textContent = ''; card.className = 'sent' + (ready ? '' : ' dis');
  const info = mk('div', 'info');
  info.appendChild(mk('div', 'hz', obj.trad.join(' · ')));
  info.appendChild(mk('div', 'py', phText(obj.pinyin.join('  '), ED.phonetic)));
  info.appendChild(mk('div', 'tl', obj.es)); info.appendChild(mk('div', 'tl mut', obj.en));
  if(note) info.appendChild(mk('small', null, note));
  card.appendChild(info);
  if(!editable) return;
  const b = mk('button', 'x', '✎'); b.title = tr('updSent'); b.setAttribute('aria-label', tr('updSent'));
  b.addEventListener('click', () => bulkEdit(card, obj, note, ready));
  const acts = mk('div', 'acts'); acts.appendChild(b); card.appendChild(acts);
}
function bulkEdit(card, obj, note, ready){
  card.textContent = ''; card.className = 'sent editing';
  const box = mk('div', 'info'), head = mk('div', 'tk-head');
  ['', tr('cTrad'), tr('cSimp'), tr('cPy'), ''].forEach(t => head.appendChild(mk('span', null, t)));
  box.appendChild(head);
  const rows = obj.trad.map((w, i) => {
    const row = mk('div', 'tk'); row.appendChild(mk('span', 'idx', String(i + 1)));
    const inps = [['trad', w], ['simp', obj.simp[i]], ['pinyin', obj.pinyin[i]]].map(([cls, v]) => {
      const inp = document.createElement('input'); inp.type = 'text'; inp.className = cls; inp.value = v || ''; row.appendChild(inp); return inp; });
    box.appendChild(row); return inps;
  });
  const area = (label, v, cls) => {
    const f = mk('div', 'field'); f.appendChild(mk('label', null, label));
    const t = document.createElement('textarea'); t.rows = 2; t.className = cls; t.value = v || ''; f.appendChild(t); box.appendChild(f); return t; };
  const es = area(tr('esLabel'), obj.es, 'bkes'), en = area(tr('enLabel'), obj.en, 'bken');
  const st = mk('div', 'st'), row = mk('div', 'row');
  const ok = mk('button', 'pill fill sm bok', tr('bulkDone')), no = mk('button', 'pill sm bno', tr('cancelEdit'));
  ok.addEventListener('click', () => {
    const col = k => rows.map(r => r[k].value.trim()).filter(Boolean);
    const next = { trad: col(0), simp: col(1), pinyin: col(2), es: es.value.trim(), en: en.value.trim() };
    const han = countHan(next.trad), key = keyOf(next.trad);
    if(han < 1){ setSt(st, tr('needInput'), 'err'); return; }
    if(han > MAX_CHARS){ setSt(st, tr('tooLong', { n: han, max: MAX_CHARS }), 'err'); return; }
    if(!next.es){ setSt(st, tr('needEs'), 'err'); return; }
    if(ED.sentences.concat(bulkReady.filter(x => x !== obj)).some(x => keyOf(x.trad) === key)){ setSt(st, tr('dup'), 'err'); return; }
    if(!ready && bulkReady.length >= cap() - ED.sentences.length){ setSt(st, tr('full', { max: cap() }), 'err'); return; }
    Object.assign(obj, next);
    if(!ready) bulkReady.push(obj);
    bulkCard(card, obj, '', true, true);
    $('bulkGo').hidden = false;
  });
  no.addEventListener('click', () => bulkCard(card, obj, note, ready, true));
  row.appendChild(ok); row.appendChild(no); box.appendChild(row); box.appendChild(st);
  card.appendChild(box);
}
function bulkGo(){
  const n = bulkReady.length; if(!n) return;
  if(document.querySelector('#ce-bulkPrev .editing')){ setSt($('bulkSt'), tr('bulkFinish'), 'err'); return; }
  const room = cap() - ED.sentences.length;
  bulkReady.slice(0, Math.max(0, room)).forEach(s => ED.sentences.push(s));
  bulkReady = []; $('bulkGo').hidden = true; $('bulkPrev').textContent = ''; $('bulk').value = '';
  setSt($('bulkSt'), tr('bulkAdded', { n: Math.min(n, Math.max(0, room)) }), 'ok');
  markDirty(); renderSents();
}
// ---- 儲存（上傳）----
async function saveBank(){
  const st = $('saveSt');
  const name = ($('name').value || '').trim().slice(0, 40) || tr('autoNameDefault');
  const n = ED.sentences.length;
  if(!n){ setSt(st, tr('needOne'), 'err'); return; }
  if(n > cap()){ setSt(st, tr('full', { max: cap() }), 'err'); return; }
  const pro = ED.slot > 0 || n > FREE_SENT;
  if(pro && !planOn()){ setSt(st, tr('needSub'), 'err'); if(window.PROF) window.PROF.needSub(); return; }
  if(!ED.sentences.every(s => countHan(s.trad) >= 1 && countHan(s.trad) <= MAX_CHARS)){ setSt(st, tr('tooLong', { n: '>' + MAX_CHARS, max: MAX_CHARS }), 'err'); return; }
  const btn = $('save'); btn.disabled = true; setSt(st, tr('saving'));
  const ed = ED;
  try{
    const clean = ed.sentences.map(s => {
      const o = { trad: s.trad, simp: s.simp, pinyin: s.pinyin, es: s.es, en: s.en || '' };
      if(s.decoy && s.decoy.length){ o.decoy = s.decoy.slice(0, MAX_DECOY); o.decoySimp = (s.decoySimp || s.decoy).slice(0, MAX_DECOY); }
      return o;
    });
    const data = { name, speed: ed.speed, script: ed.script, boss: !!ed.boss, sentences: clean, pro };
    if(ed.phonetic === 'zhuyin' || ed.phonetic === 'both') data.phonetic = ed.phonetic;   // 預設拼音：不寫入（與教師頁相同）
    const r = await DATA.saveCorreBank(ACC.bslots || {}, ed.slot, ed.sid, data);
    ACC.bslots = r.slots; ed.sid = r.sid; ed.name = name; ed.dirty = false;
    const full = Object.assign({ owner: '', slot: ed.slot }, data);
    const old = bankOf(ACC, ed.slot);
    if(old){ old.sid = r.sid; old.name = name; old.data = full; }
    else{ ACC.banks.push({ slot: ed.slot, sid: r.sid, name, data: full }); ACC.banks.sort((a, b) => a.slot - b.slot); }
    if(ED === ed){ $('name').value = name; renderTitle(); renderMeta(); setSt(st, tr('saved'), 'ok'); }
  }catch(e){ console.error(e); if(ED === ed) setSt(st, tr('saveFail', { m: explainError(e) }), 'err'); }
  finally{ if($('save')) $('save').disabled = false; }
}

// ================= 從公開句庫／主題包挑句子 =================
// 讀跑吧！漢字網站上的 bank/A1.json、A2.json、B1.json、packs.json（見 pubbank.js；每個等級一個檔）。
// A1、A2 免費；B1 和主題包是訂閱功能（只擋入口）。
const PICK = { src: null, sel: new Map(), msg: null, filter: '', level: 'A1', rows: {}, loading: false, err: null, packs: null, packId: null, packRows: {} };
function resetPick(){ PICK.src = null; PICK.sel.clear(); PICK.msg = null; PICK.filter = ''; }
function cleanSentence(r){
  if(!r || !Array.isArray(r.trad) || !r.trad.length) return null;
  const n = r.trad.length;
  if(!Array.isArray(r.simp) || r.simp.length !== n || !Array.isArray(r.pinyin) || r.pinyin.length !== n) return null;
  if(typeof r.es !== 'string' || !r.es.trim()) return null;
  const str = a => a.map(x => String(x));
  return { trad: str(r.trad), simp: str(r.simp), pinyin: str(r.pinyin), es: r.es, en: typeof r.en === 'string' ? r.en : '' };
}
const pickRoom = () => ED ? Math.max(0, cap() - ED.sentences.length) : 0;
const setPickMsg = (text, cls) => { PICK.msg = text ? { text, cls: cls || '' } : null; };
async function levelLoad(L){
  if(PICK.rows[L] || PICK.loading) return;
  PICK.loading = true; PICK.err = null; renderPick();
  try{ PICK.rows[L] = (await PUB.loadLevel(L)).map(cleanSentence).filter(Boolean); }
  catch(e){ console.error(e); PICK.err = e; }
  finally{ PICK.loading = false; renderPick(); }
}
async function packsLoad(){
  if(PICK.loading) return;
  if(!planOn()){ renderPick(); return; }       // 非訂閱者不載入
  PICK.loading = true; PICK.err = null; renderPick();
  try{
    if(!PICK.packs) PICK.packs = await PUB.loadPacks();
    if(!PICK.packs.some(p => p.id === PICK.packId)) PICK.packId = PICK.packs.length ? PICK.packs[0].id : null;
    const p = PICK.packs.find(x => x.id === PICK.packId);
    if(p && !PICK.packRows[p.id]) PICK.packRows[p.id] = (await PUB.packSentences(p)).map(cleanSentence).filter(Boolean);
  }catch(e){ console.error(e); PICK.err = e; }
  finally{ PICK.loading = false; renderPick(); }
}
function pickItems(){
  let rows;
  if(PICK.src === 'pool') rows = PICK.rows[PICK.level] || [];
  else rows = (PICK.packId && PICK.packRows[PICK.packId]) || [];
  const seen = new Set();
  return rows.map(s => ({ key: keyOf(s.trad), s })).filter(it => { if(seen.has(it.key)) return false; seen.add(it.key); return true; });
}
function pickState(it, have){ const han = countHan(it.s.trad); if(han < 1 || han > MAX_CHARS) return 'long'; return have.has(it.key) ? 'dup' : 'ok'; }
function renderPick(){
  const srcBox = $('pickSrc'); if(!srcBox || !ED) return;
  srcBox.innerHTML = [['pool', tr('pickPool')], ['pack', tr('pickPack')]].map(x =>
    '<button class="pill sm ' + (PICK.src === x[0] ? 'on' : '') + '" data-pick="' + x[0] + '">' + esc(x[1]) + '</button>').join('');
  const panel = $('pickPanel'); panel.hidden = !PICK.src;
  if(!PICK.src) return;
  const isPack = PICK.src === 'pack', st = $('pickSt'), list = $('pickList');
  list.textContent = '';
  const locked = isPack && !planOn();
  $('lvlBox').hidden = isPack;
  $('packBox').hidden = !isPack || locked;
  $('pickFilter').hidden = locked; $('pickAdd').hidden = locked; $('pickAll').hidden = !isPack || locked; $('pickCount').hidden = locked;
  $('pickFilter').placeholder = tr('pickFilter');
  if(!isPack){
    const sel = $('lvlSel'); sel.textContent = '';
    PUB.LEVELS.forEach(L => { const o = document.createElement('option'); o.value = L; o.textContent = (PUB.isFreeLevel(L) || planOn() ? '' : '🔒 ') + L; sel.appendChild(o); });
    sel.value = PICK.level;
  }
  if(locked){
    setSt(st, '');
    const n = mk('div', 'notice', tr('packNeedSub') + ' ');
    const a = mk('a', null, tr('subscribe')); a.href = DATA.PORTAL_URL; a.target = '_blank'; a.rel = 'noopener'; n.appendChild(a);
    list.appendChild(n); return;
  }
  if(isPack){
    const sel = $('packSel'); sel.textContent = '';
    (PICK.packs || []).forEach(p => { const o = document.createElement('option'); o.value = p.id; o.textContent = PUB.packName(p, I18N.getLang()); sel.appendChild(o); });
    if(PICK.packId) sel.value = PICK.packId;
    sel.hidden = !(PICK.packs && PICK.packs.length);
    const cur = (PICK.packs || []).find(x => x.id === PICK.packId), n = cur && PICK.packRows[cur.id] ? PICK.packRows[cur.id].length : null;
    $('packDesc').textContent = n == null ? '' : tr('packCount', { n });
  }
  const have = new Set(ED.sentences.map(s => keyOf(s.trad))), items = pickItems();
  PICK.sel.forEach((s, k) => { const it = items.find(x => x.key === k); if(!it || pickState(it, have) !== 'ok') PICK.sel.delete(k); });
  const f = PICK.filter.trim().toLowerCase();
  const show = items.filter(it => !f || [it.s.trad.join(''), it.s.simp.join(''), it.s.pinyin.join(' '), it.s.es, it.s.en].join('\n').toLowerCase().indexOf(f) >= 0);
  show.forEach(it => {
    const state = pickState(it, have), s = it.s;
    const card = mk('label', 'sent pick' + (state === 'ok' ? '' : ' dis'));
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.disabled = state !== 'ok'; cb.checked = PICK.sel.has(it.key);
    cb.addEventListener('change', () => {
      if(cb.checked){
        if(PICK.sel.size >= pickRoom()){ cb.checked = false; setSt(st, pickRoom() ? tr('pickNoRoom', { n: pickRoom() }) : tr('pickRoomFull', { max: cap() }), 'err'); return; }
        PICK.sel.set(it.key, s);
      }else PICK.sel.delete(it.key);
      setPickMsg(''); setSt(st, ''); updatePickCount();
    });
    const info = mk('div', 'info');
    info.appendChild(mk('div', 'hz', (ED.script === 'simp' ? s.simp : s.trad).join(' · ')));
    info.appendChild(mk('div', 'py', phText(s.pinyin.join('  '), ED.phonetic)));
    info.appendChild(mk('div', 'tl', s.es)); info.appendChild(mk('div', 'tl mut', s.en || tr('noEn')));
    if(state === 'long') info.appendChild(mk('small', 'err', tr('pickLong', { max: MAX_CHARS }) + ' · ' + tr('sentCount', { n: countHan(s.trad) })));
    if(state === 'dup') info.appendChild(mk('small', null, tr('pickDup')));
    card.appendChild(cb); card.appendChild(info); list.appendChild(card);
  });
  if(!show.length && !PICK.loading && !PICK.err) list.appendChild(mk('p', 'hint', isPack && !(PICK.packs && PICK.packs.length) ? tr('packNone') : tr('pickEmpty')));
  if(PICK.loading) setSt(st, I18N.t('loading'));
  else if(PICK.err) setSt(st, tr(isPack ? 'packLoadFail' : 'pickPoolFail', { m: explainError(PICK.err) }), 'err');
  else if(PICK.msg) setSt(st, PICK.msg.text, PICK.msg.cls);
  else setSt(st, '');
  updatePickCount();
}
function updatePickCount(){ const c = $('pickCount'); if(c) c.textContent = tr('pickSelCount', { n: PICK.sel.size, room: pickRoom() }); }
function pickAdd(sentences){
  let room = pickRoom();
  if(room <= 0){ setPickMsg(tr('pickRoomFull', { max: cap() }), 'err'); renderPick(); return; }
  const have = new Set(ED.sentences.map(s => keyOf(s.trad)));
  let added = 0, skipped = 0, cut = 0;
  sentences.forEach(s => {
    const k = keyOf(s.trad), han = countHan(s.trad);
    if(han < 1 || han > MAX_CHARS || have.has(k)){ skipped++; return; }
    if(room <= 0){ cut++; return; }
    ED.sentences.push({ trad: s.trad.slice(), simp: s.simp.slice(), pinyin: s.pinyin.slice(), es: s.es, en: s.en || '' });
    have.add(k); room--; added++;
  });
  let msg = skipped ? tr('pickAddedSkip', { n: added, skip: skipped }) : tr('pickAdded', { n: added });
  if(cut) msg += ' ' + tr('pickCut', { max: cap() });
  PICK.sel.clear(); setPickMsg(msg, added ? 'ok' : 'err');
  if(added){ markDirty(); renderSents(); } else renderPick();
}
function pickAdd(sentences){
  let room = pickRoom();
  if(room <= 0){ setPickMsg(tr('pickRoomFull', { max: cap() }), 'err'); renderPick(); return; }
  const have = new Set(ED.sentences.map(s => keyOf(s.trad)));
  let added = 0, skipped = 0, cut = 0;
  sentences.forEach(s => {
    const k = keyOf(s.trad), han = countHan(s.trad);
    if(han < 1 || han > MAX_CHARS || have.has(k)){ skipped++; return; }
    if(room <= 0){ cut++; return; }
    ED.sentences.push({ trad: s.trad.slice(), simp: s.simp.slice(), pinyin: s.pinyin.slice(), es: s.es, en: s.en || '' });
    have.add(k); room--; added++;
  });
  let msg = skipped ? tr('pickAddedSkip', { n: added, skip: skipped }) : tr('pickAdded', { n: added });
  if(cut) msg += ' ' + tr('pickCut', { max: cap() });
  PICK.sel.clear(); setPickMsg(msg, added ? 'ok' : 'err');
  if(added){ markDirty(); renderSents(); } else renderPick();
}
function pickSetSrc(src){
  PICK.src = PICK.src === src ? null : src; PICK.sel.clear(); setPickMsg(''); PICK.err = null;
  PICK.filter = ''; if($('pickFilter')) $('pickFilter').value = '';   // 換來源就清掉篩選字
  if(PICK.src === 'pool') levelLoad(PICK.level);
  else if(PICK.src === 'pack') packsLoad();
  renderPick();
}

// ================= 放進畫面（app.js 每次重畫後呼叫）=================
// 重畫前先把還沒加入的輸入記下來，放回去時還原
function capture(){
  if(!ED || !$('sent')) return;
  const rows = [...document.querySelectorAll('#ce-tokens .tk')].map(r => ['trad', 'simp', 'pinyin'].map(c => r.querySelector('.' + c).value));
  FORM = { name: $('name').value, sent: $('sent').value, esTop: $('esTop').value, enTop: $('enTop').value, es: $('es').value, en: $('en').value, decoy: $('decoy').value,
    bulk: $('bulk').value, rows, preview: !$('preview').hidden, filter: $('pickFilter').value, scroll: window.scrollY };
}
function mount(el, onBack){
  if(!ED) return;
  el.innerHTML = shellHtml();
  renderGroups();
  $('name').value = FORM ? FORM.name : ED.name;
  if(FORM){
    ['sent', 'esTop', 'enTop', 'es', 'en', 'bulk', 'decoy'].forEach(k => { $(k).value = FORM[k] || ''; });
    FORM.rows.forEach(r => addRow(r[0], r[1], r[2]));
    $('preview').hidden = !FORM.preview;
    $('pickFilter').value = FORM.filter || '';
  }
  renderTitle(); renderSents(); applyTabs();
  if(FORM){ const y = FORM.scroll; setTimeout(() => window.scrollTo(0, y), 0); }
  FORM = null;
  $('back').addEventListener('click', onBack);
  el.addEventListener('click', e => {
    const g = e.target.closest('[data-g]');
    if(g){
      const v = g.dataset.v, k = g.dataset.g;
      if(k === 'boss') ED.boss = v === '1'; else ED[k] = v;
      renderGroups(); markDirty();
      if(k === 'phonetic' || k === 'script') renderSents();
      return;
    }
    const p = e.target.closest('[data-pick]'); if(p){ pickSetSrc(p.dataset.pick); return; }
    if(e.target.closest('#ce-setToggle')){ ED.setOpen = !ED.setOpen; renderSummary(); return; }
    const u = e.target.closest('[data-esub]'); if(u) setSub(u.dataset.esub);
  });
  $('switch').addEventListener('change', () => { const v = $('switch').value; $('switch').value = ''; if(v !== '') location.hash = '#/bank/' + v; });
  $('name').addEventListener('input', () => { ED.name = $('name').value; renderTitle(); markDirty(); });
  $('gen').addEventListener('click', runGenerate);
  $('addTok').addEventListener('click', () => addRow('', '', ''));
  $('addSent').addEventListener('click', addSentence);
  if(!planOn()) $('decoyBox').addEventListener('click', () => { if(window.PROF) window.PROF.needSub(); });
  $('cancelEdit').addEventListener('click', resetForm);
  $('bulkCheck').addEventListener('click', bulkCheck);
  $('bulkGo').addEventListener('click', bulkGo);
  $('save').addEventListener('click', saveBank);
  $('pickFilter').addEventListener('input', () => { PICK.filter = $('pickFilter').value; setPickMsg(''); renderPick(); });
  $('packSel').addEventListener('change', () => { PICK.packId = $('packSel').value; PICK.sel.clear(); setPickMsg(''); packsLoad(); });
  $('lvlSel').addEventListener('change', () => {
    const L = $('lvlSel').value;
    if(!planOn() && !PUB.isFreeLevel(L)){ $('lvlSel').value = PICK.level; if(window.PROF) window.PROF.needSub(); return; }   // 免費版：B1 是訂閱功能
    PICK.level = L; PICK.sel.clear(); setPickMsg(''); levelLoad(L); renderPick();
  });
  $('pickAdd').addEventListener('click', () => { if(!PICK.sel.size){ setPickMsg(tr('pickNothing'), 'err'); renderPick(); return; } pickAdd(Array.from(PICK.sel.values())); });
  $('pickAll').addEventListener('click', () => pickAdd(pickItems().map(it => it.s)));
}

// ================= 句庫卡片用的小工具 =================
function summary(b, plan){
  const d = b.data || {}, n = (d.sentences || []).length, on = !!(plan && plan.active);
  const max = b.slot === 0 ? (on ? proSent() : FREE_SENT) : proSent();
  return tr('count', { n, max }) + ' · ' + tr(d.speed || 'normal') + ' · ' + tr(d.script === 'simp' ? 'simp' : 'trad') + (d.pro ? ' · ' + tr('planPro') : '');
}
const paused = (b, plan) => !!(b.data && b.data.pro) && !(plan && plan.active);
async function remove(acct, slot){
  const b = bankOf(acct, slot); if(!b) return;
  acct.bslots = await DATA.deleteCorreBank(acct.bslots || {}, slot, b.sid);
  acct.banks = acct.banks.filter(x => x.slot !== slot);
  if(ED && ED.slot === slot) close();
}
function bankName(b){ return (b && (b.name || (b.data && b.data.name))) || tr('slotN', { n: (b ? b.slot : 0) + 1 }); }

// ---- QR 圖（下面印句庫名稱）----
function qrCanvas(url, title){
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  const n = qr.getModuleCount(), quiet = 4, cell = Math.floor(560 / (n + quiet * 2)), qs = cell * (n + quiet * 2);
  const W = qs + 80, H = qs + 190;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#000';
  for(let r = 0; r < n; r++) for(let k = 0; k < n; k++) if(qr.isDark(r, k)) c.fillRect(40 + (k + quiet) * cell, 40 + (r + quiet) * cell, cell, cell);
  c.textAlign = 'center'; c.fillStyle = '#111';
  let fs = 40; c.font = '900 ' + fs + 'px "Noto Sans TC",sans-serif';
  while(c.measureText(title).width > W - 60 && fs > 18){ fs -= 2; c.font = '900 ' + fs + 'px "Noto Sans TC",sans-serif'; }
  c.fillText(title, W / 2, qs + 40 + 60);
  c.fillStyle = '#555'; c.font = '500 24px "Noto Sans TC",sans-serif';
  c.fillText('跑吧！漢字 · 每天一分鐘', W / 2, qs + 40 + 110);
  return cv;
}

// ================= 學習單 PDF（canvas 畫成 A4 圖片頁，再包成 PDF，不會缺字）=================
const PDFW = 1240, PDFH = 1754, PM = 90;
const WS_TXT = {
  es: { name: 'Nombre:', date: 'Fecha:', s1: 'Frases', s2: 'Ordena las palabras para formar la frase.', s3: 'Completa los espacios con la palabra correcta.', s4: 'Traduce al chino.', s5: 'Une cada frase con su traducción.', s6: 'Escucha y escribe la frase.', ans: 'Respuestas',
    n2: 'Ordenar', n3: 'Completar', n4: 'Traducir', n5: 'Unir', n6: 'Dictado' },
  en: { name: 'Name:', date: 'Date:', s1: 'Sentences', s2: 'Put the words in order to make a sentence.', s3: 'Fill in the blanks.', s4: 'Translate into Chinese.', s5: 'Match each sentence with its translation.', s6: 'Listen and write the sentence.', ans: 'Answer key',
    n2: 'Ordering', n3: 'Fill in the blanks', n4: 'Translation', n5: 'Matching', n6: 'Dictation' }
};
function buildPdf(jpegs, pw, ph){
  const enc = new TextEncoder(), parts = [], offs = [];
  let len = 0;
  const push = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); len += u.length; };
  const n = jpegs.length, objCount = 2 + n * 3;
  push(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10]));
  const obj = (id, dict, stream) => {
    offs[id] = len; push(id + ' 0 obj\n');
    if(stream){ push(dict.replace('LEN', stream.length) + '\nstream\n'); push(stream); push('\nendstream\nendobj\n'); }
    else push(dict + '\nendobj\n');
  };
  const kids = []; for(let i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>');
  for(let i = 0; i < n; i++){
    const pg = 3 + i * 3, ct = pg + 1, im = pg + 2;
    obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
    obj(ct, '<< /Length LEN >>', enc.encode('q 595.28 0 0 841.89 0 0 cm /Im0 Do Q'));
    obj(im, '<< /Type /XObject /Subtype /Image /Width ' + pw + ' /Height ' + ph + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length LEN >>', jpegs[i]);
  }
  const xref = len;
  let x = 'xref\n0 ' + (objCount + 1) + '\n0000000000 65535 f \n';
  for(let id = 1; id <= objCount; id++) x += String(offs[id]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + (objCount + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(parts, { type: 'application/pdf' });
}
function seededShuffle(arr, seed){
  const a = arr.map((v, i) => ({ v, i })); let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if(a.every((o, k) => o.i === k)) a.push(a.shift());
  return a.map(o => o.v);
}
async function makeWorksheet(data, opt){
  const script = data.script === 'simp' ? 'simp' : 'trad';
  const L = WS_TXT[opt.lang] || WS_TXT.es;
  const T = opt.types || { read: true, order: !!opt.order };
  // 字體大小（中文字的點數，預設 14；原本是 21）：整頁照比例縮放，內容就排得更密
  const k = Math.min(1, Math.max(0.5, (opt.size || 14) / 21)), W = PDFW / k, H = PDFH / k, M = PM / k, PY = k < 1 ? 27 : 22, sx = W / 1240;
  const sents = (data.sentences || []).filter(s => s && Array.isArray(s.trad)).map(s => ({
    words: (s[script] || s.trad || []).slice(), py: (s.pinyin || []).slice(), tr: (opt.lang === 'en' ? (s.en || s.es) : s.es) || '',
    blank: Array.isArray(s.blank) ? s.blank : null
  }));
  const FF = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Noto Sans CJK TC",sans-serif';
  const SF = '"Noto Serif TC","Noto Serif SC","Songti TC","Noto Serif CJK TC",serif';   // 大標題用明體（跟網頁的雜誌風一致）
  const all = sents.map(s => s.words.join('') + s.py.join('') + ZY.conv(s.py.join(' ')) + s.tr).join('') + (data.name || '') + Object.keys(L).map(k => L[k]).join('') + '0123456789.:_ ';
  try{ await Promise.all([document.fonts.load('900 46px "Noto Serif TC"', all), document.fonts.load('900 46px "Noto Serif SC"', all), document.fonts.load('900 44px "Noto Sans TC"', all), document.fonts.load('500 26px "Noto Sans TC"', all)]); }catch(e){}
  const pages = [];
  let cv, c, y;
  const newPage = () => { cv = document.createElement('canvas'); cv.width = PDFW; cv.height = PDFH; c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, PDFW, PDFH); c.setTransform(k, 0, 0, k, 0, 0); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; pages.push(cv); y = M; };
  const ensure = h => { if(y + h > H - M - 40) newPage(); };
  const font = (w, px) => { c.font = w + ' ' + px + 'px ' + FF; };
  const cellInfo = (word, py) => {
    font(900, 44); const wh = c.measureText(word).width;
    let pw = 0, zw = 0, pt = '', zt = '';
    if(opt.pinyin){ pt = py; font(500, PY); pw = c.measureText(pt).width; }
    if(opt.zhuyin){ zt = ZY.conv(py); font(500, PY); zw = c.measureText(zt).width; }
    return { word, pt, zt, w: Math.max(wh, pw, zw, 44) };
  };
  const lineH = (opt.pinyin ? PY + 6 : 0) + 52 + (opt.zhuyin ? PY + 8 : 0);
  // rev：答案頁。填空的空格在答案頁用紅字寫出來
  const drawCell = (ci, x, top, rev) => {
    c.textAlign = 'center'; const cx = x + ci.w / 2; let yy = top;
    if(opt.pinyin){ font(500, PY); c.fillStyle = '#555'; c.fillText(ci.pt, cx, yy + PY); yy += PY + 6; }
    font(900, 44);
    if(ci.blank && !rev){ c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, yy + 48); c.lineTo(x + ci.w, yy + 48); c.stroke(); }
    else { c.fillStyle = ci.blank ? '#c0392b' : '#111'; c.fillText(ci.word, cx, yy + 42); }
    yy += 52;
    if(opt.zhuyin){ font(500, PY); c.fillStyle = '#555'; c.fillText(ci.zt, cx, yy + PY); }
    c.textAlign = 'left';
  };
  const layout = (words, py, x0, maxW, gap, pad, blank) => {
    const lines = [[]]; let x = x0;
    words.forEach((w, i) => {
      const ci = cellInfo(w, py[i] || ''), cw = ci.w + pad * 2;
      ci.blank = !!(blank && blank.has(i));
      if(x + cw > x0 + maxW && lines[lines.length - 1].length){ lines.push([]); x = x0; }
      lines[lines.length - 1].push({ x: x + pad, ci, cw }); x += cw + gap;
    });
    return lines;
  };
  const wrapText = (text, maxW) => {
    const ws = String(text).split(/\s+/).filter(Boolean), out = []; let cur = '';
    ws.forEach(w => { const t = cur ? cur + ' ' + w : w; if(c.measureText(t).width > maxW && cur){ out.push(cur); cur = w; } else cur = t; });
    if(cur) out.push(cur); return out.length ? out : [''];
  };
  const wrapChars = (text, maxW) => {
    const out = []; let cur = '';
    for(const ch of String(text)){ if(c.measureText(cur + ch).width > maxW && cur){ out.push(cur); cur = ch; } else cur += ch; }
    if(cur) out.push(cur); return out.length ? out : [''];
  };
  const hr = (x1, x2, yy, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, yy); c.lineTo(x2, yy); c.stroke(); };
  // 句子編號＋逐詞（拼音／注音＋字）
  const sentCells = (s, idx, blank, rev, extra) => {
    const lines = layout(s.words, s.py, M + 70, W - M * 2 - 70, 26, 0, blank);
    ensure(lines.length * (lineH + 10) + (extra || 40));
    font(700, 30); c.fillStyle = '#1e4a37'; c.fillText((idx + 1) + '.', M, y + (opt.pinyin ? PY + 6 : 0) + 40);
    lines.forEach(line => { line.forEach(o => drawCell(o.ci, o.x, y, rev)); y += lineH + 10; });
  };
  const blankOf = (s, idx) => {
    const n = s.words.length;
    if(s.blank && s.blank.length){ const b = s.blank.filter(i => i >= 0 && i < n); if(b.length) return new Set(b); }
    return new Set(seededShuffle(s.words.map((w, i) => i), idx + 11).slice(0, n >= 6 ? 2 : 1));
  };
  const ans = [];
  let first = true;
  const section = title => {
    if(!first) newPage(); first = false;
    font(700, 28); c.fillStyle = '#1e4a37'; c.fillText(title, M, y + 28); y += 52;
  };
  newPage();
  c.font = '900 46px ' + SF; c.fillStyle = '#151a17'; c.fillText(data.name || '', M, y + 44); y += 70;
  font(500, 26); c.fillStyle = '#333';
  c.fillText(L.name + ' ____________________', M, y + 26);
  c.fillText(L.date + ' ______________', W / 2 + 40, y + 26); y += 58;
  hr(M, W - M, y, '#151a17', 6); y += 30;
  // 1. 句子總表（讀一讀）
  if(T.read){
    section(L.s1);
    sents.forEach((s, idx) => {
      sentCells(s, idx, null, false, 44 + 24);
      font(500, 26); c.fillStyle = '#333'; c.fillText(s.tr, M + 70, y + 26); y += 44;
      hr(M, W - M, y, '#ddd', 1.5); y += 24;
    });
  }
  // 2. 排列句子
  const ex = sents.filter(s => s.words.length >= 2);
  if(T.order && ex.length){
    section(L.s2);
    ex.forEach((s, idx) => {
      const sh = seededShuffle(s.words.map((w, i) => i), idx + 1);
      const lines = layout(sh.map(i => s.words[i]), sh.map(i => s.py[i] || ''), M + 70, W - M * 2 - 70, 18, 14);
      ensure(44 + lines.length * (lineH + 34) + 80);
      font(700, 30); c.fillStyle = '#1e4a37'; c.fillText((idx + 1) + '.', M, y + 40);
      font(500, 24); c.fillStyle = '#666'; c.fillText(s.tr, M + 70, y + 26); y += 44;
      lines.forEach(line => {
        line.forEach(o => {
          c.strokeStyle = '#1e4a37'; c.lineWidth = 2.5;
          const bx = o.x - 14, bw = o.ci.w + 28, bh = lineH + 20;
          c.beginPath(); if(c.roundRect) c.roundRect(bx, y - 4, bw, bh, 12); else c.rect(bx, y - 4, bw, bh); c.stroke();
          drawCell(o.ci, o.x, y + 6);
        });
        y += lineH + 34;
      });
      hr(M + 70, W - M, y + 40, '#999', 1.5);
      y += 80;
    });
    ans.push({ t: L.n2, fn: () => ex.forEach((s, idx) => { sentCells(s, idx, null, true); y += 20; }) });
  }
  // 3. 填空
  if(T.fill && sents.length){
    section(L.s3);
    const bl = sents.map((s, i) => blankOf(s, i));
    sents.forEach((s, idx) => {
      sentCells(s, idx, bl[idx], false, 44 + 24);
      font(500, 26); c.fillStyle = '#333'; c.fillText(s.tr, M + 70, y + 26); y += 44;
      hr(M, W - M, y, '#ddd', 1.5); y += 24;
    });
    ans.push({ t: L.n3, fn: () => sents.forEach((s, idx) => { sentCells(s, idx, bl[idx], true); y += 20; }) });
  }
  // 4. 翻譯（看西／英文，寫中文）
  if(T.trans && sents.length){
    section(L.s4);
    sents.forEach((s, idx) => {
      font(500, 30);
      const tl = wrapText(s.tr || '', W - M * 2 - 70);
      ensure(tl.length * 40 + 2 * 78 + 40);
      font(700, 30); c.fillStyle = '#1e4a37'; c.fillText((idx + 1) + '.', M, y + 30);
      font(500, 30); c.fillStyle = '#222'; tl.forEach(t => { c.fillText(t, M + 70, y + 30); y += 40; });
      y += 20;
      for(let k = 0; k < 2; k++){ hr(M + 70, W - M, y + 56, '#999', 1.5); y += 78; }
      y += 12;
    });
    ans.push({ t: L.n4, fn: () => sents.forEach((s, idx) => { sentCells(s, idx, null, true); y += 20; }) });
  }
  // 5. 連連看（每 6 句左右一組，右邊的翻譯打亂）
  if(T.match && sents.length >= 2){
    section(L.s5);
    const nch = Math.ceil(sents.length / 6), per = Math.ceil(sents.length / nch), matchAns = [];
    for(let st = 0; st < sents.length; st += per){
      const ch = sents.slice(st, st + per).map((s, k) => ({ s, no: st + k + 1 }));
      const order = seededShuffle(ch.map((o, i) => i), st + 5);
      const rows = ch.map((o, i) => {
        font(700, 32); const lw = wrapChars(o.s.words.join(''), 480 * sx);
        font(500, 24); const rw = wrapText(ch[order[i]].s.tr || '', 405 * sx);
        return { lw, rw, h: Math.max(lw.length * 42, rw.length * 32) + 36 };
      });
      ensure(rows.reduce((a, r) => a + r.h, 0) + 20);
      rows.forEach((r, i) => {
        const y0 = y;
        font(700, 28); c.fillStyle = '#1e4a37'; c.fillText(ch[i].no + '.', M, y0 + 34);
        font(700, 32); c.fillStyle = '#111'; r.lw.forEach((t, k) => c.fillText(t, M + 56, y0 + 34 + k * 42));
        c.strokeStyle = '#1e4a37'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(650 * sx, y0 + 22, 8, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.arc(680 * sx, y0 + 22, 8, 0, Math.PI * 2); c.stroke();
        font(700, 26); c.fillStyle = '#1e4a37'; c.fillText(String.fromCharCode(65 + i), 705 * sx, y0 + 32);
        font(500, 24); c.fillStyle = '#333'; r.rw.forEach((t, k) => c.fillText(t, 745 * sx, y0 + 32 + k * 32));
        y += r.h;
      });
      y += 20;
      const pos = []; order.forEach((li, j) => { pos[li] = j; });
      matchAns.push(ch.map((o, i) => o.no + ' – ' + String.fromCharCode(65 + pos[i])).join('     '));
    }
    ans.push({ t: L.n5, fn: () => matchAns.forEach(t => { ensure(50); font(700, 28); c.fillStyle = '#333'; c.fillText(t, M + 70, y + 30); y += 50; }) });
  }
  // 6. 聽寫
  if(T.dict && sents.length){
    section(L.s6);
    sents.forEach((s, idx) => {
      ensure(110);
      font(700, 30); c.fillStyle = '#1e4a37'; c.fillText((idx + 1) + '.', M, y + 60);
      hr(M + 70, W - M, y + 70, '#999', 1.5); y += 110;
    });
    ans.push({ t: L.n6, fn: () => sents.forEach((s, idx) => { sentCells(s, idx, null, true); y += 20; }) });
  }
  if(ans.length){
    newPage();
    c.font = '900 40px ' + SF; c.fillStyle = '#151a17'; c.fillText(L.ans, M, y + 38); y += 70;
    ans.forEach(a => { ensure(140); font(700, 28); c.fillStyle = '#1e4a37'; c.fillText(a.t, M, y + 28); y += 50; a.fn(); y += 20; });
  }
  pages.forEach((p, i) => {
    const g = p.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#999'; g.font = '500 22px ' + FF; g.textAlign = 'center';
    g.fillText('每天一分鐘 · ' + (opt.footer || '跑吧！漢字') + ' · ' + (i + 1) + ' / ' + pages.length, PDFW / 2, PDFH - 50);
  });
  if(opt.preview){
    const previews = pages.map(p => { const t = document.createElement('canvas'); t.width = PDFW / 2; t.height = PDFH / 2; t.getContext('2d').drawImage(p, 0, 0, t.width, t.height); return t.toDataURL('image/jpeg', 0.7); });
    return { previews, pages: pages.length };
  }
  const jpegs = pages.map(p => { const bin = atob(p.toDataURL('image/jpeg', 0.85).split(',')[1]), u = new Uint8Array(bin.length); for(let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return u; });
  return { blob: buildPdf(jpegs, PDFW, PDFH), pages: pages.length };
}

// 色數自訂顏色用：一段中文 → 台灣讀音拼音（例：米白 → mǐ bái）
async function simpOf(text){ await loadLibs(); return toSimplified(String(text || '')); }
async function pinyinOf(text){ await loadLibs(); const t = String(text || '').trim(); return t ? GTR.apply([t], [toPinyinTW(t, toSimplified(t)).trim()])[0] : ''; }
window.CORRE = { translateZh, simpOf, buildPdf, pinyinOf, tr, open, close, mount, capture, isDirty, summary, paused, remove, bankName, bankOf, qrCanvas, makeWorksheet,
  FREE_SLOTS, get PRO_SLOTS(){ return adm() ? window.DATA.ADM.bank : PRO_SLOTS; }, MAX_CHARS, ZY, _toneFix: fixYiBu, ready: loadLibs, makeTokens };
})();
