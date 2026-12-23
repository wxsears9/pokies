/* Dividends, index funds and the track record. Shared by the S&P 500 and ASX 200 pages (ASCII only). */
const IMETA = window.DATA.meta, ASXP = !!IMETA.xc, DIVM = IMETA.div || null;
const MKT = ASXP ? 'ASX 200' : 'S&P 500';
const curPre = cur => !ASXP ? '$' : cur === 'AUD' || !cur ? 'A$' : cur === 'USD' ? 'US$' : cur + ' ';
const dps = (x, cur) => nn(x) ? curPre(cur) + (Math.abs(x) < 1 ? x.toFixed(3) : x.toFixed(2)) : '\u2013';
const DVW = DIVM ? DIVM.w : {};
const DVT = [
  ['yld', 'Dividend yield', 'Regular dividends over the last twelve months as a share of the price. Scored by where it stands among the payers: the highest yield scores 1, the lowest 0.'],
  ['pay', 'Share of profit paid out', 'Dividends paid as a share of profit over the last three fiscal years. 60% or less scores 1, 100% or more scores 0. Property trusts are measured against operating cash flow (70% and 100%).'],
  ['fcf', 'Share of free cash flow paid out', 'Dividends paid as a share of cash left after capital spending, last three fiscal years. 70% or less scores 1, 110% or more scores 0. Not used for banks, insurers and property trusts.'],
  ['rec', 'Fiscal years without a cut', 'Fiscal years in a row in which the regular dividend was held or raised, out of nine comparisons at most. A lower latest payment than a year earlier scores 0.'],
  ['grw', 'Dividend growth', 'Growth a year in the regular dividend over up to five fiscal years. 8% a year or more scores 1, no growth scores 0.'],
  ['dur', 'Durability of the business', 'The durability score from the long-term list, as a share of 100.'],
];
const dvOf = c => c.dv || {};
const dvRanked = () => CO.filter(c => nn(dvOf(c).k)).sort((x, y) => x.dv.k - y.dv.k);
function dvStreak(v) { return !nn(v.st) ? '\u2013' : v.cut ? 'cut this year' : v.st + (v.atl ? '+' : '') + (v.st === 1 ? ' yr' : ' yrs'); }
function dvSrc(code) { return code === 'S' ? 'payment history confirmed by SEC filings' : code === 'A' ? 'payment history; latest payment confirmed by the ASX' : code === 'U' ? 'payment history only: not scored' : code === 'X' ? 'sources disagree: counted as a neutral half mark' : code === '-' ? '' : ASXP ? 'Yahoo Finance' : 'Yahoo Finance'; }
function dvTestVal(c, id) {
  const v = c.dv, t = v.t[id];
  if (id === 'yld') return pc(t[0], 2);
  if (id === 'pay') return nn(t[0]) ? pc(t[0], 0) + (v.payb === 'ocf' ? ' of operating cash flow' : ' of profit') : (t[1] === 0 ? 'No profit over the period' : '\u2013');
  if (id === 'fcf') return t[2] === '-' ? 'Not used for this kind of company' : nn(t[0]) ? pc(t[0], 0) : (t[1] === 0 ? 'No free cash flow over the period' : '\u2013');
  if (id === 'rec') return dvStreak(v);
  if (id === 'grw') return nn(t[0]) ? sg(t[0]) + ' a year over ' + v.gk + ' years' : 'Too short a record';
  return nf(t[0], 0) + ' of 100';
}
function dvGradeWord(g) { return g === null ? 'Not scored' : g >= 0.75 ? 'Strong' : g >= 0.4 ? 'Middling' : 'Weak'; }
function dvCheck(c) {
  const v = c.dv;
  if (ASXP) return v.x === 'a' ? 'ASX agrees' : v.x === 'd' ? 'Sources disagree' : 'Yahoo only';
  const rows = v.fy || [], ok = rows.filter(r => 'atq'.includes(r[3])).length, cmp = rows.filter(r => r[3] !== 'n').length;
  return cmp ? ok + ' of ' + cmp + ' yrs match SEC' : 'Yahoo only';
}

/* ---------- dividends tab ---------- */
const DV = {q: '', sec: '', sort: 'k', dir: 1, show: 25};
const DVCOLS = () => [
  ['k', '#', c => c.dv.k, ''], ['n', 'Company', null, 'l'], ['sc', 'Score', c => bar(c.dv.sc), ''],
  ['y', 'Yield', c => `<span class="num">${pc(c.dv.y, 2)}</span>`, ''],
  ['pay', c => 'Paid out', c => `<span class="num ${nn(c.dv.pay) ? (c.dv.pay > 100 ? 'bad' : c.dv.pay <= 60 ? 'good' : '') : ''}" title="${c.dv.payb === 'ocf' ? 'Share of operating cash flow (property trust)' : 'Share of profit'}, last three fiscal years">${nn(c.dv.pay) ? pc(c.dv.pay, 0) : (c.dv.t.pay[1] === 0 ? 'no profit' : '\u2013')}</span>`, ''],
  ['fc', 'Of free cash', c => `<span class="num ${nn(c.dv.fc) && c.dv.fc > 110 ? 'bad' : ''}">${c.dv.t.fcf[2] === '-' ? 'n/a' : nn(c.dv.fc) ? pc(c.dv.fc, 0) : (c.dv.t.fcf[1] === 0 ? 'none' : '\u2013')}</span>`, 'opt'],
  ['st', 'Not cut for', c => `<span class="num ${c.dv.cut ? 'bad' : ''}">${dvStreak(c.dv)}</span>`, ''],
  ['g', 'Growth a year', c => `<span class="num ${cls(c.dv.g, 0.01, -0.01)}">${nn(c.dv.g) ? sg(c.dv.g) : '\u2013'}</span>`, 'opt'],
  ['dur', 'Durability', c => `<span class="num">${nf(c.dur, 0)}</span>`, 'opt'],
  ...(ASXP ? [['fr', 'Franking', c => `<span class="num">${nn(c.dv.fr) ? pc(c.dv.fr, 0) : '\u2013'}</span>`, 'opt']] : []),
  ['chk', 'Check', c => `<span class="small ${dvCheck(c).includes('only') ? 'mid' : ''}">${esc(dvCheck(c))}</span>`, 'l opt'],
];
function dvKey(c, k) { return k === 'n' ? c.n : k === 'dur' ? c.dur : k === 'chk' ? dvCheck(c) : c.dv[k]; }
function drawDV() {
  const q = DV.q.trim().toLowerCase(), k = DV.sort, cols = DVCOLS();
  let rows = dvRanked().filter(c => (!DV.sec || c.sec === DV.sec) && (!q || c.s.toLowerCase().includes(q) || c.n.toLowerCase().includes(q)));
  rows.sort((x, y) => { const av = dvKey(x, k), bv = dvKey(y, k); if (!nn(av) && !nn(bv)) return 0; if (!nn(av)) return 1; if (!nn(bv)) return -1; return (typeof av === 'string' ? av.localeCompare(bv) : av - bv) * DV.dir; });
  const shown = rows.slice(0, DV.show);
  const head = '<thead><tr>' + cols.map(([key, label, , c]) => `<th class="${c}"${key === k ? ` aria-sort="${DV.dir < 0 ? 'descending' : 'ascending'}"` : ''}><button data-sort="${key}">${typeof label === 'function' ? label() : label}${key === k ? (DV.dir < 0 ? ' \u2193' : ' \u2191') : ''}</button></th>`).join('') + '</tr></thead>';
  const body = shown.map(c => `<tr data-s="${esc(c.s)}" tabindex="0">` + cols.map(([key, , fn, cl]) => key === 'n' ? coCell(c) : `<td class="${cl}">${fn(c)}</td>`).join('') + '</tr>').join('');
  document.getElementById('dv-table').innerHTML = head + '<tbody>' + (body || `<tr><td class="l" colspan="${cols.length}">No dividend payer matches that search.</td></tr>`) + '</tbody>';
  document.getElementById('dv-count').textContent = `Showing ${shown.length} of ${rows.length}`;
  const more = document.getElementById('dv-more'); more.hidden = rows.length <= DV.show; more.textContent = `Show ${Math.min(50, rows.length - DV.show)} more`;
}
function dvShort(c) {
  const v = c.dv, bits = ['Yields ' + pc(v.y, 2)];
  if (nn(v.pay)) bits.push('pays out ' + pc(v.pay, 0) + (v.payb === 'ocf' ? ' of cash flow' : ' of profit'));
  if (v.st) bits.push('not cut for ' + dvStreak(v));
  return bits.join('; ') + '.';
}
function dividendsHTML() {
  if (!DIVM) return '<p class="muted">Dividend figures have not been built for this snapshot.</p>';
  const m = DIVM, w = m.w;
  const unr = m.unranked || [];
  const chk = ASXP
    ? `The latest payment was compared with the ASX's own company page for every payer: ${m.stats.latest.a} agree, ${m.stats.latest.d} disagree and ${m.stats.latest.n} could not be compared. Earlier payments, and the record built from them, rest on Yahoo Finance alone.`
    : (() => { const y = m.stats.years, ok = y.a + y.t + y.q, all = ok + y.d; return `Each fiscal year's dividend was compared with the figure the company filed with the SEC: ${nf(ok, 0)} of ${nf(all, 0)} company-years agree. Years that disagree or that the filings do not give are shown but are not used for the record and growth tests (${m.recu} ranked companies have no filed figure for the latest year).`; })();
  return `<div class="prose"><h2>Dividends: reliable payers first</h2>
  <p class="lede">${m.payers} of the ${m.n} companies paid a dividend in the last twelve months. This list does not rank them by yield alone, because a very high yield is often a sign that the market expects a cut. It asks how big the dividend is, how well profits and cash cover it, and how long it has gone without being cut.</p></div>
  <div class="recipe"><span><b>${w.yld}%</b> yield</span><span><b>${w.pay}%</b> profit cover</span><span><b>${w.fcf}%</b> cash cover</span><span><b>${w.rec}%</b> years without a cut</span><span><b>${w.grw}%</b> growth</span><span><b>${w.dur}%</b> durability of the business</span></div>
  <div class="top5" id="dv-top">${dvRanked().slice(0, 5).map((c, i) => `<button data-s="${esc(c.s)}"><span class="label">No. ${i + 1} \u00b7 score ${nf(c.dv.sc)}</span><span class="tk">${esc(c.s)}</span><span>${esc(c.n)}</span><span class="why">${esc(dvShort(c))}</span></button>`).join('')}</div>
  <div class="controls">
    <input id="dv-q" type="search" placeholder="Search company or ticker" aria-label="Search dividend list">
    <select id="dv-sec" aria-label="Sector"><option value="">All sectors</option>${[...new Set(dvRanked().map(c => c.sec))].sort().map(s => `<option>${esc(s)}</option>`).join('')}</select>
    <span class="count" id="dv-count"></span>
  </div>
  <div class="scroll"><table id="dv-table"></table></div>
  <button class="btn ghost more" id="dv-more"></button>
  <div class="cols">
    <div><h3>How to read it</h3><ul style="margin:0;padding-left:20px"><li><b>Yield</b> counts regular dividends only. A one-off (special) dividend is listed on the company's report but left out, so the yield is what the regular payments add up to.</li><li><b>Paid out</b> is the share of profit that went on dividends over the last three fiscal years. Over 100% means the company paid more than it earned.</li><li><b>Not cut for</b> counts fiscal years in a row with the dividend held or raised. A plus sign means the run goes back as far as the record does.</li><li>Click a company for its sheet; its long-term report has the year-by-year dividend table.</li></ul></div>
    <div><h3>How it was checked</h3><p>${chk}</p><p class="small muted">${m.special ? m.special + ' companies paid a one-off dividend in the last twelve months. ' : ''}Median yield among ranked payers: ${pc(m.med_y, 2)}.</p></div>
    <div><h3>Not ranked</h3>${unr.length ? `<p class="small">${unr.length} ${unr.length === 1 ? 'payer is' : 'payers are'} left out because the figures could not be trusted:</p><ul class="small" style="margin:0;padding-left:20px">${unr.map(u => `<li><b>${esc(u[0])}</b> ${esc(u[1])}: ${esc(u[2])}.</li>`).join('')}</ul>` : '<p class="small">Every payer could be ranked.</p>'}<p class="small muted">${m.nonpayers} companies paid no dividend in the last twelve months and are not listed.${ASXP ? ' Companies left off the main lists because the two sources disagree are left out here too.' : ''}</p></div>
  </div>
  <p class="small muted">Dividends can be cut at any time, and a past record does not guarantee future payments. ${ASXP ? 'Franking is the figure the ASX shows for the latest dividend; what it is worth depends on your own tax position, which this page does not know. ' : ''}This list is a screen for your own research, not a recommendation to buy.</p>`;
}
function wireDV() {
  document.getElementById('dv-q').addEventListener('input', e => { DV.q = e.target.value; DV.show = 25; drawDV(); });
  document.getElementById('dv-sec').addEventListener('change', e => { DV.sec = e.target.value; DV.show = 25; drawDV(); });
  document.getElementById('dv-more').addEventListener('click', () => { DV.show += 50; drawDV(); });
  const tb = document.getElementById('dv-table');
  tb.addEventListener('click', e => {
    const b = e.target.closest('button[data-sort]');
    if (b) { const k = b.dataset.sort; if (DV.sort === k) DV.dir = -DV.dir; else { DV.sort = k; DV.dir = (k === 'k' || k === 'n' || k === 'pay' || k === 'fc' || k === 'chk') ? 1 : -1; } drawDV(); return; }
    const tr = e.target.closest('tr[data-s]'); if (tr) openSheet(tr.dataset.s, 'lt');
  });
  tb.addEventListener('keydown', e => { if (e.key === 'Enter') { const tr = e.target.closest('tr[data-s]'); if (tr) openSheet(tr.dataset.s, 'lt'); } });
  document.getElementById('dv-top').addEventListener('click', e => { const b = e.target.closest('button[data-s]'); if (b) openSheet(b.dataset.s, 'lt'); });
  drawDV();
}

/* ---------- company sheet and report ---------- */
function divSheetHTML(c) {
  const v = c.dv;
  if (!v) return '';
  if (v.nd) return '<div><h3>Dividends</h3><p class="small muted">The payment history could not be downloaded for this snapshot.</p></div>';
  if (!v.p) return `<div><h3>Dividends</h3><p class="small muted">No dividend in the last twelve months${v.last ? ' (last payment ' + dlong(v.last[0]) + ')' : ''}.</p></div>`;
  const n = dvRanked().length;
  return `<div><h3>Dividends \u00b7 ${nn(v.k) ? 'rank ' + v.k + ' of ' + n + ' payers' : 'not ranked'}</h3>
  ${v.why ? `<p class="small"><b class="bad">Not ranked:</b> ${esc(v.why)}.</p>` : ''}
  <div class="kv" style="margin-top:8px">
    <div><span class="label">Yield</span><b>${pc(v.y, 2)}</b><span class="small muted">${dps(v.t12, v.cur)} a share in 12 months</span></div>
    <div><span class="label">Paid out</span><b>${nn(v.pay) ? pc(v.pay, 0) : '\u2013'}</b><span class="small muted">${v.payb === 'ocf' ? 'of operating cash flow' : 'of profit'}, 3 years</span></div>
    <div><span class="label">Not cut for</span><b>${dvStreak(v)}</b><span class="small muted">${v.ups || 0} raised</span></div>
    <div><span class="label">Growth</span><b>${nn(v.g) ? sg(v.g) : '\u2013'}</b><span class="small muted">${nn(v.g) ? 'a year over ' + v.gk + ' years' : 'record too short'}</span></div>
    ${ASXP ? `<div><span class="label">Franking</span><b>${nn(v.fr) ? pc(v.fr, 0) : '\u2013'}</b><span class="small muted">latest dividend, per the ASX</span></div>` : ''}
    ${nn(v.sc) ? `<div><span class="label">Dividend score</span><b>${nf(v.sc)}</b><span class="small muted">of 100</span></div>` : ''}
  </div>
  ${(v.fl || []).length ? `<p class="small" style="margin-top:6px"><b class="bad">Watch:</b> ${esc(v.fl.join('; '))}.</p>` : ''}
  <p class="small muted" style="margin-top:6px">${v.sp12 ? 'Excludes a one-off dividend of ' + dps(v.sp12, v.cur) + ' paid in the last twelve months. ' : ''}${esc(dvCheck(c))}. The long-term report has the year-by-year table.</p></div>`;
}
function divBlocks(c) {
  const v = c.dv, B = [{h: 2, x: 'Dividends'}];
  if (!v || v.nd) { B.push({p: 'The dividend payment history could not be downloaded for this snapshot.'}); return B; }
  if (!v.p) { B.push({p: `${c.n} paid no dividend in the last twelve months${v.last ? ' (its last payment went ex-dividend on ' + dlong(v.last[0]) + ')' : ''}. The Buffett book does not count that against a company: it prefers profits kept and reinvested at a high return.`}); return B; }
  const n = dvRanked().length;
  B.push({p: [{x: nn(v.k) ? `Rank ${v.k} of ${n} dividend payers, score ${nf(v.sc)} of 100. ` : 'Not ranked on the dividend list. ', b: 1},
    `Regular dividends over the last twelve months came to ${dps(v.t12, v.cur)} a share in ${v.n12} ${v.n12 === 1 ? 'payment' : 'payments'}, a yield of ${pc(v.y, 2)} on the price of ${usd(c.price)}.` + (v.sp12 ? ` A one-off dividend of ${dps(v.sp12, v.cur)} was also paid and is left out of the yield.` : '') + (ASXP && v.cur && v.cur !== 'AUD' ? ` The dividend is declared in ${v.cur}; the yield converts it at today's exchange rate.` : '')]});
  if (v.why) B.push({p: [{x: 'Why it is not ranked: ', b: 1}, v.why + '.']});
  if (v.t) B.push({table: {head: ['Test', 'This company', 'Reading', 'Based on', 'How it is scored'], rows: DVT.map(([id, name, rule]) => {
    const t = v.t[id], g = t[1];
    return [name + ' (' + DVW[id] + '%)', dvTestVal(c, id), {x: dvGradeWord(g), tone: g === null ? '' : g >= 0.75 ? 'good' : g >= 0.4 ? 'mid' : 'bad'}, dvSrc(t[2]) || '\u2013', rule];
  })}});
  if ((v.fl || []).length) B.push({p: [{x: 'Points to watch: ', b: 1}, v.fl.join('; ') + '.']});
  const rows = v.fy || [];
  if (rows.length) {
    B.push({h: 3, x: 'Dividends per share, year by year'});
    const ST = {a: ['Agrees', 'good'], t: ['Agrees, allowing for payment timing', 'good'], q: ['Agrees (the filing gives the rate per payment)', 'good'], d: ['Differs', 'bad'], n: ['No filed figure', 'mid']};
    const anyAdj = rows.some(r => nn(r[9])), cnt = r => dps(r[1], v.cur) + (v.un && r[8] && r[8] !== v.un ? ' (' + r[8] + ' payments)' : '') + (nn(r[7]) ? ' (' + dps(r[7]) + ' as paid)' : '');
    const used = r => nn(r[9]) ? {x: dps(r[9], v.cur), pl: 1, tip: r[10] === 'sec' ? 'The figure filed with the SEC, less any one-off dividend' : 'The total put on the usual number of payments'} : dps(r[1], v.cur);
    if (ASXP) B.push({table: {head: ['Fiscal year to', 'Regular dividends by ex-dividend date', 'One-off dividends'].concat(anyAdj ? ['Used for the record'] : []), rows: rows.map(r => [dlong(r[0]), cnt(r), r[2] ? dps(r[2], v.cur) : '\u2013'].concat(anyAdj ? [used(r)] : []))}});
    else B.push({table: {head: ['Fiscal year to', 'Regular dividends by ex-dividend date', 'One-off dividends', 'Filed with the SEC', 'Check'].concat(anyAdj ? ['Used for the record'] : []), rows: rows.map(r => [dlong(r[0]), cnt(r), r[2] ? dps(r[2]) : '\u2013',
      nn(r[4]) ? (r[5] && typeof filingURL === 'function' ? {x: dps(r[4]) + (r[6] === 'D' ? ' declared' : ' paid'), a: filingURL(c.cik, r[5]), pl: 1} : dps(r[4])) : '\u2013', {x: ST[r[3]][0], tone: ST[r[3]][1], pl: 1}].concat(anyAdj ? [used(r)] : []))}});
    if (anyAdj) B.push({note: 'Grouping payments by ex-dividend date can put one payment more or fewer into a fiscal year than the company paid for it. ' + (ASXP ? 'Where that happens and no payment was skipped, the record uses the year\u2019s total put on the usual number of payments.' : 'Where the SEC filing confirms the year, the record uses the filed figure (less any one-off dividend); otherwise, if no payment was skipped, the total put on the usual number of payments.')});
    if (ASXP) B.push({note: `Payments are grouped by ex-dividend date into the company's fiscal years${v.cur && v.cur !== 'AUD' ? ', in ' + v.cur : ''}. Source: Yahoo Finance. ` + (v.x === 'a' ? `The latest payment (${dps(v.asx[1], v.asx[2])}, ex-dividend ${dlong(v.asx[0])}) agrees with the ASX's own company page${nn(v.fr) ? ', which shows it as ' + pc(v.fr, 0) + ' franked' : ''}.` : v.xn ? 'Check against the ASX: ' + v.xn + '.' : 'It could not be compared with the ASX.') + ' Earlier years rest on one source.'});
    else B.push({note: 'Payments are grouped by ex-dividend date into the company\u2019s fiscal years, on today\u2019s share basis. Source: Yahoo Finance, compared with the dividends per share in the annual report filed with the SEC (each figure links to its filing). A filed figure can count one payment earlier or later than the ex-dividend dates do. Years that differ or have no filed figure are not used for the record and growth tests.' + (v.spin ? ' Yahoo scales payments made before a spin-off down by the size of the spin-off (' + v.spin.map(x => dlong(x[0])).join(', ') + '); the comparison uses the amounts as paid.' : '')});
  }
  B.push({note: 'A dividend is paid at the board\u2019s discretion and can be reduced or stopped. A past record is not a promise.'});
  return B;
}
function divReportHTML(num) {
  if (!DIVM) return '';
  const rows = dvRanked().slice(0, 10);
  return `<h2>${num}. Dividends: the ten most reliable payers</h2>
  <p>${DIVM.payers} of ${DIVM.n} companies paid a dividend in the last twelve months. They are ranked on yield (${DVW.yld}%), how well profit (${DVW.pay}%) and free cash flow (${DVW.fcf}%) cover the payout, fiscal years without a cut (${DVW.rec}%), dividend growth (${DVW.grw}%) and the durability of the business (${DVW.dur}%). A high yield alone does not rank well. Dividends can be cut at any time.</p>
  <div class="rt"><table><thead><tr><th>#</th><th>Ticker</th><th>Company</th><th>Score</th><th>Yield</th><th>Paid out</th><th>Not cut for</th></tr></thead><tbody>${rows.map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.s)}</td><td>${esc(c.n)}</td><td>${nf(c.dv.sc)}</td><td>${pc(c.dv.y, 2)}</td><td>${nn(c.dv.pay) ? pc(c.dv.pay, 0) : '\u2013'}</td><td>${esc(dvStreak(c.dv))}</td></tr>`).join('')}</tbody></table></div>`;
}

/* ---------- index funds tab ---------- */
const FS = {g: -1, q: '', sort: 'k', dir: 1};
const fundURL = f => 'https://finance.yahoo.com/quote/' + encodeURIComponent(f.s + (ASXP ? '.AX' : '')) + '/';
const fmoney = x => !nn(x) ? '\u2013' : (ASXP ? 'A$' : '$') + (x >= 100 ? nf(x, 0) : x >= 10 ? nf(x, 1) : nf(x, 2)) + 'bn';
function fundCheck(f) {
  const fee = f.ex === 'a' ? 'fee \u2713' : f.ex === 'd' ? 'fee differs' : 'fee: one source';
  const ret = f.rx === 'a' ? 'returns \u2713' : f.rx === 'd' ? 'returns differ' : 'returns: one source';
  return fee + ', ' + ret;
}
function fundRow(f, showGroup) {
  const F = window.FUNDS, sub = ASXP ? (f.idx ? 'Tracks ' + f.idx : f.fam || '') : [f.fam, f.cat].filter(Boolean).join(' \u00b7 ');
  const r = x => `<span class="num ${cls(x, 0.01, -0.01)}">${nn(x) ? sg(x) : '\u2013'}</span>`;
  return `<tr style="cursor:default"><td>${nn(f.k) ? f.k : '\u2013'}</td><td class="l co"><b><a href="${esc(fundURL(f))}" target="_blank" rel="noopener">${esc(f.s)}</a></b> ${esc(f.n)}<span>${esc(sub)}${showGroup ? '' : ''}</span></td>
  <td>${nn(f.sc) ? bar(f.sc) : `<span class="small mid" title="${esc(f.why || '')}">not ranked</span>`}</td>
  <td><span class="num">${nn(f.er) ? f.er.toFixed(2) + '%' : '\u2013'}</span></td><td><span class="num">${fmoney(f.na)}</span></td>
  <td>${r(f.r5)}</td><td>${r(f.r3)}</td><td>${r(f.r1)}</td>${ASXP ? '' : `<td class="opt">${r(f.r10)}</td>`}
  <td class="opt"><span class="num">${nn(f.y) ? pc(f.y, 2) : '\u2013'}</span></td><td class="l opt"><span class="small ${f.ex === 'd' || f.rx === 'd' ? 'bad' : ''}">${esc(f.why && !nn(f.k) ? f.why : fundCheck(f))}</span></td></tr>`;
}
const FCOLS = () => [['k', '#', ''], ['n', 'Fund', 'l'], ['sc', 'Score', ''], ['er', 'Fee a year', ''], ['na', 'Size', ''], ['r5', '5-yr return a year', ''], ['r3', '3-yr a year', ''], ['r1', '1-yr', ''],
  ...(ASXP ? [] : [['r10', '10-yr a year', 'opt']]), ['y', 'Yield', 'opt'], ['chk', 'Check', 'l opt']];
function drawFunds() {
  const F = window.FUNDS, box = document.getElementById('fd-body'); if (!F || !box) return;
  const q = FS.q.trim().toLowerCase(), cols = FCOLS();
  const match = f => !q || f.s.toLowerCase().includes(q) || f.n.toLowerCase().includes(q) || (f.idx || '').toLowerCase().includes(q);
  const th = (sortable) => '<thead><tr>' + cols.map(([key, label, c]) => `<th class="${c}"${sortable && key === FS.sort ? ` aria-sort="${FS.dir < 0 ? 'descending' : 'ascending'}"` : ''}>${sortable && key !== 'chk' ? `<button data-fsort="${key}">${label}${key === FS.sort ? (FS.dir < 0 ? ' \u2193' : ' \u2191') : ''}</button>` : label}</th>`).join('') + '</tr></thead>';
  let html;
  if (FS.g < 0 && !q) {
    html = '<div class="scroll"><table class="fd">' + th(false) + '<tbody>' + F.groups.map((g, i) => {
      const top = F.f.filter(f => f.g === i && nn(f.k)).sort((x, y) => x.k - y.k).slice(0, 3);
      if (!top.length) return '';
      return `<tr class="sec" style="cursor:default"><td class="l" colspan="${cols.length}"><button class="lk" data-fg="${i}">${esc(g.name)}</button> <span class="small muted">top ${top.length} of ${g.ranked} ranked</span></td></tr>` + top.map(f => fundRow(f)).join('');
    }).join('') + '</tbody></table></div>';
    document.getElementById('fd-count').textContent = `${F.counts.ranked} funds ranked in ${F.groups.filter(g => g.ranked).length} groups`;
  } else {
    let rows = F.f.filter(f => (FS.g < 0 || f.g === FS.g) && match(f));
    const k = FS.sort;
    rows.sort((x, y) => { const av = x[k], bv = y[k]; if (!nn(av) && !nn(bv)) return x.s.localeCompare(y.s); if (!nn(av)) return 1; if (!nn(bv)) return -1; return (typeof av === 'string' ? av.localeCompare(bv) : av - bv) * FS.dir; });
    html = '<div class="scroll"><table class="fd">' + th(true) + '<tbody>' + (rows.map(f => fundRow(f)).join('') || `<tr style="cursor:default"><td class="l" colspan="${cols.length}">No fund matches that search.</td></tr>`) + '</tbody></table></div>';
    document.getElementById('fd-count').textContent = `${rows.length} ${rows.length === 1 ? 'fund' : 'funds'}${FS.g >= 0 ? ', ' + rows.filter(f => nn(f.k)).length + ' ranked' : ''}`;
  }
  box.innerHTML = html;
}
function fundsHTML() {
  const F = window.FUNDS;
  if (!F) return '<p class="muted">The fund list could not be loaded.</p>';
  const c = F.counts, I = F.info || {};
  const scope = ASXP ? `index-tracking funds traded on the ASX, taken from the ASX's own monthly report for ${esc((I.report || {}).period || '')}` : `index-tracking funds traded in the US with at least $${nf(I.min_assets || 1, 0)} billion in assets`;
  const bench = ASXP && I.bench && I.bench.XJOAI ? ` For comparison, the S&P/ASX 200 index itself, with dividends reinvested, returned ${sg(I.bench.XJOAI.r1)} over one year, ${sg(I.bench.XJOAI.r3)} a year over three and ${sg(I.bench.XJOAI.r5)} a year over five, to the same date.` : '';
  return `<div class="prose"><h2>Index funds</h2>
  <p class="lede">Greenblatt's own conclusion in <i>The Big Secret for the Small Investor</i> is that most people do better holding a low-cost index fund than picking shares. This tab lists ${scope}, grouped by what they hold, so like is compared with like.</p></div>
  <div class="recipe"><span><b>35%</b> yearly fee, lower is better</span><span><b>15%</b> size</span><span><b>30%</b> five-year return</span><span><b>20%</b> three-year return</span><span>Each measured against the other funds in the same group</span></div>
  <p class="small" style="max-width:86ch"><b>Past returns do not predict future returns.</b> Half of the order comes from past returns because that mix was asked for; a fund near the top of a group has done well and costs little, which is not the same as being the right fund for you. Funds in different groups hold different things and cannot be compared by score. Returns are to ${dlong(F.asof)}${ASXP ? ', in Australian dollars' : ', in US dollars'}, with distributions reinvested and after fees${ASXP ? '; franking credits are not counted' : ''}.${bench}</p>
  <div class="controls">
    <select id="fd-g" aria-label="Group"><option value="-1">At a glance: top three of each group</option>${F.groups.map((g, i) => g.n ? `<option value="${i}">${esc(g.name)} (${g.n})</option>` : '').join('')}</select>
    <input id="fd-q" type="search" placeholder="Search fund, code${ASXP ? ' or index' : ''}" aria-label="Search funds">
    <span class="count" id="fd-count"></span>
  </div>
  <div id="fd-body"></div>
  <div class="cols">
    <div><h3>What is listed</h3><p>${F.counts.n} funds that follow an index. ${ASXP ? `Products the ASX classes as actively managed or complex, or whose ASX page names no index (${F.skipped.active}), and currency, commodity and crypto products (${F.skipped.kind}) are left out.` : `Of the ${I.universe} US funds with $1 billion or more, ${F.skipped.active} are left out because their description does not say they track an index, and ${F.skipped.kind} because they are leveraged, commodity, crypto, options-based or mixed-asset products. Whether a fund tracks an index is read from its description, so check the fund's own page.`}</p><p class="small muted">${c.ranked} are ranked. The rest are listed without a rank: too new (under three years), a group with fewer than three comparable funds, or figures that disagree.</p></div>
    <div><h3>How it was checked</h3><ul style="margin:0;padding-left:20px"><li><b>Fee.</b> From ${esc(F.src.fee)}, compared with ${esc(F.src.fee2)}: ${c.fee.a} agree, ${c.fee.d} differ, ${c.fee.n} have one source only.</li><li><b>Returns.</b> ${ASXP ? "Re-computed from Yahoo Finance month-end prices adjusted for distributions, compared with the figures in the ASX's monthly report (supplied to the ASX by Bloomberg). The ASX figures count franking credits as part of the return, so they run higher for funds that pay franked distributions; the comparison allows for that" : 'Re-computed from Yahoo Finance prices adjusted for distributions, compared with ' + esc(F.src.ret2) + ' (two separate feeds from the same supplier)'}: ${c.ret.a} agree, ${c.ret.d} differ, ${c.ret.n} could not be compared.</li><li>A fund whose fee or returns differ between the sources is listed but not ranked.</li></ul></div>
    <div><h3>What the columns leave out</h3><ul style="margin:0;padding-left:20px"><li>The fee is the yearly management cost. Brokerage and the gap between buying and selling prices are extra.</li><li>${ASXP ? 'Tax, including franking credits and the treatment of overseas funds, is not considered.' : 'Tax is not considered. US-listed funds can have tax and estate consequences for people who live outside the US.'}</li><li>Size is ${ASXP ? 'funds under management as reported to the ASX' : 'net assets as Yahoo Finance reports them, which for some funds includes other share classes of the same fund'}.</li></ul></div>
  </div>
  <p class="small muted">Fund data pulled ${dlong(F.built)}. This is a list for your own research, not a recommendation to buy any fund, and it does not know your circumstances.</p>`;
}
function wireFunds() {
  document.getElementById('fd-g').addEventListener('change', e => { FS.g = +e.target.value; FS.sort = 'k'; FS.dir = 1; drawFunds(); });
  document.getElementById('fd-q').addEventListener('input', e => { FS.q = e.target.value; drawFunds(); });
  document.getElementById('fd-body').addEventListener('click', e => {
    const g = e.target.closest('[data-fg]'); if (g) { FS.g = +g.dataset.fg; document.getElementById('fd-g').value = String(FS.g); drawFunds(); return; }
    const b = e.target.closest('[data-fsort]'); if (b) { const k = b.dataset.fsort; if (FS.sort === k) FS.dir = -FS.dir; else { FS.sort = k; FS.dir = (k === 'k' || k === 'n' || k === 'er') ? 1 : -1; } drawFunds(); }
  });
  drawFunds();
}
function showFunds() {
  const box = document.getElementById('funds');
  if (window.FUNDS) { if (!box.dataset.built) { box.dataset.built = '1'; box.innerHTML = fundsHTML(); wireFunds(); } return; }
  box.innerHTML = '<p class="muted">Loading the fund list\u2026</p>';
  loadScript('funds.js').then(() => { box.dataset.built = '1'; box.innerHTML = fundsHTML(); if (window.FUNDS) wireFunds(); }, () => { box.innerHTML = '<p class="muted">The fund list could not be loaded. Reload the page to try again.</p>'; });
}

/* ---------- track record tab ---------- */
const TK = {i: -1, n: 10};
const LISTN = {lt: 'Long-term', sp: 'Speculating', dv: 'Dividends'};
function trackHTML() {
  const T = window.TRACK;
  if (!T || !T.snaps || !T.snaps.length) return '<div class="prose"><h2>Track record</h2><p class="muted">No weekly record has been saved yet.</p></div>';
  const S = T.snaps, past = S.filter(s => s.upd > s.d), first = S[0];
  const intro = `<div class="prose"><h2>Track record: how past top-ranked lists went</h2>
  <p class="lede">Every weekly refresh saves the top ${T.top} of each list with that day's prices. This tab shows what happened to them afterwards, next to an index fund over the same days. It is the only honest test of whether the rankings mean anything, and it can only be built going forward: recording began on ${dlong(T.start)} and nothing has been filled in for earlier dates.</p></div>`;
  if (!past.length) {
    return intro + `<p><b>One record so far, taken at the close on ${dlong(first.d)}.</b> The first comparison will appear after the next weekly refresh. A meaningful picture needs many months: a few weeks of results are mostly noise.</p>
    <div class="cols">${Object.keys(LISTN).map(k => `<div><h3>${LISTN[k]}: top 10 recorded</h3><ol class="small" style="margin:0;padding-left:22px">${(first.lists[k] || []).slice(0, 10).map(r => `<li><b class="num">${esc(r[0])}</b> ${esc(r[1])} <span class="muted num">${usd(r[2])}</span></li>`).join('')}</ol></div>`).join('')}</div>
    <p class="small muted">Compared against: ${esc(T.bench[1])}, with distributions reinvested. Returns will be total returns (price change plus dividends) from Yahoo Finance.</p>`;
  }
  const A = TK.n === 10 ? 'a10' : 'a20';
  const cell = (s, k) => { const v = s[A][k]; if (!nn(v)) return '<td>\u2013</td>'; const d = v - s.b; return `<td><span class="num">${sg(v)}</span> <span class="small num ${d > 0.05 ? 'good' : d < -0.05 ? 'bad' : 'muted'}">(${sg(d)})</span></td>`; };
  const rows = [...past].reverse();
  const sel = TK.i >= 0 && S[TK.i] ? S[TK.i] : past[0];
  const weeks = s => Math.round((new Date(s.upd) - new Date(s.d)) / 6048e5);
  const beat = k => { const xs = past.filter(s => nn(s[A][k])); return xs.length ? `${xs.filter(s => s[A][k] > s.b).length} of ${xs.length}` : '\u2013'; };
  return intro + `<div class="controls"><div class="chips" role="group" aria-label="How many companies"><button class="chip" data-tn="10" aria-pressed="${TK.n === 10}">Top 10</button><button class="chip" data-tn="20" aria-pressed="${TK.n === 20}">Top 20</button></div><span class="count">${S.length} weekly records, ${dlong(T.start)} to ${dlong(T.to)}</span></div>
  <p class="small" style="max-width:86ch">Each row is one weekly record. The figures are the average total return of that week's top ${TK.n} from then until ${dlong(T.to)}, with equal amounts in each, and in brackets the gap to the index fund over the same days. Weeks in which the list beat the fund: long-term ${beat('lt')}, speculating ${beat('sp')}, dividends ${beat('dv')}. Rows overlap heavily (the same companies stay near the top for weeks), so they are not independent tests.</p>
  <div class="scroll"><table><thead><tr><th class="l">Recorded</th><th>Weeks held</th><th>Long-term</th><th>Speculating</th><th>Dividends</th><th>Index fund</th></tr></thead><tbody>
  ${rows.map(s => `<tr data-ti="${S.indexOf(s)}" tabindex="0"${s === sel ? ' style="background:var(--wash)"' : ''}><td class="l">${dlong(s.d)}${s.stale ? ' <span class="small bad">not updated</span>' : ''}</td><td class="num">${weeks(s)}</td>${cell(s, 'lt')}${cell(s, 'sp')}${cell(s, 'dv')}<td><span class="num">${sg(s.b)}</span></td></tr>`).join('')}
  </tbody></table></div>
  <h3>The record of ${dlong(sel.d)}, company by company</h3>
  <div class="cols">${Object.keys(LISTN).map(k => `<div><h3>${LISTN[k]}</h3><div class="scroll"><table><thead><tr><th>#</th><th class="l">Company</th><th>Price then</th><th>Return since</th></tr></thead><tbody>${(sel.lists[k] || []).slice(0, TK.n).map((r, i) => `<tr style="cursor:default"><td>${i + 1}</td><td class="l co"><b>${esc(r[0])}</b> ${esc(r[1])}${sel.gone[r[0]] ? `<span>no price after ${dlong(sel.gone[r[0]])}</span>` : ''}</td><td class="num">${usd(r[2])}</td><td><span class="num ${cls(r[3], 0.01, -0.01)}">${sg(r[3])}</span></td></tr>`).join('')}</tbody></table></div></div>`).join('')}</div>
  <p class="small muted">Index fund: ${esc(T.bench[1])}. All returns are total returns (price change plus dividends reinvested) from Yahoo Finance, before brokerage and tax. A company that stops trading keeps its last known return and is marked. Past results, whether good or bad, do not predict future ones; this is a check on the screen, not a reason to buy what it lists.</p>`;
}
function showTrack() {
  const box = document.getElementById('track');
  const draw = () => { box.innerHTML = trackHTML(); };
  if (!box.dataset.wired) { box.dataset.wired = '1';
    box.addEventListener('click', e => {
      const n = e.target.closest('[data-tn]'); if (n) { TK.n = +n.dataset.tn; draw(); return; }
      const r = e.target.closest('tr[data-ti]'); if (r) { TK.i = +r.dataset.ti; draw(); }
    });
    box.addEventListener('keydown', e => { if (e.key === 'Enter') { const r = e.target.closest('tr[data-ti]'); if (r) { TK.i = +r.dataset.ti; draw(); } } });
  }
  if (window.TRACK) { draw(); return; }
  box.innerHTML = '<p class="muted">Loading the track record\u2026</p>';
  loadScript('track.js').then(draw, () => { box.innerHTML = '<p class="muted">The track record could not be loaded. Reload the page to try again.</p>'; });
}

/* ---------- method tab ---------- */
function incomeMethod() {
  if (!DIVM) return '';
  return `<h3>Dividends, index funds and the track record</h3>
  <div class="cols">
   <div><h3>Dividend score</h3><p>For companies that paid a dividend in the last twelve months. Six tests, each scored from 0 to 1 and weighted:</p><ul style="margin:0;padding-left:20px">${DVT.map(([id, name, rule]) => `<li><b>${esc(name)}, ${DVW[id]}%.</b> ${esc(rule)}</li>`).join('')}</ul><p class="small muted">Neither book ranks shares by dividend. The Buffett book prefers profits kept and reinvested well, so this list is an addition, with weights and cut-offs that are mine.</p></div>
   <div><h3>Where the dividend figures come from</h3><p>Payments are the ex-dividend amounts Yahoo Finance lists. ${ASXP ? 'The latest payment is compared with the ASX\u2019s own company page, which also gives the franking percentage. A company is left off the list if the two disagree. Some companies declare dividends in US or New Zealand dollars, and the ASX and Yahoo do not always say which currency an amount is in, so for those the payment history is compared with the dividends in the company\u2019s own cash flow statement to settle it; if that does not settle it, the company is left off. A company is also left off if its listed payments add up to less than three-quarters of the dividends in its cash flow statement.' : 'Each fiscal year\u2019s total is compared with the dividends per share in the annual report the company filed with the SEC. A company is left off the list if the latest year disagrees, or if the payment history has a gap where a regular payment should be.'}</p><p>A payment more than twice the size of every other payment within 26 months is treated as a one-off. It is shown, but left out of the yield, the record and the growth rate. That is a rule of mine, not a label from the company.</p></div>
   <div><h3>Index funds and the track record</h3><p>The Index funds tab explains its own sources and checks. Its order mixes cost, size and past returns within each group of similar funds.</p><p>The Track record tab saves the top ${window.TRACK ? window.TRACK.top : 20} of the long-term, speculating and dividend lists at every weekly refresh and follows them against an index fund. It began with this snapshot; earlier dates are not reconstructed, because that would mean guessing what the data looked like then.</p></div>
  </div>`;
}
