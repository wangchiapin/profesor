// 比比看的出題範圍資料（跟遊戲 compara-y-adivina 一致；遊戲改了特徵或題型，這裡也要改）。
// 特徵：themes/<主題>.js 的 dims（key 與第幾關開始出現；順序也一樣）；題型：index.html 的 POOL；題數：teacher.js 的 NS。
// 名稱用 i18n 的 d_<特徵>、t_<題型>。
(function(){
'use strict';
const TH_DIMS = {
  people: { height: 1, age: 1, build: 1, hair: 1, eyes: 1, nose: 1, muscle: 2, tex: 2, skin: 2 },
  fruit: { size: 1, weight: 1, sweet: 1, long: 2, sour: 2, iw: 1, ip: 2, isw: 2 },
  animal: { size: 1, weight: 1, speed: 2 }
};
const TH_NOTYPES = { fruit: ['decode', 'chain'], animal: ['decode', 'chain'] };   // 主題包的 noTypes
const POOL = { 1: ['decode', 'tf', 'pick', 'more', 'fill', 'adj'], 2: ['decode', 'pick', 'whobi', 'biwho', 'fill', 'adj'], 3: ['chain', 'most', 'whobi', 'biwho', 'pick', 'fill'] };
const NS = [5, 10, 15, 20];
// 主題：'free' 所有老師可選；'sub' 只有訂閱老師可選（7-97）；'soon' 還沒做好「🔒 陸續開放」。一組設定只有一個主題。
const THEMES = [['people', 'free'], ['fruit', 'sub'], ['animal', 'sub'], ['action', 'soon']];
const thOf = th => TH_DIMS[th] ? th : 'people';
const dimsOf = (lv, th) => { const D = TH_DIMS[thOf(th)]; return Object.keys(D).filter(k => D[k] <= lv); };
const typesOf = (lv, th) => POOL[lv].filter(t => (TH_NOTYPES[thOf(th)] || []).indexOf(t) < 0);

// 草稿：d／t 是「勾起來的」清單（明確列出）；存檔時全勾 = 空陣列（代表全部，與遊戲相同）
function draftFrom(set){
  const lv = set ? set.lv : 1, th = thOf(set && set.th);
  const d = set && set.d.length ? set.d.filter(k => dimsOf(lv, th).indexOf(k) >= 0) : dimsOf(lv, th);
  const t = set && set.t.length ? set.t.filter(k => typesOf(lv, th).indexOf(k) >= 0) : typesOf(lv, th);
  return { name: set ? set.name : '', th, lv, d, t, n: set && NS.indexOf(set.n) >= 0 ? set.n : 10 };
}
function changeLevel(dr, lv){
  const th = dr.th, wasAllD = dimsOf(dr.lv, th).every(k => dr.d.indexOf(k) >= 0), wasAllT = typesOf(dr.lv, th).every(k => dr.t.indexOf(k) >= 0);
  let d = wasAllD ? dimsOf(lv, th) : dr.d.filter(k => dimsOf(lv, th).indexOf(k) >= 0);
  let t = wasAllT ? typesOf(lv, th) : dr.t.filter(k => typesOf(lv, th).indexOf(k) >= 0);
  if(!d.length) d = dimsOf(lv, th);
  if(!t.length) t = typesOf(lv, th);
  return Object.assign({}, dr, { lv, d, t });
}
// 換主題：特徵每個主題都不同，重新全選；題型盡量保留原本勾的
function changeTheme(dr, th){
  if(th === dr.th) return dr;
  const wasAllT = typesOf(dr.lv, dr.th).every(k => dr.t.indexOf(k) >= 0), all = typesOf(dr.lv, th);
  const t = wasAllT ? all : all.filter(k => dr.t.indexOf(k) >= 0);
  return Object.assign({}, dr, { th, d: dimsOf(dr.lv, th), t: t.length ? t : all });
}
function toSet(dr){
  const D = dimsOf(dr.lv, dr.th), Y = typesOf(dr.lv, dr.th), d = D.filter(k => dr.d.indexOf(k) >= 0), t = Y.filter(k => dr.t.indexOf(k) >= 0);
  return { name: dr.name, th: dr.th || 'people', lv: dr.lv, d: d.length === D.length ? [] : d, t: t.length === Y.length ? [] : t, n: dr.n };
}
const valid = dr => dr.d.length > 0 && dr.t.length > 0;

window.BBK = { TH_DIMS, TH_NOTYPES, POOL, NS, THEMES, dimsOf, typesOf, draftFrom, changeLevel, changeTheme, toSet, valid };
})();
