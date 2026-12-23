/* What changed, watchlist and compare. Loaded before the main script; everything here runs only when called. */

const coLink = c => `<button class="lk" data-open="${esc(c.s)}"><b class="num">${esc(c.s)}</b> ${esc(c.n)}</button>`;
const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };   // the viewer's own date, not UTC

/* ---------- rank movement since the previous snapshot ---------- */
function moved(c, i, now) {
  if (!c.pv || !c.pv[i]) return '';
  const d = c.pv[i] - now;
  if (!d) return '';
  return ` <span class="mv ${d > 0 ? 'good' : 'bad'}" title="Was ${c.pv[i]} on ${dlong(META.prev.date)}">${d > 0 ? '\u25b2' : '\u25bc'}${Math.abs(d)}</span>`;
}
function changesHTML() {
  const P = META.prev;
  if (!P) return `<div class="prose"><h2>What changed since the last snapshot</h2>
    <p class="lede">Nothing to compare yet. This is the first snapshot, with prices to ${dlong(META.px_date)}.</p>
    <p>The page refreshes every Saturday morning. After the next refresh this view will list the companies that moved most in each ranking, the ones that entered or left the top 25, the biggest price moves, and any companies added to or dropped from the S&amp;P 500.</p></div>`;
  const W = CO.filter(c => c.pv);
  const moveTable = (title, i, key, rk, scoreKey) => {
    const m = W.map(c => ({c, d: c.pv[i] - c[key]})).filter(x => x.d);
    const up = [...m].sort((x, y) => y.d - x.d).slice(0, 8).filter(x => x.d > 0), dn = [...m].sort((x, y) => x.d - y.d).slice(0, 8).filter(x => x.d < 0);
    const tb = rows => rows.length ? `<div class="scroll"><table><thead><tr><th class="l">Company</th><th>Rank now</th><th>Was</th><th>Move</th><th>Score now</th><th>Price since</th></tr></thead><tbody>${rows.map(({c, d}) => `<tr data-open="${esc(c.s)}"><td class="l co"><b>${esc(c.s)}</b> ${esc(c.n)}</td><td class="num">${c[key]}</td><td class="num">${c.pv[i]}</td><td class="num ${d > 0 ? 'good' : 'bad'}">${d > 0 ? '\u25b2' : '\u25bc'}${Math.abs(d)}</td><td class="num">${nf(c[scoreKey])}</td><td class="num">${sg((c.price / c.pv[2] - 1) * 100)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No movement.</p>';
    const inn = W.filter(c => c[key] <= 25 && c.pv[i] > 25), outt = W.filter(c => c.pv[i] <= 25 && c[key] > 25);
    return `<h3>${title}</h3><div class="cols"><div><span class="label">Biggest climbers</span>${tb(up)}</div><div><span class="label">Biggest fallers</span>${tb(dn)}</div></div>
      <p><b>Entered the top 25:</b> ${inn.length ? inn.map(coLink).join(', ') : 'none'}. <b>Left the top 25:</b> ${outt.length ? outt.map(coLink).join(', ') : 'none'}.</p>`;
  };
  const px = W.map(c => ({c, d: (c.price / c.pv[2] - 1) * 100})).filter(x => isFinite(x.d));
  const pxl = rows => rows.map(({c, d}) => `${coLink(c)} <span class="num ${d >= 0 ? 'good' : 'bad'}">${sg(d)}</span>`).join(', ');
  return `<div class="prose"><h2>What changed since the last snapshot</h2>
    <p class="lede">Comparing prices to ${dlong(META.px_date)} with the snapshot before it, ${dlong(P.date)}. A rank can move because the share price changed, because a new set of accounts came out, or both.</p></div>
    ${moveTable('Long-term ranking', 0, 'rLT', 'kLT', 'lt')}
    ${moveTable('Speculating ranking (blend)', 1, 'rSpec', 'kSP', 'spec')}
    <h3>Biggest share price moves</h3>
    <p><b>Up:</b> ${pxl([...px].sort((x, y) => y.d - x.d).slice(0, 6))}.</p><p><b>Down:</b> ${pxl([...px].sort((x, y) => x.d - y.d).slice(0, 6))}.</p>
    <h3>Changes to the index</h3>
    <p><b>Added:</b> ${P.added && P.added.length ? P.added.map(s => BY[s] ? coLink(BY[s]) : esc(s)).join(', ') : 'none'}. <b>Removed:</b> ${P.removed && P.removed.length ? P.removed.map(x => esc(x[0]) + ' ' + esc(x[1] || '')).join(', ') : 'none'}.</p>`;
}

/* ---------- watchlist ---------- */
let WATCH = {}, WDB = null, WSTATE = 'loading', WDIRTY = false, WMSG = '';
const DRAFT = {}, WBUSY = {}, NST = {};
const wid = s => s.replace('.', '-');
function saveLocal() { try { localStorage.setItem('watch', JSON.stringify(WATCH)); } catch (e) {} }
function goLocal() {
  // a private list kept in this browser: for visitors without a Claude sign-in, and for anyone who may not change the owner's saved list
  WDB = null; WSTATE = 'local';
  try { WATCH = JSON.parse(localStorage.getItem('watch') || '{}') || {}; } catch (e) { WATCH = {}; }
}
async function initWatch() {
  let db = null, canEdit = null;
  const CL = window.claude && window.claude.use ? window.claude : null;
  try { db = CL ? await CL.use('db') : null; } catch (e) { db = null; }
  if (db) { try { const user = await CL.use('user'); if (user && user.canEdit) canEdit = await user.canEdit(); } catch (e) { canEdit = null; } }
  if (!db || canEdit === false) { goLocal(); drawWatchAll(); return; }
  WDB = db;
  const timer = setTimeout(() => { if (WSTATE === 'loading') { WSTATE = 'slow'; drawWatchAll(); } }, 10000);
  db.collection('watch').onSnapshot(snap => {
    const m = {};
    for (const d of snap.docs) { const v = d.data(); if (v && typeof v.sym === 'string') m[v.sym] = Object.assign({}, v); }
    WATCH = m;
    if (!snap.metadata.fromCache) clearTimeout(timer);
    WSTATE = 'db'; drawWatchAll();
  }, () => { clearTimeout(timer); goLocal(); drawWatchAll(); });
}
async function toggleWatch(sym, btn) {
  const c = BY[sym]; if (!c || WBUSY[sym]) return;
  const w = WATCH[sym];
  if (w) {
    if (w.note && btn && !btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = 'Remove and delete its note?'; return; }
    WBUSY[sym] = 1; delete WATCH[sym]; delete DRAFT[sym]; drawWatchAll();
    try { if (WDB) await WDB.collection('watch').doc(wid(sym)).delete(); else saveLocal(); WMSG = ''; }
    catch (e) { WATCH[sym] = w; WMSG = 'That change could not be saved. Try again.'; }
  } else {
    const doc = {sym, added: today(), px: c.price, pxd: META.px_date, klt: c.rLT, ksp: c.rSpec, note: ''};
    WBUSY[sym] = 1; WATCH[sym] = doc; drawWatchAll();
    try { if (WDB) await WDB.collection('watch').doc(wid(sym)).set(doc); else saveLocal(); WMSG = ''; }
    catch (e) {
      if (e && e.code === 'invalid_argument') { goLocal(); WATCH[sym] = doc; saveLocal(); WMSG = ''; }   // not allowed to write the owner's list: keep it here instead
      else { delete WATCH[sym]; WMSG = 'That change could not be saved. Try again.'; }
    }
  }
  delete WBUSY[sym]; drawWatchAll();
}
async function saveNote(sym) {
  const w = WATCH[sym]; if (!w || WBUSY[sym]) return;
  const ta = document.getElementById('note-' + wid(sym)), note = (ta ? ta.value : DRAFT[sym] || '').slice(0, 4000), old = w.note;
  WBUSY[sym] = 1; w.note = note; delete DRAFT[sym]; WDIRTY = true;
  const say = t => { NST[sym] = t; const st = document.getElementById('nst-' + wid(sym)); if (st) st.textContent = t; };
  say('Saving\u2026');
  try { if (WDB) await WDB.collection('watch').doc(wid(sym)).update({note}); else saveLocal(); say('Saved'); }
  catch (e) { w.note = old; DRAFT[sym] = note; say('Not saved. Try again.'); }
  delete WBUSY[sym];
}
function watchLabel(sym) { return WATCH[sym] ? '\u2605 On your watchlist' : '\u2606 Add to watchlist'; }
function drawWatchAll() {
  for (const b of document.querySelectorAll('[data-watch]')) { delete b.dataset.sure; b.textContent = watchLabel(b.dataset.watch); b.setAttribute('aria-pressed', !!WATCH[b.dataset.watch]); }
  const n = Object.keys(WATCH).length, wc = document.getElementById('wcount'); if (wc) wc.textContent = n ? ` (${n})` : '';
  drawWatch();
}
function drawWatch() {
  const box = document.getElementById('watch'); if (!box || document.getElementById('v-watchlist').hidden) return;
  if (document.activeElement && document.activeElement.matches && document.activeElement.matches('#watch textarea')) { WDIRTY = true; return; }
  WDIRTY = false;
  const list = Object.values(WATCH).filter(w => BY[w.sym]).sort((x, y) => String(y.added).localeCompare(String(x.added)) || x.sym.localeCompare(y.sym));
  const gone = Object.values(WATCH).filter(w => !BY[w.sym]);
  const status = WSTATE === 'loading' ? 'Loading your watchlist\u2026' : WSTATE === 'slow' ? 'The saved list cannot be reached yet. It will appear when the connection returns.' : WSTATE === 'error' ? 'The saved list could not be loaded in this view.' : WSTATE === 'local' ? 'Your watchlist is private to you and kept in this browser on this device.' : 'Saved with the page, so it is the same on every device you sign in on.';
  let h = `<div class="prose"><h2>Watchlist</h2><p class="lede">Companies you are keeping an eye on, with your own notes. Each one remembers its price and ranks on the day you added it.</p><p class="small muted">${status}${WMSG ? ' <span class="bad">' + esc(WMSG) + '</span>' : ''}</p></div>`;
  if (!list.length && WSTATE !== 'loading') h += '<p>Nothing here yet. Open any company in the Long-term or Speculating list and press <b>Add to watchlist</b>.</p>';
  h += list.map(w => {
    const c = BY[w.sym], id = wid(w.sym), chg = w.px ? (c.price / w.px - 1) * 100 : null;
    const was = (now, then) => then ? `<span class="small muted">was ${then}</span>` : '';
    return `<div class="witem">
      <div class="whead"><button class="lk" data-open="${esc(c.s)}"><b class="num">${esc(c.s)}</b> ${esc(c.n)}</button><span class="small muted">${esc(c.sec)} \u00b7 added ${dlong(w.added)}</span></div>
      <p class="small">${esc(c.d || '')}</p>
      <div class="kv">
        <div><span class="label">Price</span><b>${usd(c.price)}</b><span class="small ${nn(chg) ? (chg >= 0 ? 'good' : 'bad') : 'muted'}">${nn(chg) && w.pxd !== META.px_date ? sg(chg) + ' since added at ' + usd(w.px) : 'added at this price'}</span></div>
        <div><span class="label">Long-term rank</span><b>${c.rLT}</b>${w.klt && w.klt !== c.rLT ? was(c.rLT, w.klt) : ''}</div>
        <div><span class="label">Speculating rank</span><b>${c.rSpec}</b>${w.ksp && w.ksp !== c.rSpec ? was(c.rSpec, w.ksp) : ''}</div>
        <div><span class="label">Pre-tax return</span><b class="${nn(c.ptr) && c.ptr >= META.hurdle ? 'good' : ''}">${pc(c.ptr)}</b><span class="small muted">hurdle ${pc(META.hurdle, 0)}</span></div>
      </div>
      <label class="label" for="note-${id}">Your note</label>
      <textarea id="note-${id}" data-note="${esc(c.s)}" rows="3" maxlength="4000" placeholder="Why you are watching it, the price you would want, what to check next\u2026">${esc(DRAFT[w.sym] !== undefined ? DRAFT[w.sym] : w.note || '')}</textarea>
      <div class="links"><button class="btn" data-save="${esc(c.s)}">Save note</button><span class="small muted" id="nst-${id}" role="status">${esc(NST[w.sym] || '')}</span>
        <a href="#co-lt-${hs(c)}">Long-term report</a><a href="#co-sp-${hs(c)}">Speculating report</a><button class="lk" data-cmp="${esc(c.s)}">Compare</button><button class="lk bad" data-watch-x="${esc(c.s)}">Remove</button></div>
    </div>`;
  }).join('');
  if (gone.length) h += `<p class="small muted">No longer in the S&amp;P 500 screen: ${gone.map(w => esc(w.sym) + ' <button class="lk" data-watch-gone="' + esc(w.sym) + '">remove</button>').join(', ')}.</p>`;
  box.innerHTML = h;
}

/* ---------- compare ---------- */
let CMP = null, CMPDEMO = false, CMPMSG = '';
function loadCmp() {
  if (CMP) return;
  try { const v = JSON.parse(localStorage.getItem('cmp') || 'null'); if (Array.isArray(v)) CMP = v.filter(s => BY[s]).slice(0, 3); } catch (e) {}
  if (!CMP || !CMP.length) { CMP = [...CO].sort((x, y) => y.lt - x.lt).slice(0, 3).map(c => c.s); CMPDEMO = true; }
}
function saveCmp() { try { localStorage.setItem('cmp', JSON.stringify(CMP)); } catch (e) {} }
function addCompare(sym) {
  loadCmp();
  if (!BY[sym]) return false;
  if (CMPDEMO) { CMP = []; CMPDEMO = false; }
  if (CMP.includes(sym)) { CMPMSG = `${sym} is already in the comparison.`; return true; }
  if (CMP.length >= 3) { CMPMSG = `The comparison holds three companies. Remove one to add ${sym}.`; return false; }
  CMP.push(sym); CMPMSG = ''; saveCmp(); return true;
}
function findCompany(q) {
  q = q.trim(); if (!q) return null;
  const tk = q.split(/\s[\u2014-]\s/)[0].trim().toUpperCase();
  if (BY[tk]) return BY[tk];
  const l = q.toLowerCase();
  return CO.find(c => c.n.toLowerCase() === l) || CO.find(c => c.n.toLowerCase().startsWith(l)) || CO.find(c => c.n.toLowerCase().includes(l)) || null;
}
const CROWS = () => [
  {sec: 'Overview'},
  {l: 'What it does', f: c => esc(c.d || '\u2013'), wrap: 1},
  {l: 'Sector', f: c => esc(c.sec)},
  {l: 'Share price', f: c => usd(c.price)},
  {l: 'Market value', f: c => cap(c.mcap)},
  {l: '1-year price move', f: c => sg(c.r12, 0), v: c => c.r12, dir: 0},
  {l: 'Below 52-week high', f: c => pc(c.dd, 0)},
  {sec: 'Long-term'},
  {l: 'Long-term score', f: c => `${nf(c.lt)} <span class="small muted">rank ${c.rLT}</span>`, v: c => c.lt, dir: 1},
  {l: 'Durability', f: c => { const t = tally(c); return `${nf(c.dur, 0)} <span class="small muted">${t.p}/${t.n} pass</span>`; }, v: c => c.dur, dir: 1},
  {l: 'Earnings record', f: c => `${c.hy} years <span class="small muted">${c.hb === 'eps4' ? 'Yahoo Finance' : 'SEC filings'}</span>`, v: c => c.hy, dir: 1},
  {l: 'Earnings yield', f: c => pc(c.ey), v: c => c.ey, dir: 1},
  {l: `Pre-tax return (hurdle ${pc(META.hurdle, 0)})`, f: c => `${pc(c.ptr)} <span class="small ${nn(c.ptr) && c.ptr >= META.hurdle ? 'good' : 'bad'}">${nn(c.ptr) && c.ptr >= META.hurdle ? 'clears' : 'short'}</span>`, v: c => c.ptr, dir: 1},
  {l: 'P/E', f: c => nn(c.pe) ? nf(c.pe) : 'loss', v: c => c.pe, dir: -1},
  {l: 'Return on capital', f: c => pc(c.roc, 0), v: c => c.roc, dir: 1},
  {l: 'Greenblatt rank', f: c => nn(c.gbr) ? String(c.gbr) : '\u2013', v: c => c.gbr, dir: -1},
  {l: 'Equity-bond value', f: c => nn(c.eqbond) ? `${usd(c.eqbond)} <span class="small muted">price is ${nf(c.price / c.eqbond * 100, 0)}%</span>` : '\u2013'},
  {sec: 'Statement tests (Buffett book)'},
  ...TESTS.map(t => ({l: t.name, f: c => { const [v, g] = c.t[t.id]; return g === null ? '<span class="pill gn">Not applicable</span>' : `${esc(t.val(v, g, c))} <span class="pill ${g === 1 ? 'g1' : g === 0 ? 'g0' : 'g5'}">${g === 1 ? 'Pass' : g === 0 ? 'Fail' : 'Partial'}</span>`; }, wrap: 1})),
  {sec: 'Speculating'},
  {l: 'Strongest as', f: c => `<span class="tag ${c.type}">${TYPE[c.type]}</span>`},
  {l: 'Turnaround score', f: c => `${nf(c.T)} <span class="small muted">rank ${c.rT}</span>`, v: c => c.T, dir: 1},
  {l: 'Bargain score', f: c => `${nf(c.B)} <span class="small muted">rank ${c.rB}</span>`, v: c => c.B, dir: 1},
  {l: 'Momentum score', f: c => `${nf(c.M)} <span class="small muted">rank ${c.rM}</span>`, v: c => c.M, dir: 1},
  {l: 'Blend score', f: c => `${nf(c.spec)} <span class="small muted">rank ${c.rSpec}</span>`, v: c => c.spec, dir: 1},
  {l: 'Trailing profit against its peak', f: c => c.nit < 0 ? 'loss' : nn(c.edrop) ? (c.edrop > 0.5 ? '\u2212' + pc(c.edrop, 0) : 'at peak') : '\u2013'},
  {l: 'Interest cover', f: c => c.fin ? 'n/a' : nn(c.cover) ? (c.cover >= 99 ? 'no debt cost' : nf(c.cover) + '\u00d7') : '\u2013', v: c => c.fin ? null : c.cover, dir: 1},
  {l: 'Revenue growth', f: c => sg(c.revg, 0), v: c => c.revg, dir: 1},
  {l: 'Change in debt over a year', f: c => sg(c.debtchg, 0), v: c => c.debtchg, dir: -1},
  {sec: 'Read more'},
  {l: 'Reports', f: c => `<a href="#co-lt-${hs(c)}">Long-term</a> \u00b7 <a href="#co-sp-${hs(c)}">Speculating</a>`},
];
function drawCompare() {
  const box = document.getElementById('compare'); if (!box || document.getElementById('v-compare').hidden) return;
  loadCmp();
  const cs = CMP.map(s => BY[s]).filter(Boolean);
  let h = `<div class="prose"><h2>Compare companies side by side</h2><p class="lede">Up to three companies, measured on the same tests. The best figure in a row is marked where higher or lower is clearly better.</p></div>
  <form class="controls" id="cmp-form"><input id="cmp-q" type="search" list="cmp-list" placeholder="Add a ticker or company name" aria-label="Add a company to compare"><button class="btn" type="submit">Add</button>
    <span class="small ${CMPMSG ? 'bad' : 'muted'}" role="status">${esc(CMPMSG || (CMPDEMO ? 'Showing the top three long-term picks as an example. Add your own to replace them.' : `${cs.length} of 3 chosen.`))}</span></form>
  <datalist id="cmp-list">${CO.map(c => `<option value="${esc(c.s)} \u2014 ${esc(c.n)}"></option>`).join('')}</datalist>`;
  if (cs.length) {
    h += `<div class="scroll"><table class="cmp"><thead><tr><th class="l">Measure</th>${cs.map(c => `<th class="l"><button class="lk" data-open="${esc(c.s)}"><b class="num">${esc(c.s)}</b></button> ${esc(c.n)}${CMPDEMO ? '' : ` <button class="lk bad" data-cmp-x="${esc(c.s)}" aria-label="Remove ${esc(c.n)}">remove</button>`}</th>`).join('')}</tr></thead><tbody>`;
    for (const r of CROWS()) {
      if (r.sec) { h += `<tr class="sec"><td class="l" colspan="${cs.length + 1}">${esc(r.sec)}</td></tr>`; continue; }
      let best = -1;
      if (r.dir && cs.length > 1) {
        const vals = cs.map(r.v), ok = vals.map((v, i) => nn(v) ? i : -1).filter(i => i >= 0);
        if (ok.length > 1) { best = ok.reduce((b, i) => (r.dir > 0 ? vals[i] > vals[b] : vals[i] < vals[b]) ? i : b, ok[0]); if (ok.every(i => vals[i] === vals[best])) best = -1; }
      }
      h += `<tr><td class="l">${esc(r.l)}</td>${cs.map((c, i) => `<td class="l${i === best ? ' best' : ''}">${r.f(c)}</td>`).join('')}</tr>`;
    }
    h += '</tbody></table></div>';
  }
  box.innerHTML = h;
}

/* ---------- wiring ---------- */
function initExtras() {
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-watch],[data-watch-x],[data-watch-gone],[data-save],[data-cmp],[data-cmp-x],[data-open]');
    if (!t) return;
    if (t.dataset.watch) toggleWatch(t.dataset.watch, t);
    else if (t.dataset.watchX) toggleWatch(t.dataset.watchX, t);
    else if (t.dataset.watchGone) { const s = t.dataset.watchGone; delete WATCH[s]; if (WDB) WDB.collection('watch').doc(wid(s)).delete().catch(() => {}); else saveLocal(); drawWatchAll(); }
    else if (t.dataset.save) saveNote(t.dataset.save);
    else if (t.dataset.cmp) { addCompare(t.dataset.cmp); if (location.hash === '#compare') drawCompare(); else location.hash = '#compare'; }
    else if (t.dataset.cmpX) { CMP = CMP.filter(s => s !== t.dataset.cmpX); CMPMSG = ''; saveCmp(); if (!CMP.length) { CMP = null; CMPDEMO = false; } drawCompare(); }
    else if (t.dataset.open && !e.target.closest('a')) openSheet(t.dataset.open, 'lt');
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'cmp-form') return;
    e.preventDefault();
    const q = document.getElementById('cmp-q').value, c = findCompany(q);
    if (!c) CMPMSG = q.trim() ? `No company matches "${q.trim()}".` : 'Type a ticker or a company name.';
    else addCompare(c.s);
    drawCompare();
    const inp = document.getElementById('cmp-q'); if (inp) inp.focus();
  });
  document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.note) { DRAFT[e.target.dataset.note] = e.target.value; delete NST[e.target.dataset.note]; } });
  document.addEventListener('focusout', e => { if (WDIRTY && e.target.matches && e.target.matches('#watch textarea')) setTimeout(drawWatch, 0); });
  initWatch();
}
