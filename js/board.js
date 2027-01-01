/* 留言板：登入的人都看得到的公開留言（只顯示暱稱）。私下給 Ben 的話仍走右上角「意見回饋」。
   資料 board_posts/{id}＝{uid,name,message,createdAt}；管理員另可寫 admin、pinned（公告）、reply、replyAt。
   管理員「隱藏」＝搬到 board_hidden（只有管理員讀得到），取消隱藏再搬回來。 */
(function(){
'use strict';
const T = (k, p) => I18N.t(k, p);
const NAME_KEY = 'profesorBoardName';
const blank = () => ({ list: [], hidden: [], state: '', err: '', showHidden: false });
let B = blank(), ctx;
const esc = s => ctx.esc(s);
const isAdmin = () => !!(ctx.S.a && ctx.S.a.admin);
const when = ms => { if(!ms) return ''; const d = new Date(ms), p = n => String(n).padStart(2, '0'); return (d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '/' : '') + p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
const find = id => B.list.concat(B.hidden).find(x => x.id === id);

async function load(){
  const mine = B;
  if(B.state !== 'ok'){ B.state = 'loading'; ctx.render(); }
  try{
    const r = await DATA.loadBoard(isAdmin());
    if(mine !== B) return;
    B.list = r.list; B.hidden = r.hidden; B.state = 'ok';
  }catch(e){ console.error(e); if(mine !== B) return; B.state = 'error'; B.err = DATA.explain(e); }
  ctx.render();
}

function postHtml(p, hidden){
  const id = esc(p.id), mine = ctx.S.user && p.uid === ctx.S.user.uid;
  const btn = (act, label) => '<button class="pill xs" data-act="' + act + '" data-id="' + id + '">' + esc(label) + '</button>';
  const btns = (isAdmin() ? (hidden ? btn('bdshow', '取消隱藏') : btn('bdreply', p.reply ? '改回覆' : '回覆') + btn('bdpin', p.pinned ? '取消置頂' : '置頂') + btn('bdhide', '隱藏')) : '') +
    (isAdmin() || mine ? btn('bddel', T('bdDelete')) : '');
  return '<div class="adm-item bd-post' + (hidden ? ' done' : '') + '" data-id="' + id + '"><small><b>' + esc(p.name) + '</b>' + (p.admin ? ' <span class="badge pro">' + esc(T('bdOwner')) + '</span>' : '') + ' <span class="mut">' + esc(when(p.at)) + '</span></small>' +
    '<p>' + esc(p.message) + '</p>' +
    (p.reply ? '<div class="bd-reply"><small><b>' + esc(T('bdReplyFrom')) + '</b></small><p>' + esc(p.reply) + '</p></div>' : '') +
    (btns ? '<div class="row">' + btns + '</div>' : '') + '</div>';
}
function html(){
  let h = '<div class="card" id="boardCard"><h3>' + esc(T('bdTitle')) + '</h3><p class="hint">' + esc(T('bdHint')) + '</p>' +
    '<div class="row"><button class="pill fill" data-act="bdwrite">✏️ ' + esc(T('bdWrite')) + '</button><button class="pill sm" data-act="bdreload">' + esc(T('bdReload')) + '</button></div>';
  if(B.state === 'error') return h + '<div class="err">' + esc(B.err) + '</div></div>';
  if(B.state !== 'ok') return h + '<p class="hint">' + esc(T('loading')) + '</p></div>';
  const pin = B.list.filter(p => p.pinned), rest = B.list.filter(p => !p.pinned);
  if(pin.length) h += '<p class="sec">📌 ' + esc(T('bdPinned')) + '</p>' + pin.map(p => postHtml(p)).join('');
  h += '<p class="sec">' + esc(T('bdAll')) + '</p>' + (rest.length ? rest.map(p => postHtml(p)).join('') : '<p class="hint">' + esc(T('bdEmpty')) + '</p>');
  if(isAdmin() && B.hidden.length) h += '<div class="row" style="margin-top:14px"><button class="pill sm" data-act="bdhidden">已隱藏 ' + B.hidden.length + ' 則' + (B.showHidden ? '（收起）' : '') + '</button></div>' + (B.showHidden ? B.hidden.map(p => postHtml(p, true)).join('') : '');
  return h + '</div>';
}

// 寫留言／回覆共用的小視窗
function modal(title, body, onSend){
  if(document.querySelector('.modal.bd')) return;
  let busy = false;
  const m = document.createElement('div'); m.className = 'modal bd';
  m.innerHTML = '<div class="box left"><h3>' + esc(title) + '</h3>' + body + '<div class="st" id="bdSt"></div><div class="row" style="justify-content:center"><button class="pill fill" data-m="send">' + esc(T('fbSend')) + '</button><button class="pill" data-m="close">' + esc(T('close')) + '</button></div></div>';
  m.addEventListener('click', async e => {
    const k = e.target.dataset && e.target.dataset.m;
    if(e.target === m || k === 'close'){ if(!busy) m.remove(); return; }
    if(k !== 'send' || busy) return;
    const st = m.querySelector('#bdSt');
    busy = true; e.target.disabled = true; st.className = 'st'; st.textContent = T('fbSending');
    try{
      const bad = await onSend(m);
      if(bad){ st.className = 'st err'; st.textContent = bad; busy = false; e.target.disabled = false; return; }
      m.remove(); await load();
    }catch(x){ console.error(x); busy = false; e.target.disabled = false; st.className = 'st err'; st.textContent = DATA.explain(x); }
  });
  document.body.appendChild(m);
}
function write(){
  let name = '';
  try{ name = localStorage.getItem(NAME_KEY) || ''; }catch(e){}
  if(!name) name = isAdmin() ? 'Ben' : String(ctx.S.user.displayName || '');
  if(name.indexOf('@') >= 0) name = '';
  modal(T('bdWrite'), '<p class="hint">' + esc(T('bdPublicNote')) + '</p><div class="field"><label for="bdName">' + esc(T('bdName')) + '</label><input class="adm-q" id="bdName" maxlength="20" value="' + esc(name.slice(0, 20)) + '"></div>' +
    '<div class="field"><label for="bdText">' + esc(T('fbMsg')) + '</label><textarea id="bdText" rows="5" maxlength="500"></textarea></div>' +
    (isAdmin() ? '<label class="adm-check"><input type="checkbox" id="bdPin"> 設為公告（置頂）</label>' : ''), async m => {
    const n = m.querySelector('#bdName').value.trim(), msg = m.querySelector('#bdText').value.trim();
    if(!n) return T('bdNeedName');
    if(!msg) return T('fbNeed');
    const o = { name: n.slice(0, 20), message: msg.slice(0, 500) };
    if(isAdmin()){ o.admin = true; o.pinned = m.querySelector('#bdPin').checked; }
    await DATA.addPost(o);
    try{ localStorage.setItem(NAME_KEY, o.name); }catch(e){}
  });
}
function reply(id){
  const p = find(id); if(!p) return;
  modal('回覆 ' + p.name, '<p class="hint">清空內容再送出＝拿掉回覆。</p><div class="field"><textarea id="bdText" rows="5" maxlength="500">' + esc(p.reply || '') + '</textarea></div>', async m => { await DATA.replyPost(id, m.querySelector('#bdText').value.trim().slice(0, 500)); });
}
async function change(fn){
  try{ await fn(); await load(); }
  catch(e){ console.error(e); ctx.toast(DATA.explain(e)); }
}
const pin = id => change(() => DATA.pinPost(id, !find(id).pinned));
const hide = id => change(() => DATA.moveRow(id, 'board_posts', 'board_hidden'));
const show = id => change(() => DATA.moveRow(id, 'board_hidden', 'board_posts'));
function remove(id){
  if(!confirm(T('bdConfirmDel'))) return;
  const hidden = B.hidden.some(x => x.id === id);
  return change(() => DATA.deletePost(id, hidden ? 'board_hidden' : 'board_posts'));
}
window.BOARD = { setup(c){ ctx = c; }, reset(){ B = blank(); }, load, html, write, reply, pin, hide, show, remove, toggleHidden(){ B.showHidden = !B.showHidden; ctx.render(); } };
})();
