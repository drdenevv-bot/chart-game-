{
/* ===== 기본 도구 ===== */
const $ = id => document.getElementById(id);
const FEE = 0.00015;   // 매수·매도 수수료 0.015% (온라인 일반 수준 가정)
const TAX = 0.002;     // 매도 시 거래세(농특세 포함) 0.20% (2026년 코스피·코스닥 공통)
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
// 저장 이름: 테스트판(index.html의 cg-store=cgt)은 친구용판과 기록을 따로 씀
const PFX = document.querySelector('meta[name="cg-store"]')?.content || 'cg';
if (PFX !== 'cg') { try { if (!localStorage.getItem(PFX + '.prof') && localStorage.getItem('cg.prof') && !localStorage.getItem(PFX + '.moved')) { // 처음 한 번만 예전 기록을 복사해 옴
  for (const k of ['prof', 'set', 'game', 'hist', 'cands', 'news', 'seen']) { const v = localStorage.getItem('cg.' + k); if (v != null) localStorage.setItem(PFX + '.' + k, v); } }
  localStorage.setItem(PFX + '.moved', '1'); } catch (e) {} }
const fmt = n => (n == null || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR');
// 큰 숫자 아랫줄에 적는 한글 금액(12-27 정 님). 10만 원 아래는 안 붙임
const kr = n => { let a = Math.abs(Math.round(n)); if (!(a >= 1e5)) return ''; { const u = a < 1e6 ? 1e3 : 1e4; a = Math.round(a / u) * u; } /* 반올림: 옆의 현금 '1,398만'과 같게 */ const e = Math.floor(a / 1e8), m = Math.floor(a % 1e8 / 1e4), c = a < 1e6 ? Math.floor(a % 1e4 / 1e3) : 0; return [e && fmt(e) + '억', m && fmt(m) + '만', c && c + '천'].filter(Boolean).join(' '); };
const krAll = n => { const e = Math.floor(n / 1e8), m = Math.floor(n % 1e8 / 1e4), r = n % 1e4; return n >= 1e4 ? [e && fmt(e) + '억', m && fmt(m) + '만', r && fmt(r)].filter(Boolean).join(' ') + ' 원' : ''; };
const stk = (n, t) => { const k = kr(n), x = t ?? fmt(n); return k ? `<span class="stk"><span>${x}</span><small class="kr">${k}</small></span>` : x; };
const fmtP = n => (n == null || isNaN(n)) ? '-' : (Math.abs(n) >= 1000 ? fmt(n) : (+n.toFixed(n < 100 ? 2 : 1)).toLocaleString('ko-KR'));
const pc = (x, d = 2) => (x == null || !isFinite(x)) ? '-' : (x > 0 ? '+' : '') + (x * 100).toFixed(d) + '%';
const wonKo = v => { v = Math.round(Math.abs(v)); const e = Math.floor(v / 1e8), m = Math.floor(v % 1e8 / 1e4); if (!e && !m) return fmt(v) + '원'; if (!e && v < 1e7) return m.toLocaleString('ko-KR') + '만' + (v % 1e4 ? ' ' + fmt(v % 1e4) + '원' : '원'); return [e && e.toLocaleString('ko-KR') + '억', m && m.toLocaleString('ko-KR') + '만'].filter(Boolean).join(' ') + '원'; }; // 9만 1,384원 / 1,234만원 / 2억 300만원
const cl = x => x > 0 ? 'up' : x < 0 ? 'dn' : '';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = v => { if (v == null || isNaN(v)) return '-'; const a = Math.abs(v); return a >= 1e12 ? (v / 1e12).toFixed(2) + '조' : a >= 1e8 ? (v / 1e8).toFixed(a >= 1e10 ? 0 : 1) + '억' : a >= 1e4 ? Math.round(v / 1e4).toLocaleString('ko-KR') + '만' : fmt(v); };
const hanWon = v => { const jo = Math.floor(v / 1e12), eok = Math.floor(v / 1e8) % 1e4, man = Math.floor(v / 1e4) % 1e4, il = v % 1e4; const f = n => n.toLocaleString('ko-KR');
  const p = []; if (jo) p.push(f(jo) + '조'); if (eok) p.push(f(eok) + '억'); if (man) p.push(f(man) + '만'); if (il) p.push(f(il)); return (p.join(' ') || '0') + ' 원'; };
const dstr = t => { t = String(t); return t.slice(0, 4) + '.' + t.slice(4, 6) + '.' + t.slice(6, 8); };
const rnd = n => Math.floor(Math.random() * n);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DAY = 864e5;

function tick(p) { // 2023.1.25 이후 코스피·코스닥 공통 호가단위
  return p < 2000 ? 1 : p < 5000 ? 5 : p < 20000 ? 10 : p < 50000 ? 50 : p < 200000 ? 100 : p < 500000 ? 500 : 1000;
}
const roundTick = p => { const t = tick(p); return Math.round(p / t) * t; };
const limRate = t => t >= 20150615 ? 0.30 : 0.15; // 가격제한폭: 2015.6.15부터 ±30%, 이전 ±15%

const MAS = [5, 10, 20, 60, 120, 240];
const MAC = { 5: '#f59e0b', 10: '#00a05a', 20: '#e83e8c', 60: '#7c3aed', 120: '#64748b', 240: '#a16207' };
const SUPC = { fr: '#f97316', in: '#16a34a', pe: '#94a3b8' };
const IND = [
  ...MAS.map(n => ({ k: 'ma' + n, t: n + '이평', c: MAC[n] })),
  { k: 'vol', t: '거래량', c: '#9aa4b1' }, { k: 'bb', t: '볼린저밴드', c: '#0ea5e9' },
  { k: 'rsi', t: 'RSI', c: '#7c3aed' }, { k: 'macd', t: 'MACD', c: '#e83e8c' }, { k: 'obv', t: 'OBV', c: '#2563eb' },
  { k: 'wr', t: '윌리엄스 %R', c: '#0d9488' }, { k: 'wrs', t: '%R 신호 화살표', c: '#0d9488' },
  { k: 'cmo', t: 'CMO', c: '#b45309' }, { k: 'vp', t: '매물대', c: '#64748b' }, { k: 'sup', t: '수급', c: SUPC.fr },
  { k: 'hfr', t: '외국인 보유 수량', c: SUPC.fr }, { k: 'hin', t: '기관 보유 수량', c: SUPC.in }, { k: 'hpe', t: '개인 보유 수량', c: '#64748b' }
];
// 선 색 고르기: 고른 색은 set.col에 저장(기록 옮기기에 같이 들어감), 없으면 기본 색
const PAL = ['#f59e0b', '#ef4444', '#e83e8c', '#a855f7', '#7c3aed', '#2563eb', '#0ea5e9', '#0d9488', '#00a05a', '#84cc16', '#a16207', '#64748b', '#111827'];
const COLK = new Set([...MAS.map(n => 'ma' + n), 'bb', 'rsi', 'macd', 'obv', 'wr', 'cmo', 'hfr', 'hin', 'hpe', 'vp']);
const colOf = k => (set && set.col && set.col[k]) || (IND.find(d => d.k === k) || {}).c;
const MC = n => colOf('ma' + n);
// 보유 수량(어림): 날마다 순매수 금액 ÷ 그날 종가 = 순매수 주식 수를 자료 첫날부터 쌓은 값. 실제 보유량이 아니라 첫날보다 늘고 준 양(근거는 docs/할일.md)
const HOLD = { hfr: 'fr', hin: 'in', hpe: 'pe' }, HOLDK = Object.keys(HOLD), supNeed = () => !!(set.ind.sup || HOLDK.some(k => set.ind[k]));
const CMON = 20, cmoN = () => set.cmo || CMON; // CMO 기간
// 지표 겹치기: set.ov = 한 칸에 겹친 지표 묶음들. 꺼진 지표는 묶음에 남아 있다가 다시 켜면 같은 칸으로
const SUBS = ['vol', 'rsi', 'macd', 'obv', 'wr', 'cmo', 'sup', 'hfr', 'hin', 'hpe'], subT = k => (IND.find(d => d.k === k) || {}).t;
const ovOf = k => (set.ov || []).find(g => g.includes(k)) || [k];
function ovCut(k) { set.ov = (set.ov || []).map(g => g.filter(x => x !== k)).filter(g => g.length > 1); }
function ovJoin(k, to) { if (ovOf(to).includes(k)) return; ovCut(k); const g = set.ov.find(g => g.includes(to)); if (g) g.push(k); else set.ov.push([to, k]); }
function ovFree(k) { const g = ovOf(k); set.ov = (set.ov || []).filter(x => x !== g); }
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

/* ===== 저장 상태 ===== */
let prof = LS.get(PFX + '.prof', null);       // {seed, cash, lastReset}
let set = LS.get(PFX + '.set', null) || { mode: 'up', mkt: 'all', cap: 'all', tf: 'D', ind: { ma5: 1, ma20: 1, ma60: 1, ma120: 1, vol: 1 } };
if (set.sec != null) { if (set.sec && set.secH == null) set.secH = 1; delete set.sec; } // 업종 설정은 첫 화면 체크박스 하나로(12-24 00:11 정 님)
if (!set.beV) { set.beV = 1; delete set.be; } // v19: 예전엔 알림 창의 체크가 계속 끄기였음. 모두 한 번 다시 켬
set.wr = set.wr || { n: 12, hi: -20, lo: -80 }; set.ph = set.ph || {};
// 후추와 함께 하기(set.hu 1 켬, 0 끔). 예전에 산책을 꺼 둔 사람은 끈 채로 이어짐(연장 5만 원도 그대로)
if (set.hu === undefined) set.hu = set.walk === 0 ? 0 : 1;
const huOn = () => set.hu !== 0;
let G = LS.get(PFX + '.game', null);          // 진행 중인 판
let H = LS.get(PFX + '.hist', []);            // 끝난 판 기록
// 거래정지 날은 시가·고가·저가가 0으로 와서, 미리보기에선 종가 높이 가로줄로 고침. 정지 중이거나 정지가 많은 시점은 안 씀
function fixPt(p) { if (p._z != null) return p; let z = 0; p.ht = [];
  for (let k = 0; k < p.x.length; k++) if (!(p.o[k] > 0)) { z++; p.ht.push(k); p.o[k] = p.h[k] = p.l[k] = p.x[k]; }
  p._z = z; p._last = p.ht.includes(p.x.length - 1); return p; }
const badPt = p => { fixPt(p); return p._last || p._z > 10; };
let cands = LS.get(PFX + '.cands', null);
if (Array.isArray(cands)) { for (const cd of cands) if (cd && cd.x && !cd.done && badPt(cd)) { cands = null; break; } } // 예전에 뽑힌 목록에 정지 차트가 있으면 새로 뽑음
const save = () => { LS.set(PFX + '.prof', prof); LS.set(PFX + '.set', set); LS.set(PFX + '.game', G); LS.set(PFX + '.hist', H); LS.set(PFX + '.cands', cands); };

/* ===== 데이터 ===== */
let IDX = null; const CACHE = {};
let MI = null; const meta = c => (MI || (MI = new Map(IDX.list.map(x => [x.c, x])))).get(c);
let APP_VER = 13; // 시작할 때 업데이트 소식(NEWS) 맨 앞 버전으로 맞춤
function weekKey(t) { const y = Math.floor(t / 1e4), m = Math.floor(t / 100) % 100, d = t % 100; const u = Date.UTC(y, m - 1, d) / DAY; const dow = new Date(u * DAY).getUTCDay(); return u - ((dow + 6) % 7); }
const CNAME = PFX + '-data-v9';
try { caches.keys().then(ks => ks.forEach(k => k !== CNAME && k.startsWith(PFX + '-data') && caches.delete(k))); } catch (e) {} // 자기 판의 옛 캐시만 지움
async function cfetch(url) { // 받은 데이터는 브라우저에 저장해 두고 다시 씀
  url += (url.includes('?') ? '&' : '?') + 'dv=' + encodeURIComponent((IDX && IDX.dv) || CNAME); // 데이터가 바뀌면 주소도 바뀌어서 옛 파일을 안 씀
  let c = null; try { c = await caches.open(CNAME); const hit = await c.match(url); if (hit) return hit; } catch (e) { c = null; }
  for (let k = 0; k < 2; k++) { // 한 번은 저절로 다시 받아 봄. 20초 넘게 응답이 없으면 끊음. 8초 넘게 걸리면 아래 '다시 받기' 줄이 뜸(누르면 바로 새로 받음)
    const a = { ac: new AbortController(), t0: Date.now(), kick: false }, tm = setTimeout(() => a.ac.abort(), 20000); NET.live.add(a);
    try { const r = await fetch(url, { signal: a.ac.signal, cache: a.kick || k ? 'reload' : 'force-cache' }); if (r.ok) { try { c && c.put(url, r.clone()); } catch (e) {} return r; } }
    catch (e) {} finally { clearTimeout(tm); NET.live.delete(a); netSlow(); }
    if (a.kick) k--; else if (k === 0) await new Promise(r => setTimeout(r, 800));
  }
  throw new Error('불러오기 실패 ' + url);
}
// 자료가 늦거나 못 받았을 때: 화면 아래 한 줄 + ⟳ 다시 받기. 하던 판·고른 조건은 그대로
const NET = { live: new Set(), fail: null };
function netSlow() { const b = document.getElementById('netBar'); if (!b) return; const slow = Date.now() > (NET.mute || 0) && [...NET.live].some(a => Date.now() - a.t0 > 8000);
  if (slow) { NET.fail = null; $('netTx').textContent = '자료가 늦게 와요'; b.hidden = false; } else if (!NET.fail) b.hidden = true; }
function netKick() { for (const a of NET.live) { a.kick = true; a.ac.abort(); } }
function netFail(msg, fn) { NET.fail = fn; $('netTx').textContent = msg; $('netBar').hidden = false; }
setInterval(netSlow, 1000);
// 압축 형식: 날짜는 전날과의 일수 차이, 종가는 전날 대비 차이, 시가·고가·저가는 종가·몸통 기준 차이, 거래량·수급은 10^n 단위 정수
const ORD0 = 719163; // 1970-01-01의 서수(파이썬 toordinal)
function decodeStock(j) {
  const n = j.d.length, t = new Array(n), c = new Array(n), o = new Array(n), h = new Array(n), l = new Array(n), v = new Array(n), vm = 10 ** j.vu;
  let day = 0, cc = 0, ht = null;
  for (let i = 0; i < n; i++) {
    day += j.d[i]; cc += j.x[i]; const dt = new Date((day - ORD0) * DAY);
    t[i] = dt.getUTCFullYear() * 1e4 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate();
    c[i] = cc; o[i] = cc + j.o[i]; h[i] = Math.max(o[i], cc) + j.h[i]; l[i] = Math.min(o[i], cc) - j.l[i]; v[i] = j.v[i] * vm;
    if (o[i] <= 0) { o[i] = h[i] = l[i] = cc; v[i] = 0; (ht || (ht = new Uint8Array(n)))[i] = 1; } // 거래정지: 시가·고가·저가가 0으로 옴 → 종가로 평평하게
  }
  return { code: j.c, name: j.n, mkt: j.m, t, o, h, l, c, v, fr: null, in: null, pe: null, n, ht, dl: j.dl || null, nl: j.nl ?? null };
}
function finish(s) { s.wk = s.t.map(weekKey); s.mk = s.t.map(t => Math.floor(t / 100)); s.yk = s.t.map(t => Math.floor(t / 1e4)); CACHE[s.code] = s; return s; }
const SUPQ = {}; // 받아 둔 수급 묶음
async function ensureSup(s) { // 수급은 켤 때만 따로 받음
  if (s.fr || s.noSup || (s.supErr && Date.now() - s.supErr < 30000)) return s; s.supErr = 0;
  const m = meta(s.code);
  try {
    if (m && m.q != null) {
      let Q = SUPQ['q' + m.q]; if (!Q) { const r = await cfetch('data/q/' + m.q + '.json'); Q = SUPQ['q' + m.q] = await r.json(); const ks = Object.keys(SUPQ); if (ks.length > PKN) delete SUPQ[ks[0]]; }
      const j = Q.find(x => x.c === s.code); if (!j) { await staleCheck(); throw 0; } const k = 10 ** j.su * 1e4;
      s.fr = j.f.map(x => x * k); s.in = j.i.map(x => x * k); s.pe = j.p.map(x => x * k);
    } else { s.noSup = 'none'; } // 수급 자료가 없는 종목(일부 상장폐지 회사 등)
  } catch (e) { s.supErr = Date.now(); }
  return s;
}
const LOADING = {};
let staleOn = false;
async function staleCheck() { // 새 버전이 올라왔는지 보고, 그렇다면 하던 판을 저장한 채 다시 열기
  if (staleOn) return; try {
    const j = await (await fetch('data/index.json', { cache: 'no-cache' })).json();
    if (IDX && (j.dv !== IDX.dv || j.list.length !== IDX.list.length || j.pool !== IDX.pool)) { staleOn = true; try { save(); } catch (e) {}
      modal('새 버전이 올라왔어요.\n하던 판은 그대로 두고 다시 열게요.', [{ t: '다시 열기', f: () => location.reload() }], true); }
  } catch (e) {} }
// 풀어 둔 종목은 최근 묶음 PKN개만 기억(i128). 지금 하는 판의 묶음은 안 버림. 버린 것은 브라우저에 저장해 둔 파일에서 다시 읽음
const PKN = 12, PKS = new Map(); // 묶음 번호 → 든 종목 코드(뒤가 최근)
function pkTouch(p, arr) {
  const cs = arr ? arr.map(j => j.c) : PKS.get(p); if (!cs) return; PKS.delete(p); PKS.set(p, cs); if (PKS.size <= PKN) return;
  const keep = [p, G && (meta(G.c) || {}).p, S && (meta(S.code) || {}).p];
  for (const [q, l] of PKS) { if (PKS.size <= PKN) break; if (keep.includes(q)) continue; PKS.delete(q); delete LOADING[q]; for (const c of l) delete CACHE[c]; }
}
async function load(code) {
  const m = meta(code); if (CACHE[code]) { if (m && m.p != null) pkTouch(m.p); return CACHE[code]; }
  if (m && m.p != null) { // 여러 종목을 묶은 파일: 한 번 받으면 같이 든 종목도 기억
    LOADING[m.p] = LOADING[m.p] || cfetch('data/p/' + m.p + '.json').then(r => r.json()).catch(e => { delete LOADING[m.p]; throw e; });
    const arr = await LOADING[m.p];
    for (const j of arr) if (!CACHE[j.c]) finish(decodeStock(j)); pkTouch(m.p, arr);
    if (!CACHE[code]) { await staleCheck(); throw new Error('데이터 없음 ' + code); } return CACHE[code];
  }
  const r = await cfetch('data/' + code + '.json'); if (!r.ok) throw new Error('데이터 없음 ' + code);
  const j = await r.json();
  return finish({ code: j.c, name: j.n, mkt: j.m, t: j.t, o: j.o, h: j.h, l: j.l, c: j.c_, v: j.v, fr: j.fr ? j.fr.map(x => x * 1e4) : null, in: j.in ? j.in.map(x => x * 1e4) : null, pe: j.pe ? j.pe.map(x => x * 1e4) : null, n: j.t.length });
}
const CAPS = { all: [0, Infinity], big: [10000, Infinity], mid: [2000, 10000], small: [0, 2000], over3: [3000, Infinity] };
const capName = v => v == null ? '' : v >= 10000 ? '대형' : v >= 2000 ? '중형' : '소형';
const halted = (s, i) => !!(s.ht && s.ht[i]); // 거래정지 날
const noLim = (s, i) => halted(s, i) || (s.nl != null && i >= s.nl); // 정리매매는 가격제한 없음
const isUpLim = (s, i) => i > 0 && !noLim(s, i) && s.c[i] >= s.c[i - 1] * (1 + limRate(s.t[i]) - 0.006) && s.c[i] >= s.h[i];
const isDnLim = (s, i) => i > 0 && !noLim(s, i) && s.c[i] <= s.c[i - 1] * (1 - limRate(s.t[i]) + 0.006) && s.c[i] <= s.l[i];
const lockedUp = (s, i) => isUpLim(s, i) && s.l[i] >= s.h[i];
const lockedDn = (s, i) => isDnLim(s, i) && s.h[i] <= s.l[i];

/* ===== 봉 만들기(일/주/월) ===== */
function makeBars(s, upto, tf, prev) { // prev가 같은 종목·같은 봉이면 이어서 붙이기만 함
  let B, i0 = 0;
  if (prev && prev.code === s.code && prev.tf === tf && prev.upto <= upto && prev.sup === !!s.fr) { B = prev; i0 = prev.upto + 1; }
  else B = { code: s.code, o: [], h: [], l: [], c: [], v: [], fr: [], in: [], pe: [], t0: [], t1: [], di: [], d2b: [], lim: [], ht: [], hfr: [], hin: [], hpe: [], hs: [0, 0, 0], hd: [[], [], []], h0: {}, sup: !!s.fr, key: null };
  if (!B.lim) B.lim = [];
  let key = B.key, k = B.c.length - 1;
  for (let i = i0; i <= upto; i++) {
    const kk = tf === 'D' ? i : tf === 'W' ? s.wk[i] : tf === 'M' ? s.mk[i] : s.yk[i];
    if (kk !== key) { key = kk; k++; B.o.push(s.o[i]); B.h.push(s.h[i]); B.l.push(s.l[i]); B.c.push(s.c[i]); B.v.push(s.v[i]); B.t0.push(s.t[i]); B.t1.push(s.t[i]); B.di.push(i); B.lim.push(tf === 'D' ? (isUpLim(s, i) ? 1 : isDnLim(s, i) ? -1 : 0) : 0); (B.ht || (B.ht = [])).push(tf === 'D' && halted(s, i) ? 1 : 0);
      if (B.sup) { B.fr.push(s.fr[i] || 0); B.in.push(s.in[i] || 0); B.pe.push(s.pe[i] || 0); } }
    else { B.h[k] = Math.max(B.h[k], s.h[i]); B.l[k] = Math.min(B.l[k], s.l[i]); B.c[k] = s.c[i]; B.v[k] += s.v[i]; B.t1[k] = s.t[i]; B.di[k] = i;
      if (B.sup) { B.fr[k] += s.fr[i] || 0; B.in[k] += s.in[i] || 0; B.pe[k] += s.pe[i] || 0; } }
    if (B.sup) HOLDK.forEach((q, j) => { if (s.c[i] > 0) B.hs[j] += (s[HOLD[q]][i] || 0) / s.c[i]; B[q][k] = B.hd[j][i] = B.hs[j]; });
    B.d2b[i] = k;
  }
  if (B.sup) HOLDK.forEach((q, j) => B.h0[q] = B.hd[j][Math.max(0, upto - 600)] || 0); // 키움처럼 600거래일 전을 0으로
  B.key = key; B.upto = upto; B.n = B.c.length; B.tf = tf; calcInd(B); return B;
}
function sma(a, n) { const r = new Array(a.length).fill(null); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; if (i >= n - 1) r[i] = s / n; } return r; }
function ema(a, n) { const r = new Array(a.length).fill(null); const k = 2 / (n + 1); let e = null; for (let i = 0; i < a.length; i++) { if (a[i] == null) continue; e = e == null ? a[i] : a[i] * k + e * (1 - k); r[i] = e; } return r; }
const OBN = 20; // OBV 평균선 봉 수
function obvArr(c, v) { const r = new Array(c.length); let s = 0; for (let i = 0; i < c.length; i++) { if (i) s += c[i] > c[i - 1] ? v[i] : c[i] < c[i - 1] ? -v[i] : 0; r[i] = s; } return r; }
function calcInd(B) { // 켜진 지표만 계산
  const c = B.c, on = set.ind, nul = () => new Array(c.length).fill(null); B.ma = {};
  for (const n of MAS) B.ma[n] = on['ma' + n] ? sma(c, n) : nul();
  B.bm = nul(); B.bu = nul(); B.bl = nul();
  if (on.bb) { B.bm = sma(c, 20); for (let i = 19; i < c.length; i++) { const m = B.bm[i]; let v = 0; for (let j = i - 19; j <= i; j++) v += (c[j] - m) ** 2; const sd = Math.sqrt(v / 20); B.bu[i] = m + 2 * sd; B.bl[i] = m - 2 * sd; } }
  B.rsi = nul();
  if (on.rsi) { let ag = 0, al = 0;
    for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], g = Math.max(d, 0), l = Math.max(-d, 0);
      if (i <= 14) { ag += g / 14; al += l / 14; if (i === 14) B.rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); }
      else { ag = (ag * 13 + g) / 14; al = (al * 13 + l) / 14; B.rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } }
  B.macd = nul(); B.sig = nul(); B.hist = nul();
  if (on.macd) { const e12 = ema(c, 12), e26 = ema(c, 26); B.macd = c.map((_, i) => i >= 25 ? e12[i] - e26[i] : null); B.sig = ema(B.macd, 9); B.hist = B.macd.map((v, i) => v == null || B.sig[i] == null ? null : v - B.sig[i]); }
  // OBV: 오른 봉은 거래량을 더하고 내린 봉은 뺌. 자료 첫 봉부터 쌓아서 화면을 옮기거나 키워도 값이 그대로
  B.obv = on.obv ? obvArr(c, B.v) : nul(); B.obm = on.obv ? sma(B.obv, OBN) : nul();
  B.vma = on.vol ? sma(B.v, 20) : nul();
  // CMO = (기간 오른 폭 합 − 내린 폭 합) ÷ (둘의 합) × 100
  B.cmo = nul(); if (on.cmo) { const n = cmoN(); for (let i = n; i < c.length; i++) { let u = 0, d = 0; for (let j = i - n + 1; j <= i; j++) { const g = c[j] - c[j - 1]; if (g > 0) u += g; else d -= g; } B.cmo[i] = u + d ? (u - d) / (u + d) * 100 : 0; } }
  // 윌리엄스 %R = (기간 최고가 − 종가) / (기간 최고가 − 기간 최저가) × −100
  B.wr = nul(); B.wsig = [];
  if (on.wr || on.wrs) { const W = set.wr, n = W.n;
    for (let i = n - 1; i < c.length; i++) { let hh = -Infinity, ll = Infinity; for (let j = i - n + 1; j <= i; j++) { hh = Math.max(hh, B.h[j]); ll = Math.min(ll, B.l[j]); } B.wr[i] = hh === ll ? -50 : (hh - c[i]) / (hh - ll) * -100; }
    for (let i = n; i < c.length; i++) { const p = B.wr[i - 1], q = B.wr[i]; if (p == null) continue;
      if (p < W.lo && q >= W.lo) B.wsig.push({ b: i, s: 'B' }); else if (p > W.hi && q <= W.hi) B.wsig.push({ b: i, s: 'S' }); } }
}
function swing(B, last) { // 직전 고점·저점: 좌 5봉, 우 3봉보다 높은(낮은) 봉 중 가장 최근
  let hi = null, lo = null;
  for (let k = last - 3; k >= 5 && (hi == null || lo == null); k--) {
    if (hi == null) { let ok = true; for (let j = k - 5; j <= Math.min(last, k + 3); j++) if (j !== k && B.h[j] > B.h[k]) { ok = false; break; } if (ok) hi = k; }
    if (lo == null) { let ok = true; for (let j = k - 5; j <= Math.min(last, k + 3); j++) if (j !== k && B.l[j] < B.l[k]) { ok = false; break; } if (ok) lo = k; }
  }
  return { hi, lo };
}

/* ===== 차트 ===== */
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
function cssColor(k) { probe.style.color = `var(${k})`; return getComputedStyle(probe).color; } // light-dark() 값을 실제 색으로
const IN = k => (k === 'vol' || !set.hideAll) && !!set.ind[k]; // 지표 숨기기: 거래량만 남김
const LN = k => !(set.ln && set.ln[k] === 0); // 차트 선 켜고 끄기(꺼도 기능은 그대로)
const LINES = [['avg', '평단선'], ['ord', '예약 주문선'], ['sw', '직전 고점·저점 선'], ['cur', '현재가 점선'], ['mk', '내 매수·매도 표시'], ['lim', '상한가·하한가 이름표']];
const ceilTick = p => { const t = tick(p); return Math.ceil(p / t - 1e-9) * t; };
const INo = new Proxy({}, { get: (_, k) => IN(k) });
const IND_ON = () => INo;
function makeChart(cv, wrap, hlEl, infoEl, review) {
  const ch = { B: null, end: 0, vis: 90, sel: -1, marks: [], showDates: review, range: null, rows: {} }; // rows: 겹친 칸 이름표 줄 수
  const ctx = cv.getContext('2d'); const PAD = 3; let AX = 64;
  let W = 0, Hh = 0, panels = [], bw = 8;
  Object.defineProperty(ch, '_geo', { get: () => ({ W, AX, seps: panels.slice(0, -1).map(p => p.y + p.h + 3) }) }); // 점검용
  Object.defineProperty(ch, '_free', { get: () => (panels.find(p => p.fr) || {}).fr }); // 점검용
  const sb = document.createElement('div'), th = document.createElement('i'); sb.className = 'hsb'; sb.title = '잡고 좌우로 밀기'; sb.appendChild(th); wrap.appendChild(sb); let sbDraw = () => {};
  let CC = {}; const css = k => CC[k] || (CC[k] = cssColor(k)); // 색은 그릴 때마다 한 번씩만 읽음
  let skp = false, full = false; // skp: 끄는 동안 화면 밖 칸을 안 그렸음, full: 다음엔 다 그리기
  let raf = 0; const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  function layout() {
    const on = IND_ON(), D = { price: 3, vol: .75, sup: .85 }, ks = [['price']];
    // 아주 낮은 가로 전체 화면(아이폰 사파리 등): 봉 차트에 높이를 몰아줌. 거래량은 얇게, 아래 칸들은 더보기에서 켤 때만
    const low = !review && document.body.classList.contains('fslow'), sub = !low || set.fsSub, B = ch.B;
    const ok = k => on[k] && (k === 'vol' || sub) && (!(k === 'sup' || HOLD[k]) || (B && B.sup)), done = new Set();
    for (const k of SUBS) { if (done.has(k) || !ok(k)) continue; const g = SUBS.filter(x => ok(x) && ovOf(k).includes(x)); g.forEach(x => done.add(x)); ks.push(g); }
    const list = ks.map(g => { const k = g[0]; return { k, ks: g, w: low ? (k === 'price' ? 3 : k === 'vol' && g.length < 2 ? .45 : .6) : (set.ph[k] || Math.max(...g.map(x => D[x] || .7)) * (g.length > 1 ? 1.4 + .1 * (g.length - 2) : 1)) }; });
    const T = ch.topH = topOf(); // 업종·고점·이평 글자가 놓이는 빈 줄
    const bottom = ch.showDates ? 20 : 6; const tot = list.reduce((a, p) => a + p.w, 0); const avail = Hh - bottom - 6 * (list.length - 1) - 4 - T;
    let y = 4 + T; panels = list.map(p => { const h = avail * p.w / tot; const r = { ...p, y, h }; y += h + 6; return r; });
  }
  // 손가락 화면은 오른쪽 위에 전체 화면 버튼이 있어서 글자가 없어도 그만큼 비움
  function topOf() { return Math.max(matchMedia('(hover: none)').matches ? 27 : 0, hlEl.offsetHeight ? hlEl.offsetTop + hlEl.offsetHeight + 1 : 0); }
  const first = () => Math.max(0, Math.ceil(ch.end - (ch.vis - PAD) + 1));
  const xOf = i => (W - AX) - (ch.end - i + PAD - 0.5) * bw;
  function idxAt(x) { return Math.round(ch.end + PAD - 0.5 - ((W - AX) - x) / bw); }
  function line(arr, a, b, ys, color, w = 1.4) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); let on = false; for (let i = a; i <= b; i++) { const v = arr[i]; if (v == null) { on = false; continue; } const x = xOf(i), y = ys(v); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } ctx.stroke(); }
  // 가격 숫자 칸 너비: 지금까지 나온 가장 높은 가격의 자릿수에 맞춤. 화면에 보이는 봉이 아니라 전체로 재서 넘기거나 끌어도 안 흔들림
  let axB = null, axN = -1, axM = 0;
  function axOf(B) {
    const last = Math.min(ch.last ?? B.n - 1, B.n - 1); if (axB !== B || last < axN) { axB = B; axN = -1; axM = 0; } while (axN < last) axM = Math.max(axM, B.h[++axN] || 0); axM = Math.max(axM, B.h[last] || 0); /* 주봉·월봉의 마지막 봉은 하루씩 자람 */
    const m = Math.max(axM * 1.08, ch.ord ? ch.ord.p : 0, ch.avg || 0, ch.peek ? ch.peek.p : 0); // 1.08 = 맨 위 눈금 여유
    ctx.font = 'bold 11px sans-serif'; const w = t => ctx.measureText(t.replace(/\d/g, '8')).width;
    return Math.ceil(Math.max(w(fmtP(m)), w('888.8'), (INo.sup || HOLDK.some(k => INo[k])) && B.sup ? w('-8,888만') : 0)) + 13;
  }
  function axisLabels(p, lo, hi, ys, f) {
    ctx.fillStyle = css('--sub'); ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const n = p.k === 'price' ? 5 : 2;
    for (let k = 0; k <= n; k++) { const v = lo + (hi - lo) * k / n; const y = ys(v); if (y < p.y + 6 || y > p.y + p.h - 6) continue; ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(W - AX, Math.round(y) + .5); ctx.stroke(); ctx.fillText(f(v), W - AX + 5, y); }
  }
  function tag(y, text, bg) { ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = bg; ctx.fillRect(W - AX + 1, y - 8, AX - 2, 16); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, W - AX + 4, y); }
  // 아래 칸 지표 하나. 여럿 겹치면 저마다 제 눈금으로 그리고, 오른쪽 숫자와 기준선은 앞의 것(ax) 하나만
  function drawSub(p, k, ax, B, a, b) {
    const up = css('--up'), dn = css('--dn'), sub = css('--sub'), many = p.ks.length > 1;
    const lab = (t, c) => { ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; const w = ctx.measureText(t).width; if (many) { wrapRow(p, w + 19); ctx.fillStyle = css('--bg'); ctx.globalAlpha = .75; ctx.fillRect(p.lx - 2, p.ty + 1, w + 6, 13); ctx.globalAlpha = 1; } ctx.fillStyle = many && c ? c : sub; ctx.fillText(t, p.lx, p.ty + 2); p.labs.push({ k, x: p.lx, y: p.ty, w }); const cx = p.lx + w + 11, cy = p.ty + 8; p.xs.push({ k, x: cx, y: cy }); ctx.save(); ctx.fillStyle = css('--bg'); ctx.strokeStyle = sub; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - 2.8, cy - 2.8); ctx.lineTo(cx + 2.8, cy + 2.8); ctx.moveTo(cx + 2.8, cy - 2.8); ctx.lineTo(cx - 2.8, cy + 2.8); ctx.stroke(); ctx.restore(); p.lx += w + 29; };
    let ly = -99; const num = (t, y) => { const d = y - ly; if (many && Math.abs(d) < 10) { if (Math.abs(d) < 5) return; y = ly + (d < 0 ? -10 : 10); } ly = y; ctx.fillStyle = sub; ctx.textBaseline = 'middle'; ctx.fillText(t, W - AX + 5, y); }; // 겹친 칸이 낮으면 살짝 벌리고, 아주 붙으면 하나만
    if (k === 'vol') {
      let hi = 0; for (let i = a; i <= b; i++) hi = Math.max(hi, B.v[i]); hi = hi || 1;
      const ys = v => p.y + p.h - v / hi * p.h * .95; const cw = Math.max(1, bw * .7);
      for (let i = a; i <= b; i++) { const c = B.c[i], o = B.o[i]; ctx.fillStyle = (c > o || (c === o && i > 0 && c >= B.c[i - 1])) ? up : dn; ctx.globalAlpha = .55; const y = ys(B.v[i]); ctx.fillRect(xOf(i) - cw / 2, y, cw, p.y + p.h - y); }
      ctx.globalAlpha = 1; line(B.vma, a, b, ys, sub, 1);
      lab(p.ks.length > 4 ? '거래량' : '거래량 ' + won(hi));
    } else if (k === 'rsi') {
      const ys = v => p.y + p.h - v / 100 * p.h;
      if (ax) { ctx.fillStyle = 'rgba(124,58,237,.06)'; ctx.fillRect(0, ys(70), W - AX, ys(30) - ys(70));
      ctx.strokeStyle = css('--line'); for (const v of [30, 70]) { ctx.beginPath(); ctx.moveTo(0, ys(v)); ctx.lineTo(W - AX, ys(v)); ctx.stroke(); num(v, ys(v)); } }
      line(B.rsi, a, b, ys, colOf('rsi'), 1.4); lab(p.ks.length > 4 ? 'RSI' : 'RSI 14', colOf('rsi'));
    } else if (k === 'macd') {
      let lo = 0, hi = 0; for (let i = a; i <= b; i++) for (const v of [B.macd[i], B.sig[i], B.hist[i]]) if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const r = (hi - lo) || 1; const ys = v => p.y + p.h - (v - lo) / r * p.h * .92 - p.h * .04; const cw = Math.max(1, bw * .6);
      ctx.strokeStyle = css('--line'); ctx.beginPath(); ctx.moveTo(0, ys(0)); ctx.lineTo(W - AX, ys(0)); ctx.stroke();
      for (let i = a; i <= b; i++) { const v = B.hist[i]; if (v == null) continue; ctx.fillStyle = v >= 0 ? up : dn; ctx.globalAlpha = .45; ctx.fillRect(xOf(i) - cw / 2, Math.min(ys(v), ys(0)), cw, Math.abs(ys(v) - ys(0))); }
      ctx.globalAlpha = 1; line(B.macd, a, b, ys, colOf('macd'), 1.3); line(B.sig, a, b, ys, '#0ea5e9', 1.1);
      lab(p.ks.length > 4 ? 'MACD' : 'MACD 12,26,9', colOf('macd'));
    } else if (k === 'obv') {
      let lo = Infinity, hi = -Infinity; for (let i = a; i <= b; i++) for (const v of [B.obv[i], B.obm[i]]) if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
      const r = (hi - lo) || 1; const ys = v => p.y + p.h - (v - lo) / r * p.h * .8 - p.h * .04;
      line(B.obm, a, b, ys, sub, 1); line(B.obv, a, b, ys, colOf('obv'), 1.4);
      lab('OBV', colOf('obv')); // 숫자는 정보 칸의 "지표 숫자"에
    } else if (k === 'wr') {
      const ys = v => p.y + p.h - (v + 100) / 100 * p.h * .9 - p.h * .05;
      if (ax) { ctx.fillStyle = 'rgba(13,148,136,.06)'; ctx.fillRect(0, ys(set.wr.hi), W - AX, ys(set.wr.lo) - ys(set.wr.hi));
      ctx.strokeStyle = css('--line'); for (const v of [set.wr.hi, set.wr.lo]) { ctx.beginPath(); ctx.moveTo(0, ys(v)); ctx.lineTo(W - AX, ys(v)); ctx.stroke(); num(v, ys(v)); } }
      line(B.wr, a, b, ys, colOf('wr'), 1.4); lab(p.ks.length > 4 ? '%R' : `%R ${set.wr.n}`, colOf('wr'));
    } else if (k === 'sup') {
      const ks = ['fr', 'in', 'pe']; const cum = {}; let lo = 0, hi = 0;
      for (const k of ks) { let s = 0; cum[k] = []; for (let i = a; i <= b; i++) { s += B[k][i]; cum[k][i] = s; lo = Math.min(lo, s); hi = Math.max(hi, s); } }
      const r = (hi - lo) || 1; const ys = v => p.y + p.h - (v - lo) / r * p.h * .88 - p.h * .06;
      ctx.strokeStyle = css('--line'); ctx.beginPath(); ctx.moveTo(0, ys(0)); ctx.lineTo(W - AX, ys(0)); ctx.stroke();
      for (const k of ks) line(cum[k], a, b, ys, SUPC[k], 1.5);
      if (ax) { ctx.fillStyle = sub; ctx.textBaseline = 'middle'; ctx.fillText(won(hi), W - AX + 5, Math.max(ys(hi), p.y + 7)); ctx.fillText(won(lo), W - AX + 5, Math.min(ys(lo), p.y + p.h - 7)); }
      if (many) { wrapRow(p, 124); } lab(many ? '수급' : '수급 누적 순매수(화면 첫 봉부터)');
      let x = many ? p.lx - 4 : 4; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.font = 'bold 11px sans-serif'; for (const [k, t] of [['fr', '외인'], ['in', '기관'], ['pe', '개인']]) { ctx.fillStyle = SUPC[k]; ctx.fillText(t, x, p.ty + (many ? 2 : 15)); x += ctx.measureText(t).width + (many ? 5 : 10); } if (many) p.lx = x + 5;
    } else if (k === 'cmo') { // ±50 바깥은 많이 오르고 많이 내린 자리
      const ys = v => p.y + p.h - (v + 100) / 200 * p.h * .92 - p.h * .04;
      if (ax) { ctx.fillStyle = rgba(colOf('cmo'), .06); ctx.fillRect(0, ys(50), W - AX, ys(-50) - ys(50)); ctx.strokeStyle = css('--line'); for (const v of [50, 0, -50]) { ctx.beginPath(); ctx.moveTo(0, ys(v)); ctx.lineTo(W - AX, ys(v)); ctx.stroke(); if (!v && p.h < 56) continue; num(v, ys(v)); } }
      line(B.cmo, a, b, ys, colOf('cmo'), 1.4); lab(p.ks.length > 4 ? 'CMO' : 'CMO ' + cmoN(), colOf('cmo'));
    } else if (HOLD[k]) { // 보유 수량: 0 = 600거래일 전
      let lo = Infinity, hi = -Infinity; for (let i = a; i <= b; i++) { lo = Math.min(lo, B[k][i]); hi = Math.max(hi, B[k][i]); }
      const r = (hi - lo) || 1; const ys = v => p.y + p.h - (v - lo) / r * p.h * .76 - p.h * .06;
      const z = B.h0[k]; if (lo < z && hi > z) { ctx.strokeStyle = css('--line'); ctx.beginPath(); ctx.moveTo(0, ys(z)); ctx.lineTo(W - AX, ys(z)); ctx.stroke(); }
      line(B[k], a, b, ys, colOf(k), 1.5);
      if (ax) { const f = v => won(v - z), y2 = Math.min(ys(lo), p.y + p.h - 7); num(f(hi), Math.min(Math.max(ys(hi), p.y + 7), y2 - 13)); num(f(lo), y2); }
      lab(many ? subT(k).replace(' 수량', '') : subT(k) + ' (어림)', colOf(k));
    }
  }
  function wrapRow(p, w) { if (p.lx > 4 && p.lx + w > W - AX - 2) { p.lx = 4; p.ty += 15; p.row++; } }
  function freeBtn(p) { wrapRow(p, 36); const x = p.lx, w = 34, y = p.ty; ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = css('--bg'); ctx.strokeStyle = css('--sub'); ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + .5, y + 1.5, w, 15, 5) : ctx.rect(x + .5, y + 1.5, w, 15); ctx.fill(); ctx.stroke(); ctx.fillStyle = css('--ink'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('풀기', x + w / 2 + .5, y + 9.5); ctx.textAlign = 'left'; p.fr = { x, y, w }; }
  function draw() {
    const B = ch.B; if (!B) return; CC = {};
    const dpr = window.devicePixelRatio || 1; W = cv.clientWidth; /* 오른쪽 버튼 칸(--sc)은 뺀 너비 */ Hh = wrap.clientHeight - sb.offsetHeight; if (!W || Hh <= 0) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, Hh);
    AX = axOf(B); if (ch.axW !== AX) { ch.axW = AX; wrap.style.setProperty('--ax', AX + 'px'); }
    layout(); bw = (W - AX) / ch.vis;
    const a = first(), b = Math.min(ch.end, B.n - 1); const up = css('--up'), dn = css('--dn'), ink = css('--ink'), sub = css('--sub');
    // 차트를 길게 늘렸을 때: 끌거나 확대하는 동안에는 화면에 보이는 칸만 그림(i128). 손을 떼거나 화면을 내리면 모두 그림
    const live = !full && (ptrs.size > 0 || !!sd), wt = live ? wrap.getBoundingClientRect().top : 0; skp = full = false;
    for (const p of panels) {
      if (live && p.k !== 'price' && (wt + p.y > innerHeight + 16 || wt + p.y + p.h < -16)) { skp = true; continue; }
      ctx.save(); ctx.beginPath(); ctx.rect(0, p.y, W, p.h); ctx.clip();
      { // 달마다(월봉은 해마다) 번갈아 배경 톤
        let st = a; const key = i => B.tf === 'Y' ? 0 : B.tf === 'M' ? Math.floor(B.t1[i] / 1e4) : Math.floor(B.t1[i] / 1e4) * 12 + Math.floor(B.t1[i] / 100) % 100;
        ctx.fillStyle = 'rgba(120,130,145,.08)';
        for (let i = a; i <= b + 1; i++) { if (i <= b && key(i) === key(st)) continue; if (key(st) % 2) { const x1 = xOf(st) - bw / 2, x2 = xOf(i - 1) + bw / 2; ctx.fillRect(x1, p.y, x2 - x1, p.h); } st = i; }
      }
      ctx.fillStyle = sub; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      if (p.k === 'price') {
        // 일주일 눈금(i129): 일봉에서 주가 바뀌는 자리에 바닥 짧은 선. 봉이 촘촘하면(간격 3px 미만) 숨김
        const wk = B.tf === 'D' && bw >= 3;
        if (wk) { ctx.save(); ctx.strokeStyle = sub; ctx.globalAlpha = .75; ctx.lineWidth = 1; ctx.beginPath(); for (let i = Math.max(a, 1); i <= b; i++) if (weekKey(B.t1[i]) !== weekKey(B.t1[i - 1])) { const x = Math.round(xOf(i) - bw / 2) + .5; ctx.moveTo(x, p.y + p.h - 7); ctx.lineTo(x, p.y + p.h); } ctx.stroke(); ctx.restore(); }
        let lo = Infinity, hi = -Infinity;
        for (let i = a; i <= b; i++) { lo = Math.min(lo, B.l[i]); hi = Math.max(hi, B.h[i]); for (const n of MAS) if (IN('ma' + n) && B.ma[n][i] != null) { lo = Math.min(lo, B.ma[n][i]); hi = Math.max(hi, B.ma[n][i]); } if (INo.bb && B.bu[i] != null) { lo = Math.min(lo, B.bl[i]); hi = Math.max(hi, B.bu[i]); } }
        // 평단은 비율에 안 넣음(12-24 정 님): 멀리 있으면 점선은 화면 밖, 숫자만 오른쪽 위(아래)에
        if (ch.ord) { lo = Math.min(lo, ch.ord.p); hi = Math.max(hi, ch.ord.p); }
        if (ch.peek && ch.end >= B.n - 1) { lo = Math.min(lo, ch.peek.p); hi = Math.max(hi, ch.peek.p); }
        const pad = (hi - lo) * .07 || hi * .05; lo -= pad; hi += Math.max(pad, (hi - lo) * 15 / Math.max(60, p.h)); // 맨 위 봉의 % 글자가 안 잘리게
        const ys = v => p.y + p.h - (v - lo) / (hi - lo) * p.h; p.ys = ys; p.lo = lo; p.hi = hi;
        axisLabels(p, lo, hi, ys, fmtP);
        if (INo.vp) { // 매물대: 화면에 보이는 봉의 거래량을 가격대별로 나눠 쌓음
          const N = vpN(), bins = new Array(N).fill(0), bh = (hi - lo) / N;
          for (let i = a; i <= b; i++) { const b0 = clamp(Math.floor((B.l[i] - lo) / bh), 0, N - 1), b1 = clamp(Math.floor((B.h[i] - lo) / bh), 0, N - 1); const per = B.v[i] / (b1 - b0 + 1); for (let k = b0; k <= b1; k++) bins[k] += per; }
          const mx = Math.max(...bins) || 1, maxW = (W - AX) * .28, cb = clamp(Math.floor((B.c[Math.min(b, B.n - 1)] - lo) / bh), 0, N - 1);
          for (let k = 0; k < N; k++) { const w = bins[k] / mx * maxW, y1 = ys(lo + (k + 1) * bh), y2 = ys(lo + k * bh); ctx.fillStyle = k === cb ? 'rgba(255,180,0,.45)' : rgba(colOf('vp'), bins[k] === mx ? .5 : .25); ctx.fillRect(W - AX - w, y1 + 1, w, Math.max(1, y2 - y1 - 2)); }
        }
        if (INo.bb) { const bc = colOf('bb'); ctx.fillStyle = rgba(bc, .07); ctx.beginPath(); let st = false; for (let i = a; i <= b; i++) if (B.bu[i] != null) { st ? ctx.lineTo(xOf(i), ys(B.bu[i])) : ctx.moveTo(xOf(i), ys(B.bu[i])); st = true; } for (let i = b; i >= a; i--) if (B.bl[i] != null) ctx.lineTo(xOf(i), ys(B.bl[i])); ctx.fill(); line(B.bu, a, b, ys, bc, 1); line(B.bl, a, b, ys, bc, 1); line(B.bm, a, b, ys, rgba(bc, .6), 1); }
        const cw = Math.max(1, bw * .7);
        for (let i = a; i <= b; i++) {
          const o = B.o[i], c = B.c[i], pv = i > 0 ? B.c[i - 1] : o; const col = B.ht && B.ht[i] ? '#9aa4b1' : c > o ? up : c < o ? dn : (c >= pv ? up : dn);
          const x = xOf(i); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, ys(B.h[i])); ctx.lineTo(Math.round(x) + .5, ys(B.l[i])); ctx.stroke();
          const y1 = ys(Math.max(o, c)), y2 = ys(Math.min(o, c)); ctx.fillRect(x - cw / 2, y1, cw, Math.max(1, y2 - y1));
        }
        for (const n of MAS) if (IN('ma' + n)) line(B.ma[n], a, b, ys, MC(n), 1.3);
        if (B.lim && LN('lim')) { // 상한가·하한가 이름표(일봉만). 붙어 있으면 겹치지 않게 건너뜀
          ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const mk = new Set((LN('mk') ? ch.marks : []).map(m => m.b + m.s)); const lastX = { 1: -1e9, '-1': -1e9 };
          for (let i = a; i <= b; i++) { const L = B.lim[i]; if (!L) continue; const x = xOf(i), t = L > 0 ? '상한가' : '하한가', tw = ctx.measureText(t).width + 6; if (x - lastX[L] < tw + 2) continue; lastX[L] = x;
            const off = mk.has(i + (L > 0 ? 'S' : 'B')) ? 34 : 4; let y = L > 0 ? ys(B.h[i]) - off - 8 : ys(B.l[i]) + off + 8; y = clamp(y, p.y + 8, p.y + p.h - 8);
            ctx.fillStyle = L > 0 ? up : dn; ctx.fillRect(x - tw / 2, y - 7, tw, 14); ctx.fillStyle = '#fff'; ctx.fillText(t, x, y + .5); }
          ctx.textAlign = 'left'; }
        if (INo.wrs) for (const m of B.wsig) { // %R 신호: 속이 빈 화살표
          const i = m.b; if (i < a || i > b) continue; const x = xOf(i), s = Math.max(4, Math.min(7, bw * .5)); ctx.strokeStyle = m.s === 'B' ? up : dn; ctx.lineWidth = 1.6; ctx.beginPath();
          if (m.s === 'B') { const y = ys(B.l[i]) + 5; ctx.moveTo(x, y); ctx.lineTo(x - s, y + s * 1.5); ctx.lineTo(x + s, y + s * 1.5); }
          else { const y = ys(B.h[i]) - 5; ctx.moveTo(x, y); ctx.lineTo(x - s, y - s * 1.5); ctx.lineTo(x + s, y - s * 1.5); }
          ctx.closePath(); ctx.stroke();
        }
        if (ch.peek && ch.end >= B.n - 1) { // 상한가 다음 날 시가만 미리 표시
          const x = xOf(B.n), y = ys(ch.peek.p), col = ch.peek.r >= 0 ? up : dn; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - Math.max(4, cw / 2), y); ctx.lineTo(x + Math.max(4, cw / 2), y); ctx.stroke();
          ctx.font = 'bold 11px sans-serif'; const t = '시가 ' + pc(ch.peek.r), tw = ctx.measureText(t).width + 8, tx = Math.min(x - tw / 2, W - AX - tw - 2); const ty = clamp(y + 6, p.y + 2, p.y + p.h - 18); ctx.fillStyle = col; ctx.fillRect(tx, ty, tw, 16); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, tx + 4, ty + 8); }
        if (ch.avg && LN('avg')) { const y = ys(ch.avg); ctx.strokeStyle = 'rgba(217,70,239,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W - AX, y); ctx.stroke(); ctx.setLineDash([]); }
        // 매매 지점(복기 화면)
        for (const m of LN('mk') ? ch.marks : []) {
          const i = m.b; if (i < a || i > b) continue; const x = xOf(i); ctx.globalAlpha = m.cur ? 1 : .35; const s = Math.max(5, Math.min(9, bw * .6));
          ctx.fillStyle = m.s === 'B' ? up : dn; ctx.beginPath();
          if (m.s === 'B') { const y = ys(B.l[i]) + 6; ctx.moveTo(x, y); ctx.lineTo(x - s, y + s * 1.4); ctx.lineTo(x + s, y + s * 1.4); }
          else { const y = ys(B.h[i]) - 6; ctx.moveTo(x, y); ctx.lineTo(x - s, y - s * 1.4); ctx.lineTo(x + s, y - s * 1.4); }
          ctx.fill();
          if (m.lbl) { ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = m.s === 'B' ? 'top' : 'bottom';
            const t = m.s === 'B' ? '매수' : '매도', tw = ctx.measureText(t).width + 8, ty = m.s === 'B' ? ys(B.l[i]) + 8 + s * 1.4 : ys(B.h[i]) - 8 - s * 1.4 - 15;
            ctx.fillRect(x - tw / 2, ty, tw, 15); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, ty + 8); ctx.textAlign = 'left'; }
          ctx.globalAlpha = 1;
        }
        for (const [R, k] of [[ch.wide, .07], [ch.range, .17]]) if (R) { ctx.fillStyle = `rgba(255,180,0,${k})`; const x1 = xOf(R[0]) - bw / 2, x2 = xOf(R[1]) + bw / 2; ctx.fillRect(x1, p.y, x2 - x1, p.h); } // 연한 칸 = 지켜본 날까지 판 전체, 진한 칸 = 산 날부터 판 날까지
        // 직전 고점·저점
        const last = Math.min(ch.hlAt ?? ch.last ?? B.n - 1, B.n - 1); const cur = B.c[last]; const sw = swing(B, last); let hl = '';
        ctx.setLineDash([4, 4]);
        if (sw.hi != null) { const y = ys(B.h[sw.hi]); ctx.strokeStyle = up; if (LN('sw')) { ctx.beginPath(); ctx.moveTo(Math.max(0, xOf(sw.hi)), y); ctx.lineTo(W - AX, y); ctx.stroke(); } hl += `<span><i class="hlp">직전</i>고점 ${fmtP(B.h[sw.hi])} <b class="${cl(B.h[sw.hi] / cur - 1)}">${pc(B.h[sw.hi] / cur - 1, 1)}</b></span>`; }
        if (sw.lo != null) { const y = ys(B.l[sw.lo]); ctx.strokeStyle = dn; if (LN('sw')) { ctx.beginPath(); ctx.moveTo(Math.max(0, xOf(sw.lo)), y); ctx.lineTo(W - AX, y); ctx.stroke(); } hl += `<span><i class="hlp">직전</i>저점 ${fmtP(B.l[sw.lo])} <b class="${cl(B.l[sw.lo] / cur - 1)}">${pc(B.l[sw.lo] / cur - 1, 1)}</b></span>`; }
        ctx.setLineDash([]);
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        if (LN('sw') && sw.hi != null && sw.hi >= a) { ctx.fillStyle = up; ctx.textBaseline = 'bottom'; ctx.fillText(pc(B.h[sw.hi] / cur - 1, 1), xOf(sw.hi), ys(B.h[sw.hi]) - 3); }
        if (LN('sw') && sw.lo != null && sw.lo >= a) { ctx.fillStyle = dn; const y = ys(B.l[sw.lo]) + 3, floor = p.y + p.h - (wk ? 8 : 0), cut = y + 10 > floor; ctx.textBaseline = cut ? 'bottom' : 'top'; ctx.textAlign = cut ? 'right' : 'center'; ctx.fillText(pc(B.l[sw.lo] / cur - 1, 1), xOf(sw.lo) - (cut ? 5 : 0), cut ? floor - 1 : y); ctx.textAlign = 'center'; } // 칸이 낮아 아래가 잘리면 봉 왼쪽에
        if (ch.sel >= 0 && ch.sel <= last && ch.sel >= a) { // 십자선 봉의 고가·저가까지 지금 가격에서 몇 %
          const i = ch.sel, x = xOf(i), pill = (t, y, col, above) => { ctx.font = 'bold 11px sans-serif'; const tw = ctx.measureText(t).width + 8, yy = clamp(above ? y - 19 : y + 3, p.y + 1, p.y + p.h - 17); ctx.fillStyle = col; ctx.fillRect(x - tw / 2, yy, tw, 16); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t, x, yy + 8); };
          ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
          if (B.h[i] > cur) { const y = ys(B.h[i]); ctx.strokeStyle = up; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(W - AX, y); ctx.stroke(); }
          if (B.l[i] < cur) { const y = ys(B.l[i]); ctx.strokeStyle = dn; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(W - AX, y); ctx.stroke(); }
          ctx.setLineDash([]);
          if (B.h[i] > cur) pill(pc(B.h[i] / cur - 1, 1), ys(B.h[i]), up, true);
          if (B.l[i] < cur) pill(pc(B.l[i] / cur - 1, 1), ys(B.l[i]), dn, false);
          const cy0 = ys(cur), at = y => clamp(Math.abs(y - cy0) < 17 ? (y < cy0 ? cy0 - 17 : cy0 + 17) : y, p.y + 9, p.y + p.h - 9); // 오른쪽 가격 칸에도(정보창에 가려도 보이게)
          if (B.h[i] > cur) tag(at(ys(B.h[i])), pc(B.h[i] / cur - 1, 1), up);
          if (B.l[i] < cur) tag(at(ys(B.l[i])), pc(B.l[i] / cur - 1, 1), dn);
          ctx.textAlign = 'center';
        }
        ctx.textAlign = 'left';
        for (const o of LN('ord') ? ch.ords || [] : []) { const y = ys(o.p), col = o.s === 'B' ? up : dn; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W - AX, y); ctx.stroke(); ctx.setLineDash([]);
          ctx.font = 'bold 12px sans-serif'; const t = (o.s === 'B' ? '예약 매수 ' : '예약 매도 ') + fmtP(o.p), tw = ctx.measureText(t).width + 10; ctx.fillStyle = col; ctx.fillRect(8, y - 9, tw, 18); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(t, 13, y); }
        const ma = MAS.filter(n => IN('ma' + n)).map(n => `<span style="color:${MC(n)}">${n}</span>`).join('');
        { const h = (ch.sec && set.secH && G && G.sk ? `<span class="secl">${esc(ch.sec)}</span>` : '') + hl + (bak ? '' : ma) + clrHtml(); if (h !== ch._hl) hlEl.innerHTML = ch._hl = h; } // 같으면 그대로 둬야 누르는 중에 안 바뀜
        drawDr(p);
        const ly = ys(cur); if (LN('cur')) { ctx.setLineDash([2, 3]); ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W - AX, ly); ctx.stroke(); ctx.setLineDash([]); }
        tag(ly, fmtP(cur), B.c[last] >= (B.c[last - 1] ?? cur) ? up : dn);
        if (ch.avg && LN('avg')) { // 평단 라벨은 오른쪽 가격축 칸에(현재가 라벨과 겹치면 비켜서)
          let y = ys(ch.avg); if (Math.abs(y - ly) < 26) y = y <= ly ? ly - 26 : ly + 26; y = clamp(y, p.y + 13, p.y + p.h - 13); const off = ch.avg > p.hi ? ' ▲' : ch.avg < p.lo ? ' ▼' : ''; if (Math.abs(y - ly) < 21) y = y < p.y + p.h / 2 ? ly + 21 : ly - 21;
          ctx.fillStyle = '#c026d3'; ctx.fillRect(W - AX + 1, y - 13, AX - 2, 26); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
          ctx.font = 'bold 9px sans-serif'; ctx.fillText('평단' + off, W - AX + 4, y - 6); ctx.font = 'bold 11px sans-serif'; ctx.fillText(fmtP(ch.avg), W - AX + 4, y + 6); }
      } else { p.lx = 4; p.labs = []; p.xs = []; p.fr = null; const ax = p.ks.find(k => k !== 'vol'); const many = p.ks.length > 1, y0 = p.y, h0 = p.h; const top = 15 * (ch.rows[p.k] || 1); if (many && h0 >= top + 14) { p.y += top; p.h -= top; } p.ty = y0; p.row = 1; for (const k of p.ks) drawSub(p, k, k === ax, B, a, b); p.y = y0; p.h = h0; if (many) { freeBtn(p); if ((ch.rows[p.k] || 1) !== p.row) { ch.rows[p.k] = p.row; req(); } } }
      // 십자선 가로줄과 가격(가격 칸에서만)
      if (p.k === 'price' && ch.sel >= 0 && ch.cy != null && ch.cy >= p.y && ch.cy <= p.y + p.h) { ctx.strokeStyle = ink; ctx.globalAlpha = .45; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(0, ch.cy); ctx.lineTo(W - AX, ch.cy); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        const lo = p.lo, hi = p.hi; tag(ch.cy, fmtP(lo + (p.y + p.h - ch.cy) / p.h * (hi - lo)), '#475569'); }
      // 선택한 봉 세로선
      if (ch.sel >= a && ch.sel <= b) { ctx.strokeStyle = ink; ctx.globalAlpha = .55; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xOf(ch.sel), p.y); ctx.lineTo(xOf(ch.sel), p.y + p.h); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
      ctx.restore();
      if (p !== panels[panels.length - 1]) { ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, p.y + p.h + 3); ctx.lineTo(W, p.y + p.h + 3); ctx.stroke(); ctx.fillStyle = sub; ctx.globalAlpha = .5; (matchMedia('(hover: none)').matches ? ctx.fillRect((W - AX) / 2 - 22, p.y + p.h + .5, 44, 5) : ctx.fillRect((W - AX) / 2 - 14, p.y + p.h + 1.5, 28, 3)); ctx.globalAlpha = 1; }
    }
    if (ld && ld.on) { // 끌고 있는 지표 이름과 놓을 칸
      const T = dropAt(ld.y), c = '#d97706'; if (T && T.p) { ctx.fillStyle = 'rgba(245,158,11,.16)'; ctx.fillRect(0, T.p.y, W - AX, T.p.h); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(1, T.p.y + 1, W - AX - 2, T.p.h - 2); }
      const t = subT(ld.k) + (T ? T.p ? ' 여기에 겹치기' : ' 따로 떼기' : ''); ctx.font = 'bold 13px sans-serif'; const w = ctx.measureText(t).width + 18, x = clamp(ld.x - 20, 2, W - AX - w - 2), y = clamp(ld.y - 36, 2, Hh - 28); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, 26, 8) : ctx.rect(x, y, w, 26); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + 9, y + 13.5); }
    ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(W - AX + .5, 0); ctx.lineTo(W - AX + .5, Hh); ctx.stroke();
    if (ch.showDates) { // 날짜 축(복기 때만)
      ctx.fillStyle = sub; ctx.font = '11px sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'center';
      const step = Math.max(1, Math.ceil(80 / bw)); const tfOf = B.tf; for (let i = a - (a % step); i <= b; i += step) { if (i < a) continue; ctx.fillText(tfOf === 'Y' ? dstr(B.t1[i]).slice(0, 4) : tfOf === 'M' ? dstr(B.t1[i]).slice(0, 7) : dstr(B.t1[i]).slice(2), xOf(i), Hh - 3); }
    }
    if (ch.sel >= 0) { // 십자선이 켜진 동안: 이 띠를 끌면 차트가 넘어감
      const y0 = ch.showDates ? Hh - 42 : Hh - 24; ctx.fillStyle = css('--bg'); ctx.globalAlpha = .9; ctx.fillRect(0, y0, W - AX, 20); ctx.globalAlpha = 1; ctx.strokeStyle = css('--line'); ctx.strokeRect(.5, y0 + .5, W - AX - 1, 19);
      ctx.fillStyle = sub; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('◀  여기를 끌면 차트 넘기기  ▶', (W - AX) / 2, y0 + 10); ctx.textAlign = 'left'; }
    showInfo(); sbDraw(); const T = topOf(); if (T !== ch.topH && !ch.reT) { ch.reT = 1; draw(); ch.reT = 0; } // 글자 줄 수가 바뀌었으면 한 번 다시
  }
  // 정보 칸: 다섯 줄만. ⌃로 한 줄로 접고(기억함), 나머지 숫자는 "지표 숫자"를 눌러야 나옴
  const icS = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`, icU = icS('M5 15l7-7 7 7'), icD = icS('M5 9l7 7 7-7'), icX = icS('M6 6l12 12M18 6 6 18');
  let ifH = '', ifP = null, ifD = null; // ifP = 끌어서 놓은 자리(없으면 알아서 비켜남). ×로 끄거나 새 판이면 처음처럼
  const icG = '<svg class="grip" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.2"/><circle cx="6" cy="2" r="1.2"/><circle cx="2" cy="7" r="1.2"/><circle cx="6" cy="7" r="1.2"/><circle cx="2" cy="12" r="1.2"/><circle cx="6" cy="12" r="1.2"/></svg>';
  infoEl.addEventListener('pointerdown', e => { if (e.target.closest('button') || !e.target.closest('.hd')) return; e.stopPropagation(); e.preventDefault(); infoEl.setPointerCapture(e.pointerId); ifD = { id: e.pointerId, x: e.clientX - infoEl.offsetLeft, y: e.clientY - infoEl.offsetTop, x0: e.clientX, y0: e.clientY }; });
  infoEl.addEventListener('pointermove', e => { if (!ifD || ifD.id !== e.pointerId) return; e.stopPropagation(); if (!ifD.mv && Math.hypot(e.clientX - ifD.x0, e.clientY - ifD.y0) < 4) return; ifD.mv = 1; ifP = { x: e.clientX - ifD.x, y: e.clientY - ifD.y }; showInfo(); });
  for (const t of ['pointerup', 'pointercancel']) infoEl.addEventListener(t, e => { if (ifD && ifD.id === e.pointerId) { ifD = null; e.stopPropagation(); } });
  infoEl.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'x') { ifP = null; ch.sel = -1; ch.cy = null; } else if (a === 'f') { set.ifo = set.ifo ? 0 : 1; save(); } else { set.imr = set.imr ? 0 : 1; save(); } req(); });
  function showInfo() {
    const B = ch.B, i = ch.sel; if (!B || i < 0 || i >= B.n || i < first() || i > ch.end) { infoEl.hidden = true; return; }
    const pv = i > 0 ? B.c[i - 1] : B.o[i], last = ch.last ?? B.n - 1, fold = !!set.ifo;
    const nm = review ? (B.t0[i] === B.t1[i] ? dstr(B.t1[i]) : dstr(B.t0[i]) + '~' + dstr(B.t1[i]).slice(5)) : (i === last ? '현재 봉' : (last - i) + '봉 전');
    const bt = (a, t, ic) => `<button class="ib2" type="button" data-a="${a}" aria-label="${t}" title="${t}">${ic}</button>`, end = bt('f', fold ? '펼치기' : '접기', fold ? icD : icU) + bt('x', '십자선 끄기', icX);
    const r = (k, v, c = '', q = 0) => `<tr><td>${k}</td><td>${v}</td><td class="${cl(q)}">${c}</td></tr>`, pr = v => r3(v / pv - 1), r3 = v => [pc(v), v];
    let h;
    if (fold) h = `<div class="hd" title="잡고 끌면 옮겨져요">${icG}<b>${nm}</b><span>종가 ${fmtP(B.c[i])} <i class="${cl(B.c[i] / pv - 1)}">${pc(B.c[i] / pv - 1)}</i></span>${end}</div>`;
    else {
      h = `<div class="hd" title="잡고 끌면 옮겨져요">${icG}<b>${nm}</b>${end}</div><table>` + [['시가', 'o'], ['고가', 'h'], ['저가', 'l'], ['종가', 'c']].map(([t, k]) => r(t, fmtP(B[k][i]), ...pr(B[k][i]))).join('') + r('거래량', fmt(B.v[i])); let m = '';
      if (set.imr) {
        for (const n of MAS) if (IN('ma' + n) && B.ma[n][i] != null) { const g = B.c[i] / B.ma[n][i] - 1; m += r(`<i style="color:${MC(n)}">■</i> ${n}이평`, fmtP(B.ma[n][i]), '이격 ' + pc(g, 1), g); }
        if (INo.bb && B.bu[i] != null) m += r('BB 상단', fmtP(B.bu[i])) + r('BB 중간', fmtP(B.bm[i])) + r('BB 하단', fmtP(B.bl[i]));
        if (INo.rsi && B.rsi[i] != null) m += r('RSI', B.rsi[i].toFixed(1));
        if ((INo.wr || INo.wrs) && B.wr[i] != null) m += r('%R', B.wr[i].toFixed(1));
        if (INo.macd && B.macd[i] != null) m += r('MACD', B.macd[i].toFixed(1), '신호 ' + (B.sig[i] ?? 0).toFixed(1));
        if (INo.obv && B.obv[i] != null) m += r('OBV', won(B.obv[i]));
        if (INo.cmo && B.cmo[i] != null) m += r('CMO', B.cmo[i].toFixed(1));
        if (B.sup) for (const k of HOLDK) if (INo[k]) m += r(subT(k).replace(' 수량', ''), won(B[k][i] - B.h0[k]) + '주');
        if (B.sup) for (const [k, t] of [['fr', '외인'], ['in', '기관'], ['pe', '개인']]) m += r(t, `<i class="${cl(B[k][i])}">${won(B[k][i])}</i>`);
        m = m ? '<tr class="sp"><td colspan="3"></td></tr>' + m : '<tr class="no"><td colspan="3">켜 둔 지표가 없어요</td></tr>';
      }
      h += m + `</table><button class="mr" type="button" data-a="m">지표 숫자 ${set.imr ? icU : icD}</button>`;
    }
    if (h !== ifH) infoEl.innerHTML = ifH = h; infoEl.hidden = false; infoEl.classList.toggle('fold', fold); infoEl.classList.toggle('right', !ifP && xOf(i) < (W - AX) / 2); infoEl.style.left = '';
    if (ifP) { const x = clamp(ifP.x, 2, Math.max(2, W - AX - infoEl.offsetWidth - 2)), y = clamp(ifP.y, 2, Math.max(2, Hh - infoEl.offsetHeight - 2)); infoEl.style.left = x + 'px'; infoEl.style.top = y + 'px'; return; }
    // 십자선 가로줄이 칸에 닿으면 16px 떨어진 아래로(자리가 없으면 위로) 비켜남
    const P = panels[0], H = infoEl.offsetHeight, t0 = P.y + 4, cy = ch.cy, mx = Hh - 28 - H, hit = cy != null && cy > t0 - 3 && cy < t0 + H + 3;
    infoEl.style.top = Math.max(2, !hit ? Math.min(t0, Math.max(2, Hh - 4 - H)) : cy + 16 <= mx ? cy + 16 : cy - 16 - H >= 2 ? cy - 16 - H : t0) + 'px';
  }
  /* ----- 차트 도구(그리기) -----
     ch.dr = 그린 것 목록. 하나 = {t, i, p, j, q, w}: 첫 점(일봉 번호 i, 가격 p), 둘째 점(j, q), 평행선 간격 w(가격).
     봉 번호가 아니라 일봉 번호로 저장해서 주봉·월봉으로 바꿔도 같은 날짜에 붙음 */
  ch.dr = []; ch.tool = null; let dsel = null, dft = null, dd = null, bak = null, bakT = 0; const lbl = new WeakMap();
  const DC = { hz: '#d97706', tr: '#7c3aed', bx: '#0f8f5f', pl: '#0f8f5f', fb: '#d97706' }, FBL = [0, .236, .382, .5, .618, 1];
  const xBtn = document.createElement('button'); xBtn.type = 'button'; xBtn.className = 'mkx'; xBtn.textContent = '×'; xBtn.title = '지우기'; xBtn.setAttribute('aria-label', '이 그림 지우기'); xBtn.hidden = true; wrap.appendChild(xBtn);
  const drSave = () => { ch.onDr && ch.onDr(); req(); };
  const drPick = d => { dsel = d; req(); };
  const bakOff = () => { clearTimeout(bakT); bak = null; };
  const drDel = d => { const k = ch.dr.indexOf(d); if (k >= 0) ch.dr.splice(k, 1); dsel = null; drSave(); };
  xBtn.onclick = () => dsel && drDel(dsel);
  ch.setDr = a => { if (a === ch.dr) return; ch.dr = a; ifP = null; dsel = dft = dd = null; bakOff(); ch.setTool(null); };
  ch.setTool = t => { ch.tool = t; dft = dd = null; if (t) { dsel = null; ch.sel = -1; ch.cy = null; } wrap.classList.toggle('drw', !!t); ch.onTool && ch.onTool(); req(); };
  ch.drKey = k => { if (k === 'Escape') { if (dft) { dft = dd = null; req(); } else if (ch.tool) ch.setTool(null); else if (dsel) drPick(null); } else if (dsel) drDel(dsel); };
  const bOf = i => ch.B.d2b[i] ?? ch.B.n - 1, dX = i => xOf(bOf(i)), dY = v => panels[0].ys(v);
  function ptAt(q) { // 누른 자리 → 가장 가까운 봉과 호가. 자석을 켜면 그 봉의 고가·저가에 붙음
    const P = panels[0], B = ch.B, k = clamp(idxAt(q.x), first(), Math.min(ch.end, ch.last ?? B.n - 1)), y = clamp(q.y, P.y, P.y + P.h); let v = P.lo + (P.y + P.h - y) / P.h * (P.hi - P.lo); const tk = tick(v); v = Math.max(tk, Math.round(v / tk) * tk);
    if (set.dtM) { const h = Math.abs(dY(B.h[k]) - y), l = Math.abs(dY(B.l[k]) - y); if (Math.min(h, l) < 40) v = h <= l ? B.h[k] : B.l[k]; }
    return { i: B.di[k], v }; }
  // 잡고 옮길 수 있는 점들
  const knobs = d => d.t === 'hz' ? [] : [[dX(d.i), dY(d.p), 'a'], [dX(d.j), dY(d.q), 'b']].concat(d.t === 'pl' ? [[(dX(d.i) + dX(d.j)) / 2, (dY(d.p + d.w) + dY(d.q + d.w)) / 2, 'w']] : []);
  const segD = (q, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, t = clamp(((q.x - x1) * dx + (q.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(q.x - x1 - t * dx, q.y - y1 - t * dy); };
  function dDist(d, q) { const R = W - AX; if (d.t === 'hz') return Math.abs(q.y - dY(d.p)); const x1 = dX(d.i), y1 = dY(d.p), x2 = dX(d.j), y2 = dY(d.q);
    if (d.t === 'bx') return Math.min(segD(q, x1, y1, x2, y1), segD(q, x1, y2, x2, y2), segD(q, x1, y1, x1, y2), segD(q, x2, y1, x2, y2));
    if (d.t === 'pl') return Math.min(segD(q, x1, y1, x2, y2), segD(q, x1, dY(d.p + d.w), x2, dY(d.q + d.w)));
    if (d.t === 'fb') return Math.min(...FBL.map(k => { const y = dY(d.q + (d.p - d.q) * k); return segD(q, Math.min(x1, x2), y, R, y); }));
    if (d.t === 'rng') { const L = lbl.get(d); if (L && q.x >= L[0] && q.x <= L[0] + L[2] && q.y >= L[1] && q.y <= L[1] + 20) return 0; const P = panels[0]; return Math.min(segD(q, x1, y1, x2, y2), segD(q, x1, P.y, x1, P.y + P.h), segD(q, x2, P.y, x2, P.y + P.h)); }
    return segD(q, x1, y1, x2, y2); }
  const inP = q => { const P = panels[0]; return P && P.ys && q.x < W - AX && q.y >= P.y && q.y <= P.y + P.h; };
  function hitAt(q, touch) { if (!inP(q)) return null; let b = null, m = touch ? 16 : 8; for (const d of ch.dr) { const v = dDist(d, q); if (v < m) { m = v; b = d; } } return b; }
  function knobAt(q, touch) { if (!dsel || !panels[0] || !panels[0].ys) return null; let b = null, m = touch ? 22 : 12; for (const [x, y, k] of knobs(dsel)) { const v = Math.hypot(q.x - x, q.y - y); if (v < m) { m = v; b = k; } } if (!b && dsel.t === 'hz' && inP(q) && Math.abs(q.y - dY(dsel.p)) < (touch ? 16 : 8)) b = 'a'; return b; }
  function dMove(d, k, q) { const c = ptAt(q); if (k === 'a') { d.i = c.i; d.p = c.v; } else if (k === 'b') { d.j = c.i; d.q = c.v; } else d.w = c.v - (d.p + d.q) / 2; }
  function dDone() { const d = dft; dd = null; if (d.t !== 'hz' && bOf(d.i) === bOf(d.j) && (d.t !== 'rng' || d.p === d.q)) { req(); return; } // 아직 한 곳만 찍음
    dft = null; if (d.t === 'pl') { const P = panels[0]; d.w = -(P.hi - P.lo) * .12; const lo = Math.min(d.p, d.q); if (lo + d.w < P.lo) d.w = -d.w; }
    bakOff(); ch.dr.push(d); if (ch.dr.length > 30) ch.dr.shift(); ch.setTool(null); if (d.t === 'pl') dsel = d; if (!(set.dth || {})[d.t]) (set.dth || (set.dth = {}))[d.t] = 1; $('toast').hidden = true; drSave(); }
  function dDown(e, q, touch) { // 그리기나 옮기기를 시작하면 true
    if (ch.tool) { if (q.x >= W - AX) return false; const c = ptAt(q); if (dft) { dMove(dft, 'b', q); dd = { id: e.pointerId, k: 'b', n: 2, x0: q.x, y0: q.y }; } else { dft = { t: ch.tool, i: c.i, p: c.v, j: c.i, q: c.v }; dd = { id: e.pointerId, k: ch.tool === 'hz' ? 'a' : 'b', n: 1, x0: q.x, y0: q.y }; } req(); return true; }
    const k = knobAt(q, touch); if (k) { dd = { id: e.pointerId, k, d: dsel, x0: q.x, y0: q.y }; return true; } return false; }
  function dGo(q) { if (!dd.mv && Math.hypot(q.x - dd.x0, q.y - dd.y0) < 5) return; dd.mv = 1; dMove(dd.d || dft, dd.k, q); req(); }
  function dUp(cancel) { const o = dd; dd = null; if (cancel) { if (o.n) dft = null; req(); return; } if (o.d) { if (o.mv) drSave(); return; } if (o.n === 2 || o.mv || dft.t === 'hz') dDone(); else req(); }
  function drawDr(P) {
    const L = dft ? ch.dr.concat(dft) : ch.dr, R = W - AX; xBtn.hidden = true; if (!L.length) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, P.y, R, P.h); ctx.clip(); ctx.lineCap = 'round'; const ys = P.ys;
    const ln = (x1, y1, x2, y2, w, da) => { ctx.lineWidth = w; ctx.setLineDash(da || []); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); };
    const dot = (x, y, c) => { ctx.fillStyle = '#fff'; ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.stroke(); };
    for (const d of L) { const on = d === dsel || d === dft, y1 = ys(d.p); let c = DC[d.t], xy = null; const x1 = dX(d.i), x2 = dX(d.j), y2 = ys(d.q);
      ctx.strokeStyle = c;
      if (d.t === 'hz') { ln(0, y1, R, y1, on ? 2.8 : 1.8); ctx.font = 'bold 11px sans-serif'; const t = fmtP(d.p), w = ctx.measureText(t).width + 8, ly = clamp(y1 - 17, P.y, P.y + P.h - 16); ctx.fillStyle = c; ctx.fillRect(R - w - 2, ly, w, 15); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, R - w + 2, ly + 8); xy = [R / 2, y1 - 22]; }
      else if (d.t === 'tr' || d.t === 'pl') { ln(x1, y1, x2, y2, on ? 3 : 2); if (d.t === 'pl' && d.w != null) { const a = ys(d.p + d.w), b = ys(d.q + d.w); ln(x1, a, x2, b, on ? 3 : 2); } xy = [(x1 + x2) / 2, (y1 + y2) / 2 - 24]; }
      else if (d.t === 'bx') { ctx.globalAlpha = .1; ctx.fillStyle = c; ctx.fillRect(x1, y1, x2 - x1, y2 - y1); ctx.globalAlpha = 1; ctx.lineWidth = on ? 2.8 : 1.8; ctx.strokeRect(x1, y1, x2 - x1, y2 - y1); xy = [(x1 + x2) / 2, Math.min(y1, y2) - 18]; }
      else if (d.t === 'fb') { const xa = Math.min(x1, x2); let ty = null; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
        for (const k of FBL) { const v = d.q + (d.p - d.q) * k, y = ys(v), t = +(k * 100).toFixed(1) + '%'; ln(xa, y, R, y, on ? 2.2 : 1.5); if (ty != null && Math.abs(y - ty) < 12) { ctx.strokeStyle = c; continue; } ty = y; ctx.strokeStyle = css('--bg'); ctx.lineWidth = 3; ctx.strokeText(t, Math.max(4, xa + 4), y - 4); ctx.fillStyle = ctx.strokeStyle = c; ctx.fillText(t, Math.max(4, xa + 4), y - 4); }
        if (on) ln(x1, y1, x2, y2, 1.4, [3, 3]); xy = [(x1 + x2) / 2, (y1 + y2) / 2 - 24]; }
      else { // 구간 재기: 먼저인 봉에서 나중 봉까지
        const f = bOf(d.i) <= bOf(d.j), g = f ? d.q / d.p - 1 : d.p / d.q - 1, n = Math.abs(bOf(d.j) - bOf(d.i)); c = g >= 0 ? css('--up') : css('--dn'); ctx.fillStyle = ctx.strokeStyle = c;
        ctx.globalAlpha = .1; ctx.fillRect(Math.min(x1, x2), P.y, Math.abs(x2 - x1), P.h); ctx.globalAlpha = 1; ln(x1, P.y, x1, P.y + P.h, on ? 2.4 : 1.6); ln(x2, P.y, x2, P.y + P.h, on ? 2.4 : 1.6); ln(x1, y1, x2, y2, 1.6, [4, 3]); dot(x1, y1, c); dot(x2, y2, c);
        if (n || d.p !== d.q) { ctx.font = 'bold 13px sans-serif'; const t = pc(g) + (n ? ` · ${n}봉` : ''), w = ctx.measureText(t).width + 14, l = Math.min(x1, x2), r = Math.max(x1, x2), mid = r - l >= w + 24, lx = clamp(mid ? (l + r) / 2 - w / 2 : l - w - 9 >= 2 ? l - w - 9 : r + 9, 2, R - w - 2);
          let ly = mid ? P.y + 12 : (y1 + y2) / 2 - 10; ly = clamp(ly, P.y + 2, P.y + P.h - 22); lbl.set(d, [lx, ly, w]); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(lx, ly, w, 20, 5) : ctx.rect(lx, ly, w, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(t, lx + 7, ly + 10.5); xy = [lx + w / 2, ly + 38]; } }
      if (on) for (const [x, y] of knobs(d)) if (!isNaN(y)) dot(x, y, c);
      if (d === dsel && xy) { let [x, y] = xy; if (y < P.y + 14) y = Math.min(P.y + P.h - 14, (d.t === 'bx' ? Math.max(y1, y2) + 18 : y + 48)); xBtn.style.left = clamp(x, 16, R - 16) + 'px'; xBtn.style.top = clamp(y, P.y + 14, P.y + P.h - 14) + 'px'; xBtn.hidden = false; } }
    ctx.restore();
  }
  const clrHtml = () => review ? '' : bak ? '<span class="undo">다 지웠어요 <b>되돌리기</b></span>' : ch.dr.length ? '<span class="clr">모두 지우기</span>' : '';
  hlEl.addEventListener('click', e => { if (e.target.closest('.clr')) { bakOff(); bak = ch.dr.slice(); ch.dr.length = 0; dsel = null; bakT = setTimeout(() => { bak = null; req(); }, 6000); drSave(); } else if (e.target.closest('.undo') && bak) { ch.dr.push(...bak); bakOff(); drSave(); } });
  ch.draw = req; ch.drawNow = draw;
  ch.set = (B, last, keep) => { ch.B = B; ch.last = last; if (!keep) { ch.end = last; ch.sel = -1; ch.cy = null; } ch.end = clamp(ch.end, 0, B.n - 1); draw(); };
  // 터치·마우스
  let ld = null; // 끌고 있는 지표 이름 {k, x, y, on}
  function labAt(q, touch) { const m = touch ? 10 : 3; for (const p of panels) if (p.labs) for (const l of p.labs) if (q.x >= l.x - m && q.x <= l.x + l.w + 5 && q.y >= l.y - (touch ? 2 : 0) && q.y <= l.y + (touch && ch.rows[p.k] !== 2 && ch.rows[p.k] !== 3 ? 30 : 16)) return { k: l.k, p }; return null; }
  const freeAt = (q, touch) => panels.find(p => p.fr && q.x >= p.fr.x - 4 && q.x <= p.fr.x + p.fr.w + (touch ? 14 : 3) && q.y >= p.fr.y - (touch ? 6 : 1) && q.y <= p.fr.y + (touch ? 32 : 18));
  function dropAt(y) { const p = panels.find(p => y >= p.y - 3 && y <= p.y + p.h + 3); if (!p) return null; if (p.k === 'price') return ovOf(ld.k).length > 1 ? { p: null } : null; return p.ks.includes(ld.k) ? null : { p }; }
  const ovDone = () => { save(); ch.onOv && ch.onOv(); req(); };
  // 지표 이름 옆 ✕: 그 지표만 끔. 겹침 묶음(set.ov)은 그대로 둬서 되돌리면 원래 칸으로 감
  const xAt = (q, touch) => { const r = touch ? 13 : 9; for (const p of panels) if (p.xs) for (const c of p.xs) if (Math.abs(q.x - c.x) <= r && Math.abs(q.y - c.y) <= r + (touch ? 2 : 0)) return c.k; return null; };
  let xd = null;
  function indSet(k, v) { set.ind[k] = v; save(); if (ch.B) calcInd(ch.B); ch.onOv && ch.onOv(); redrawCols(); req(); fitChart(); }
  function indOff(k) { const t = subT(k).replace(' 수량', ''); indSet(k, 0); undoToast(t + ' 지표를 껐어요', () => indSet(k, 1)); }
  const ptrs = new Map(); let drag = null, pinch = null, rsz = null;
  const pos = e => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function sepAt(y, touch, x) { // 손가락은 가운데 손잡이 근처만 잡힘(나머지는 화면 스크롤), 마우스는 줄 전체
    for (let j = 0; j < panels.length - 1; j++) if (Math.abs(y - (panels[j].y + panels[j].h + 3)) < (touch ? 16 : 6) && (!touch || Math.abs(x - (W - AX) / 2) < 36)) return j; return -1; }
  wrap.addEventListener('touchstart', e => { const r = wrap.getBoundingClientRect(), t = e.touches[0], c = { x: t.clientX - r.left, y: t.clientY - r.top }; if (e.target.closest('button, .clr, .undo')) return; if (e.touches.length > 1 || (ch.B && (ch.tool || knobAt(c, true))) || sepAt(t.clientY - r.top, true, t.clientX - r.left) >= 0 || labAt(c, true) || xAt(c, true)) e.preventDefault(); }, { passive: false });
  wrap.addEventListener('pointerdown', e => { if ((e.target.closest('.hsb') && !onLab(e)) || e.target.closest('.ib2, .mr, .cbtn, .huw, .pendbar, .bestrip, .zoomb, .dt, .mkx, .clr, .undo')) return; const q = pos(e);
    if (dd && ptrs.size) dUp(true); // 두 손가락이 되면 그리던 것은 그만두고 확대·축소
    xd = null; if (ptrs.size === 0 && !ch.tool && !freeAt(q, 0)) { const k = xAt(q, e.pointerType !== 'mouse'); if (k) { wrap.setPointerCapture(e.pointerId); xd = { id: e.pointerId, k, x: q.x, y: q.y }; return; } }
    const sj = ptrs.size === 0 && !ch.tool && !freeAt(q, e.pointerType !== 'mouse') ? sepAt(q.y, e.pointerType !== 'mouse', q.x) : -1;
    if (sj >= 0) { wrap.setPointerCapture(e.pointerId); const A = panels[sj], Bp = panels[sj + 1]; rsz = { id: e.pointerId, y0: q.y, A, Bp, h1: A.h, h2: Bp.h, w: A.w + Bp.w }; return; }
    wrap.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, q);
    if (ptrs.size === 1 && ch.B && dDown(e, q, e.pointerType !== 'mouse')) return;
    if (ptrs.size === 1 && !ch.tool) { const l = labAt(q, e.pointerType !== 'mouse'); if (l && !freeAt(q, 0)) ld = { id: e.pointerId, k: l.k, x0: q.x, y0: q.y, x: q.x, y: q.y }; } else ld = null;
    if (ptrs.size === 1) drag = { x0: q.x, y0: q.y, end0: ch.end, moved: false, xh: ch.sel >= 0 && q.y < Hh - (ch.showDates ? 42 : 24) && q.x < W - AX };
    if (ptrs.size === 2) { const [p, q] = [...ptrs.values()]; pinch = { d0: Math.hypot(p.x - q.x, p.y - q.y) || 1, vis0: ch.vis }; if (drag) drag.moved = true; } });
  wrap.addEventListener('pointermove', e => { const q = pos(e);
    if (rsz && rsz.id === e.pointerId) { const h1 = clamp(rsz.h1 + q.y - rsz.y0, 36, rsz.h1 + rsz.h2 - 36); set.ph[rsz.A.k] = rsz.w * h1 / (rsz.h1 + rsz.h2); set.ph[rsz.Bp.k] = rsz.w - set.ph[rsz.A.k]; req(); return; }
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse' && ch.B) { if (dft) { dMove(dft, 'b', q); req(); } wrap.style.cursor = ch.tool ? '' : sepAt(q.y) >= 0 ? 'row-resize' : knobAt(q) || hitAt(q) || freeAt(q) || xAt(q) ? 'pointer' : labAt(q) ? 'grab' : ''; } return; }
    ptrs.set(e.pointerId, q); if (dd && dd.id === e.pointerId) return dGo(q);
    if (ld && ld.id === e.pointerId) { const dx = Math.abs(q.x - ld.x0), dy = Math.abs(q.y - ld.y0); if (!ld.on && Math.max(dx, dy) > 6) { if (dy >= dx) { ld.on = 1; if (drag) drag.moved = true; } else ld = null; } // 옆으로 끌면 예전처럼 차트 넘기기
      if (ld) { ld.x = q.x; ld.y = q.y; if (ld.on) { req(); return; } } }
    if (pinch && ptrs.size >= 2) { const [p, r] = [...ptrs.values()]; const d = Math.hypot(p.x - r.x, p.y - r.y) || 1; ch.vis = clamp(pinch.vis0 * Math.pow(pinch.d0 / d, .6), 20, 500); req(); return; }
    if (drag && drag.xh && !pinch) { // 십자선이 켜져 있으면 끄는 대로 따라감
      if (Math.abs(q.x - drag.x0) > 3 || Math.abs(q.y - drag.y0) > 3) drag.moved = true;
      ch.sel = clamp(idxAt(q.x), first(), Math.min(ch.end, ch.last ?? ch.B.n - 1)); ch.cy = q.y; req(); return; }
    if (drag) { const dx = q.x - drag.x0; if (Math.abs(dx) > 6) drag.moved = true; if (drag.moved) { ch.end = clamp(drag.end0 - Math.round(dx / bw), Math.min(ch.B.n - 1, 10), (ch.last ?? ch.B.n - 1)); req(); } } });
  const upH = e => { if (xd && xd.id === e.pointerId) { const o = xd, q = pos(e); xd = null; if (e.type === 'pointerup' && Math.hypot(q.x - o.x, q.y - o.y) < 10) indOff(o.k); return; }
    if (rsz && rsz.id === e.pointerId) { rsz = null; save(); return; } if (!ptrs.has(e.pointerId)) return; if (dd && dd.id === e.pointerId) { dUp(e.type === 'pointercancel'); ptrs.delete(e.pointerId); return; }
    if (ld && ld.id === e.pointerId) { const o = ld, T = o.on && e.type === 'pointerup' ? dropAt(o.y) : null; if (T) { T.p ? ovJoin(o.k, T.p.ks[0]) : ovCut(o.k); ovDone(); } ld = null; if (o.on) { ptrs.delete(e.pointerId); drag = null; req(); return; } }
    const fp = drag && !drag.moved && ptrs.size === 1 && e.type === 'pointerup' && !ch.tool && freeAt(pos(e), e.pointerType !== 'mouse');
    if (fp) { ovFree(fp.k); ovDone(); }
    else if (drag && !drag.moved && ptrs.size === 1 && e.type === 'pointerup') { const q = pos(e), i = idxAt(q.x), hd = hitAt(q, e.pointerType !== 'mouse'); if (hd || dsel) drPick(hd === dsel ? null : hd); else if (i >= 0 && i <= (ch.last ?? ch.B.n - 1)) { ch.sel = i; ch.cy = q.y; } req(); }
    ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (ptrs.size === 0) drag = null; };
  wrap.addEventListener('pointerup', upH); wrap.addEventListener('pointercancel', upH);
  const allNow = () => { if (skp) { full = true; req(); } }; for (const t of ['pointerup', 'pointercancel', 'scroll']) addEventListener(t, allNow, { passive: true, capture: true });
  wrap.addEventListener('wheel', e => { // 확대·축소는 두 손가락 벌리기·오므리기(핀치=ctrlKey)만. 위아래 스크롤은 페이지가 움직임, 옆으로 밀면 차트 이동
    if (e.ctrlKey) { e.preventDefault(); const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1); ch.vis = clamp(ch.vis * Math.exp(clamp(dy, -50, 50) * 0.009), 20, 500); req(); return; }
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); ch.end = clamp(ch.end + Math.round(e.deltaX / 20), Math.min(ch.B.n - 1, 10), ch.last ?? ch.B.n - 1); req(); } }, { passive: false });
  let gv = null; // 맥 사파리 핀치
  wrap.addEventListener('gesturestart', e => { e.preventDefault(); gv = ch.vis; });
  wrap.addEventListener('gesturechange', e => { e.preventDefault(); if (gv == null) return; ch.vis = clamp(gv / Math.pow(e.scale, 1.3), 20, 500); req(); });
  wrap.addEventListener('gestureend', e => { e.preventDefault(); gv = null; });
  const zb = document.createElement('div'); zb.className = 'zoomb'; zb.innerHTML = '<button type="button" data-z="1" aria-label="작게" title="작게">−</button><button type="button" data-z="-1" aria-label="크게" title="크게">+</button>'; wrap.appendChild(zb); if (review) { const f = document.createElement('button'); f.id = 'rfsB'; f.type = 'button'; f.className = 'cbtn'; f.onclick = () => rfs(!document.body.classList.contains('rfs')); wrap.appendChild(f); setTimeout(rfsIcon, 0); }
  zb.addEventListener('click', e => { const z = +e.target.dataset.z; if (!z) return; e.stopPropagation(); ch.vis = clamp(ch.vis * (z < 0 ? 0.8 : 1.25), 20, 500); req(); });
  // 차트 밑 막대: 잡고 좌우로 밀면 지난 봉으로 넘어감. 막대 길이는 지금 보이는 만큼, 빈 곳을 누르면 그 자리로
  let sd = null; const sbR = () => { const last = ch.last ?? (ch.B ? ch.B.n - 1 : 0), lo = Math.min(ch.B ? ch.B.n - 1 : 0, 10), tw = sb.clientWidth, w = Math.min(tw, Math.max(44, tw * Math.min(1, ch.vis / (last + 1)))); return { last, lo, w, free: tw - w }; };
  sbDraw = () => { const s = sbR(), k = s.last > s.lo ? (ch.end - s.lo) / (s.last - s.lo) : 1; th.style.width = s.w + 'px'; th.style.transform = `translateX(${(clamp(k, 0, 1) * s.free).toFixed(1)}px)`; };
  const sbTo = x => { const s = sbR(); if (s.free <= 0 || s.last <= s.lo) return; ch.end = Math.round(s.lo + clamp(x / s.free, 0, 1) * (s.last - s.lo)); req(); };
  const onLab = e => { const q = pos(e), t = e.pointerType !== 'mouse'; return !!(labAt(q, t) || freeAt(q, t) || xAt(q, t)); }; // 막대의 누르는 자리가 맨 아래 칸 이름을 덮으면 이름이 먼저
  sb.addEventListener('pointerdown', e => { if (onLab(e)) return; e.stopPropagation(); e.preventDefault(); if (!ch.B) return; sb.setPointerCapture(e.pointerId); const s = sbR(), x = e.clientX - sb.getBoundingClientRect().left, tx = th.getBoundingClientRect().left - sb.getBoundingClientRect().left, on = x >= tx && x <= tx + s.w; sd = { off: on ? x - tx : s.w / 2 }; sb.classList.add('on'); if (!on) sbTo(x - sd.off); });
  sb.addEventListener('pointermove', e => { if (sd) e.stopPropagation(); if (sd) sbTo(e.clientX - sb.getBoundingClientRect().left - sd.off); });
  for (const ev of ['pointerup', 'pointercancel']) sb.addEventListener(ev, e => { if (sd) e.stopPropagation(); sd = null; sb.classList.remove('on'); });
  const ro = new ResizeObserver(() => req()); ro.observe(wrap);
  return ch;
}

function mini(cv, p) { // 목록용 캔들(최근 60봉)
  const W = cv.clientWidth || 300, Hh = cv.clientHeight || 160, dpr = window.devicePixelRatio || 1; cv.width = W * dpr; cv.height = Hh * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr); const n = p.x.length, N0 = p.slot || n, pad = N0 - n; const lo = Math.min(...p.l), hi = Math.max(...p.h);
  const bw = W / N0, ys = v => Hh - 6 - (v - lo) / (hi - lo || 1) * (Hh - 12); const U = cssColor('--up'), D = cssColor('--dn');
  fixPt(p); const HT = new Set(p.ht || []);
  for (let k = 0; k < n; k++) { const col = HT.has(k) ? '#9aa4b1' : p.x[k] >= p.o[k] ? U : D; const xx = (k + pad + .5) * bw;
    x.strokeStyle = x.fillStyle = col; x.lineWidth = 1; x.beginPath(); x.moveTo(xx, ys(p.h[k])); x.lineTo(xx, ys(p.l[k])); x.stroke(); const y1 = ys(Math.max(p.o[k], p.x[k])), y2 = ys(Math.min(p.o[k], p.x[k])); x.fillRect(xx - bw * .35, y1, bw * .7, Math.max(1, y2 - y1)); }
  { // 이평 5·10·20: 미리보기 50봉 종가로만 계산(20일선은 20번째 봉부터). 60일선은 차트를 열면 보여요
    const all = p.x, off = 0;
    x.lineWidth = 1.2; x.globalAlpha = .9;
    for (const N of [20, 10, 5]) { x.strokeStyle = MC(N); x.beginPath(); let on = false, sum = 0;
      if (p.ma) { p.ma[N].forEach((v, k) => { if (v == null) return; const xx = (k + pad + .5) * bw; on ? x.lineTo(xx, ys(v)) : x.moveTo(xx, ys(v)); on = true; }); x.stroke(); continue; } // 주봉·월봉은 앞 봉까지 넣어 미리 계산해 옴
      for (let k = 0; k < all.length; k++) { sum += all[k]; if (k >= N) sum -= all[k - N]; const q = k - off; if (q < 0 || k < N - 1) continue;
        const xx = (q + .5) * bw, yy = ys(sum / N); on ? x.lineTo(xx, yy) : x.moveTo(xx, yy); on = true; }
      x.stroke(); }
    x.globalAlpha = 1; }
}

// 첫 화면 주봉·월봉 미리보기: 전체 일봉을 받아 그 차트에서 보이는 날(upto)까지만 묶음. 50봉이 안 되면 왼쪽을 비움
const MINI_N = 50;
function miniBars(s, upto, tf) { const B = makeBars(s, upto, tf), a = Math.max(0, B.n - MINI_N), cut = r => r.slice(a);
  return { o: cut(B.o), h: cut(B.h), l: cut(B.l), x: cut(B.c), ht: [], _z: 0, slot: MINI_N, ma: Object.fromEntries([5, 10, 20].map(n => [n, cut(sma(B.c, n))])) }; }
async function miniTF(cv, code, upto, tf) {
  const say = t => { const d = window.devicePixelRatio || 1; cv.width = (cv.clientWidth || 300) * d; cv.height = (cv.clientHeight || 160) * d; const x = cv.getContext('2d'); x.scale(d, d); x.fillStyle = cssColor('--sub'); x.font = '700 14px sans-serif'; x.textAlign = 'center'; x.fillText(t, (cv.clientWidth || 300) / 2, (cv.clientHeight || 160) / 2); };
  let s = CACHE[code]; if (!s) { say('불러오는 중…'); try { s = await load(code); } catch (e) { if (cv.isConnected) say('차트를 못 받았어요. 버튼을 다시 눌러 주세요'); return; } }
  if (cv.isConnected) mini(cv, miniBars(s, upto, tf)); }

/* ===== 공통 UI ===== */
// 되돌리기가 붙은 알림
function undoToast(t, f) { toast(t, 4500); const el = $('toast'), b = document.createElement('button'); b.type = 'button'; b.className = 'tundo'; b.textContent = '되돌리기'; b.onclick = () => { el.hidden = true; f(); }; el.appendChild(b); }
function toast(t, ms = 2600) { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => el.hidden = true, ms); }
// 주소 복사. 클립보드가 막히면 옛 방식(execCommand)으로, 그것도 안 되면 길게 누르라고 안내 (prompt 창은 아티팩트 틀에서 안 뜸)
function cpUrl(u) { const old = () => { const t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); toast(ok ? '주소를 복사했어요' : '복사가 안 됐어요. 창에 적힌 주소를 길게 눌러 복사해 주세요'); };
  if (!navigator.clipboard) return old(); navigator.clipboard.writeText(u).then(() => toast('주소를 복사했어요'), old); }
function modal(text, btns = [{ t: '확인' }], big) {
  { const [h, ...rest] = String(text).split('\n'); $('mText').innerHTML = rest.length ? `<b class="mt1">${esc(h)}</b>` + rest.map(x => `<span class="mt2">${esc(x) || '&nbsp;'}</span>`).join('') : esc(h); } $('modal').classList.toggle('big', !!big); $('modal').classList.remove('hpk'); $('mBtns').innerHTML = btns.map((b, k) => `<button class="btn ${k === btns.length - 1 ? 'main' : ''}" data-k="${k}" type="button">${esc(b.t)}</button>`).join('');
  $('modal').hidden = false; $('mBtns').querySelector('.main')?.focus();
  $('mBtns').onclick = e => { const k = e.target.dataset.k; if (k == null) return; $('modal').hidden = true; btns[k].f && btns[k].f(); };
}
function segs(el, items, cur, on) { el.innerHTML = items.map(([v, t]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}">${t}</button>`).join(''); el.onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) on(v); }; }
function show(v) { if (v !== 'vRev' && document.body.classList.contains('rfs')) rfs(false); if (v !== 'vGame' && supOn) closeSup(); if (v === 'vGame' && csRunning) csRunning.v = true; /* 매매를 시작하면 조건 검색은 멈춤 */ const same = !$(v).hidden; for (const id of ['vHome', 'vGame', 'vRev']) $(id).hidden = id !== v; document.body.classList.toggle('ingame', v === 'vGame'); if (!same) window.scrollTo(0, 0); /* 같은 화면에서 다시 그릴 땐 보던 자리 그대로 */ }
// 메뉴(보조지표·차트 선·후추)는 한 번에 하나만: 다른 걸 누르면 열린 건 닫히고 누른 게 바로 열림. 열린 버튼엔 노란 테두리
const MENUS = [['indPanel', 'indBtn'], ['lnPanel', 'lnBtn'], ['huPanel', 'huBtn'], ['rIndPanel', 'rIndBtn']];
function menuTog(id) { setTimeout(fitChart, 0); const want = id && $(id).hidden;
  for (const [p, b] of MENUS) { const open = p === id && want; $(p).hidden = !open; $(b).classList.toggle('open', open); }
  if (want && supOn && !wide()) closeSup(); }
// 매물대 굵기: 가격을 몇 칸으로 나눌지만 다름(12-25 02:21 정 님, 처음은 굵게)
const VPN = [[12, '굵게'], [20, '보통'], [28, '가늘게']], vpN = () => VPN.some(x => x[0] === set.vpn) ? set.vpn : 12;
// 지표 겹치기 칸: 켜 둔 아래쪽 지표를 두 개 차례로 누르면 한 칸에 겹침
function ovHtml(el) { const on = SUBS.filter(k => set.ind[k]), seen = new Set(); if (el._ov && !on.includes(el._ov)) el._ov = null;
  const bx = on.length < 2 ? '<p class="palh">차트 아래에 나오는 지표를 두 개 넘게 켜면 겹칠 수 있어요.</p>' : on.map(k => { if (seen.has(k)) return ''; const g = on.filter(x => ovOf(k).includes(x)); g.forEach(x => seen.add(x));
    return `<span class="ovb${g.length > 1 ? ' g' : ''}">${g.map(x => `<button type="button" data-ov="${x}" class="${el._ov === x ? 'on' : ''}">${subT(x).replace(' 수량', '')}</button>`).join('<i>+</i>')}${g.length > 1 ? `<button type="button" class="fr" data-ovf="${k}">풀기</button>` : ''}</span>`; }).join('');
  return `<div class="ovset"><b>지표 겹치기</b><span class="ovh">${el._ov ? `<em>${subT(el._ov).replace(' 수량', '')}</em>에 겹칠 지표를 누르세요` : on.length > 1 ? '겹칠 지표 두 개를 차례로 누르세요' : ''}</span><div class="ovl">${bx}</div>${on.length > 1 ? `<div class="ova"><button type="button" class="btn ghost" data-ova="1">모두 한 칸에 겹치기</button><button type="button" class="btn ghost" data-ova="0">모두 풀기</button></div>` : ''}</div>`; }
function indPanel(el, ch) { ch.onOv = () => indPanel(el, ch);
  const W = set.wr;
  const pk = el._pk; // 색 고르는 중인 선
  el.innerHTML = ovHtml(el) + IND.map(d => COLK.has(d.k)
    ? `<span class="irow"><label><input type="checkbox" data-k="${d.k}" ${set.ind[d.k] ? 'checked' : ''}>${d.t}</label><button type="button" class="sw${pk === d.k ? ' on' : ''}" data-sw="${d.k}" aria-label="${d.t} 색 바꾸기" style="background:${colOf(d.k)}"></button></span>` +
      (pk === d.k ? `<div class="pal"><b>${d.t} 색</b>${PAL.map(c => `<button type="button" class="pc${colOf(d.k) === c ? ' on' : ''}" data-pc="${c}" style="background:${c}" aria-label="색 ${c}"></button>`).join('')}<button type="button" class="btn ghost" data-pc="">기본 색</button></div>` : '')
    : `<label><input type="checkbox" data-k="${d.k}" ${set.ind[d.k] ? 'checked' : ''}><i style="background:${d.c}"></i>${d.t}</label>`).join('') +
    `<p class="palh">색 동그라미를 누르면 선과 매물대 색을 바꿀 수 있어요.</p>` +
    `<div class="wrset"><button class="btn ghost indreset" type="button">전체 초기화</button></div><div class="wrset"><b>매물대 굵기</b><div class="seg vpseg" role="group" aria-label="매물대 굵기">${VPN.map(([n, t]) => `<button type="button" data-vp="${n}" class="${vpN() === n ? 'on' : ''}" aria-pressed="${vpN() === n}">${t}</button>`).join('')}</div></div><div class="wrset"><b>%R 설정</b><label>기간 <input type="number" data-w="n" min="2" max="100" value="${W.n}"></label><label>상단 <input type="number" data-w="hi" min="-99" max="-1" value="${W.hi}"></label><label>하단 <input type="number" data-w="lo" min="-99" max="-1" value="${W.lo}"></label></div><div class="wrset"><b>CMO 설정</b><label>기간 <input type="number" data-w="cmo" min="2" max="100" value="${cmoN()}"></label></div>`;
  el.querySelector('.indreset').onclick = () => { set.ind = { ma5: 1, ma20: 1, ma60: 1, ma120: 1, vol: 1 }; set.wr = { n: 12, hi: -20, lo: -80 }; set.ph = {}; set.ov = []; delete set.cmo; set.col = {}; delete set.vpn; el._pk = null; set.hideAll = false; save(); hideLbl(); indPanel(el, ch); redrawCols(); if (ch.B) calcInd(ch.B); ch.draw(); toast('보조지표를 처음대로 돌렸어요'); };
  el.onclick = e => { const b = e.target.closest('[data-sw],[data-pc],[data-vp],[data-ov],[data-ovf],[data-ova]'); if (!b) return; e.preventDefault();
    if (b.dataset.ova) { set.ov = b.dataset.ova === '1' ? [SUBS.filter(k => set.ind[k])] : []; el._ov = null; save(); indPanel(el, ch); return ch.draw(); }
    if (b.dataset.ovf) { ovFree(b.dataset.ovf); el._ov = null; save(); indPanel(el, ch); return ch.draw(); }
    if (b.dataset.ov) { const k = b.dataset.ov; if (!el._ov || el._ov === k) el._ov = el._ov ? null : k; else { ovJoin(k, el._ov); el._ov = null; } save(); indPanel(el, ch); return ch.draw(); }
    if (b.dataset.vp) { set.vpn = +b.dataset.vp; set.ind.vp = 1; save(); indPanel(el, ch); return ch.draw(); } // 굵기를 고르면 매물대는 켜 줌
    if (b.dataset.sw) { el._pk = el._pk === b.dataset.sw ? null : b.dataset.sw; return indPanel(el, ch); }
    const k = el._pk; if (!k) return; set.col = set.col || {}; if (b.dataset.pc) set.col[k] = b.dataset.pc; else delete set.col[k];
    if (b.dataset.pc && !set.ind[k]) set.ind[k] = 1; // 색을 고르면 그 선은 켜 줌
    save(); el._pk = null; indPanel(el, ch); if (ch.B) calcInd(ch.B); redrawCols(); };
  el.onchange = e => { const k = e.target.dataset.k, w = e.target.dataset.w;
    if (k) set.ind[k] = e.target.checked ? 1 : 0;
    if (k) setTimeout(() => { // 겹치기 칸이 늘고 줄어도 누르던 자리가 안 밀리게
      const q = () => el.querySelector(`[data-k="${k}"]`), y0 = q().getBoundingClientRect().top; indPanel(el, ch); const d = q().getBoundingClientRect().top - y0; if (d) { const t = el.scrollTop; el.scrollTop += d; const l = d - (el.scrollTop - t); if (l) window.scrollBy(0, l); } q().focus({ preventScroll: true }); }, 0);
    if ((k === 'sup' || HOLD[k]) && set.ind[k] && ch.needSup) { save(); ch.needSup(); return; }
    if (w) { const v = Math.round(+e.target.value); if (isFinite(v)) { if (w === 'cmo') set.cmo = clamp(v, 2, 100); else if (w === 'n') W.n = clamp(v, 2, 100); else W[w] = clamp(v, -99, -1); } }
    save(); if (ch.B) calcInd(ch.B); ch.draw(); };
}
const weekLeft = () => prof ? prof.lastReset + 7 * DAY - Date.now() : 0;
const BK = 0.01; // 총자산이 시드의 1% 아래면 파산
const isBroke = () => prof && prof.cash < prof.seed * BK;
const nextDay = t => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };
// 파산하면 다음 날 0시, 또는 놀이방에서 후추 간식을 BKS원어치 사 주면 그날 바로 다시 시작(12-24 21:35 정 님). 간식값은 외상(prof.bkS)이고 새 시드에서 뺌(21:36 정 님 카드). 새 시드를 받으면 저절로 0부터
const BKS = 100000, bkFed = () => (prof && prof.bkS) || 0, bkOwe = () => isBroke() ? Math.min(BKS, bkFed()) : 0, bkTxt = '후추에게 간식 10만 원어치를 사 주면 지금 바로 다시 시작할 수 있어요. 간식값은 새 시드에서 빠져요.\n그냥 기다려도 내일 0시에 다시 시작해요.';
const bkReady = () => isBroke() && (bkFed() >= BKS || (prof.bkAt && Date.now() >= nextDay(prof.bkAt))), bkNow = () => isBroke() && (bkReady() || weekLeft() <= 0);
const leftStr = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60; return (d ? d + '일 ' : '') + (d || h ? h + '시간 ' : '') + mm + '분'; };
// 리셋 남은 시간: 30초마다, 화면이 보일 때만 버튼 글자를 고침
setInterval(() => { if (!document.hidden && prof && (weekLeft() > 0 || isBroke()) && $('resetB')) renderAcct(); }, 30000);
// 파산했을 때만 사용법 옆에 나오는 버튼. 설명은 눌렀을 때만(12-24 21:47 정 님)
function bkBtn() {
  let b = $('bkB'); const on = !!prof && isBroke() && !G;
  if (!b) { if (!on) return; b = document.createElement('button'); b.id = 'bkB'; b.type = 'button'; b.className = 'btn ghost newsb'; b.textContent = '파산'; b.onclick = bkInfo; $('helpB').after(b); }
  b.hidden = !on;
}
function bkInfo() {
  if (bkNow()) return modal('다시 시작할 수 있어요\n새 시드를 정하면 바로 시작해요.', [{ t: '닫기' }, { t: '새 시드 정하기', f: bkSeed }], true);
  modal('파산했어요\n' + bkTxt, [{ t: '닫기' }, { t: '간식 사 주러 가기', f: () => openPlay('bks') }], true);
}
// 남은 시간은 두 줄로: 한 줄로 길게 쓰면 맨 위 줄이 밀려서 줄이 바뀜(12-25 02:26 정 님)
const cdLbl = (t, ms) => `<span class="cdl"><small>${t}</small><span>${leftStr(ms).replace(/ (\d+분)$/, ' <i class="mn">$1</i>')}</span></span>`;
function renderAcct() {
  if (!prof) { $('acct').innerHTML = ''; bkBtn(); return; }
  const tot = prof.cash; const r = tot / prof.seed - 1; const broke = isBroke(); const left = bkReady() ? 0 : weekLeft();
  const lbl = broke && !bkReady() && weekLeft() > 0 ? cdLbl('다시 시작까지', nextDay(prof.bkAt || Date.now()) - Date.now()) : left > 0 ? cdLbl('리셋까지', left) : broke ? '다시 시작' : '시드 리셋<span class="opt"> (선택)</span>';
  // 맨 위 판 수와 게임 속 기간은 지금 시드로 한 만큼만(리셋·파산 뒤 0판부터, 12-25 정 님). 옛 기록이 모자라 모르면 안 나옴
  let pl = ''; try { ttInit(); } catch (e) {} try { hbReady(); if (prof.sb) { const [n, d] = seedTot() || [0, 0]; pl = `<span class="actt" title="지금 시드로 매매한 판과 차트 속에서 보낸 시간"><b>${fmt(n)}판</b>${n ? ` · <b>${gDur(d).replace('약 ', '')}</b>` : ''}</span>`; } } catch (e) {}
  $('acct').innerHTML = `<span class="sdw"><span>시드 ${won(prof.seed)}${prof.bk ? `<em> · 파산 ${prof.bk}회</em>` : ''}</span>${pl}</span><span class="nkrow"><span class="me"><button class="ttb" type="button" data-tt aria-label="칭호 ${TTL[ttOf(ttEarn())][1]}" title="${TTL[ttOf(ttEarn())][1]}">${ttIc(ttOf(ttEarn()))}</button><span class="mec"><button class="ttn" type="button" data-tt title="칭호 보기">${TTL[ttOf(ttEarn())][1]}</button><button id="nickB" class="nk" type="button" title="닉네임 바꾸기">${esc(nickOf())} <i>✎</i></button></span></span><span class="cal">현재 자산</span> <b class="cash">${stk(tot, fmt(tot) + '<small>원</small>')}</b> <b class="${cl(r)}">${pc(r)}</b>${r > 0 ? `<span class="acic paw" title="수익 중">${PAW}</span>` : r < 0 ? `<span class="acic" title="손실 중">${POO}</span>` : `<span class="acic paw" style="visibility:hidden" aria-hidden="true">${PAW}</span>`}</span>` +
    `<button id="resetB" class="btn ghost" type="button" ${left > 0 ? 'disabled' : ''}>${lbl}</button>`;
  $('nickB').onclick = () => openNick(false); $('acct').querySelectorAll('[data-tt]').forEach(b => b.onclick = () => ttShow()); bkBtn(); ttFit();
  const rb = $('resetB'); if (rb) rb.onclick = () => modal(isBroke() ? '새 시드로 다시 시작할까요?\n파산 기록과 지난 판 기록은 그대로 남아요.' : '처음부터 다시 할까요?\n안 해도 돼요. 그냥 두면 지금 돈으로 계속 이어서 해요.\n리셋하면 내 돈이 새 시드로 바뀌고, 7일 뒤에 또 할 수 있어요. 지난 판, 장난감, 카드는 그대로 남아요.', [{ t: isBroke() ? '취소' : '이어서 하기' }, { t: '리셋', f: () => { G = null; save(); seedScreen(true); } }]);
}

/* ===== 칭호 =====
   번 돈(현재 자산 − 시드)으로 정함. 잃으면 내려가고, 시드를 새로 정하면 새싹개미부터.
   prof.tt = 이번 시드로 가 본 가장 높은 단계, prof.ttl = 지난 시드들의 최고 칭호 [단계, 시드, 끝난 때] */
const TTL = [[0, '새싹개미'], [5e6, '알바개미'], [3e7, '근로개미'], [5e7, '종잣돈 부자'], [1e8, '억대개미'], [5e8, '슈퍼개미'], [1e9, '경제적 자유'], [5e9, '자본가'], [1e10, '큰손'], [5e10, '재벌'], [1e11, '슈퍼리치'], [1e12, '차트의 신']];
const ttOf = v => { let i = 0; while (i < TTL.length - 1 && v + .5 >= TTL[i + 1][0]) i++; return i; }, ttEarn = () => prof.cash - prof.seed;
const ttW = (v, up) => Math.abs(v) >= 1e12 ? (j => (up ? Math.ceil : Math.floor)(Math.abs(v) / 1e8) % 1e4 === 0 ? `${fmt(j)}조 원` : `${fmt(j)}조 ${fmt((up ? Math.ceil : Math.floor)(Math.abs(v) / 1e8) % 1e4)}억 원`)(Math.floor((up ? Math.ceil : Math.floor)(Math.abs(v) / 1e8) / 1e4)) : (Math.abs(v) < 1e4 ? wonKo(v) : wonKo((up ? Math.ceil : Math.floor)(Math.abs(v) / 1e4) * 1e4)).replace(/원$/, ' 원'); // 만 원 아래는 버림
// 단계마다 있던 후추 그림을 하나씩(data/art_title.json), 테두리·바탕·빛은 style.css의 .tti.t0~t11
const TT_ART = 'H41 H48 H17 H16 H99 H47 H65 H100 H94 H91 H8 H10'.split(' '), TT_SPK = [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4];
const ttIc = i => `<i class="tti t${i}" aria-hidden="true"><b><i></i></b>${'<u></u>'.repeat(TT_SPK[i])}</i>`;
function ttArt() { artNeed('title').then(() => { const s = document.createElement('style'); s.textContent = TT_ART.map((k, i) => `.tti.t${i}{--img:url(${ART[k]})}`).join('') + `.tti>u{background-image:url(${ART.FX_spark})}`; document.head.appendChild(s); }).catch(() => {}); }
function ttInit() { // 칭호가 생기기 전 기록: 남아 있는 판에서 시드마다 가장 높았던 돈을 찾음
  if (prof.tt !== undefined) return; const ev = (prof.ev || []).filter(e => e.k === 'reset' || e.k === 'bk').sort((a, b) => a.t - b.t), L = H.slice().sort((a, b) => rAt(a) - rAt(b)), cut = H.length >= 300;
  const top = (a, b, s) => { const g = L.filter(r => rAt(r) > a && rAt(r) <= b); return g.length ? ttOf(Math.max(...g.map(r => r.endV)) - (s || g[0].start)) : -1; };
  prof.ttl = prof.ttl || []; ev.forEach((e, k) => { const s = k ? ev[k - 1].seed : 0, i = top(k ? ev[k - 1].t : 0, e.t, s); if (i < 0 || (!k && cut)) return; const f = s || L.find(r => rAt(r) <= e.t).start; prof.ttl.push([i, f, e.t]); });
  prof.tt = Math.max(ttOf(ttEarn()), top(ev.length ? ev[ev.length - 1].t : 0, Infinity, prof.seed), 0); save(); const i = ttOf(ttEarn()); if (i) ttWait(i, 2500); }
function ttCheck() { if (!prof) return; ttInit(); const i = ttOf(ttEarn()); if (i <= prof.tt) return; prof.tt = i; save(); ttWait(i, 1000); } // 판이 끝날 때마다. 한 번 받은 칭호를 다시 받을 때는 창이 안 뜸
// 다른 창(스페셜 카드 등)이 떠 있으면 닫힌 뒤에
function ttWait(i, ms) { setTimeout(() => { if (tutK || mulW || ($('vRev').hidden && $('vHome').hidden) || [...document.querySelectorAll('.modal')].some(m => !m.hidden)) return ttWait(i, 700); ttNew(i); }, ms); }
function ttBox(h, c) { let m = $('ttV'); if (!m) { m = document.createElement('div'); m.id = 'ttV'; m.className = 'modal'; m.hidden = true; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) m.hidden = true; else if (e.target.closest('[data-all]')) { ttAll = !ttAll; ttShow(true); } }); }
  const y = m.firstChild ? m.firstChild.scrollTop : 0; m.innerHTML = `<div class="mbox ${c}">${h}</div>`; m.hidden = false; return [m.firstChild, y]; }
function ttNew(i) { const n = TTL[i + 1]; ttBox(`${ttIc(i)}<small>새 칭호</small><h2>${TTL[i][1]}</h2><div>이번 시드로 <b>${ttW(ttEarn())}</b>을 벌었어요</div>${n ? `<div class="nx">다음은 <b>${n[1]}</b>, ${ttW(n[0])}부터</div>` : ''}<button class="btn main" type="button" data-x>좋아요</button>`, 'tcard'); $('ttV').querySelector('.main').focus(); }
let ttAll = false;
function ttShow(keep) { if (!prof) return; if (!keep) ttAll = false; ttInit(); const v = ttEarn(), i = ttOf(v), n = TTL[i + 1], a = TTL[i][0], pr = n ? clamp((v - a) / (n[0] - a) * 100, 0, 100) : 100, st = seedTot() || [0, 0], day = t => { const d = new Date(t); return `${d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '년 ' : ''}${d.getMonth() + 1}월 ${d.getDate()}일까지`; };
  const ch1 = u => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${u ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`, old = (prof.ttl || []).slice(-5).reverse();
  const [box, y] = ttBox(`<div class="hd2t"><h2>칭호</h2><button class="btn ghost" type="button" data-x>닫기</button></div><div class="cur">${ttIc(i)}<div><strong>${TTL[i][1]}</strong><span>${Math.round(v) ? `이번 시드로 ${ttW(v)} ${v > 0 ? '벌었어요' : '잃었어요'}` : '이번 시드로 아직 번 돈이 없어요'}</span></div></div><div class="pg"><i style="width:${pr.toFixed(1)}%"></i></div><div class="nxt">${n ? `<span>다음 ${n[1]}</span><span>${ttW(n[0] - v, 1)} 남음</span>` : '<span>가장 높은 칭호예요</span>'}</div>
    <div class="st"><div><small>시드</small><b>${won(prof.seed)}</b></div>${prof.sb ? `<div><small>매매한 판</small><b>${fmt(st[0])}판</b></div><div><small>차트 속 시간</small><b>${st[0] ? gDur(st[1]).replace('약 ', '') : '-'}</b></div>` : ''}</div>` +
    (old.length ? '<h3>이전 칭호</h3>' + old.map(([k, s, t]) => `<div class="ol">${ttIc(k)}<b>${TTL[k][1]}</b><small>시드 ${won(s)} · ${day(t)}</small></div>`).join('') : '') +
    (ttAll ? `<h3>열두 단계</h3><table class="tlist">${TTL.map(([w, t], k) => `<tr class="${k === i ? 'now' : ''}"><td>${ttIc(k)}</td><td>${t}</td><td>${k ? ttW(w) + ' 벌면' : '시작'}</td></tr>`).join('')}</table>` : '') + `<button class="all" type="button" data-all>${ttAll ? '접기' : '열두 단계 보기'} ${ch1(ttAll)}</button>`, 'tw'); if (keep) box.scrollTop = y; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('ttV') && !$('ttV').hidden) $('ttV').hidden = true; });
// PC 맨 위가 두 줄로 넘어가면 칭호 이름은 빼고 동그라미만
function ttFit() { const a = $('acct'), t = document.querySelector('.top'); if (!t || !a.firstChild || !t.offsetHeight) return; a.classList.remove('ico', 'ico2'); if (innerWidth <= 600) return; const h = t.offsetHeight; for (const c of ['ico', 'ico2']) { a.classList.add(c); if (t.offsetHeight < h) return; } a.classList.remove('ico', 'ico2'); }
addEventListener('resize', ttFit);

/* ===== 시드 ===== */
function seedScreen(reset) {
  show('vHome'); $('pick').hidden = true; $('seedBox').hidden = false; $('loadMsg').hidden = true;
  $('seedQuick').innerHTML = [1e6, 5e6, 1e7, 3e7, 1e8].map(v => `<button class="chip" type="button" data-v="${v}">${hanWon(v).replace(' 원', '원')}</button>`).join('');
  const ko = () => { const v = +$('seedIn').value.replace(/\D/g, ''); const o = bkOwe(); $('seedKo').textContent = o ? `간식값 ${hanWon(o)}을 빼고 ${v - o >= 1e5 ? hanWon(v - o) + '으로 ' : ''}시작해요` : v ? hanWon(v) : ''; };
  $('seedQuick').onclick = e => { const v = e.target.dataset.v; if (v) { $('seedIn').value = (+v).toLocaleString('ko-KR'); ko(); } };
  $('seedIn').oninput = () => { const d = $('seedIn').value.replace(/\D/g, ''); $('seedIn').value = d ? (+d).toLocaleString('ko-KR') : ''; ko(); }; ko();
  $('seedGo').onclick = () => { const v = +$('seedIn').value.replace(/\D/g, ''); const owe = bkOwe(); if (!(v - owe >= 100000)) { toast(owe ? `간식값을 빼고 10만 원이 남게 ${hanWon(1e5 + owe)} 이상으로 정해 주세요` : '10만 원 이상으로 정해 주세요'); return; }
    try { if (prof) hbReady(); } catch (e) {} try { if (prof) { ttInit(); prof.ttl = (prof.ttl || []).concat([[prof.tt, prof.seed, Date.now()]]).slice(-30); } } catch (e) {} const old = prof, viaBk = old && bkReady() && weekLeft() > 0, wasBk = !!old && isBroke(); // 파산 재시작은 주 1회 리셋 횟수에 안 셈
    prof = { seed: v - owe, cash: v - owe, lastReset: viaBk ? old.lastReset : Date.now(), bk: old?.bk || 0 }; if (old) Object.assign(prof, { ...Object.fromEntries(['dex', 'ng', 'stk', 'seen0', 'own', 'snack', 'sn', 'cd', 'cdo', 'hb', 'pn', 'sb', 'ttl'].filter(k => old[k] !== undefined).map(k => [k, old[k]])), ev: (old.ev || []).concat({ t: Date.now(), k: wasBk ? 'bk' : 'reset', seed: v - owe }).slice(-100) }); prof.sb = hbTot(); prof.tt = 0; save(); renderAcct(); home(); };
}

/* ===== 2차: 종목 목록 ===== */
// 목록은 미리 뽑아 둔 가벼운 미리보기(최근 60봉)만 받아서 빠르게 보여 준다
const POOL = {};
async function poolShard(k) {
  if (POOL[k]) return POOL[k];
  const r = await cfetch('data/pool/' + k + '.json'); POOL[k] = await r.json(); return POOL[k];
}
// 업종을 켜 둔 동안에는 업종 자료가 있는 회사만 뽑음(12-23 23:58 정 님 카드). 자료가 없는 곳은 모두 상장폐지된 회사라 '자료 없음'이 보이면 티가 남
const secOnly = () => !!set.secH, noSec = c => { const m = meta(c); return !m || m.s == null; };
// 이미 떠 있는 목록에 그런 차트가 있으면: 조건 검색은 그 차트만 빼고, 나머지는 새로 뽑아야 함(true)
function secFix() { if (!secOnly() || !Array.isArray(cands)) return false; const bad = cd => !cd.done && noSec(cd.c); if (!cands.some(bad)) return false; if (set.mode !== 'cs') return true; cands = cands.filter(cd => !bad(cd)); save(); return !cands.length; }
const filterKey = () => [set.mode, set.mkt, set.cap, secOnly() ? 1 : 0].join('|');
async function pickCands() {
  const [cmin, cmax] = CAPS[set.cap]; const out = [], used = new Set(), tried = new Set(); const N = IDX.pool || 0;
  let fails = 0; const seen = new Set(LS.get(PFX + '.seen', [])), spare = []; // 최근에 나온 종목은 한동안 빼고 뽑음
  while (out.length < 5 && tried.size < Math.min(N, 20)) {
    const k = rnd(N); if (tried.has(k)) continue; tried.add(k);
    let P; try { P = await poolShard(k); } catch (e) { if (++fails >= 2) throw e; continue; }
    for (const p of P.slice().sort(() => Math.random() - .5)) {
      if (out.length >= 5) break; if (used.has(p.c)) continue; if (secOnly() && noSec(p.c)) continue; if (badPt(p)) continue; if (IDX.supply && meta(p.c) && meta(p.c).q == null) continue; // 수급 자료가 아예 없는 종목(상폐 99곳)은 티 나서 안 뽑음
      if (set.mkt !== 'all' && p.m !== set.mkt) continue;
      if (set.cap !== 'all' && (p.cap == null || p.cap < cmin || p.cap >= cmax)) continue;
      if (set.mode === 'up' && !p.up) continue;
      if (seen.has(p.c)) { if (spare.length < 10 && !spare.some(x => x.c === p.c)) spare.push(p); continue; }
      used.add(p.c); out.push({ c: p.c, i: p.i, m: p.m, cap: p.cap, o: p.o, h: p.h, l: p.l, x: p.x, ht: p.ht, _z: p._z });
    }
  }
  for (const p of spare) { if (out.length >= 5) break; if (!used.has(p.c)) { used.add(p.c); out.push({ c: p.c, i: p.i, m: p.m, cap: p.cap, o: p.o, h: p.h, l: p.l, x: p.x, ht: p.ht, _z: p._z }); } }
  return out;
}
function markSeen(list) { // 최근 본 종목: 전체 종목 수의 1/4(최대 250개)까지 기억
  const max = Math.min(250, Math.floor(IDX.list.length / 4)); let a = LS.get(PFX + '.seen', []).filter(c => !list.some(x => x.c === c));
  a = a.concat(list.map(x => x.c)); if (a.length > max) a = a.slice(a.length - max); LS.set(PFX + '.seen', a);
}
const saveData = () => !!(navigator.connection && navigator.connection.saveData);
let nextC = null; // 다음 5개 미리 준비
function prepNext() { if (set.mode === 'cs') return; const key = filterKey(); const p = pickCands(); p.catch(() => {}); nextC = { key, p }; }
async function genCands() {
  if (set.mode === 'cs') { if (csRunning) return; $('cands').innerHTML = `<p class="note">위에서 조건을 정하고 <b>${PICK_PC.matches || $('pFilt').classList.contains('open') ? '' : '바꾸기 → '}이 조건으로 차트 찾기</b>를 눌러 주세요.</p>`; return; }
  const cz = $('cands'); cz.style.minHeight = cz.offsetHeight + 'px'; /* 고르는 동안 칸이 줄어 화면이 튀지 않게 */
  cz.innerHTML = '<p class="note">차트 고르는 중…</p>';
  let out; try {
  const key = filterKey();
  try { out = (nextC && nextC.key === key) ? await nextC.p : await pickCands(); }
  catch (e) { nextC = null; $('cands').innerHTML = '<div class="card"><p>차트를 못 받았어요. 인터넷을 확인하고 다시 받아 주세요.</p><button class="btn main" type="button" id="retryC">⟳ 다시 받기</button></div>'; $('retryC').onclick = genCands; return; }
  cands = out; markSeen(out); save(); renderCands(); prepNext();
  } finally { cz.style.minHeight = ''; }
  if (out.length < 5) toast('조건에 맞는 차트가 적어서 ' + out.length + '개만 골랐어요');
}
function redrawCols() { try { if (typeof chart !== 'undefined' && chart && chart.B) chart.draw(); if (rchart && rchart.B) rchart.draw(); if (cands && $('pick') && !$('pick').hidden) renderCands(); } catch (e) {} }
// 미리보기 봉 고르기: PC는 오른쪽 선택 메뉴 맨 밑, 휴대폰은 따라오는 새로고침 밑의 버튼 하나(누를 때마다 일→주→월)
function tfUI(tf) { const N = { D: '일봉', W: '주봉', M: '월봉' }, b = $('tfB'); b.textContent = N[tf]; b.dataset.ctf = tf === 'D' ? 'W' : tf === 'W' ? 'M' : 'D'; b.setAttribute('aria-label', '미리보기 ' + N[tf] + ', 누르면 바뀜');
  $('tfSeg').innerHTML = Object.entries(N).map(([v, t]) => `<button type="button" data-ctf="${v}" class="${v === tf ? 'on' : ''}" aria-pressed="${v === tf}">${t}</button>`).join(''); }
$('pick').addEventListener('click', e => { const b = e.target.closest('[data-ctf]'); if (!b) return; set.ctf = b.dataset.ctf; save(); renderCands(); });
function renderCands() {
  const L = 'ABCDE'; let h = '';
  if (G) h += `<button class="cand cont" type="button" data-g="1"><span class="ci"><span class="nm">진행 중인 판 이어하기</span><span class="meta">봉 ${G.cur - G.s0} / ${G.end - G.s0}</span><span class="px">${fmt(value())}원</span></span></button>`;
  const list = (cands || []).filter(cd => cd.x); // 예전 형식(미리보기 없음)은 건너뜀
  const tf = set.ctf === 'W' || set.ctf === 'M' ? set.ctf : 'D', mg = `<p class="malg">이평선 ${[5, 10, 20].map(n => `<b style="color:${MC(n)}">${n}</b>`).join(' ')}</p>`; $('malgH').innerHTML = mg; tfUI(tf); if (list.length) h += mg;
  for (const [k, cd] of list.entries()) {
    const at = !cd.done && cd.at, x = at && at.x || cd.x, n = x.length, r = x[n - 1] / x[n - 2] - 1, tg = cd.done ? '끝낸 차트' : at ? (at.fin ? '끝까지 봄' : at.cur - cd.i + '봉까지 봄') : '';
    h += `<button class="cand${cd.done || at && at.fin ? ' done' : ''}" type="button" data-k="${k}"><span class="ci"><span class="nm">차트 ${L[k]}${tg ? ` <small class="donetag">${tg}</small>` : ''}</span>${set.secH ? `<span class="secb${meta(cd.c) && meta(cd.c).s != null ? '' : ' no'}">${esc(meta(cd.c) && meta(cd.c).s != null ? secOf(cd.c) : '업종 자료 없음')}</span>` : ''}<span class="px">${fmtP(x[n - 1])}</span><span class="chg ${cl(r)}">${pc(r)}</span><span class="meta">${cd.m === 'KOSPI' ? '코스피' : '코스닥'}${cd.cap != null ? ' · ' + capName(cd.cap) + '주' : ''}</span></span><canvas data-mini="${k}"></canvas></button>`;
  }
  $('cands').innerHTML = h || (cands && !cands.length ? '<p class="note">이 조건에 맞는 차트를 찾지 못했어요. 조건을 바꾸거나 새로고침해 주세요.</p>' : '<p class="note">새로고침을 눌러 차트를 받아 오세요.</p>');
  for (const [k, cd] of list.entries()) { const cv = $('cands').querySelector(`[data-mini="${k}"]`), at = !cd.done && cd.at && cd.at.x ? cd.at : null; if (tf === 'D') mini(cv, at || cd); else miniTF(cv, cd.c, at ? at.cur : cd.i, tf); }
  $('cands').onclick = e => { const b = e.target.closest('.cand'); if (!b) return; if (b.dataset.g) return openGame(); const cd = list[+b.dataset.k]; if (cd.done) return modal('이미 종목명을 본 차트라 다시 할 수 없어요.\n다른 차트를 골라 주세요.', [{ t: '결과 다시 보기', f: () => review(cd.done) }, { t: '확인' }]); if (cd.at && cd.at.fin) return modal('끝까지 다 본 차트라 더 볼 봉이 없어요.\n다른 차트를 골라 주세요.'); if (G) modal('하던 판이 있어요. 그 판을 지금 가격으로 정리하고 새 판을 시작할까요?', [{ t: '취소' }, { t: '정리하고 시작', f: async () => { dropGame() || await endGame(true); startGame(cd); } }]); else startGame(cd); };
  // 다섯 종목 전체 데이터는 뒤에서 미리 받아 둠
  if (!saveData()) setTimeout(async () => { await artOk; for (const cd of list) { if (!$('vGame').hidden) break; try { await load(cd.c); } catch (e) {} } }, 1500);
  if (!list.length && cands && cands.length) genCands();
}
// 첫 화면 맨 위: 후추 인사. 들어올 때마다 모은 후추 중에서 다른 그림
let heroId = null, heroPos = null, heroLine = '', heroBg = null;
const HERO_LINES = ['츄르 줘', '또 왔냥', '그거 살 거야?', '밥그릇 눌러 봐', '나 말고 차트 봐', '밥은 먹었어?', '오늘은 벌 거지?', '쓰다듬어 줘', '냥', '기다렸어', '천천히 해', '손절은 했어?', '물 좀 마셔', '놀아 줘', '오늘도 왔네'];
// 간식: 효과 없음. 사 준 개수만 도감에 쌓임. 그림은 data/snack/{id}.png가 생기면 img에 넣기
const SNACK = [{ id: 'churu', n: '츄르', p: 1000 }, { id: 'chao', n: '챠오츄르', p: 2000 }, { id: 'potato', n: '고구마 말랭이', p: 1500 }, { id: 'milk', n: '펫밀크', p: 2000 }, { id: 'streat', n: '연어 트릿', p: 3000 }, { id: 'ssashimi', n: '연어회', p: 10000 }, { id: 'brisket', n: '우삼겹', p: 8000 }, { id: 'yukhoe', n: '육회', p: 10000 }];
// 금빛육수컵: 가게엔 한 칸, 누르면 맛 고르기. 값은 GOLD_P 하나만 바꾸면 돼요. 그림 키 S_gold(대표), S_gold1~9(맛별)
const GOLD_P = 3000, GOLD = ['가다랑어', '참치', '참치&가리비', '참치&가자미', '참치&가다랑어포', '닭가슴살&치어', '닭가슴살&가리비', '닭가슴살&가다랑어포', '닭가슴살&참치&가다랑어'].map((f, k) => ({ id: 'gold' + (k + 1), n: '금빛육수컵 ' + f, f, p: GOLD_P }));
const SNACK_ALL = [...SNACK, ...GOLD]; let shopGold = false;
const snName = id => /^o\d+$/.test(id) ? ((OWN.find(o => 'o' + o.id === id) || {}).n || '놀이방') : (SNACK_ALL.find(s => s.id === id) || {}).n;
const SNACK_SVG = { streat: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="22" width="14" height="14" rx="4" fill="#f08a5d"/><rect x="28" y="30" width="14" height="14" rx="4" fill="#f4a261"/><rect x="40" y="16" width="14" height="14" rx="4" fill="#e76f51"/></svg>', ssashimi: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="44" rx="26" ry="8" fill="#e9eef3"/><path d="M12 40l12-18 8 18zM26 40l12-20 8 20zM40 40l10-16 6 16z" fill="#ff8c61"/><path d="M18 32l6 6M32 30l6 8M46 32l5 6" stroke="#fff" stroke-width="2"/></svg>', brisket: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="46" rx="26" ry="8" fill="#e9eef3"/><path d="M10 40q11-14 22 0t22 0" stroke="#e5989b" stroke-width="8" fill="none"/><path d="M10 40q11-14 22 0t22 0" stroke="#fff" stroke-width="2" fill="none"/></svg>', yukhoe: '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="46" rx="26" ry="8" fill="#e9eef3"/><path d="M14 44q18-30 36 0z" fill="#c1121f"/><circle cx="32" cy="30" r="7" fill="#ffb703"/></svg>',  churu: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="22" y="6" width="20" height="50" rx="4" fill="#ff9f43"/><rect x="22" y="6" width="20" height="9" fill="#e17000"/><rect x="26" y="24" width="12" height="18" rx="2" fill="#fff3e0"/><path d="M29 30h6M29 35h6" stroke="#e17000" stroke-width="2"/></svg>', chao: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="10" width="16" height="44" rx="4" fill="#5fa8ff"/><rect x="34" y="10" width="16" height="44" rx="4" fill="#ff6b8b"/><rect x="12" y="10" width="16" height="8" fill="#2f6fcc"/><rect x="34" y="10" width="16" height="8" fill="#cc3b5c"/><circle cx="20" cy="34" r="4" fill="#fff"/><circle cx="42" cy="34" r="4" fill="#fff"/></svg>' };
const snackPic = k => ART['S_' + k] ? `<img src="${ART['S_' + k]}" alt="">` : /^gold/.test(k) ? (ART.S_gold ? `<img src="${ART.S_gold}" alt="">` : GOLD_SVG) : SNACK_SVG[k] || '';
const GOLD_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="24" rx="24" ry="8" fill="#f2c94c" stroke="#b8860b" stroke-width="2"/><path d="M10 26 L16 50 Q32 58 48 50 L54 26 Q32 36 10 26Z" fill="#e8892b" stroke="#b55d12" stroke-width="2"/><text x="32" y="28" text-anchor="middle" font-size="9" font-weight="900" fill="#7a4b00">金</text></svg>';
function renderShop() { const have = prof?.snack || {};
  const card = s => `<div class="shopit"><div class="spic">${snackPic(s.id)}</div><b>${esc(s.f || s.n)}</b><span>${fmt(s.p)}원</span><small>지금까지 ${have[s.id] || 0}개</small><button class="btn main" type="button" data-id="${s.id}">사 주기</button></div>`;
  if (shopGold) { $('shopList').innerHTML = `<div class="shopgh"><button class="btn ghost" type="button" data-gold="0">← 간식 목록</button><b>금빛육수컵 맛 고르기</b></div>` + GOLD.map(card).join(''); return; }
  const gn = GOLD.reduce((a, g) => a + (have[g.id] || 0), 0);
  $('shopList').innerHTML = SNACK.map(card).join('') + `<div class="shopit"><div class="spic">${snackPic('gold')}</div><b>금빛육수컵</b><span>${fmt(GOLD_P)}원</span><small>맛 ${GOLD.length}가지 · ${gn}개</small><button class="btn main" type="button" data-gold="1">맛 고르기</button></div>`; }
function floatAmt(el, t) { if (!el) return; const r = el.getBoundingClientRect(), f = document.createElement('span'); f.className = 'famt'; f.textContent = t; f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top) + 'px'; document.body.appendChild(f); setTimeout(() => f.remove(), 1300); }
$('playB').onclick = () => openPlay();
$('netGo').onclick = () => { const f = NET.fail; NET.fail = null; $('netBar').hidden = true; if (f) f(); else netKick(); };
$('netX').onclick = () => { NET.fail = null; NET.mute = Date.now() + 20000; $('netBar').hidden = true; };
$('shopB').onclick = () => { if (isBroke() && !G) return openPlay('bks'); shopGold = false; renderShop(); $('shop').hidden = false; };
// 간식 창이 후추를 가리므로, 마지막에 사 준 간식은 창을 닫을 때 먹으러 감
let snQ = null; const shopClose = () => { $('shop').hidden = true; if (snQ && RM.view === 'vHome') { roamN = 0; RM.quit(); } if (snQ && !huBusy) { const id = snQ; snQ = null; snackEat(id); } };
$('shopX').onclick = shopClose; $('shop').onclick = e => { if (e.target.id === 'shop') shopClose(); };
$('shopList').onclick = e => { const g = e.target.closest('button[data-gold]'); if (g) { shopGold = g.dataset.gold === '1'; renderShop(); $('shopList').closest('.mbox').scrollTop = 0; return; }
  const b = e.target.closest('button[data-id]'); if (!b || !prof) return; const s = SNACK_ALL.find(x => x.id === b.dataset.id);
  if (G) return toast('판을 끝낸 다음에 사 줄 수 있어요'); if (isBroke() || prof.cash - s.p < prof.seed * 0.01) return toast('돈이 모자라요');
  prof.cash -= s.p; prof.snack = prof.snack || {}; prof.snack[s.id] = (prof.snack[s.id] || 0) + 1; prof.sn = (prof.sn || []).concat({ t: Date.now(), id: s.id, p: s.p }).slice(-500);
  floatAmt(b, '-' + fmt(s.p)); save(); renderAcct(); renderShop(); heroLine = sayNext('snack'); heroSay(heroLine); renderHero();
  toast(`후추가 ${s.n}${(s.n.charCodeAt(s.n.length - 1) - 0xAC00) % 28 ? '을' : '를'} 먹었어요`)
  snQ = s.id; artNeed('home'); artNeed('game'); dexCheck(); };
// v20 밥그릇까지 걸어가기: 자리에서 나와(#heroGo) 그릇 옆까지 걸어가 먹고 다시 걸어 돌아옴. 앉아 있던 자리는 빈 그림으로 남음
// 그림은 걷기 HWB1~8, 먹기 EA_*(그릇이 같이 그려져 있어 진짜 그릇 자리에 겹침), 급식기 ML_*(급식기가 그림 오른쪽 끝)
let goT = [], goI = 0;
const goAt = (ms, f) => goT.push(setTimeout(f, ms)), goSm = () => innerWidth <= 480;
function goEnd() { heapHide(false); if (RM.view === 'vHome') RM.stop(); actNow = null; goT.forEach(clearTimeout); goT = []; clearInterval(goI); $('heroGo').hidden = $('heroFd').hidden = $('heroGb').hidden = $('heroFe').hidden = true; $('hero').classList.remove('away'); const im = $('heroHu'); im.classList.remove('gone'); $('heroBub').style.visibility = ''; $('heroPile').querySelectorAll('[data-bw]').forEach(x => { x.style.visibility = ''; }); }
// 도중에 놀이방을 열거나 후추를 끄면 바로 원래 자리로
function goStop() { if (huBusy !== 'eat' && huBusy !== 'meal' && huBusy !== 'act') return; goEnd(); huBusy = null; snQ = null; mealQ = false; if (!$('vHome').hidden && prof) renderHero(); }
function goDone() { goEnd(); huBusy = null; homeEnter(50000 + Math.random() * 40000); if (!$('vHome').hidden && prof) renderHero(); if (snQ && $('shop').hidden) { const id = snQ; snQ = null; snackEat(id); } else if (mealQ) { mealQ = false; mealCall(); } }
// 새 걷기(NW1~4, 955x595 틀)는 꾸미지 않은 후추만. 꾸미기 그림(WW_)은 예전 걷기(136x128)에 맞춰져 있음
const NWK = 595 / 955, nwOk = () => !!ART.NW1 && !wearName(), goW = () => nwOk() ? (goSm() ? 116 : 154) : goSm() ? 88 : 120;
function goSay(t, x) { const b = $('heroGb'), H = $('hero').getBoundingClientRect(), bt = document.querySelector('.hbtns').getBoundingClientRect(); b.textContent = t; b.hidden = false; const w = b.offsetWidth / 2, up = goSm();
  b.style.left = Math.round(Math.max(w + 8, Math.min(x, (up ? bt.left - H.left - 8 : H.width - 150) - w))) + 'px'; b.style.bottom = (up ? 98 : 128) + 'px'; }
// x0에서 x1까지 걷기(그림 왼쪽 끝 기준). ms는 한 번 가는 데 걸리는 최대 시간. 발이 안 미끄러지고 뒷발이 앞발 자국을 밟게 한 장마다 정해진 만큼만 나아감(새 걷기 99/955, 우다다 155/885, 예전 걷기 3.85%)
function goWalk(x0, x1, ms, then, run) { const g = $('heroGo'), im = g.children[0], ov = g.children[1], W = goW(), nw = nwOk(), dir = x1 < x0 ? -1 : 1, st = W * (run ? .175 : nw ? 99 / 955 : .0385), n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / st)), fr = run ? 75 : nw ? Math.max(75, Math.min(125, ms / n)) : Math.max(26, Math.min(80, ms / n)), wr = wearArt('WW_'); let i = 0;
  g.style.width = W + 'px'; g.style.height = Math.round(W * (run ? 425 / 885 : nw ? NWK : 128 / 136)) + 'px'; g.classList.toggle('flip', dir < 0); ov.hidden = !wr; if (wr) ov.src = wr; g.hidden = false;
  const step = () => { im.src = run ? ART['RN' + (i % 4 + 1)] : nw ? ART['NW' + (i % 4 + 1)] : ART['HWB' + (i % 8 + 1)]; g.style.marginBottom = run ? Math.round(W * [0, .028, 0, .009][i % 4]) + 'px' : ''; g.style.left = Math.round(i >= n ? x1 : x0 + dir * st * i) + 'px'; if (i++ >= n) { clearInterval(goI); g.style.marginBottom = ''; then(); } }; clearInterval(goI); step(); goI = setInterval(step, fr); }
// 자리에서 나와 배너 가운데쯤까지 걸어가 한 가지 하고 돌아옴. 쉬는 자리는 빈 채로 남음
const ACT = { // w는 그림 비율(너비/높이), s는 [그림, ms] 순서
  lick: { r: 357 / 771, h: 1, s: [['s', 1100], ['1', 130], ['2', 260], ['1', 130], ['2', 320], ['1', 130], ['s', 700], ['h', 220], ['c', 800], ['h', 280], ['s', 1500], ['h', 220], ['c', 700], ['h', 280], ['s', 900]], k: x => 'ST_' + x },
  peek: { r: 383 / 783, h: 1, s: [['f', 900], ['r', 1500], ['u', 1300], ['l', 1400], ['f', 900]], k: x => 'PQ_' + x },
  belly: { r: 738 / 712, h: .82, s: [['rest', 900], ['kick1', 380], ['rest', 260], ['kick2', 380], ['rest', 260], ['kick1', 380], ['rest', 260], ['kick2', 380], ['rest', 1300], ['kick1', 380], ['rest', 260], ['kick2', 380], ['rest', 900]], k: x => 'BL_' + x },
  hug: { r: 857 / 802, h: .76, s: [['open', 2400], ['half', 260], ['closed', 900], ['half', 320], ['open', 2400], ['half', 260], ['closed', 900], ['half', 320], ['open', 900]], k: x => 'HB_' + x },
  loaf: { r: 792 / 611, h: .7, s: [['open', 2200], ['closed', 260], ['open', 300], ['closed', 1500], ['open', 1600], ['closed', 260], ['open', 1500], ['closed', 3200], ['open', 1200]], k: x => 'LF_' + x },
  lie: { r: 838 / 557, h: .64, s: [['lick', 380], ['up', 300], ['lick', 380], ['up', 300], ['lick', 380], ['up', 300], ['lick', 380], ['up', 500], ['wide', 2200], ['up', 500], ['lick', 380], ['up', 300], ['lick', 380], ['up', 900]], k: x => 'LI_' + x },
  groom: { r: 795 / 812, h: .88, s: [['down', 420], ['up', 380], ['down', 420], ['up', 380], ['down', 300], ['toes', 1100], ['down', 420], ['up', 380], ['down', 420], ['up', 380], ['down', 300], ['toes', 1100], ['down', 420], ['up', 600]], k: x => 'GF_' + x },
  // v24. pk는 그림 묶음(없으면 mov). come은 comeGo가 따로 그림
  twist: { pk: 'mov2', r: 717 / 660, h: .86, s: [['down', 260], ['up', 220], ['down', 260], ['up', 220], ['down', 240], ['curl', 260], ['down', 300], ['curl', 260], ['down', 300], ['up', 240], ['down', 260], ['up', 900], ['upcurl', 260], ['up', 300], ['upcurl', 260], ['up', 700], ['down', 260], ['up', 220], ['down', 260], ['up', 220], ['down', 240], ['curl', 260], ['down', 300], ['up', 900]], k: x => 'GT_' + x },
  round: { pk: 'mov2', r: 724 / 779, h: .97, s: [['open', 900], ['curl', 320], ['open', 360], ['curl', 320], ['open', 360], ['curl', 320], ['open', 1400], ['curl', 320], ['open', 360], ['curl', 320], ['open', 1400]], k: x => 'GN_' + x },
  side: { pk: 'mov2', r: 687 / 726, h: .93, s: [['rest_open', 900], ['rest_curl', 320], ['rest_open', 360], ['rest_curl', 320], ['rest_open', 360], ['rest_curl', 320], ['rest_open', 1200], ['pause_open', 1300], ['pause_curl', 320], ['pause_open', 900], ['rest_open', 900], ['rest_curl', 320], ['rest_open', 900]], k: x => 'GP_' + x },
  bunt: { pk: 'mov2', r: 340 / 330, h: .88, s: [['1', 900], ['2', 350], ['3', 700], ['4', 650], ['3', 550], ['4', 650], ['3', 550], ['4', 900], ['2', 350], ['1', 900]], k: x => 'BT_' + x },
  lean: { pk: 'mov2', r: 540 / 460, h: .82, s: [['1', 3000], ['2', 260], ['3', 1300], ['2', 260], ['1', 2600]], k: x => 'LN_' + x },
  // 12-24 확정(art_mov4): 고개 뒤집기, 장난감 안은 옆모습
  flip: { pk: 'mov4', r: 830 / 501, h: .57, s: [['closed', 1600], ['open', 1300], ['closed', 900], ['open', 1700], ['closed', 1600], ['open', 1300], ['closed', 900]], k: x => 'FP_' + x },
  hugs: { pk: 'mov4', r: 737 / 500, h: .62, s: [['open', 2400], ['closed', 280], ['open', 400], ['closed', 1100], ['open', 1500], ['closed', 280], ['open', 2400], ['closed', 1100], ['open', 1500]], k: x => 'HS_' + x },
  come: { pk: 'mov2', r: 599 / 723, h: 1.02, s: [], k: x => 'CS_' + x } };
// 저 멀리서 우리 쪽으로 걸어와 앉아 올려다보기. [가운데 x, 발 y, 배율]은 원본 px, 디딘 발이 안 미끄러지게 계산한 값(mascot/src/come3.py). 마지막 자리가 0
const COME = [[410, 205, .4], [386, 192, .423], [365, 178, .447], [331, 163, .473], [302, 151, .5], [272, 134, .528], [247, 117, .559], [204, 98, .591], [168, 84, .624], [130, 63, .66], [98, 41, .698], [45, 18, .738], [0, 0, .78]];
function comeGo(fd, xc, m, then) { const put = (f, x, y, w, h) => { fd.src = f.startsWith('CS_') ? sitUp(f.slice(3)) : ART[f]; fd.style.cssText = `left:${Math.round(x - w / 2)}px;margin-bottom:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`; }; let t = 0; fd.hidden = false;
  COME.forEach(([x, y, k], i) => { goAt(t, () => put('CM_' + (i % 4 + 1), xc + x * m, y * m * .35, 630 * k * m, 784 * k * m)); t += 185; }); t += 75;
  for (const [f, ms] of [['open', 1500], ['closed', 900], ['open', 1500], ['meow', 900], ['open', 700], ['closed', 260], ['open', 1600]]) { goAt(t, () => put('CS_' + f, xc - 50 * m, 0, 599 * .72 * m, 723 * .72 * m)); t += ms; } goAt(t, then); }
// 걸어와 앉은 뒤 우는 입모양(SM_, art_mov4). CS_와 같은 틀이고, 못 받았으면 우는 컷만 뺀 예전 그림으로
const sitUp = f => ART['SM_' + f] || ART['CS_' + f] || ART.CS_open;
const sitP = {}; // 앉은 후추 + 고른 꾸미기를 겹친 그림(한 번 만들어 두고 씀)
const SIT_W = { cap: 'cap', scrunchie: 'scrunchie', topknot: 'topknot', bunny: 'bunny', mint_collar: 'mint_ribbon', red_collar: 'red_collar' };
async function sitWear() { const w = SIT_W[wearName()]; if (!w) return ''; if (!sitP[w]) { const ld = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; }), o = await ld(ART['SW_' + w]); if (!o) return ''; for (const k of 's12hc') { const b = await ld(ART['ST_' + k]), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); x.drawImage(o, 0, 0); ART['ST_' + k + w] = c.toDataURL(); } sitP[w] = 1; } return w; }
async function actGo(k) { huBusy = 'act'; if (!(await artNeed('game')) || !(await artNeed('mov')) || (ACT[k] && ACT[k].pk && !(await artNeed(ACT[k].pk))) || (wearName() && !(await artNeed('wear')))) { if (huBusy === 'act') huBusy = null; return; } if (k === 'come') await artNeed('mov4'); const w = await sitWear(); if (huBusy !== 'act') return; huBusy = null; if ($('vHome').hidden) return; renderHero(); huBusy = 'act'; set.haT = Date.now(); save();
  const sm = goSm(), x0 = goLeave(), W = goW(), HW = $('hero').clientWidth, b = goBowl();
  if (k === 'dash') { const xr = Math.round(b.x - W * .95); return goWalk(x0, xr, 0, () => goAt(500, () => goWalk(xr, x0, 0, goDone, true)), true); }
  const A = ACT[k], h = Math.round((sm ? 84 : 124) * A.h), fw = Math.round(h * A.r), xc = Math.round(Math.max(x0 + W, Math.min(sm ? HW * .6 : HW * .5, b.x - fw / 2 - 6))), lean = k === 'lean', x1 = lean ? 0 : Math.round(xc - W / 2), fd = $('heroFd');
  if (k === 'come') { const m = h / (723 * .72), xs = Math.round(Math.min(b.x - W, xc + COME[0][0] * m - W / 2)); return goWalk(x0, xs, 4200, () => { $('heroGo').children[0].src = ART.NWu; goAt(500, () => { $('heroGo').hidden = true; actNow = k; comeGo(fd, xs + W / 2 - COME[0][0] * m, m, () => { fd.hidden = true; actNow = null; goWalk(Math.round(xs + W / 2 - (COME[0][0] + 50) * m - W / 2), x0, 5200, goDone); }); }); }); }
  goWalk(x0, x1, 4200, () => { $('heroGo').hidden = true; fd.style.cssText = `left:${lean ? Math.round(-fw * .095) : Math.round(xc - fw / 2)}px;width:${fw}px;height:${h}px`; fd.hidden = false; actNow = k; let t = 0;
    for (const [f, ms] of A.s) { goAt(t, () => { fd.src = ART[A.k(f) + (k === 'lick' ? w : '')]; }); t += ms; }
    goAt(t, () => { fd.hidden = true; actNow = null; goWalk(x1, x0, 5200, goDone); }); }); }
// v27 장난감 더미(12-23 23:14 정 님): 장난감을 PILE_N개부터(11 = 10개 넘게) 사 주면 가끔 더미로 걸어가 파고듦. 머리만 빼꼼 / 엉덩이만 / 꼬리만. 하는 동안 진짜 무더기는 숨기고 그림 속 더미로 바꿔 보여 줌
const PILE_N = 11, PILE = { peek: [['p1', 2200], ['p2', 260], ['p1', 320], ['p2', 700], ['p1', 1900], ['p2', 260], ['p1', 1800], ['p2', 900], ['p1', 1500]], butt: 'b', tail: 't' };
for (const k of ['butt', 'tail']) { const c = PILE[k], q = [[c + '1', 900]]; for (let i = 0; i < 14; i++) q.push([c + (i % 2 ? 1 : 2), i === 5 ? 1300 : 480]); q.push([c + '1', 1500]); PILE[k] = q; }
let pileLast = '';
// PC 배너에서 바구니나 더미가 실제로 놓인 가운데(배너 기준 x)
const heapMid = () => { if (!pcT()) return null; const E = [...$('heroPile').querySelectorAll('.bskb,.heap:not(.out)')].map(e => e.getBoundingClientRect()); return E.length ? (Math.min(...E.map(r => r.left)) + Math.max(...E.map(r => r.right))) / 2 - $('hero').getBoundingClientRect().left : null; };
const pileOk = () => ownToyN() - outN() >= PILE_N, heapHide = on => $('heroPile').querySelectorAll('.heap:not(.out),b,.bskb').forEach(x => { x.style.visibility = on ? 'hidden' : ''; });
async function pileGo(kind) { huBusy = 'act'; if (!(await artNeed('game')) || !(await artNeed('mov')) || !(await artNeed('pile')) || (wearName() && !(await artNeed('wear')))) { if (huBusy === 'act') huBusy = null; return; } if (huBusy !== 'act') return; huBusy = null; if ($('vHome').hidden) return; renderHero(); huBusy = 'act'; set.haT = Date.now(); save();
  const L = seatLay(innerWidth <= 480 ? .87 : 1.2), k = innerWidth <= 480 ? .87 : 1.2, hw = heapW(Math.min(ownToyN() - outN(), HEAP_MAX), heapSz(k)), xc = nb() ? bskX() + BSK / 2 : heapMid() ?? plX(k) + L.x0 + hw / 2, w = Math.round(Math.max(hw * 1.12, goSm() ? 112 : 176)), h = Math.round(w * 695 / 806), x0 = goLeave(), W = goW(), x1 = Math.round(xc - W / 2), fd = $('heroFd'), l = Math.round(Math.max(2, xc - w / 2));
  const N = Object.keys(PILE).filter(x => x !== pileLast), kd = kind || N[Math.floor(Math.random() * N.length)]; pileLast = kd;
  goWalk(x0, x1, 4200, () => { $('heroGo').hidden = true; heapHide(true); fd.style.cssText = `left:${l}px;width:${w}px;height:${h}px`; fd.hidden = false; actNow = 'pile'; let t = 0; for (const [f, ms] of PILE[kd]) { goAt(t, () => { fd.src = ART['TP_' + f]; }); t += ms; }
    goAt(t, () => { fd.hidden = true; actNow = null; heapHide(false); goWalk(x1, x0, 5200, goDone); }); }); }
// v25 배너 왼쪽으로 걸어 나가 화면 곳곳의 빈자리를 두어 번 지나다니고 돌아옴(RM). 빈자리가 없으면 안 나감
let roamN = 0;
async function roamGo(want) { huBusy = 'act'; if (!(await artNeed('game')) || !(await artNeed('mov')) || !(await artNeed('mov2')) || (wearName() && !(await artNeed('wear')))) { if (huBusy === 'act') huBusy = null; return; } await artNeed('mov4'); if (huBusy !== 'act') return; huBusy = null; if ($('vHome').hidden) return;
  const w = goSm() ? 124 : 176; if (!RM.pick('vHome', w)) return homeEnter(20000); renderHero(); huBusy = 'act'; set.haT = Date.now(); save(); const x0 = goLeave(), W = goW(); roamN = 2 + (Math.random() < .5 ? 1 : 0);
  const back = () => goWalk(-W - 4, x0, 5200, goDone), lap = () => { const L = roamN-- > 0 && ((want === 'ledge' || Math.random() < .4) && RM.ledge('vHome', w) || RM.pick('vHome', w)); if (!L) return back(); RM.go(L, 'vHome', () => { if (huBusy !== 'act') return; if ($('vHome').hidden) return goStop(); goAt(700, lap); }, { click: () => { RM.say('냥'); RM.shoo(); } }); };
  const out = () => { $('heroGo').hidden = true; goAt(500, lap); }; if ($('hero').getBoundingClientRect().bottom < 60) out(); else goWalk(x0, -W - 4, 5000, out); }
// 자리 비우기. 돌려주는 값은 걷기 시작할 x
let goX0 = 0; // 자리에서 처음 나올 때의 위치. 도중에 밥 먹으러 갔다가도 여기로 돌아옴
function goLeave() { if ($('hero').classList.contains('away')) return goX0; playT.forEach(clearTimeout); playT = []; clearTimeout(purrT); const h = $('hero'), im = $('heroHu'), H = h.getBoundingClientRect(), r = im.getBoundingClientRect(), pl = heroLook && ownOn('place');
  h.classList.remove('purr'); h.classList.add('away'); if (pl && ART[pl.art]) im.src = ART[pl.art]; else im.classList.add('gone'); $('heroBub').style.visibility = 'hidden'; return goX0 = Math.round(r.left - H.left + r.width / 2 - goW() / 2); }
// 그릇 왼쪽 끝 x(배너 기준)와 핑크 그릇 그림
function goBowl() { const H = $('hero').getBoundingClientRect(), b = $('heroPile').querySelector('[data-bw]:not([data-bw=mint])'); if (b) { const r = b.getBoundingClientRect(); return { x: r.left - H.left, c: r.left - H.left + r.width / 2, el: b }; }
  const k = goSm() ? .87 : 1.2, x = $('heroPile').getBoundingClientRect().left - H.left + bowlX(k); return { x: x - 15 * k, c: x, el: null }; }
async function snackEat(id) { if (!huOn() || huBusy) return; huBusy = 'eat'; const gold = /^gold/.test(id), key = gold ? 'broth' : id;
  const ok = await artNeed('home') && await artNeed('game') && await artNeed('mov'), fr = !ok ? [] : id === 'potato' ? [ART.EA_pot1, ART.EA_pot2] : [ART['EA_' + key]];
  if (wearName()) await artNeed('wear'); if (huBusy !== 'eat') return; huBusy = null; if ($('vHome').hidden) return; if (!fr[0]) return; renderHero(); // 그릇을 놓고 나서
  huBusy = 'eat'; const b = goBowl(), sm = goSm(), lie = id === 'potato', x0 = goLeave(), W = goW(), fd = $('heroFd'), w = lie ? (sm ? 132 : 176) : sm ? 80 : 108, hh = Math.round(w * (lie ? 138 / 300 : 228 / 260)), x1 = Math.round(b.x - W * .9), xe = Math.round(lie ? b.x - w - 2 : b.c - w * .74);
  goWalk(x0, x1, 4200, () => { $('heroGo').hidden = true; if (!lie && b.el) b.el.style.visibility = 'hidden'; fd.style.cssText = `left:${xe}px;width:${w}px;height:${hh}px`; fd.src = fr[0]; fd.hidden = false; let k = 0; if (fr[1]) goI = setInterval(() => { fd.src = fr[++k % 2]; }, 450);
    birdSteal(); goAt(500, () => goSay(id === 'milk' || gold ? '할짝할짝' : '냠냠', xe + w * .5));
    goAt(4000, () => { clearInterval(goI); fd.hidden = $('heroGb').hidden = true; if (b.el) b.el.style.visibility = ''; goWalk(x1, x0, 5200, goDone); }); }); }
// 밥시간: 급식기(#heroFe)가 그릇 왼쪽에서 사료를 붓고, 후추가 가서 먹고(#heroFd에 후추와 급식기가 한 장으로) 돌아옴
// 밥그릇이나 급식기를 누르면(mealCall) 하던 동작 그 자리에서 고개만 들었다가 달려감. 2시간마다 저절로 나오는 밥(mealTry)은 걸어감
let mealQ = false, mealLd = false, mealPre = false;
const ownFeeder = () => ownCnt(38) > 0; // 산 급식기는 늘 그 자리에(12-23 23:11 정 님)
function mealPos() { const b = goBowl(), w = goSm() ? 156 : 212, xf = Math.round(b.x - w - 4); return { w, xf, x1: Math.round(xf + w * .77 - goW() * .9), css: `left:${xf}px;width:${w}px;height:${Math.round(w * 141 / 300)}px` }; }
function feSet(k) { const fe = $('heroFe'); fe.style.cssText = mealPos().css; fe.src = ART['ML_' + k]; fe.hidden = false; }
// 밥그릇(산 사람은 급식기까지)을 덮는 누르는 자리. 급식기를 산 사람은 늘 서 있음
function bowlPos() { const bb = $('bowlB'), g = goBowl(), m = $('heroPile').querySelector('[data-bw=mint]'), H = $('hero').getBoundingClientRect(); bb.hidden = !g.el; if (!g.el) return; const st = ownFeeder();
  if (st && !ART_PK.meal) artNeed('meal').then(ok => ok && !$('vHome').hidden && huBusy !== 'meal' && bowlPos()); if (!mealPre) { mealPre = true; setTimeout(mealNeed, 2500); } if (huBusy !== 'meal') { if (st && ART.ML_X) feSet('X'); else $('heroFe').hidden = true; }
  const r = (m || g.el).getBoundingClientRect().right - H.left + 5, l = g.x - 5 - (st ? mealPos().w * .23 + 2 : 0); bb.style.height = nb() ? (st ? '41px' : '32px') : st ? '64px' : '56px'; bb.style.left = Math.round(l) + 'px'; bb.style.width = Math.round(Math.max(44, r - l)) + 'px'; }
function mealSay(t) { const e = [$('heroFd'), $('heroGo')].find(x => !x.hidden); if (!e) return heroSay(t); goSay(t, e.offsetLeft + e.offsetWidth / 2); goAt(1500, () => { $('heroGb').hidden = true; }); }
const mealNeed = async () => (await artNeed('meal')) && (await artNeed('game')) && (await artNeed('mov')) && (!wearName() || await artNeed('wear'));
function mealPour(t, ms) { feSet('X'); for (const k of ['D1', 'D2', 'D1', 'D2', 'F']) { goAt(t, () => feSet(k)); t += ms; } return t; }
function mealGo() { renderHero(); const t = mealPour(380, 380); goAt(t - 200, () => heroSay('밥이다')); goAt(t + 500, () => { const x0 = goLeave(), p = mealPos(); goWalk(x0, p.x1, 3200, () => mealEat(x0, p)); }); }
function mealEat(x0, p) { const fd = $('heroFd'), set1 = k => { fd.src = ART['ML_' + k]; }; $('heroGo').hidden = $('heroFe').hidden = true; fd.style.cssText = p.css; set1('S'); fd.hidden = false; let q = 400; for (let i = 0; i < 12; i++) { goAt(q, () => set1(i % 2 ? 'E2' : 'E1')); q += 420; }
  birdSteal(); goAt(1200, () => goSay('냠냠', p.xf + p.w * .6)); goAt(q, () => { $('heroGb').hidden = true; set1('L'); }); goAt(q + 1500, () => { fd.hidden = true; feSet('X'); huBusy = 'act'; /* 돌아가는 길에 또 누르면 바로 다시 감 */ goWalk(p.x1, x0, 5200, goDone); }); }
async function mealCall() { if (!prof || !huOn() || mealLd || $('vHome').hidden || !$('modal').hidden || huBusy === 'meal' || huBusy === 'play') return;
  if (huBusy === 'eat') { mealQ = true; return mealSay('이것만 먹고'); }
  mealLd = true; if (!ART_PK.meal || !ART_PK.mov) mealSay('밥?!'); const ok = await mealNeed(); mealLd = false; if (!ok) return toast('그림을 못 불러왔어요. 잠시 뒤에 다시 해 주세요'); if ($('vHome').hidden || !huOn() || huBusy === 'meal' || huBusy === 'eat' || huBusy === 'play') return;
  const fd = $('heroFd'), go = $('heroGo'), sm = goSm(), W = goW(), HW = $('hero').clientWidth, wn = wearName(), was = huBusy, ak = actNow; let xc = null, up = null; const rm = was === 'act' && (RM.view === 'vHome' || (go.hidden && fd.hidden)); if (RM.view === 'vHome') RM.stop();
  goT.forEach(clearTimeout); goT = []; clearInterval(goI); actNow = null; heapHide(false); $('heroGb').hidden = true; set.mealT = Date.now(); save();
  if (rm) xc = -W; // 화면 산책 중이면 배너 왼쪽 밖에서 달려 들어옴
  else if (was === 'act' && !go.hidden) { xc = go.offsetLeft + W / 2; go.style.marginBottom = ''; go.children[0].src = nwOk() ? ART.NWu : ART.HWB1; } // 걷던 중이면 멈춰 서서 우리를 봄
  else if (was === 'act' && !fd.hidden) { xc = fd.offsetLeft + fd.offsetWidth / 2; if (ak === 'lick' && wn) fd.src = ART['ST_s' + SIT_W[wn]] || fd.src; else up = ak === 'hug' ? ['hug', 'half', 'open'] : ak === 'hugs' ? ['hugs', 'closed', 'open'] : ak === 'loaf' || ak === 'hunt' ? ['loaf', 'closed', 'open'] : ak === 'lick' || ak === 'peek' || ak === 'come' || ak === 'bunt' ? ['peek', 'f', 'r'] : ['lie', 'up', 'wide']; }
  else { if (was === 'home') { playT.forEach(clearTimeout); playT = []; $('hero').querySelectorAll('.sunlight').forEach(x => x.remove()); $('hero').classList.remove('tall', 'lie', 'mw'); huBusy = null; renderHero(); }
    if (!heroLook && !wn && !fatToday()) { xc = goLeave() + W / 2; up = was === 'home' || Math.random() < .5 ? ['lie', 'up', 'wide'] : ['loaf', 'closed', 'open']; } } // 자리에 앉았거나 꾸민 후추는 그 모습 그대로 말만 하고 출발
  huBusy = 'meal'; if (up) { const [k, f0, f1] = up, A = ACT[k], h = Math.round((sm ? 84 : 124) * A.h), w = Math.round(h * A.r); fd.style.cssText = `left:${Math.round(Math.max(2, Math.min(HW - w - 2, xc - w / 2)))}px;width:${w}px;height:${h}px`; fd.src = ART[A.k(f0)]; fd.hidden = false; goAt(160, () => { fd.src = ART[A.k(f1)]; }); }
  mealPour(60, 230); xc == null ? heroSay('밥?!') : goSay('밥?!', xc);
  goAt(720, () => { const x0 = goLeave(), p = mealPos(); $('heroGb').hidden = fd.hidden = true; goRun(xc == null ? x0 : Math.round(xc - W / 2), p.x1, () => goAt(220, () => mealEat(x0, p))); }); }
// 우다다로 뛰다가 끝 30%는 걸음으로 바뀌며 점점 느려져 멈춤. 꾸민 후추는 뛰는 그림이 없어 빠른 걸음으로
function goRun(x0, x1, then) { const g = $('heroGo'), im = g.children[0], ov = g.children[1], W = goW(), nw = nwOk(), D = Math.abs(x1 - x0), dir = x1 < x0 ? -1 : 1, wr = wearArt('WW_'); let d = 0, i = 0;
  g.style.width = W + 'px'; g.classList.toggle('flip', dir < 0); ov.hidden = !wr; if (wr) ov.src = wr; g.hidden = false;
  const step = () => { const rest = D - d, run = nw && D > W && d < D * .7, q = Math.min(1, Math.max(0, (d / D - .7) / .3)); g.style.height = Math.round(W * (run ? 425 / 885 : nw ? NWK : 128 / 136)) + 'px'; g.style.left = Math.round(x0 + dir * d) + 'px';
    im.src = run ? ART['RN' + (i % 4 + 1)] : nw ? ART['NW' + (rest < 1 ? 'p' : i % 4 + 1)] : ART['HWB' + (i % 8 + 1)]; g.style.marginBottom = run ? Math.round(W * [0, .028, 0, .009][i % 4]) + 'px' : ''; i++; if (rest < 1) return then();
    d = Math.min(D, d + W * (run ? .19 : nw ? 99 / 955 : .05 - .02 * q)); goAt(run ? 62 : nw ? 65 + 135 * q : 24 + 40 * q, step); }; step(); }
$('bowlB').onclick = mealCall;
// v25 물건 끌어서 옮기기(첫 화면): 장난감, 쉬는 자리, 밥그릇. 7px 넘게 움직여야 끌기이고, 그냥 누르면 원래 하던 일(밥 주기, 옮겨 앉기). 휴대폰은 위아래로 밀면 화면이 움직임(touch-action: pan-y)
let mvD = null, mvT = 0;
const mvMax = () => { const H = $('hero').getBoundingClientRect(), b = document.querySelector('.hbtns').getBoundingClientRect(); return b.width && b.bottom > H.bottom - 40 && b.top < H.bottom ? b.left - H.left - 22 : H.width - 22; }; // PC는 간식 주기 버튼에 가리지 않게
$('hero').addEventListener('pointerdown', e => { if (!prof || mvD || e.button > 0) return; const el = e.target.closest(nb() ? '.hpile .heap,#bowlB,#heroHu' : '.hpile .heap,.hpile [data-pl],#bowlB'); if (!el) return; const hu = el.id === 'heroHu'; if (hu && huBusy) return; const bw = el.id === 'bowlB'; if (bw && huBusy && huBusy !== 'home' && huBusy !== 'act') return; if (e.pointerType === 'mouse') e.preventDefault();
  mvD = { el, bw, hu, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
addEventListener('pointermove', e => { const d = mvD; if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on) { const th = d.bw ? 18 : 7; if (Math.abs(dx) < th && (e.pointerType === 'touch' || Math.abs(dy) < th)) return; d.on = true;
    if (d.el.closest('.shelf')) { // 선반에서 끌어내면 바닥에 놓는 그림으로 바꿔 끌기
      const b = d.el, r = b.getBoundingClientRect(), P = $('heroPile').getBoundingClientRect(), x = ownOf(b.dataset.pl), im = document.createElement('img');
      im.src = ART[x.art] || ''; im.alt = ''; im.draggable = false; im.dataset.pl = x.id; im.style.cssText = `left:${Math.round(r.left + r.width / 2 - P.left)}px;bottom:${Math.round(P.bottom - r.bottom)}px;width:70px;height:70px`;
      b.innerHTML = ''; $('heroPile').appendChild(im); d.el = im; }
    try { d.el.setPointerCapture(d.id); } catch (x) {}
    if (d.hu) { d.x0 = huX(); d.els = [$('hero')]; $('hero').classList.add('humv'); return; }
    d.els = d.bw ? [...$('heroPile').querySelectorAll('[data-bw]')] : [d.el]; d.l0 = d.els.map(x => x.offsetLeft); d.b0 = parseInt(d.el.style.bottom) || 0; d.pl = $('heroPile').offsetLeft; d.els.forEach(x => x.classList.add('mving')); if (d.bw) $('heroFe').hidden = true; }
  d.px = e.clientX; d.py = e.clientY;
  if (d.hu) { if (huBusy) return mvEnd(false); d.f = Math.max(0, Math.min(huMax(), d.x0 + dx)); $('heroPile').parentNode.style.marginLeft = d.f - 2 + 'px'; $('heroPile').querySelectorAll('.stoy').forEach(x => { x.style.marginLeft = d.f - d.x0 + 'px'; }); return; }
  const k = innerWidth <= 480 ? .87 : 1.2, lo = d.bw ? bowlMin(k) : 22, hi = d.bw ? bowlX0(k) + plX(k) + (k < 1 ? 34 : 40) : mvMax(); d.f = Math.max(lo, Math.min(hi, d.pl + d.l0[0] + dx)); d.els.forEach((x, i) => { x.style.left = d.f - d.pl + d.l0[i] - d.l0[0] + 'px'; if (!d.bw) x.style.bottom = Math.max(0, Math.min($('hero').clientHeight * .55, d.b0 - dy)) + 'px'; }); });
function mvEnd(ok) { const d = mvD; if (!d) return; if (!d.on) { mvD = null; return; } mvT = Date.now(); const k = innerWidth <= 480 ? .87 : 1.2, HW = $('hero').clientWidth, own = prof.own = prof.own || {}, A = own.at = own.at || {}, f = +(d.f / HW).toFixed(4);
  if (d.hu) { mvD = null; $('hero').classList.remove('humv'); if (seatT) seatT.at = Date.now(); if (ok && d.f != null) { if (d.f < 4) delete A.hu; else A.hu = f; save(); } if (!$('vHome').hidden) renderHero(); return; }
  const sh = pcT() && !d.bw && d.el.dataset.pl && $('heroPile').querySelector('.shelf'), sr = sh && sh.getBoundingClientRect(), back = !!sr && d.px > sr.left && d.px < sr.right && d.py > sr.top && d.py < sr.bottom; // 선반 위에 놓으면 다시 선반으로
  if (ok) { if (seatT) seatT.at = Date.now(); // 놓는 순간 방석 위 장난감이 바뀌지 않게
    // 잡은 것 말고는 그대로 있도록 지금 자리를 적어 둠
    if (!nb() && !pcT()) for (const x of $('heroPile').querySelectorAll('[data-pl]')) if (x !== d.el && A['p' + x.dataset.pl] == null) A['p' + x.dataset.pl] = +((d.pl + x.offsetLeft) / HW).toFixed(4);
    if (!nb() && !(pcT() && !inPile()) && !d.bw && !d.el.dataset.pl && !(d.el.dataset.i != null && A.hl)) { const st = seatToy(), sq = heapSeq(st && st.t, true), sl = heapSlots(sq), b = sl === sq ? heapB(sq.length) : A.hl.b, s = Array.from({ length: heapCap(b) }, (_, i) => sl[i] ? sl[i].id : 0); if (d.el.dataset.h != null) s[+d.el.dataset.h] = 0; A.hl = { b, s }; }
    if (d.bw) { if (Math.abs(d.f - bowlX0(k) - plX(k)) < 12) delete A[bwKey()]; else A[bwKey()] = f; }
    else if (d.el.dataset.pl) { if (back) delete A[plKey() + d.el.dataset.pl]; else A[plKey() + d.el.dataset.pl] = f; }
    else { const key = d.el.dataset.mv, a = (A[key] || []).slice(); if (d.el.dataset.i != null) a.splice(+d.el.dataset.i, 1); const L = seatLay(k), h0 = L.x0 + plX(k), n = ownToyN() - outN(); if (nb() ? Math.abs(d.f - bskX() - BSK / 2) > 34 : pcT() && !inPile() ? Math.abs(d.f - (pcGeo().bx + 42 - pcGeo().dx)) > 44 : !(n > (d.el.dataset.i != null ? 0 : 1) && d.f > h0 && d.f < h0 + heapW(Math.min(n, HEAP_MAX), heapSz(k)))) a.push(f); if (a.length) A[key] = a; else delete A[key]; } // 무더기 위에 놓으면 다시 무더기로
    save(); }
  const end = () => { mvD = null; d.els.forEach(x => x.classList.remove('mving', 'mvfall')); if ($('vHome').hidden) return; $('heroPile').innerHTML = heroPileHtml(); trayDraw(); bowlPos(); };
  if (d.bw || !ok || back) return end(); d.el.classList.remove('mving'); d.el.classList.add('mvfall'); d.el.style.bottom = (d.el.dataset.pl && k < 1 ? 20 : 0) + 'px'; setTimeout(end, 200); }
addEventListener('pointerup', e => mvD && e.pointerId === mvD.id && mvEnd(true)); addEventListener('pointercancel', e => mvD && e.pointerId === mvD.id && mvEnd(false));
$('hero').addEventListener('click', e => { if (Date.now() - mvT < 350) { e.stopPropagation(); e.preventDefault(); return; } const t = e.target.closest('.hpile .heap'); if (!t) return; const r = $('heroHu').getBoundingClientRect(); // 후추와 겹친 장난감을 누르면 후추를 누른 것으로
  if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) $('heroHu').click(); else { t.classList.remove('wob'); void t.offsetWidth; t.classList.add('wob'); if (pcT() && inPile()) { trayOn = !trayOn; trayDraw(); } } }, true);
let heroRW = innerWidth; window.addEventListener('resize', () => { if (!prof || huBusy || $('vHome').hidden) return; if (heroRW !== innerWidth && (innerWidth <= 480 || heroRW <= 480)) { heroRW = innerWidth; return renderHero(); } heroRW = innerWidth; if (prof && pcT()) { pileDraw(); trayDraw(); } else bowlPos(); });
// v23 까치(m)·물까치(a): 첫 화면 후추 둘레를 종종걸음으로 맴돌다 가끔 후추 머리나 장난감 무더기에 앉고, 밥그릇을 쪼아 먹고 날아감. 매매 화면에는 안 나옴(차트를 가려서)
// 그림 BD_{a|m}_{stand,walk,peck,up,down}은 460x360 틀, 왼쪽을 봄, 발은 y=350. 자리(x, y)는 배너 안에서 발이 닿는 점(y는 바닥에서 위로)
let birds = [], birdT = 0, birdRun = 0, actNow = null;
const birdOk = () => !!prof && huOn() && !$('vHome').hidden && document.visibilityState === 'visible', birdW = () => goSm() ? 44 : 60;
function birdEnter(ms) { clearTimeout(birdT); birdT = setTimeout(birdGo, ms); }
function birdStop() { birdRun++; birds.forEach(b => { clearInterval(b.iv); b.el.remove(); }); birds = []; }
function birdPut(b, x, y, f, dir) { const w = birdW(); b.x = x; b.y = y; if (dir) b.dir = dir; if (f && b.f !== f) { b.f = f; b.el.src = ART[`BD_${b.k}_${f}`]; } b.el.style.cssText = `width:${w}px;left:${Math.round(x - w / 2)}px;bottom:${Math.round(y - w * 10 / 460)}px;transform:scaleX(${b.dir > 0 ? -1 : 1})`; }
function birdNew(k) { const el = document.createElement('img'); el.className = 'hbird'; el.alt = ''; $('hero').appendChild(el); const b = { k, el, run: birdRun, iv: 0, dir: -1 }; birds.push(b); return b; }
// 한 동작씩. 그만두라는 신호(birdStop)가 오면 뒤 동작은 하지 않음
const birdTick = (b, ms, f) => new Promise((ok, no) => { let i = 0; clearInterval(b.iv); const t = () => { if (b.run !== birdRun || !birdOk()) { clearInterval(b.iv); return no('stop'); } if (f(i++) === false) { clearInterval(b.iv); ok(); } }; t(); b.iv = setInterval(t, ms); });
const birdFly = (b, x1, y1) => { const x0 = b.x, y0 = b.y, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(8, Math.round(d / (birdW() * .17))), up = Math.min(34, d * .16); return birdTick(b, 45, i => { const p = Math.min(1, i / n); birdPut(b, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p + up * 4 * p * (1 - p), p >= 1 ? 'stand' : i % 4 < 2 ? 'up' : 'down', x1 < x0 ? -1 : 1); if (p >= 1) return false; }); };
const birdHop = (b, x1) => { const x0 = b.x, n = Math.max(2, Math.round(Math.abs(x1 - x0) / (birdW() * .15))); return birdTick(b, 130, i => { birdPut(b, x0 + (x1 - x0) * Math.min(1, i / n), i < n && i % 2 ? 3 : 0, i < n && i % 2 ? 'walk' : 'stand', x1 < x0 ? -1 : 1); if (i >= n) return false; }); };
const birdPeck = (b, n) => birdTick(b, 200, i => { birdPut(b, b.x, b.y, i % 2 ? 'stand' : 'peck'); if (i >= n * 2 - 1) return false; });
const birdWait = (b, ms, at) => birdTick(b, 150, i => { if (at) { const q = at(); if (!q) return false; birdPut(b, q.x, q.y, 'stand'); } if (i * 150 >= ms) return false; });
// 후추 머리 위: 지금 보이는 그림에서 귀 사이의 털이 시작되는 점을 찾음. 걷는 중이거나 배를 보이고 누웠을 때는 없음
const headC = {};
function headOf(src, im) { if (headC[src]) return headC[src]; const c = document.createElement('canvas'), w = c.width = im.naturalWidth, h = c.height = im.naturalHeight; if (!w) return null; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); let d; try { d = x.getImageData(0, 0, w, h).data; } catch (e) { return null; } const on = (i, j) => d[(j * w + i) * 4 + 3] > 120; let top = -1; for (let j = 0; j < h && top < 0; j++) { let n = 0; for (let i = 0; i < w; i++) n += on(i, j); if (n > 1) top = j; } if (top < 0) return null;
  let a = w, b = 0; for (let j = top; j < top + h * .1; j++) for (let i = 0; i < w; i++) if (on(i, j)) { a = Math.min(a, i); b = Math.max(b, i); } const m = Math.round((a + b) / 2); let y = top; while (y < h && !on(m, y)) y++; return headC[src] = { x: m / w, y: y / h, r: w / h }; }
function birdHead() { const fd = $('heroFd'), hu = $('heroHu'), im = !fd.hidden ? (['loaf', 'lick', 'hug'].includes(actNow) ? fd : null) : huBusy || hu.classList.contains('gone') ? null : hu; if (!im || !im.complete) return null; const q = headOf(im.src, im); if (!q) return null;
  const H = $('hero').getBoundingClientRect(), r = im.getBoundingClientRect(), k = Math.min(r.width / q.r, r.height), w = k * q.r, py = getComputedStyle(im).objectPosition.includes('100%') ? 1 : .5; return { x: r.left - H.left + (r.width - w) / 2 + w * q.x, y: H.bottom - (r.top + (r.height - k) * py + k * q.y) - 2 }; }
function birdHeap() { if (actNow === 'pile') return null; const L = [...$('heroPile').querySelectorAll('.heap')]; const pb = pcT() && !inPile() && $('heroPile').querySelector('.bskb'); if (pb) { const H = $('hero').getBoundingClientRect(), r = pb.getBoundingClientRect(); return ownToyN() > outN() ? { x: r.left - H.left + r.width / 2, y: H.bottom - r.top - 12 } : null; } if (!L.length || nb()) { const b = $('heroPile').querySelector('.bskb'); return b && ownToyN() > outN() ? { x: b.offsetLeft + b.offsetWidth / 2 - (inPile() ? 6 : 0), y: inPile() ? Math.max(18, b.offsetHeight - 6) : 58 } : null; } const H = $('hero').getBoundingClientRect(), e = L.reduce((p, q) => parseInt(q.style.bottom) > parseInt(p.style.bottom) ? q : p), r = e.getBoundingClientRect(), q = headOf(e.src, e), z = e.offsetHeight; if (!q) return null; return { x: r.left - H.left + r.width / 2 + (q.x - .5) * z * .8, y: H.bottom - $('heroPile').getBoundingClientRect().bottom + parseInt(e.style.bottom) + Math.min(z, z / q.r) * (1 - q.y) - 3 }; }
// 후추 둘레 바닥에서 아무 데나 한 점(배너 밖으로 안 나가게)
function birdNear() { const H = $('hero').getBoundingClientRect(), im = !$('heroFd').hidden ? $('heroFd') : !$('heroGo').hidden ? $('heroGo') : $('heroHu'), r = im.getBoundingClientRect(), w = birdW(), c = r.left - H.left + r.width / 2; return Math.max(w * .5, Math.min(H.width - w * .6, c + (Math.random() < .3 ? -1 : 1) * (r.width * .3 + Math.random() * w * 2.4))); }
async function birdLife(b, plan) { const HW = $('hero').clientWidth, HH = $('hero').clientHeight, w = birdW(); try { birdPut(b, HW + w, HH * .7, 'up', -1);
    for (const p of plan) { if (p === 'hunt') { if (await huntBird(b)) break; } else if (p === 'near') { const x = birdNear(); if (b.y > 1 || b.x > HW) await birdFly(b, x, 0); else await birdHop(b, x); await birdWait(b, 500 + Math.random() * 900); }
      else if (p === 'peck') await birdPeck(b, 2 + Math.floor(Math.random() * 3));
      else if (p === 'bowl') { const g = goBowl(); if ((!g.el || g.el.dataset.bw === 'empty') && huBusy !== 'meal') continue; /* 빈 그릇은 쪼아 먹지 않음 */ const ea = !!huBusy, x = ea ? Math.min(HW - w * .45, g.c + w * .5) : g.x - w * .3; // 후추가 먹고 있으면 오른쪽에서, 아니면 왼쪽에서
        if (b.y > 1 || b.x > HW || Math.abs(b.x - x) > w * 3) await birdFly(b, x, 0); else await birdHop(b, x); b.dir = ea ? -1 : 1; for (let i = 0; i < 3; i++) { await birdPeck(b, 3); await birdWait(b, 500); } }
      else { const at = p === 'head' ? birdHead : birdHeap, q = at(); if (!q || birds.some(o => o !== b && Math.hypot(o.x - q.x, o.y - q.y) < w * .6)) continue; await birdFly(b, q.x, q.y); if (p === 'heap') { await birdPeck(b, 2); await birdWait(b, 2200, at); } else { const bb = $('heroBub'); /* 말풍선을 새가 가리지 않게 잠깐 숨김 */ bb.style.visibility = 'hidden'; try { await birdWait(b, 3200 + Math.random() * 2200, at); } finally { if (!huBusy) bb.style.visibility = ''; } } } }
    await birdFly(b, b.x < HW * .4 && Math.random() < .5 ? -w : HW + w, HH * .8 + (b.y > HH ? w : 0)); } catch (e) { if (e !== 'stop') console.error(e); }
  clearInterval(b.iv); b.el.remove(); birds = birds.filter(o => o !== b); if (!birds.length) birdEnter(14000 + Math.random() * 16000); }
async function birdGo(force) { if (birds.length) return; if (!birdOk() || !$('modal').hidden || !$('play').hidden || !$('shop').hidden) return birdEnter(9000); if (!(await artNeed('mov')) || !ART.BD_a_up) return birdEnter(60000); if (birds.length || !birdOk()) return;
  const mk = () => { const top = Math.random() < .55 ? 'head' : 'heap', L = ['near', Math.random() < .6 ? 'peck' : 'near', 'near', top, 'near', Math.random() < .5 ? 'bowl' : top === 'head' ? 'heap' : 'head']; if (Math.random() < .4) L.push('near', 'peck'); return L; };
  if (!force && !huntLast && Math.random() < .4 && huntOk()) { huntLast = true; force = ['hunt', 'near', 'peck']; } else if (!force) huntLast = false;
  const ks = !(force && force[0] === 'hunt') && Math.random() < .35 ? ['a', 'm'] : [Math.random() < .6 ? 'a' : 'm'], me = birdRun; ks.forEach((k, i) => setTimeout(() => { if (me === birdRun && birdOk()) birdLife(birdNew(k), Array.isArray(force) ? force : mk()); }, i * 1500)); }
// v27 새 사냥(12-23 06:35, 12-24 00:02 정 님): 새가 밥그릇 옆에 내려앉아 쪼는 동안 후추가 살금살금 가서 납작 엎드려 노리고, 엉덩이를 씰룩씰룩하다 우다다 덮침. 새는 코앞에서 날아가고 후추는 앉아서 올려다보다 돌아옴
// 뛰는 그림이 없는 꾸민 후추, 오늘 살찐 후추, 자리가 좁을 때는 안 함. 휴대폰은 쉬는 자리와 급식기가 다 있으면 좁아서, 한두 걸음 물러났다가 덮침(v28)
let hunt = null, huntLast = false; // { x: 새 자리, fly: 새가 날아갔는지 }
function huntPos() { const w = birdW(), W = goW(), g = goBowl(), bx = Math.round(g.x - (ownFeeder() ? mealPos().w * .23 : 0) - w * .7), H = $('hero').getBoundingClientRect(), r = $('heroHu').getBoundingClientRect(), x0 = Math.round(r.left - H.left + r.width / 2 - W / 2), room = bx - w * .7 - W - x0; return { bx, x0, room, ok: goSm() ? room + Math.max(0, x0 - 4) > W * .3 : room > W * .45 }; }
const huntOk = () => birdOk() && !huBusy && nwOk() && !fatToday() && $('modal').hidden && $('play').hidden && $('shop').hidden && huntPos().ok;
async function huntCat(bx) { huBusy = 'act'; set.haT = Date.now(); save(); const x0 = goLeave(), W = goW(), w = birdW(), sm = goSm(), fd = $('heroFd'), room = bx - w * .7 - W - x0, x1 = Math.round(sm && room < W * .45 ? Math.max(Math.min(x0, 4), x0 - (W * .45 - room)) : x0 + Math.max(0, room - W * (sm ? .9 : 1.9))), tw = Math.round(W * 1.12), th = Math.round(tw * .57);
  goWalk(x0, x1, 9000, () => { $('heroGo').hidden = true; fd.style.cssText = `left:${Math.round(x1 - W * .05)}px;width:${tw}px;height:${th}px`; fd.src = ART.TY_1; fd.hidden = false; actNow = 'hunt'; let t = 1300;
    for (let i = 0; i < 4; i++) { goAt(t, () => { fd.src = ART.TY_2; }); goAt(t + 170, () => { fd.src = ART.TY_1; }); t += 340; } t += 700; // 씰룩씰룩 → 숨 참고 한 번 더 → 덮치기
    for (let i = 0; i < 3; i++) { goAt(t, () => { fd.src = ART.TY_2; }); goAt(t + 120, () => { fd.src = ART.TY_1; }); t += 240; } t += 260;
    goAt(t, () => { fd.hidden = true; actNow = null; const x2 = Math.round(bx - W * .62); goWalk(x1, x2, 0, () => { const A = ACT.peek, h = sm ? 84 : 124, pw = Math.round(h * A.r), xc = x2 + W * .55; if (hunt) hunt.fly = true; $('heroGo').children[0].src = ART.NWp || ART.NW1;
      goAt(260, () => { $('heroGo').hidden = true; fd.style.cssText = `left:${Math.round(xc - pw / 2)}px;width:${pw}px;height:${h}px`; fd.hidden = false; let q = 0; for (const [f, ms] of [['r', 700], ['u', 2200], ['f', 1500]]) { goAt(q, () => { fd.src = ART['PQ_' + f]; }); q += ms; }
        goAt(q, () => { fd.hidden = true; hunt = null; goWalk(x2, x0, 5200, goDone); }); }); }, true); }); }); }
// 새 쪽: 후추가 다가오는 동안 모르고 쪼다가, 덮치는 후추 앞발이 닿기 직전에 날아감. 밥 부르기 등으로 사냥이 끊겨도 날아감
async function huntBird(b) { if (!(await artNeed('mov3')) || !(await artNeed('game')) || !huntOk()) return false; const P = huntPos(), w = birdW(), W = goW(); await birdFly(b, P.bx, 0); if (!huntOk()) return false; b.dir = 1; const h = hunt = { x: P.bx, fly: false }; huntCat(P.bx);
  await birdTick(b, 100, i => { const g = $('heroGo'); if (h.fly || hunt !== h || huBusy !== 'act' || (!g.hidden && actNow === null && g.offsetLeft + W > P.bx - w * .95)) return false; birdPut(b, P.bx, 0, i % 14 < 6 ? (i % 2 ? 'stand' : 'peck') : 'stand', 1); });
  h.fly = true; await birdFly(b, Math.min($('hero').clientWidth + w, P.bx + w * 5), $('hero').clientHeight * .95); return true; }
// 후추가 먹기 시작하면 가끔 날아와 옆에서 뺏어 먹음
function birdSteal() { if (Math.random() < .6) goAt(500, () => { if (birds.length) return; clearTimeout(birdT); birdGo(['bowl', 'near', 'peck']); }); }
// 사 준 자리·꾸미기가 있으면 그 모습, 장난감은 곁에 작게
let heroLook = null;
// 뼈다귀·고기 쿠션을 안고 있을 때: 5~10초마다 저절로 뒷발 팡팡(누를 때와 같은 그림을 빠르게 번갈아)
function heroKick(L) { const im = $('heroHu'), ok = () => heroLook === L && !huBusy && !$('vHome').hidden && im.src; let i = 0; const go = () => { if (!ok()) return; if (document.visibilityState !== 'visible' || Date.now() - kickTap < 2500) { window._kickT = setTimeout(go, 2000); return; } if (i < 10) { im.src = ART[L.kick[i++ % 2]]; window._kickT = setTimeout(go, 170); return; }
    i = 0; im.src = ART[L.a[Math.floor(Math.random() * L.a.length)]]; window._kickT = setTimeout(go, 5000 + Math.random() * 5000); }; window._kickT = setTimeout(go, 2500 + Math.random() * 2500); }
let kickTap = 0;
function heroOwn() { setTimeout(mealTry, 3000); const h = $('hero'), lk = ownOn('place') || ownOn('dress'), toy = ownOn('toy'), ti = $('heroToy'); heroLook = null; h.classList.remove('own', 'cushd', 'cush', 'tow'); clearTimeout(window._kickT);
  if ((lk || toy) && !ART_PK.play) { artNeed('play').then(ok => ok && !$('vHome').hidden && !huBusy && renderHero()); }
  const L = lookOf(() => !$('vHome').hidden && !huBusy && renderHero()); if (L) { const k = L.a[Math.floor(Math.random() * L.a.length)]; if (ART[k]) { $('heroHu').src = ART[k]; heroLook = L; h.classList.add('own'); h.classList.toggle('cushd', !!L.cd); h.classList.toggle('cush', !!L.cu); h.classList.toggle('tow', !!L.tw); if (L.kick) heroKick(L); } }
  // 사 준 장난감은 후추 발치 바닥에 쌓임(heroPileHtml). 위에 있는 건 늘 밑의 두 개 위에 얹힘
  if (ti) ti.hidden = true; h.classList.toggle('nb', nb()); h.classList.toggle('nbs', nb() && !!(pls().length || ownToyN())); h.classList.toggle('nbf', nb() && !!pls().length && ownFeeder()); $('heroPile').parentNode.style.marginLeft = nb() ? huX() - 2 + 'px' : ''; if (nb()) h.style.setProperty('--hx', HU_L + huX() + HU_W / 2 + 'px'), h.style.setProperty('--bs', Math.max(0, huX() - Math.max(0, heroW() - 317)) + 'px'); trayDraw(); const pl = $('heroPile'); if (pl && !mvD) { pl.innerHTML = heroPileHtml(); if ((toyList().length || OWN.some(x => x.kind === 'place' && ownCnt(x.id))) && !ART_PK.play) artNeed('play').then(ok => ok && !$('vHome').hidden && !huBusy && renderHero()); } }
// 장난감 무더기: 큰 인형이 맨 아랫줄, 작은 것이 위. 옆으로도 위로도 서로 겹쳐서 한 더미로 보이게. TOY_F는 크기 비율(없으면 1)
const TOY_F = { 15: 1.3, 14: 1.3, 7: 1.25, 5: 1.2, 4: 1.15, 8: 1.15, 13: 1.15, 9: 1.1, 12: 1.05, 10: .95, 11: .95, 6: .9, 2: .85, 3: 1 }, HEAP_MAX = 21;
let toyNew = 0; // 방금 산 장난감 번호: 무더기에 떨어지는 모습 한 번
// v25 첫 화면에서 끌어 옮긴 물건 자리: prof.own.at = { bowl: 비율, t번호: [비율…], p번호: 비율 }. 비율은 배너 너비에서 물건 가운데가 있는 곳(0~1)이라 화면 크기가 달라도 맞음. 기록 옮기기에 같이 따라감
const atOf = k => ((prof && prof.own && prof.own.at) || {})[k], outOf = t => (atOf('t' + t.id) || []).slice(0, ownCnt(t.id)), outN = () => toyList().reduce((a, t) => a + outOf(t).length, 0);
// v32 휴대폰 배너(12-25 06:20 정 님): 후추는 왼쪽 끝, 쉬는 자리는 오른쪽 책장, 장난감은 바구니. 여기서는 #heroPile의 기준점이 배너 왼쪽 끝(plX = 0)
// 후추 자리는 own.at.hu(왼쪽 끝에서 옮긴 거리 / 배너 너비), 밥그릇은 own.at.bw2. 꺼낸 장난감은 예전처럼 own.at.t번호, 바구니에 있는 것은 적지 않음
const nb = () => innerWidth <= 480 && LAY.ph === 2, bwKey = () => nb() ? 'bw2' : 'bowl', heroW = () => $('hero').clientWidth || innerWidth - 36;
// v33 PC 배너(i123, 12-27 정 님): 쉬는 자리는 한 줄 선반, 장난감은 후추 옆 바구니(또는 지금까지의 더미). 선반에서 끌어낸 자리는 own.at.q번호에 적음.
// 옛 own.at.p번호는 무엇을 끌기만 해도 함께 적혔던 값이라 직접 옮긴 것과 가릴 수 없어 새 배치에서는 쓰지 않고 그대로 둠
const pcT = () => !nb() && innerWidth > 480 && LAY.pc === 2, plKey = () => pcT() ? 'q' : 'p', onShelf = id => atOf('q' + id) == null;
function pcGeo() { const H = $('hero').getBoundingClientRect(), off = $('heroPile').getBoundingClientRect().left - H.left - 2, HW = heroW(), bx = h54() ? 222 : 186, big = HW >= 900, n = pls().length > 3 ? 6 : 3, R = HW - 136;
  let cols = n, cw = big ? 64 : 56, ch = big ? 62 : 56, img = big ? 54 : 48, b = big ? 68 : 96, x = Math.min(400, R - n * cw - 4);
  if (x < 228) { cols = 3; cw = 56; ch = n > 3 ? 46 : 56; img = n > 3 ? 40 : 48; b = 64; x = R - 172; } // 좁으면 두 줄
  return { off, bx, dx: off - plX(1.2), x, b, cols, cw, ch, img, w: cols * cw + 4 }; }
const HU_W = 108, HU_L = 10, pls = () => OWN.filter(x => x.kind === 'place' && ownCnt(x.id));
const shW = () => Math.min(158, heroW() - 190), shX = () => heroW() - shW() - 9, huMax = () => Math.max(0, (pls().length ? shX() : heroW() - 90) - HU_L - HU_W - 2), huX = () => Math.round(Math.max(0, Math.min(huMax(), (atOf('hu') || 0) * heroW())));
// 바구니에 담기 / 쌓아 놓기(prof.own.pile, 12-25 06:47 정 님 카드). 쌓을 때는 후추와 책장 사이에 들어갈 만큼만 넓게
const inPile = () => !!(prof && prof.own && prof.own.pile), BSK = 64, bskIn = () => { const st = seatToy(), L = toyList().filter(t => ART[t.art]).map(t => [t, inBsk(t) - (st && st.t === t ? 1 : 0)]), o = []; for (let k = 0; o.length < 15 && L.some(x => x[1] > k); k++) for (const x of L) if (x[1] > k && o.length < 15) o.push(x[0]); return o; };
const pileR = n => { const rm = (pls().length ? shX() : heroW() - 90) - HU_L - HU_W - huX(), sp = huX() > 40 && rm < 60 ? huX() + HU_L : rm; let B = Math.max(3, Math.min(5, Math.floor((sp + 40 - 27) / 18.5) + 1)); while (B > 1 && B * (B - 1) / 2 >= n) B--; const R = []; for (let k = B; k > 0 && n > 0; k--) { R.push(Math.min(k, n)); n -= k; } return R; };
const bskX = () => { const l = HU_L + huX(), r = (pls().length ? shX() : heroW() - 90) - l - HU_W; return r >= l ? Math.round(l + HU_W + Math.max(-14, Math.min(6, (r - BSK) / 2))) : Math.max(3, Math.round(Math.min(6, l - BSK))); };
const shB = () => ownFeeder() ? 41 : 27, shR = () => ownFeeder() ? 32 : 36; // 급식기를 산 사람은 급식기가 책장을 가리지 않게 책장을 조금 올림
const plX = k => nb() ? 0 : k < 1 ? (h54() ? 54 : 38) : h54() ? 66 : 48; // .hpile의 left와 같게
function outHtml(k, sz) { const HW = $('hero').clientWidth || innerWidth - 32, out = []; for (const t of toyList()) outOf(t).forEach((f, i) => { const s = Math.round(sz * (TOY_F[t.id] || 1)); if (ART[t.art]) out.push(`<img src="${ART[t.art]}" alt="" class="heap out" data-mv="t${t.id}" data-i="${i}" draggable="false" style="left:calc(${Math.round(nb() ? Math.min(f * HW, toyHi()) : f * HW)}px - var(--pl));bottom:0;width:${s}px;height:${s}px;z-index:8;--r:0deg">`); }); return out.join(''); }
function heapSeq(sk, mv) { const L = []; for (const t of toyList()) for (let c = (sk && sk.id === t.id ? 1 : 0) + (mv ? outOf(t).length : 0); c < ownCnt(t.id); c++) L.push(t); const M = L.length > HEAP_MAX ? L.map((t, i) => [t, L.findIndex(x => x.id === t.id) === i ? 0 : 1]).sort((p, q) => p[1] - q[1]).map(x => x[0]).slice(0, HEAP_MAX) : L;
  return M.sort((p, q) => (p.cs ? 1 : 0) - (q.cs ? 1 : 0) || (TOY_F[q.id] || 1) - (TOY_F[p.id] || 1)); }
// 하나를 끌어낸 뒤에는 나머지 장난감이 제자리에 있도록 무더기의 칸을 기억해 둠: own.at.hl = { b: 맨 아랫줄 칸 수, s: [장난감 번호 또는 0(빈칸)] }. 칸이 모자랄 만큼 새로 사면 다시 쌓음
const heapCap = b => b * (b + 1) / 2, heapBase = n => { const h = atOf('hl'); return h && n <= heapCap(h.b) ? h.b : heapB(n); };
function heapSlots(seq) { const h = atOf('hl'); if (!h || seq.length > heapCap(h.b)) return seq; const need = {}; for (const t of seq) need[t.id] = (need[t.id] || 0) + 1;
  const L = Array.from({ length: heapCap(h.b) }, (_, i) => { const id = h.s[i]; return id && need[id] ? (need[id]--, ownOf(id)) : 0; }), row = i => { let lv = 0, a = 0; while (i >= a + h.b - lv) { a += h.b - lv; lv++; } return [lv, i - a, a]; };
  for (const t of seq) if (need[t.id]) { const i = L.indexOf(0); if (i < 0) return seq; L[i] = t; need[t.id]--; }
  for (let go = 1; go;) { go = 0; for (let i = h.b; i < L.length; i++) if (L[i]) { const [lv, j, a] = row(i), d = a - (h.b - lv + 1) + j; if (!L[d] && !L[d + 1]) { L[d] = L[i]; L[i] = 0; go = 1; } } } // 밑의 두 개가 다 없어진 것만 내려앉음
  return L; }
function heapB(n) { let b = 1; while (b * (b + 1) / 2 < n) b++; return b; }
const heapW = (n, sz) => n ? Math.round((heapBase(n) - 1) * sz * .56 + sz * 1.15) : 0;
// left는 무더기 왼쪽 끝에서의 거리를 받아 css 값으로 바꾸는 함수(그림 가운데 기준)
function heapHtml(seq, sz, left) { const b = seq.b || heapB(seq.length), out = []; let i = 0, nw = toyNew; for (let lv = 0; lv < b; lv++) for (let j = 0; j < b - lv && i < seq.length; j++, i++) { const t = seq[i]; if (!t) continue; const f = TOY_F[t.id] || 1, s = Math.round(sz * f), last = nw === t.id && seq.findIndex(x => x.id === t.id) === i; if (last) nw = 0; if (!ART[t.art]) continue;
      out.push(`<img src="${ART[t.art]}" alt="" class="heap${last ? ' drop' : ''}" data-mv="t${t.id}" data-h="${i}" draggable="false" style="left:${left(Math.round(sz * .58 + (j + lv / 2 + ((i * 7) % 5 - 2) * .04) * sz * .56))};bottom:${Math.round(lv * sz * .42)}px;width:${s}px;height:${s}px;z-index:${3 + lv};--r:${((i * 47) % 37) - 18}deg">`); }
  return out.join(''); }
// 장난감 말고 바닥에 같이 놓이는 것: 골라 두지 않은 쉬는 자리(뒤쪽 오른편), 그릇 간식을 준 적 있으면 그 그릇(앞쪽)
const PILE_BOWL = [['gold', 'gold'], ['milk', 'milk'], ['yukhoe', 'yukhoe'], ['ssashimi', 'ssashimi'], ['streat', 'streat'], ['brisket', 'brisket']];
const h54 = () => /\b(own|wide)\b/.test($('hero').className); // 휴대폰에서 바닥 물건의 기준점(.hpile left)과 같아야 함
const layB = k => (k < 1 ? LAY.ph : LAY.pc) === 2;
// 새 배치에서 그릇 자리: 휴대폰은 오른쪽 바닥, PC는 버튼 왼쪽
const bowlX = k => { const d = bowlX0(k), f = atOf(bwKey()); return f == null ? d : Math.max(bowlMin(k) - plX(k), Math.min(d + (k < 1 ? 34 : 40), f * ($('hero').clientWidth || innerWidth - 32) - plX(k))); }, bowlMin = k => nb() ? 252 : k < 1 ? 205 : 400; // 왼쪽 끝은 급식기가 후추 자리를 덮지 않는 곳
const bowlX0 = k => nb() ? heroW() - 50 : ($('hero').clientWidth || innerWidth - 32) - (k < 1 ? 50 + (h54() ? 54 : 38) + 50 : 82 + (h54() ? 66 : 48) + 20 + (document.querySelector('.hbtns').offsetWidth || 200) + 66);
// 무더기는 후추 바로 오른쪽 바닥. bw·pl은 그 오른쪽 자리(그릇, 남은 쉬는 자리)
const heapSz = k => k < 1 ? 27 : 44;
function seatLay(k) { const n = Math.min(ownToyN() - outN() - (seatToy() ? 1 : 0), HEAP_MAX), x0 = Math.round(h54() ? (k < 1 ? 48 : 62) : k < 1 ? 34 : 46), bw = x0 + heapW(n, heapSz(k)) + 4, sk = prof.snack || {}, hb = layB(k) ? 0 : 2; return { x0, bw, pl: bw + Math.round(hb * 30 * k) + (k < 1 ? 4 : 30) }; }
const plAt = (x, d, k) => { const f = atOf(plKey() + x.id); return Math.round(f == null ? d : f * ($('hero').clientWidth || innerWidth - 32) - plX(k)); };
// 빈자리 표시: 만화처럼 둥글게 터지는 삐죽삐죽한 막대(12-25 06:20 정 님)
const EMPB = (() => { const R = [19, 14.5, 17.5, 14, 19.5, 15, 18, 14, 19, 14.5], J = [0, 5, -4, 3, -3, 4, 0, -5, 4, -3]; let d = ''; R.forEach((r, i) => { const a = (i * 36 - 90 + J[i]) * Math.PI / 180, p = (q, e) => `${(20 + Math.cos(a + e) * q).toFixed(1)} ${(20 + Math.sin(a + e) * q).toFixed(1)}`; d += `M${p(8.6, 0)}L${p(r, -.115)}L${p(r, .115)}Z`; }); return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${d}"/></svg>`; })();
function shelfHtml() { const L = pls(), on = ownOn('place'), G = pcT() ? pcGeo() : null; if (!L.length) return ''; const w = G ? G.w : shW(), h = G ? G.ch : shR(), n = Math.ceil(L.length / 3); let t = '';
  for (let i = 0; i < n * 3; i++) { const x = L[i]; t += !x || (G && !(on && on.id === x.id) && !onShelf(x.id)) ? '<span></span>' : on && on.id === x.id ? `<span class="emp">${EMPB}</span>` : `<button type="button" data-pl="${x.id}" aria-label="${x.n}에 앉히기" title="${x.n}에 앉히기">${ART[x.art] ? `<img src="${ART[x.art]}" alt="" draggable="false">` : ''}</button>`; }
  return G ? `<div class="shelf pc${G.cols === 6 ? ' one' : ''}" style="left:${Math.round(G.x - G.off)}px;bottom:${G.b}px;width:${w}px;grid-auto-rows:${h}px;grid-template-columns:repeat(${G.cols},minmax(0,1fr));--i:${G.img}px">${t}</div>` : `<div class="shelf" style="left:${shX()}px;bottom:${shB()}px;width:${w}px;grid-auto-rows:${h}px">${t}</div>`; }
const BSK_P = [[19, 37, 4], [3, 22, -18], [36, 22, 16], [8, 31, -12], [31, 31, 12], [5, 19, -8], [31, 18, 10], [18, 24, 0], [12, 15, -6], [25, 15, 6]], inBsk = t => ownCnt(t.id) - outOf(t).length;
function toyPileHtml() { const L = bskIn(), R = pileR(L.length), B = R[0] || 1, W = Math.round(28 + (B - 1) * 18.5), x0 = Math.max(0, bskX() - (huX() < 40 ? 21 : 3)), P = []; let k = 0;
  R.forEach((n, r) => { for (let i = 0; i < n; i++) { const t = L[k]; P.push(`<img src="${ART[t.art]}" alt="" draggable="false" style="left:${Math.max(0, (W - 28) / 2 + (i - (n - 1) / 2) * (18.5 - r * .4) - r * 4).toFixed(1)}px;bottom:${(1 + r * 13.2).toFixed(1)}px;--r:${k * 37 % 25 - 12}deg">`); k++; } });
  const n = ownToyN() - outN(); return `<button type="button" class="bskb pl" data-bsk="1" style="left:${x0}px;width:${W}px;height:${Math.round(R.length * 13.2 + 16)}px" aria-expanded="${trayOn}" aria-label="쌓아 둔 장난감 ${n}개">${P.reverse().join('')}</button>`; }
function bskHtml() { if (ownToyN() && inPile() && bskIn().length) return toyPileHtml(); if (!ownToyN()) return ''; const L0 = bskIn(), L = L0.slice(0, 10), n = ownToyN() - outN(), P0 = L.length > 5 ? BSK_P : [[18, 24, 0], [5, 21, -8], [31, 20, 10], [12, 17, -6], [25, 17, 6]];
  const G = pcT() ? pcGeo() : null;
  return `<button type="button" class="bskb${G ? ' pc' : ''}" data-bsk="1" style="left:${G ? Math.round(G.bx - G.off) : bskX()}px" aria-expanded="${trayOn}" aria-label="장난감 바구니 ${n}개"><i class="bk"></i>${L.map((t, i) => `<img src="${ART[t.art]}" alt="" draggable="false" style="left:${P0[i][0]}px;bottom:${P0[i][1]}px;--r:${P0[i][2]}deg">`).join('')}<i class="ft"></i><span>장난감 ${n}</span></button>`; }
// 바구니를 누르면 배너 밑에 펼쳐지는 칸. 누르면 하나씩 꺼내고, 다 꺼낸 것을 누르면 다시 넣음
let trayOn = false;
function trayDraw() { let e = $('toyTray'); if (!(nb() || pcT()) || !prof || !ownToyN()) trayOn = false; if (!trayOn) { if (e) e.hidden = true; return; }
  if (!e) { e = document.createElement('section'); e.id = 'toyTray'; e.className = 'toytray'; e.setAttribute('aria-label', '장난감 바구니'); $('heroWrap').after(e); e.onclick = trayTap; } e.hidden = false; e.classList.toggle('pc', !nb());
  e.innerHTML = `<div class="tth"><b>${inPile() ? '장난감' : '장난감 바구니'}</b><button type="button" data-tt="all"${outN() >= ownToyN() ? ' disabled' : ''}>모두 꺼내기</button><button type="button" data-tt="none"${outN() ? '' : ' disabled'}>모두 넣기</button><button type="button" data-tt="x">닫기</button></div><div class="tthow"><span>놓는 모양</span><div role="group" aria-label="놓는 모양"><button type="button" data-tt="bsk" class="${inPile() ? '' : 'on'}" aria-pressed="${!inPile()}">바구니에 담기</button><button type="button" data-tt="pile" class="${inPile() ? 'on' : ''}" aria-pressed="${inPile()}">쌓아 놓기</button></div></div><div class="ttg">${toyList().map(t => { const o = outOf(t).length, n = ownCnt(t.id); return `<button type="button" data-ty="${t.id}" class="${o ? 'on' : ''}" aria-pressed="${o > 0}" aria-label="${t.n} ${o >= n ? '넣기' : '꺼내기'}">${ART[t.art] ? `<img src="${ART[t.art]}" alt="">` : ''}${o ? `<small>${n > 1 ? `${o}/${n} ` : ''}꺼냄</small>` : n > 1 ? `<small class="n">${n}개</small>` : ''}</button>`; }).join('')}</div>`; }
const toyHi = () => pcT() ? bowlX(1.2) + plX(1.2) - (ownFeeder() ? 80 : 34) : bowlX(.87) - (ownFeeder() ? 72 : 32); // 밥그릇 누르는 자리에 덮이지 않는 오른쪽 끝
// 바구니(또는 더미) 오른쪽, 꺼낸 장난감이 설 수 있는 왼쪽 끝
const toyLo = () => { if (!pcT()) return bskX() + BSK + 14; const L = seatLay(1.2); return inPile() ? L.x0 + plX(1.2) + heapW(Math.min(ownToyN() - outN(), HEAP_MAX), heapSz(1.2)) + 14 : pcGeo().bx + 112 - pcGeo().dx; };
const atSet = () => { const own = ownInit(); return own.at = own.at || {}; };
// 꺼낸 장난감이 설 자리: 바구니와 밥그릇 사이에서 다른 장난감과 가장 먼 곳, 거기가 차면 바닥 전체에서
function toySpot() { const W = heroW(), xs = toyList().flatMap(t => outOf(t).map(f => f * W)), hi = toyHi(), far = (a, b) => { let m = -1, at = a; for (let x = a; x <= b; x += 6) { const d = Math.min(...xs.map(q => Math.abs(q - x)), 999); if (d > m) { m = d; at = x; } } return [m, at]; };
  const l = toyLo(), lo = pcT() ? Math.min(pcGeo().bx + 112 - pcGeo().dx, hi) : 20, p = l < hi ? far(l, hi) : [0, lo]; return (p[0] >= 17 ? p : far(lo, hi))[1]; }
function trayTap(e) { const b = e.target.closest('button'); if (!b || !prof) return; const A = atSet(), W = heroW();
  if (b.dataset.tt === 'x') trayOn = false;
  else if (b.dataset.tt === 'bsk') delete prof.own.pile; else if (b.dataset.tt === 'pile') prof.own.pile = 1;
  else if (b.dataset.tt) { for (const t of toyList()) delete A['t' + t.id]; if (b.dataset.tt === 'all') { const L = toyList().flatMap(t => Array(ownCnt(t.id)).fill(t)), hi = toyHi(), lo = pcT() ? Math.min(toyLo(), hi - 60) : 20; L.forEach((t, i) => (A['t' + t.id] = A['t' + t.id] || []).push(+((L.length < 2 ? hi : lo + (hi - lo) * i / (L.length - 1)) / W).toFixed(4))); } }
  else { const t = ownOf(b.dataset.ty), key = 't' + t.id, o = outOf(t); if (o.length >= ownCnt(t.id)) delete A[key]; else A[key] = o.concat(+(toySpot() / W).toFixed(4)); }
  save(); pileDraw(); trayDraw(); const f = b.dataset.ty ? `[data-ty="${b.dataset.ty}"]` : `[data-tt="${b.dataset.tt}"]`; $('toyTray')?.querySelector(f)?.focus?.({ preventScroll: true }); }
function pileDraw() { $('heroPile').innerHTML = heroPileHtml(); if (actNow === 'pile') heapHide(true); bowlPos(); }
function pileExtra(k) { if (!prof) return ''; const nw = nb(), sk = prof.snack || {}, out = [], on = ownOn('place');
  // 골라 두지 않은 쉬는 자리도 모두 보이게. 자리가 모자라면 겹쳐서
  const pls = nw ? [] : OWN.filter(x => x.kind === 'place' && ownCnt(x.id) && (!on || on.id !== x.id) && !(pcT() && onShelf(x.id))), sm = k < 1, seatSm = k < 1, x0 = seatSm ? 76 : Math.max(seatLay(k).pl, on ? 0 : Math.round(120 * k)), /* 휴대폰은 남은 자리를 뒷줄에 */ room = (($('hero').clientWidth || innerWidth - 32) - (sm ? 50 + 54 + 22 + (layB(k) ? 58 : 0) : layB(k) ? 82 + 66 + 380 : 66 + 250)) - x0, stp = pls.length > 1 ? Math.max(12, Math.min(Math.round(52 * k), room / (pls.length - 1))) : 0;
  pls.forEach((x, i) => { if (ART[x.art]) out.push(`<img src="${ART[x.art]}" alt="${x.n}" title="${x.n}에 앉히기" data-pl="${x.id}" draggable="false" style="left:${plAt(x, x0 + i * stp, k)}px;bottom:${seatSm ? 20 : 0}px;width:${sm ? 38 : 70}px;height:${sm ? 38 : 70}px;z-index:${seatSm ? 0 : 1}">`);
    const s = seatToy(), w = sm ? 38 : 70, b0 = seatSm ? 20 : 0; if (s && s.p.id === x.id) out.push(x.pv === 'hide' ? seatImg(s.t, plAt(x, x0 + i * stp, k) + w * .13, b0 + w * .27, w * .27, seatSm ? 1 : 2) : x.pv === 'cush' ? seatImg(s.t, plAt(x, x0 + i * stp, k), b0 + w * .36, w * .44, seatSm ? 1 : 2) : seatImg(s.t, plAt(x, x0 + i * stp, k) + w * .05, b0 + w * .89, w * .42, seatSm ? 1 : 2)); });
  // 그릇은 핑크 하나(마지막에 준 간식이 담김), 민트 하나(물)
  const has = PILE_BOWL.filter(([id]) => id === 'gold' ? GOLD.some(g => sk[g.id]) : sk[id]), lastSn = (prof.sn || []).slice().reverse().map(e => /^gold/.test(e.id) ? 'gold' : e.id).find(id => has.some(b => b[0] === id));
  const bw = has.length ? [(has.find(b => b[0] === lastSn) || has[0])[1], 'mint'] : ['empty', 'mint']; // 간식을 안 준 사람은 빈 그릇(누르면 사료가 나옴)
  if (has.length && !ART_PK.home) artNeed('home').then(ok => ok && !$('vHome').hidden && !huBusy && renderHero());
  bw.forEach((b, i) => { if (ART['B_' + b]) out.push(`<img src="${ART['B_' + b]}" alt="" data-bw="${b}" style="left:${layB(k) ? bowlX(k) + Math.round(i * (k < 1 ? 29 : 36)) : on ? seatLay(k).bw + Math.round(i * 30 * k) : Math.round((-36 + i * 30) * k)}px;bottom:0;width:${Math.round(30 * k)}px;height:${Math.round(30 * k)}px;z-index:5">`); });
  return out.join(''); }
// 방석이나 캣타워에 장난감 하나를 올려 둠. 첫 화면을 다시 볼 때마다(15초 지나면) 자리와 장난감을 새로 뽑음
let seatT = null;
function seatToy() { const T = toyList().filter(t => ART[t.art] && ownCnt(t.id) > outOf(t).length), P = OWN.filter(x => (x.pv === 'cush' || x.pv === 'tower' || x.pv === 'hide') && ownCnt(x.id) && ((ownOn('place') || {}).id === x.id || (!nb() && !(pcT() && onShelf(x.id))))); if (!T.length || !P.length) return null;
  if (!seatT || Date.now() - seatT.at > 15000 || !T.includes(seatT.t) || !P.includes(seatT.p)) { const N = T.length > 1 && seatT ? T.filter(t => t !== seatT.t) : T; seatT = { t: N[Math.floor(Math.random() * N.length)], p: P[Math.floor(Math.random() * P.length)] }; } seatT.at = Date.now(); return seatT; }
const seatImg = (t, x, y, sz, z, c = '') => `<img class="${c}" src="${ART[t.art]}" alt="" style="left:${Math.round(x)}px;bottom:${Math.round(y)}px;width:${Math.round(sz)}px;height:${Math.round(sz)}px;object-position:50% 100%;z-index:${z}">`;
// 후추가 앉은 자리면 방석은 오른쪽 앞, 캣타워는 가운데 칸. h는 후추 그림 높이(css .hero.own .herohu와 같게)
const TOW_H = [118, 152]; // 캣타워에 올라간 후추 그림 높이(css .hero.own.tow와 같게)
function seatToyOn(k) { const s = seatToy(), on = ownOn('place'); if (!s || !on || on.id !== s.p.id || !$('hero').classList.contains('own')) return ''; const cd = $('hero').classList.contains('cushd'), h = $('hero').classList.contains('tow') ? (k < 1 ? TOW_H[0] : TOW_H[1]) : k < 1 ? 86 : 104, w = cd ? (k < 1 ? 105 : 126) : k < 1 ? 94 : 115;
  const c0 = nb() ? HU_L + huX() + HU_W / 2 : 0;
  return s.p.pv === 'hide' ? seatImg(s.t, c0 + h * .3, h * .16, h * .26, 3, 'stoy') : s.p.pv === 'cush' ? seatImg(s.t, c0 + w * (cd ? .36 : .37), h * (cd ? .26 : .19), w * .24, 3, 'stoy') : seatImg(s.t, c0 - h * .187, h * .43, h * .27, 3, 'stoy'); }
function heroPileHtml() { if (nb()) return pileExtra(.87) + shelfHtml() + seatToyOn(.87) + bskHtml() + outHtml(.87, 31); const k = innerWidth <= 480 ? .87 : 1.2, st = seatToy(), seq = heapSeq(st && st.t, true), sl = heapSlots(seq), L = seatLay(k), sz = heapSz(k), tot = ownToyN(); if (!tot) return pileExtra(k) + (pcT() ? shelfHtml() : '');
  if (pcT() && !inPile()) return pileExtra(k) + shelfHtml() + seatToyOn(k) + bskHtml() + outHtml(k, sz);
  return pileExtra(k) + (pcT() ? shelfHtml() : '') + seatToyOn(k) + heapHtml(sl === seq ? seq : Object.assign(sl, { b: atOf('hl').b }), sz, x => L.x0 + x + 'px') + outHtml(k, sz) + (tot > seq.length + outN() + (st ? 1 : 0) ? `<b style="left:${L.x0 + 2}px;z-index:12">×${tot}</b>` : ''); }
// 살찐 후추: 하루에 간식을 FAT_N번 넘게 준 날은 그날만 첫 화면 후추가 볼빵빵(앉기·식빵·걷기·뒹굴기를 번갈아). 다음 날이면 원래대로. 쉬는 자리·꾸미기를 골라 뒀으면 그 모습이 먼저
// 30봉 연장 츄르와 놀이방 물건은 안 셈. 도감 카드는 나중에 넣을 자리(키 'fat')
const FAT_N = 5;
const fatToday = () => { if (!prof || !huOn()) return false; const d = new Date().toDateString(); return (prof.sn || []).filter(x => !x.ext && !/^o\d+$/.test(x.id) && new Date(x.t).toDateString() === d).length > FAT_N; };
let snowIO = null;
function heroFat() { clearInterval(window._fatI); $('hero').classList.remove('wide'); if (!fatToday() || heroLook) return; if (!ART_PK.home) { artNeed('home').then(ok => ok && !$('vHome').hidden && !huBusy && renderHero()); return; } if (!ART.FT_sit) return;
  const F = ['FT_sit', 'FT_loaf', 'FT_walk', 'FT_belly'], im = $('heroHu'), h = $('hero'); let k = Math.floor(Math.random() * 4); im.src = ART[F[k]]; h.classList.add('wide'); if (pcT()) pileDraw();
  window._fatI = setInterval(() => { if (huBusy || $('vHome').hidden || !fatToday()) return; k = (k + 1 + Math.floor(Math.random() * 3)) % 4; im.src = ART[F[k]]; }, 6000); }
function renderHero() {
  ownSeat(); if (huBusy === 'meal' || huBusy === 'play' || huBusy === 'home' || huBusy === 'eat' || huBusy === 'act') return; // 밥 먹거나 놀고 있으면 끝난 뒤에
  const r = prof.cash / prof.seed - 1, cat = huCat(r), dex = prof.dex || {}, xmas = new Date().getMonth() === 11;
  if (!heroId) { let pool = HU.slice(0, HU0).filter(h => h.c === cat && !HU_OFF.includes(h.id) && dex[h.id]).map(h => h.id);
    if (!pool.length) pool = HU.slice(0, HU0).filter(h => h.c === 'base' && !HU_OFF.includes(h.id) && dex[h.id]).map(h => h.id);
    if (!pool.length) pool = ['H1', 'H2'];
    if (xmas && dex.H12 && Math.random() < .35) pool = ['H12'];
    heroId = pool[Math.floor(Math.random() * pool.length)]; }
  $('heroHu').src = huSrc(heroId); heroOwn(); bowlPos();
  heroFat();
  if (!heroPos) { heroPos = 'l'; heroLine = prof ? sayNext('hero') : HERO_LINES[0]; }
  $('hero').dataset.pos = heroPos; $('heroBub').textContent = heroLine; $('heroBub').classList.toggle('lg', heroLine.length > 13);
  const days = new Set(H.map(x => new Date(x.at || x.id).toDateString())), today = days.has(new Date().toDateString()), dn = days.size + (today ? 0 : 1);
  const hc = HU.filter(h => dex[h.id]).length;
  $('heroSt').innerHTML = `<span class="dday">${dn}일차</span><span>지금까지 <b>${H.length}판</b></span><span>후추 카드 <b>${hc}장</b></span>`;
  $('hero').classList.toggle('xmas', xmas);
  // 12월 배경 그림(ART.XBG1~): 들어올 때마다 하나 골라서, 눈은 그 위로 계속 내려요
  if (xmas && !ART_PK.xbg && huOn() && !window._xbgT) window._xbgT = setTimeout(() => artNeed('xbg').then(ok => ok && !$('vHome').hidden && renderHero()), 1500); // 차트 목록 먼저 받고 나서
  const bgs = Object.keys(ART).filter(k => /^XBG\d+$/.test(k));
  if (xmas && bgs.length) { if (!heroBg || !ART[heroBg]) heroBg = bgs[Math.floor(Math.random() * bgs.length)]; $('hero').style.backgroundImage = `linear-gradient(rgba(8,16,30,.35),rgba(8,16,30,.35)),url("${ART[heroBg]}")`; $('hero').classList.add('hasbg'); }
  else { $('hero').style.backgroundImage = ''; $('hero').classList.remove('hasbg'); }
  if (xmas && !snowIO && window.IntersectionObserver) { snowIO = new IntersectionObserver(es => $('hero').classList.toggle('snoff', !es[es.length - 1].isIntersecting)); snowIO.observe($('hero')); } // 배너가 화면 밖이면 눈을 멈춤(i128)
  const sn = $('hero').querySelector('.snow'); if (xmas && !sn.childElementCount) sn.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37 + 11) % 100}%;animation-delay:-${(i * 1.7) % 9}s;animation-duration:${7 + (i % 5)}s;width:${3 + (i % 3) * 2}px;height:${3 + (i % 3) * 2}px"></i>`).join('');
}
// 숨은 재미: 후추를 누르면 잠깐 웃으며 고롱고롱 (웃는 그림 ART.HSMILE이 오면 그걸 씀)
let purrT = 0;
$('heroPile').onclick = e => { if (e.target.closest('[data-bsk]')) { e.stopPropagation(); trayOn = !trayOn; $('heroPile').querySelector('[data-bsk]').setAttribute('aria-expanded', trayOn); trayDraw(); return; } const b = e.target.closest('[data-pl]'); if (!b || huBusy || !prof) return; e.stopPropagation(); clearTimeout(purrT); ownSet(ownOf(b.dataset.pl), true); renderHero(); heroSay('냥'); };
$('heroHu').onclick = () => { if (huBusy) return; clearTimeout(purrT); const im = $('heroHu'), bb = $('heroBub');
  if (heroLook) { kickTap = Date.now(); const L = heroLook; let t = 0; L.tap.forEach((k, i) => { purrT = setTimeout(() => { im.src = ART[k]; }, t); t += L.say ? 320 : 900; }); heroSay(L.say || '고롱고롱'); return; }
  const pop = t => { bb.textContent = t; bb.classList.remove('pop'); void bb.offsetWidth; bb.classList.add('pop'); };
  if (!HU_OFF.includes('H30') && Math.random() < 0.2) { // 가끔(20%) 궁디 팡팡
    im.src = huSrc('H30'); pop('궁디 팡팡!'); $('hero').classList.remove('purr');
    const fresh = huGive(['H30']); save(); if (fresh.length) setTimeout(() => toast('새 후추 카드를 모았어요: 궁디 팡팡 후추'), 600); renderHero(); im.src = huSrc('H30'); bb.textContent = '궁디 팡팡!';
    purrT = setTimeout(() => { im.src = ART.HLOAF || huSrc('H3'); pop('식빵 굽는 중'); }, 2200); return; }
  im.src = ART.HSMILE || huSrc('H10'); pop('고롱고롱'); $('hero').classList.add('purr');
  purrT = setTimeout(() => { $('hero').classList.remove('purr'); im.src = ART.HLOAF || huSrc('H3'); pop('식빵 굽는 중'); }, 1800); };
$('huOnC').onchange = e => huSet(e.target.checked);
$('introB').onclick = () => { $('intro').hidden = false; };
$('introGo').onclick = () => { $('intro').hidden = true; };
// 처음 켤 때 순서(12-24 03:50 정 님 확정): 인사 [바로 시작] → 닉네임 → 시드 / 인사 [설명 보기] → 규칙 [다음] → 그림 설명 → 닉네임 → 시드. 하던 사람(prof 있음)에게는 안 뜸
// #hello 첫 인사, #intro 배너 밑 소개를 눌렀을 때만. 규칙 창은 사용법에서도 열리고, 그때는 단추가 [닫기](rulesOpen)
$('helHu').onchange = e => huSet(e.target.checked);
$('helGo').onclick = () => { $('hello').hidden = true; LS.set(PFX + '.intro', 1); LS.set(PFX + '.rules', 1); for (const k in TUT) LS.set(PFX + '.tut.' + k, 1); tutWant = null; nextStart(); };
$('helEx').onclick = () => { $('hello').hidden = true; LS.set(PFX + '.intro', 1); nextStart(); };
function rulesOpen(first) { $('rulesGo').textContent = first ? '다음' : '닫기'; $('rulesGo').onclick = () => { $('rules').hidden = true; if (first) { LS.set(PFX + '.rules', 1); openTut('home'); } }; $('rules').hidden = false; $('rules').querySelector('.stb').scrollTop = 0; }
function nextStart() { if (['hello', 'nick', 'rules', 'tut'].some(k => !$(k).hidden)) return; if (prof && !LS.get(PFX + '.rules', 0)) { LS.set(PFX + '.intro', 1); LS.set(PFX + '.rules', 1); }
  if (!LS.get(PFX + '.intro', 0)) { $('helHu').checked = huOn(); $('hello').hidden = false; return; } if (!LS.get(PFX + '.rules', 0)) return rulesOpen(true); if (!set.nick) return openNick(true);
  if (tutWant) maybeTut(tutWant); }
// 지난 판 테두리(12-23 23:56 정 님): 총 계좌 수익률 ±BIGP% 이상이거나, 판 안에서 한 번 판 매매가 ±BIGT% 이상일 때. 번 쪽은 금빛, 잃은 쪽은 남색, 둘 다 걸리면 초록. 걸린 숫자는 번 쪽 금빛·잃은 쪽 남색 바탕으로 굵게
const BIGP = 10, BIGT = 20, HKEEP = 20, HMAX = 30;
const big = (x, lim) => { const k = lim === BIGT ? 10 : 100, w = Math.round((x || 0) * 100 * k); return w >= lim * k ? 1 : w <= -lim * k ? -1 : 0; }; // 화면에 보이는 자릿수로 판단(매매는 소수 한 자리)
const bigC = (x, lim) => [' bigt l', '', ' bigt w'][big(x, lim) + 1];
// 팔 때마다 평균 산 가격과 비교한 수익률(남아 있는 매매 기록으로 계산, 새로 저장하는 건 없음)
// 안 팔고 끝낸 주식은 마지막 봉 종가에 판 것으로 봄(12-24 07:05 정 님). 종가는 끝 자산에서 거꾸로 계산(옛 기록에도 맞음)
function rTrs(r) { let q = 0, cash = r.start; const L = r.tr || []; for (const t of L) { if (t.s === 'B') { q += t.q; cash -= t.p * t.q * (1 + FEE); } else { q -= t.q; cash += t.p * t.q * (1 - FEE - TAX); } }
  return q > 0 && r.start ? L.concat({ i: r.cur, s: 'S', p: Math.max(0, (r.endV - cash) / (q * (1 - FEE - TAX))), q, w: '종료' }) : L; }
// 이번 판에 산 돈: 주식에 가장 많이 들어가 있던 때의 금액(평단 × 수량). i0 처음 산 봉, i1 마지막으로 판 봉
function rInv(r) { let q = 0, avg = 0, top = 0, i0 = null, i1 = null; for (const t of rTrs(r)) { if (t.s === 'B') { avg = (avg * q + t.p * t.q) / (q + t.q); q += t.q; if (i0 == null) i0 = t.i; top = Math.max(top, avg * q); } else { q -= t.q; if (q <= 0) { q = 0; avg = 0; } i1 = t.i; } }
  return top ? { top, i0, i1: i1 ?? i0, ret: (r.endV - r.start) / top } : null; }
function sellsOf(r) { let q = 0, avg = 0; const out = []; for (const t of rTrs(r)) { if (t.s === 'B') { avg = (avg * q + t.p * t.q) / (q + t.q); q += t.q; } else if (t.s === 'S' && q > 0) { out.push(avg ? t.p / avg - 1 : 0); q -= Math.min(t.q, q); if (!q) avg = 0; } } return { out }; }
function histBig(r) { const a = [big(r.ret, BIGP)].concat(sellsOf(r).out.map(x => big(x, BIGT))), g = a.includes(1), l = a.includes(-1); return g && l ? 'both' : g ? 'w' : l ? 'l' : ''; }
// 자세한 기록을 보여 주고 옮기는 판(오래된 것부터): 최근 20판 + 그보다 오래된 판 중 테두리 있는 판, 모두 합해 30판까지. 지난 판 목록, 복기, 기록 옮기기가 모두 이것을 씀
function histFull() { const a = H.filter(x => !x.lite), old = a.slice(0, -HKEEP).filter(histBig); return old.slice(-(HMAX - HKEEP)).concat(a.slice(-HKEEP)); }
let histW = 0; addEventListener('resize', () => { if (histW && histW !== innerWidth && !$('vHome').hidden) renderHist(); });
let histOpen = false;
function histTg(on) { histOpen = on; renderHist(); if (on) return; const h = $('histFold').parentNode, y = h.getBoundingClientRect().top - (topH.v || 0) - 8; if (y < 0) scrollBy(0, y); requestAnimationFrame(topH); }
function renderHist() { { let t = ''; try { hbReady(); const [n, d] = hbTot(), u = gDur(d).replace('약 ', ''); /* 자세한 기록 없이 넘어온 옛 판이 있으면 수를 다 모르니 "이상"을 붙임(12-24 03:51 정 님) */ if (n) t = `지금까지 <b>${fmt(n)}판</b>${hbMiss() ? ' 이상' : ''}, 차트 속에서 <b>${u}</b>${u.endsWith('주') ? '를' : '을'} 보냈어요`; } catch (e) {} $('histSum').innerHTML = t; $('histSum').hidden = !t; }
  const list = histFull().reverse();
  // 둘째 줄: 팔 때마다의 수익률. 한 줄에 들어가게 세 번까지(12-24 22:35 정 님) 보여 주되 ±20% 이상인 매매는 꼭 넣고 굵게
  const sub = (r, all, n = 3) => { const { out } = sellsOf(r), M = all ? out.length : Math.min(n, 3), bi = out.map((x, i) => big(x, BIGT) ? i : -1).filter(i => i >= 0).slice(0, M), ix = new Set(bi); for (let i = 0; i < out.length && ix.size < M; i++) ix.add(i); if (!out.length) return (r.tr || []).length ? '' : '사지 않고 넘겼어요';
    return `매도 ${out.length}번: ` + [...ix].sort((a, b) => a - b).map(i => `<i class="${cl(out[i])}${bigC(out[i], BIGT)}">${pc(out[i], 1)}</i>`).join(' · ') + (out.length > M || (all && out.length > 1) ? `<span class="hmore" role="button" tabindex="0" aria-expanded="${!!all}">${all ? '접기' : `외 ${out.length - M}번`}<em>${all ? '▲' : '▼'}</em></span>` : ''); };
  const pd = r => { const d = new Date(r.at || r.id); return `${d.getMonth() + 1}월 ${d.getDate()}일 플레이`; };
  $('hist').innerHTML = list.length ? list.map(r => { const t2 = sub(r); const hb = histBig(r), sec = secOf(r.c); /* 업종: 끝난 판이라 힌트가 아니어서 '업종 보이기'를 꺼도 나옴. 자료가 없으면 빈칸(12-24 22:15 정 님) */ return `<button class="hrow${hb ? ' big' + hb : ''}" type="button" data-id="${r.id}"><span class="hrl"><span class="hnm"><b>${esc(r.n)}</b>${sec ? `<span class="secb">${esc(sec)}</span>` : ''}</span><small class="hdt"><span>${dstr(r.t0)}~${dstr(r.t1)}</span><span>${pd(r)}</span></small>${t2 ? `<small class="hsub">${t2}</small>` : ''}</span><span class="hrr"><b class="${cl(r.ret)}${bigC(r.ret, BIGP)}">${r.bk ? '파산 ' : ''}${pc(r.ret)}</b>${(r.tr || []).length && Math.round(r.endV - r.start) ? `<small class="hamt ${cl(r.endV - r.start)}">${r.endV > r.start ? '+' : '-'}${wonKo(r.endV - r.start)}</small>` : ''}</span></button>`; }).join('') : '<p class="note">아직 끝낸 판이 없어요.</p>';
  // 날짜는 제목 옆 버튼으로 켬(12-24 22:34 정 님 카드 "가"). 꺼도 자리는 여백으로 남겨 칸 높이가 안 바뀜. 새로 열면 다시 숨김
  let dB = $('histDt'); if (!dB) { const h = $('histSum').previousElementSibling, w = document.createElement('div'); w.className = 'histhd'; h.before(w); w.append(h); dB = document.createElement('button'); dB.id = 'histDt'; dB.type = 'button'; dB.className = 'btn ghost'; w.append(dB); const lb = () => { const on = $('hist').classList.contains('dts'); dB.textContent = on ? '날짜 숨기기' : '날짜 보기'; dB.classList.toggle('on', on); dB.setAttribute('aria-pressed', on); }; dB.onclick = () => { $('hist').classList.toggle('dts'); lb(); }; lb(); }
  dB.hidden = !list.length;
  // 펼쳐 보는 동안 제목 줄이 맨 위에 붙어 따라오고, 거기서 바로 접음(12-25 06:24 정 님 카드 "가")
  let fB = $('histFold'); if (!fB) { fB = document.createElement('button'); fB.id = 'histFold'; fB.type = 'button'; fB.className = 'btn main'; fB.textContent = '접기 ▲'; dB.after(fB); fB.onclick = () => histTg(false); }
  fB.hidden = !histOpen || list.length < 2; dB.parentNode.classList.toggle('stk', !fB.hidden);
  // 최근 한 판만 보이고 그 아래는 접어 둠(12-25 04:44 정 님)
  let mB = $('histMore'); if (!mB) { mB = document.createElement('button'); mB.id = 'histMore'; mB.type = 'button'; mB.className = 'hmoreb'; $('hist').after(mB); mB.onclick = () => histTg(!histOpen); }
  $('hist').classList.toggle('all', histOpen); mB.hidden = list.length < 2; mB.setAttribute('aria-expanded', histOpen); mB.innerHTML = `${histOpen ? '접기' : `지난 판 ${list.length - 1}개 더 보기`} <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${histOpen ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`;
  // "외 4번"을 누르면 그 자리에서 나머지 매도 수익률을 펼침(12-24 22:36 정 님). 줄의 다른 곳은 예전처럼 판 결과를 엶
  // 좁은 휴대폰에서 오른쪽 수익률에 닿으면 두 개, 그래도 닿으면 한 개만
  const fit = (h, r) => { const q = h.closest('.hrow').querySelector('.hrr').getBoundingClientRect(); if (!q.width) return; for (let n = 2; n > 0; n--) { const g = document.createRange(); g.selectNodeContents(h); if (g.getBoundingClientRect().right <= q.left - 6) return; h.innerHTML = sub(r, false, n); } };
  $('hist').querySelectorAll('.hsub:not(.op)').forEach(h => { const r = list.find(x => x.id === +h.closest('.hrow').dataset.id); if (r && sellsOf(r).out.length > 1) fit(h, r); }); histW = innerWidth;
  const more = m => { const h = m.closest('.hsub'), row = m.closest('.hrow'), r = list.find(x => x.id === +row.dataset.id), op = !h.classList.contains('op'); if (!r) return; h.classList.toggle('op', op); h.innerHTML = sub(r, op); if (!op) fit(h, r); };
  $('hist').onkeydown = e => { const m = e.target.closest('.hmore'); if (m && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); more(m); } };
  $('hist').onclick = e => { const m = e.target.closest('.hmore'); if (m) { e.preventDefault(); return more(m); } const b = e.target.closest('.hrow'); if (b) { rFrom = { k: 'hist', id: b.dataset.id, y: b.getBoundingClientRect().top }; review(+b.dataset.id); } };
}
// 첫 화면에 들어올 때마다 한 번만 골라요. 낮(10~16시)엔 5번에 1번쯤 햇살 뒹굴기, '츄르 줘'라고 할 땐 코 핥고 야옹, 그 밖엔 가끔 기웃기웃·기지개.
// 한 번에 하나만, 끝나면 원래 모습. 뭔가 한 뒤 3분은 쉼(햇살은 예외)
let homeActT = null, meowed = false; // meowed: '츄르 줘'라고 한 날은 들어오자마자 한 번 야옹
// 그림을 다시 그리는 중이라 잠깐 안 쓰는 동작(새 그림이 정해지면 false로)
const ART_HOLD = { jolt: false };
// 동작 카드 뭉치: 섞어서 한 장씩 뽑고 다 나오면 다시 섞음. 남은 카드는 set.dk에 남아 판이 바뀌고 새로고침해도 이어짐. 바로 앞 것은 건너뜀
function deckDraw(name, cards) { const D = set.dk || (set.dk = {}); let q = (D[name] || []).filter(k => cards.includes(k));
  if (!q.length) { q = cards.slice(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } }
  const i = Math.max(0, q.findIndex(k => k !== D[name + 'L'])), k = q.splice(i, 1)[0]; D[name] = q; D[name + 'L'] = k; return k; }
function homeEnter(ms) { clearTimeout(homeActT); homeActT = setTimeout(homeAct, ms || 4500); }
async function homeAct(force) { if (!prof || !huOn() || huBusy || $('vHome').hidden || !$('modal').hidden || !$('play').hidden || !$('shop').hidden || document.visibilityState !== 'visible') { if (!huBusy && !$('vHome').hidden) homeEnter(20000); return; } // 창이 떠 있거나 다른 탭에 가 있어도 끊기지 않고 다시 잼
  const hr = new Date().getHours(), rest = Date.now() - (set.haT || 0) < 60e3; let k = null;
  if (force) k = force; else if (!meowed && /츄르|밥은/.test(heroLine) && !heroLook && !fatToday()) { meowed = true; k = 'meow'; } else if (hr >= 10 && hr < 16 && Math.random() < .2) k = 'sun'; else if (!rest && !fatToday() && !(ownOn('dress') && !wearName()) && Math.random() < ($('hero').getBoundingClientRect().bottom < 60 ? .85 : .3)) k = 'roam'; else if (!rest && Math.random() < .8) { // 꾸민 후추는 앉은 그림에만 꾸미기가 맞음(꼬리 리본은 없음), 살찐 날은 새 동작 쉼
    const L = wearName() ? (SIT_W[wearName()] ? ['lick'] : []) : ownOn('dress') ? [] : fatToday() ? ['stretch'] : ['lick', 'peek', 'belly', 'dash', 'stretch', 'loaf', 'lie', 'groom', 'come', 'twist', 'round', 'side', 'bunt', 'flip', 'roll', 'stand', 'blink'].concat(ownCnt(1) ? ['hug', 'hugs'] : [], pileOk() ? ['pile', 'pile'] : [], ownOn('place') ? [] : ['lean', 'meow']); k = L.length ? deckDraw('h', L) : null; }
  if (!k) return homeEnter(50000 + Math.random() * 40000); homeAct.last = k; if (k === 'roam' || k === 'ledge') return roamGo(k); if (/^pile/.test(k)) return pileGo(k.slice(5)); if (ACT[k] || k === 'dash') return actGo(k);
  huBusy = 'home'; if (!(await artNeed('home')) || (k === 'blink' && !(await artNeed('play'))) || $('vHome').hidden) { huBusy = null; return; } set.haT = Date.now(); save();
  playT.forEach(clearTimeout); playT = []; clearTimeout(purrT); const im = $('heroHu'), h = $('hero'), at = (ms, f) => playT.push(setTimeout(f, ms));
  h.classList.remove('purr', 'own', 'wide', 'tall', 'lie', 'meal', 'rollh'); const ti = $('heroToy'); if (ti) ti.hidden = true; let t = 0;
  const seq = (ks, ms) => { for (const x of ks) { at(t, () => { im.src = ART[x]; }); t += ms; } };
  if (k === 'meow') { h.classList.add('mw'); if (!/츄르|밥은/.test(heroLine)) heroLine = '츄르 줘'; at(150, () => heroSay(heroLine)); seq(['LK_meow'], 1300); seq(['LK_tip', 'LK_nose'], 420); seq(['LK_side'], 700); seq(['LK_nose', 'LK_tip'], 420); seq(['LK_meow'], 1300); seq(['LK_nose'], 420); seq(['LK_side'], 800); seq(['LK_tip'], 700); }
  else if (k === 'stretch') { h.classList.add('lie'); seq(['SR_long'], 900); at(t, () => heroSay('하암')); seq(['SR_yawn'], 1500); seq(['SR_long'], 900); seq(['SR_tail', 'SR_long', 'SR_tail', 'SR_long'], 500); seq(['SR_roll'], 1800); }
  else if (k === 'roll') { h.classList.add('rollh'); seq(['HROLL1', 'HROLL2', 'HROLL3', 'HROLL4', 'HROLL3', 'HROLL2', 'HROLL3', 'HROLL4', 'HROLL1'], 380); seq(['HREST'], 2600); }
  else if (k === 'stand') { h.classList.add('tall'); seq(['PK_rise'], 500); seq(['PK_f'], 1100); seq(['PK_l'], 1300); seq(['PK_f'], 700); seq(['PK_r'], 1300); seq(['PK_u'], 1200); seq(['PK_f'], 900); seq(['PK_rise'], 400); }
  else if (k === 'blink') { h.classList.add('tall'); for (let n = 0; n < 2; n++) { seq(['F_love0'], 2200); seq(['F_love1'], 320); seq(['F_love2'], 1100); seq(['F_love1'], 320); } seq(['F_love0'], 1200); }
  else { h.classList.add('lie'); const lt = document.createElement('img'); lt.className = 'sunlight'; lt.alt = ''; lt.src = ART.SN_light || ''; h.querySelector('.hbox').appendChild(lt); requestAnimationFrame(() => lt.classList.add('on')); setTimeout(() => { lt.classList.remove('on'); setTimeout(() => lt.remove(), 900); }, 9800); seq(['SN_look'], 2200); seq(['SN_happy'], 1800); at(t, () => heroSay('따뜻해')); seq(['SN_d1', 'SN_d2', 'SN_d1', 'SN_d2', 'SN_d1', 'SN_d2', 'SN_d1', 'SN_d2'], 420); seq(['SN_happy'], 1600); seq(['SN_look'], 1400); }
  at(t, () => { h.classList.remove('tall', 'lie', 'mw', 'rollh'); huBusy = null; renderHero(); homeEnter(50000 + Math.random() * 40000); }); }
window.__card = { draw: c => drawCard(c), ownCard: () => ownCard() };
window.__hu = { homeAct: k => homeAct(k), snackEat: id => snackEat(id), bird: p => { birdStop(); return birdGo(p); }, meal: () => { set.mealT = 1; return mealTry(); }, fatToday: () => fatToday() };
// 첫 화면 배치: PC는 새로고침·고르기를 오른쪽 칸에, 휴대폰은 고르기를 차트 위(접기)·새로고침을 차트 오른쪽 길에
const PICK_PC = matchMedia('(min-width:900px)');
// 배너 배치 스위치. 2 = 새 배치, 1 = 12월 23일 오전까지의 배치. 휴대폰(ph)과 PC(pc)를 따로 되돌릴 수 있음(숫자만 바꾸면 됨)
const LAY = window.__lay || { ph: 2, pc: 2 }; document.body.classList.toggle('bph', LAY.ph === 2); document.body.classList.toggle('bpc', LAY.pc === 2);
// 배너 밑 줄(#underB): 왼쪽은 후추 스위치(나중에 음악 버튼도 #underL에), PC는 오른쪽에 도감·자랑 카드·자산 기록
// v22: PC 제목 오른쪽(.pickhead)은 후추 동그라미(#headL, 음악 버튼도 나중에 여기 동그라미로) | 큰 네모 넷 | 소개(#headR). 네모 오른쪽 끝은 차트 끝, 소개는 오른쪽 칸 폭에 맞춤. 이평선 줄은 제목 밑(#malgH)
function underLay() { const pc = PICK_PC.matches && LAY.pc === 2, ph = !PICK_PC.matches && LAY.ph === 2 && innerWidth <= 480, wd = pc && innerWidth >= 1200, hu = $('huOnRow'), dx = $('dexB').parentNode, sd = $('pSide'), fb = $('fbB'), it = $('introB').parentNode, hd = document.querySelector('.pickhead'); $('underB').hidden = !ph; document.body.classList.toggle('phrow', ph); hd.classList.toggle('hd2', pc);
  // 소개는 폭 1200px부터 오른쪽 칸 위(#headR), 그보다 좁으면 오른쪽 칸 맨 아래. 의견 보내기는 PC에서 큰 네모 넷째
  const put = (e, p, before) => { if (e.parentNode !== p) p.insertBefore(e, before || null); };
  // v28(정 님 03:14): 휴대폰도 PC처럼 후추 동그라미 옆에 네모 넷, 그 밑에 소개 한 줄
  put(it, wd ? $('headR') : ph ? $('underB').parentNode : sd, ph ? $('underB').nextSibling : null); put(fb, pc || ph ? dx : sd, pc || ph ? null : it); put(hu, pc ? $('headL') : ph ? $('underL') : sd, pc ? null : ph ? $('underL').firstChild : it); put(dx, pc ? hd : ph ? $('underB') : sd, pc ? $('headR') : ph ? null : fb); }
function pickLay() { $('secHC').checked = !!set.secH; underLay(); const r = $('refresh'), f = $('pFilt'), sd = $('pSide'), g = $('pGrid'); if (!r || !g) return;
  if (PICK_PC.matches) { if (sd.firstElementChild !== r) { sd.prepend(f); sd.prepend(r); } }
  else if (r.parentNode !== $('pLane')) { $('pLane').prepend(r); g.insertBefore(f, $('pMain')); }
  topH(); laneSm(); }
// 휴대폰 새로고침: 처음에는 이평선 줄 오른쪽, 내려 보면 옅은 동그라미로 줄어 오른쪽 위에서 따라옴(12-25 06:22 정 님)
function laneSm() { const l = $('pLane'); l.classList.toggle('sm', !PICK_PC.matches && l.getBoundingClientRect().top < (topH.v || 0) - 4); }
function topH() { const t = document.querySelector('.top'); const h = t && getComputedStyle(t).position === 'sticky' && t.offsetParent ? Math.max(0, Math.round(t.getBoundingClientRect().bottom)) : 0; if (topH.v === h) return; topH.v = h; document.documentElement.style.setProperty('--topH', h + 'px'); }
const CAP_L = [['all', '시총 전체'], ['big', '대형 1조+'], ['mid', '중형 2천억~1조'], ['small', '소형 2천억 미만'], ['over3', '3천억 이상 전부']], CAP_N = { all: '회사 크기를 가리지 않아요', big: '시가총액 1조 원 이상', mid: '시가총액 2천억~1조 원', small: '시가총액 2천억 원 미만', over3: '시가총액 3천억 원 이상 전부' };
// 접었을 때: 조건 검색은 두 줄(검색식 이름 / 시장·크기), 나머지 모드는 한 줄(12-25 06:21 정 님)
function fSumUpd() { const mk = { all: '전체', KOSPI: '코스피', KOSDAQ: '코스닥' }[set.mkt] || '전체', cp = { all: '크기 전체', big: '대형', mid: '중형', small: '소형', over3: '3천억 이상' }[set.cap] || '크기 전체', cs = set.mode === 'cs';
  const pc = PICK_PC.matches; $('fSumT').innerHTML = !pc && $('pFilt').classList.contains('open') ? '<b>차트 고르는 조건</b>' : cs ? `<b>${esc(csForms().name)}</b><small>조건 검색 · 시장 ${mk} · ${cp}</small>` : `<b>${set.mode === 'rand' ? '완전 랜덤' : '양봉 마감'} · 시장 ${mk} · ${cp}</b>`; $('fCapN').textContent = CAP_N[set.cap] || '';
  // 휴대폰: 모드 이름 옆에 작은 설명, 업종도 같은 모양의 줄로(12-25 06:58 정 님 카드 "O 이대로")
  $('fMode').querySelectorAll('button').forEach(b => { const n = { up: '양봉 마감', rand: '완전 랜덤', cs: '조건 검색' }[b.dataset.v]; b.setAttribute('aria-pressed', b.classList.contains('on')); if (!pc) b.innerHTML = `<b>${n}</b><small>${{ up: '오른 채로 끝난 날부터', rand: '아무 날에서나', cs: '내 조건에 맞는 날부터' }[b.dataset.v]}</small>`; });
  segs($('fSec'), [['0', '숨기기'], ['1', '보이기']], set.secH ? '1' : '0', v => { const c = $('secHC'); if (c.checked === (v === '1')) return; c.checked = v === '1'; c.onchange({ target: c }); fSumUpd(); });
  $('csGo').hidden = pc; $('csGo').innerHTML = `<button class="btn main csgo" type="button" data-cs="go">${cs ? '이 조건으로 차트 찾기' : '새 차트 뽑기'}</button>`; if (!cs) $('csGo').onclick = e => { if (!e.target.closest('button')) return; $('pFilt').classList.remove('open'); fSumUpd(); $('refresh').click(); };
  const o = $('pFilt').classList.contains('open'); $('fSumB').textContent = o ? '접기 ▲' : '바꾸기 ▼'; $('fSum').setAttribute('aria-expanded', o); }
// 업종 보이기(12-23 23:55 정 님): 고르기 메뉴의 체크박스. 고르기 칸(.filters) 안에 있어 휴대폰에서 접으면 같이 접힘(12-24 01:10 정 님). 켜면 첫 화면과 매매 화면 차트에 모두 나오고, 끄면 두 곳 모두 안 나옴(12-24 00:11 정 님). 안 켜고 시작한 판(G.sk 없음)은 상장폐지된 회사일 수 있어 그 판이 끝날 때까지 안 나옴
$('secHC').onchange = e => { set.secH = e.target.checked ? 1 : 0; save(); if (secFix()) genCands(); else { if (document.querySelector('#cands .cand[data-k]')) renderCands(); if (!csRunning) prepNext(); } };
$('fSum').onclick = () => { $('pFilt').classList.toggle('open'); fSumUpd(); };
PICK_PC.addEventListener('change', () => { if ($('vHome').hidden || !prof || $('pick').hidden) { pickLay(); renderCS(); } else home(); }); addEventListener('resize', topH); addEventListener('resize', underLay); { let q = 0; addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; if (!$('pick').hidden) { topH(); laneSm(); } }); }, { passive: true }); }
function home() {
  if (!prof) return seedScreen(); if ($('vHome').hidden || !homeActT) homeEnter(); if ($('vHome').hidden || !birdT) birdEnter(7000); show('vHome'); $('seedBox').hidden = true; $('pick').hidden = false; $('loadMsg').hidden = true; renderAcct(); maybeTut('home');
  segs($('fMode'), [['up', PICK_PC.matches ? '양봉 마감 시점' : '양봉 마감'], ['rand', '완전 랜덤'], ['cs', '조건 검색']], set.mode, v => { const was = set.mode; set.mode = v; save(); home(); if (v !== 'cs' || was !== 'cs') genCands(); });
  csEdSetup(); renderCS();
  segs($('fMarket'), [['all', '전체'], ['KOSPI', '코스피'], ['KOSDAQ', '코스닥']], set.mkt, v => { set.mkt = v; save(); home(); genCands(); });
  segs($('fCap'), PICK_PC.matches ? CAP_L : [['all', '전체'], ['big', '대형'], ['mid', '중형'], ['small', '소형'], ['over3', '3천억+']], set.cap, v => { set.cap = v; save(); home(); genCands(); });
  $('refresh').onclick = () => set.mode === 'cs' ? ((csExErr(csForms()) || csConflict(csForms())) ? toast('조건식을 먼저 확인해 주세요') : csRun()) : genCands();
  pickLay(); fSumUpd();
  $('dataNote').textContent = `종목 ${IDX.list.length}개 · 데이터 ${IDX.asOf} 기준 · 가격은 수정주가 · 수수료 0.015%, 매도 거래세 0.20% 적용` + (IDX.supply ? '' : ' · 수급 데이터 없음');
  if (isBroke()) { $('cands').innerHTML = '<p class="note bkn">위의 <b>파산</b> 버튼을 눌러 주세요.</p>'; renderHero(); renderHist(); return; }
  if (!secFix() && cands && cands.length && cands.some(cd => !cd.done && !(cd.at && cd.at.fin))) renderCands(); else genCands(); // 5개를 다 했으면 새로 받음
  renderHero(); renderHist(); dexNum(); dexCheck(); mulShow(mulCheck()); // 업데이트 전에 이미 넘은 단계도 처음 켤 때 한 번
}

/* ===== 1차·4차: 매매 ===== */
let S = null, chart = null, tf = set.tf || 'D', tab = 'buy', ui = { bp: 0.1, sp: 1, mp: 0.1, amt: 0, am: 0, cb: '', cs: '', rs: 'B', rp: null, rpct: 0.5 };
// 넣어 둔 비율과 금액은 다음 판에도(새로고침, 기록 옮기기 포함) 남음. am 1이면 금액으로 매수
for (const k of ['bp', 'sp', 'mp', 'amt', 'am', 'cb', 'cs']) if (set.bx && set.bx[k] != null) ui[k] = set.bx[k];
const keepUI = () => { set.bx = { bp: ui.bp, sp: ui.sp, mp: ui.mp, amt: ui.amt, am: ui.am, cb: ui.cb, cs: ui.cs }; save(); };
const PRE = [.03, .05, .1, .2, .3, .5, 1], isPre = v => PRE.some(x => Math.abs(x - v) < 1e-9), pctTxt = v => v >= 1 ? '전부' : Math.round(v * 1000) / 10 + '%';
// 비율 버튼 4칸 두 줄(마지막 칸은 직접 입력). side b 매수, s 매도, m 휴대폰 아래 줄
const pctGrid = side => PRE.map(v => `<button class="chip" type="button" data-v="${v}">${pctTxt(v)}</button>`).join('') + `<label class="chip mkin"><input data-cust type="number" inputmode="decimal" min="1" max="100" step="1" placeholder="직접" aria-label="직접 입력 %" value="${(side === 's' ? ui.cs : ui.cb) || ''}"><i>%</i></label>`;
const amtRow = () => `<span class="mkl">금액</span><span class="mkv"><label class="mkin"><input data-amt type="text" inputmode="numeric" autocomplete="off" placeholder="살 금액" aria-label="금액으로 매수" value="${ui.amt ? fmt(ui.amt) : ''}"><i>원</i></label><small class="kr" data-akr></small></span>`;
const buyCash = () => ui.am ? Math.max(0, Math.min(ui.amt, G.cash)) : G.cash * ui.bp;
const buyQ = px => Math.max(0, Math.floor(buyCash() * (1 + 1e-12) / (px * (1 + FEE))));
function setPct(side, v) { if (side !== 's') ui.am = 0; if (side === 'm' || oneBar()) ui.mp = ui.bp = ui.sp = v; else if (side === 'b') ui.bp = v; else ui.sp = v; keepUI(); paintTrade(); }
function pctEvents(box, side) {
  box.onclick = e => { const b = e.target.closest('button[data-v]'); if (b) setPct(side, +b.dataset.v); };
  const c = box.querySelector('[data-cust]'); if (!c) return;
  c.oninput = c.onfocus = () => { const v = clamp(+c.value || 0, 0, 100); if (!v) return; if (side === 's') ui.cs = v; else ui.cb = v; setPct(side, v / 100); };
}
function amtEvents(box) { const i = box.querySelector('[data-amt]'); if (!i) return;
  i.oninput = () => { ui.amt = Math.min(+i.value.replace(/\D/g, '') || 0, 1e13); i.value = ui.amt ? fmt(ui.amt) : ''; ui.am = ui.amt ? 1 : 0; keepUI(); paintTrade(); };
  i.onfocus = () => { if (ui.amt && !ui.am) { ui.am = 1; keepUI(); paintTrade(); } };
}
// 누른 것과 적은 것을 화면에 다시 칠함. 입력 칸은 새로 만들지 않아 글자판이 안 닫힘
function paintTrade() {
  for (const box of document.querySelectorAll('[data-side]')) { const side = box.dataset.side, v = side === 's' ? ui.sp : side === 'm' ? ui.mp : ui.bp, am = side !== 's' && ui.am, cu = side === 's' ? ui.cs : ui.cb;
    box.querySelectorAll('button[data-v]').forEach(b => b.classList.toggle('on', !am && Math.abs(v - +b.dataset.v) < 1e-9));
    const c = box.querySelector('[data-cust]'); if (c) { if (c !== document.activeElement) c.value = cu || ''; c.parentNode.classList.toggle('on', !am && !isPre(v)); } }
  { const b = $('mChips').querySelector('.mgo'), cu = !ui.am && !isPre(ui.mp); if (b) { b.classList.toggle('on', !!ui.am || cu); b.textContent = cu ? pctTxt(ui.mp) : '직접'; } }
  for (const i of document.querySelectorAll('[data-amt]')) { if (i !== document.activeElement) i.value = ui.amt ? fmt(ui.amt) : ''; i.parentNode.classList.toggle('on', !!ui.am); i.closest('.mkv').querySelector('[data-akr]').textContent = ui.amt ? krAll(ui.amt) : ''; }
  if (!G || !S) return;
  const px = curPx(), fs = document.body.classList.contains('fs'), bar = oneBar(), sum = $('bsum'), se = $('sest');
  if (sum) { const q = buyQ(px), cost = q * px, left = Math.max(0, G.cash - cost * (1 + FEE));
    sum.innerHTML = `<div><span>${fmt(q)}주 사는 돈</span><b>${fmt(cost)}원</b><small class="kr">${kr(cost)}</small></div><div><span>사고 남는 돈</span><b class="after">${fmt(left)}원</b><small class="kr">${kr(left)}</small></div>`;
    $('bover').hidden = !(ui.am && ui.amt > G.cash); }
  if (se) { const q = ui.sp >= 1 ? G.q : Math.floor(G.q * ui.sp); se.textContent = `${fmt(q)}주 · ${fmt(q * px * (1 - FEE - TAX))}원 (수수료·세금 뺀 금액)`; }
  const am = ui.am && ui.amt, bv = bar ? ui.mp : ui.bp, sv = bar ? ui.mp : ui.sp;
  const bt = am ? `<small>${kr(ui.amt) ? kr(ui.amt) + ' 원' : fmt(ui.amt) + '원'}</small>` : '';
  $('mBuy').innerHTML = am ? '매수' + bt : fs ? '매수 ' + pctTxt(bv) : '매수' + (bar && !isPre(bv) ? ' ' + pctTxt(bv) : '');
  $('mSell').innerHTML = am && (fs || bar) ? `매도<small>${pctTxt(sv)}</small>` : fs ? '매도 ' + pctTxt(sv) : '매도' + (bar && !isPre(sv) ? ' ' + pctTxt(sv) : '');
}

const curPx = () => S.c[G.cur];
function value() { if (!G) return prof?.cash || 0; const s = CACHE[G.c]; const px = s ? s.c[G.cur] : G.lastPx || 0; return G.cash + G.q * px * (1 - FEE - TAX); }
function startGame(cd) {
  G = { id: Date.now(), c: cd.c, s0: cd.i, cur: cd.i, end: cd.i + 60, cash: prof.cash, startCash: prof.cash, q: 0, avg: 0, tr: [], ord: null, sl: null, tp: null, log: [], md: set.mode, cp: set.cap, sk: secOnly() ? 1 : 0 };
  if (cd.at) { G.cur = cd.at.cur; G.end = cd.at.end; if (cd.at.ext) G.ext = cd.at.ext; if (cd.at.calm) { G.calm = 1; G.calmTo = cd.at.calmTo || G.cur + CALM; } }
  save(); openGame();
}
async function openGame() {
  clearTimeout(window._xbgT); window._xbgT = 0; artStop('xbg'); // 12월 배경을 받는 중이면 차트 먼저
  if (huOn() && !ART_PK.game) setTimeout(() => huOn() && artNeed('game'), 2500); // 후추 움직임 그림은 차트가 뜬 뒤에 받음(첫 산책은 20초 뒤라 넉넉함)
  toast('차트 불러오는 중…', 20000);
  try { S = await load(G.c); if (supNeed()) await ensureSup(S); } catch (e) { $('toast').hidden = true; modal('차트를 못 받았어요.\n인터넷을 확인하고 다시 받아 주세요. 하던 판은 그대로예요.', [{ t: '첫 화면으로', f: () => { if ($('vGame').hidden) home(); } }, { t: '⟳ 다시 받기', f: () => openGame() }]); return; }
  $('toast').hidden = true; show('vGame'); tab = 'buy'; maybeTut('game'); menuTog(null); $('beStrip').hidden = true; if (S.dl && G.cur >= S.n - 1) setTimeout(() => delistEnd(0), 300); else if (G.bePend) setTimeout(() => openBe(), 300); else if (G.ulPend) setTimeout(() => openUl(), 300); // 새로고침해도 고르기 전 상태 그대로
  if (!chart) { chart = makeChart($('cv'), $('cw'), $('hl'), $('info'), false); drawTools(); }
  chart.setDr(G.dr || (G.dr = []));
  chart.needSup = async () => { await ensureSup(S); refresh(true); if (S.supErr) netFail('수급 자료를 못 받았어요', () => { S.supErr = 0; chart.needSup(); }); };
  segs($('tf'), [['D', '일봉'], ['W', '주봉'], ['M', '월봉'], ['Y', '년봉']], tf, v => { tf = set.tf = v; save(); openGame(); });
  $('indBtn').onclick = () => menuTog('indPanel');
  indPanel($('indPanel'), chart);
  chart.vis = tf === 'D' ? 90 : tf === 'W' ? 80 : tf === 'M' ? 60 : 20; refresh(false); supKeep();
}
const endW = () => G && !G.tr.length ? '뒤로' : '종료'; // 종료 버튼 글자: 첫 매매 전에는 뒤로(12-25 02:21 정 님)
function refresh(keep = true) {
  chart.sec = secOf(S.code); chart.avg = G.q ? G.avg : null; chart.peek = G.ulPend && S.o[G.cur + 1] != null ? { p: S.o[G.cur + 1], r: S.o[G.cur + 1] / S.c[G.cur] - 1 } : null; ordFix(); chart.ords = [G.ob, G.os].filter(Boolean); pendBar();
  const B = makeBars(S, G.cur, tf, chart.B); const follow = !keep || chart.last == null || chart.end >= chart.last;
  chart.marks = G.tr.map(t => ({ b: B.d2b[t.i], s: t.s, cur: true, lbl: true })); // 이번 판 내 매매만
  chart.set(B, B.n - 1, !follow);
  if (supOn) renderSheet();
  const done = G.cur - G.s0, lim = G.end - G.s0;
  $('gTitle').textContent = `차트 ? · ${S.mkt === 'KOSPI' ? '코스피' : '코스닥'}`;
  $('gProg').innerHTML = tf !== 'D' ? '<span class="d1">진행은 하루씩</span>' : ''; $('n1').innerHTML = `다음 1봉<small class="ncnt">${done}/${lim}</small>`; $('mProg').textContent = `${done}/${lim}`; $('mN1').innerHTML = `+1봉<small class="mcnt">${done}/${lim}</small>`;
  const v = value(), r = (v + (G.snkIn ? G.snk || 0 : 0)) / G.startCash - 1, pr = G.q ? curPx() / G.avg - 1 : null; // 판 수익률엔 츄르값 안 넣음
  $('msum').innerHTML = `<span class="m1"><em>자산</em> <b>${stk(v)}</b></span><span class="m2"><em><i>총 </i>수익률<button class="ib" type="button" data-h="ret" aria-label="총 수익률 설명">i</button></em> <b class="${cl(r)}">${pc(r)}</b></span><span class="m3${G.q ? ' on' : ''}"><em>보유</em> <b>${fmt(G.q)}주</b>${G.q ? ` <b class="${cl(pr)}">${pc(pr)}</b>` : ''}</span>${G.q ? `<span class="amt m4"><em>매수<i> 금액</i></em> <b>${won(G.q * G.avg)}</b> <small>${Math.round(G.q * G.avg / v * 100)}%</small></span>` : ''}<span class="amt left m5"><em><i>남은 </i>현금</em> <b>${won(G.cash)}</b></span>`;
  { const m = $('msum'), x = m.querySelector('.amt small'); if (x && m.offsetHeight) { const h = m.offsetHeight; x.hidden = true; if (m.offsetHeight === h) x.hidden = false; }
    m.classList.remove('tt', 'tt2'); if (innerWidth < 600 && m.offsetHeight) for (const c of ['tt', 'tt2']) if (m.scrollWidth > m.clientWidth + 1 || m.offsetHeight > 56) m.classList.add(c); } // msFit: 큰 금액이라 줄이 넘치면 말을 줄이고, 그래도 넘치면 글씨를 줄임
  // 총자산의 몇 %는 줄이 늘어나지 않을 때만
  $('mN1').disabled = $('n1').disabled; $('mN5').disabled = $('n5').disabled;
  { const ul = isUpLim(S, G.cur) || halted(S, G.cur), hs = halted(S, G.cur); $('mBuy').classList.toggle('dis', ul); $('mSell').classList.toggle('dis', hs); }
  const cost = G.q ? G.q * G.avg : 0, pl = G.q ? G.q * curPx() - cost : null, W_ = (n, sign = '') => stk(Math.round(n), sign + fmt(Math.round(n)) + '<small>원</small>');
  const ib = h => `<button class="ib" type="button" data-h="${h}" aria-label="설명">i</button>`, cell = (l, v, c = '') => `<div class="pc ${c}"><span>${l}</span><b>${v}</b></div>`;
  $('pos').innerHTML = cell('총자산 ' + ib('tot'), `<i id="posTot">${W_(v)}</i>`, 'big') + cell('총 수익률 ' + ib('ret'), `<i class="${cl(r)}">${pc(r)}</i>`, 'big') +
    cell('매수 금액' + (G.q ? ` <small class="pct">총자산의 ${Math.round(cost / v * 100)}%</small>` : ''), G.q ? W_(cost) : '-', G.q ? 'amt' : '') + cell('평가손익 ' + ib('pl'), pl == null ? '-' : `<i class="${cl(pr)}">${W_(Math.abs(pl), pl >= 0 ? '+' : '-')}<em>${pc(pr)}</em></i>`) +
    cell('평단 ' + ib('avg'), G.q ? fmtP(G.avg) + '<small>원</small>' : '-') + cell('보유', G.q ? fmt(G.q) + '<small>주</small>' : '-') +
    `<div class="pc wide left"><span>남은 현금</span><b>${W_(G.cash)}</b></div>`;
  const atEnd = G.cur >= G.end, noData = G.cur + 1 >= S.n;
  $('n1').disabled = $('n5').disabled = atEnd || noData; $('mN1').disabled = $('mN5').disabled = atEnd || noData;
  { const on = atEnd && !noData, x = $('ext'); x.hidden = false; x.classList.toggle('off', !on); x.setAttribute('aria-disabled', !on); }
  { const t = endW(); for (const id of ['endG', 'endT', 'mEnd']) if ($(id).textContent !== t) $(id).textContent = t; }
  const mx = atEnd && !noData; $('mN1').hidden = $('mN5').hidden = mx; $('mExt').hidden = $('mEnd').hidden = !mx; $('endT').hidden = mx; { const off = !huOn(), et = off ? `+30봉 (${EXT_OFF / 10000}만 원)` : '+30봉 (츄르)'; if ($('ext').textContent !== et) { $('ext').textContent = et; $('mExt').innerHTML = off ? `+30봉 <small>${EXT_OFF / 10000}만 원</small>` : '+30봉 <small>츄르</small>'; } }
  $('log').innerHTML = G.log.map(t => `<div>${esc(t.replace(/ @ ([\d,.]+)/, (_, x) => ` · ${/매도/.test(t) ? '매도가' : '매수가'} ${x}원`))}</div>`).join('');
  renderTab(); save();
}
const ago = i => { const k = G.cur - i; return k === 0 ? '현재 봉' : k + '봉 전'; };
function addLog(t) { G.log.push(t); if (G.log.length > 80) G.log.shift(); }
function buy(price, pct, j, why) {
  if (G.bePend) { openBe(); return '본전 알림에서 먼저 골라 주세요'; }
  if (G.ulPend) { openUl(); return '상한가 다음 날 창에서 먼저 골라 주세요'; }
  const q = Math.floor(G.cash * pct / (price * (1 + FEE)));
  if (q <= 0) return '현금이 부족해서 1주도 살 수 없어요';
  if (G.fb == null) { G.fb = j; G.mon = 0; }
  const cost = q * price; G.cash -= cost * (1 + FEE); G.avg = (G.avg * G.q + cost) / (G.q + q); G.q += q;
  G.tr.push({ i: j, s: 'B', p: price, q, w: why }); addLog(`${why} 매수 ${fmt(q)}주 · 매수가 ${fmtP(price)}원`); return null;
}
function sell(price, q, j, why) {
  if (G.bePend) { openBe(); return '본전 알림에서 먼저 골라 주세요'; }
  if (G.ulPend) { openUl(); return '상한가 다음 날 창에서 먼저 골라 주세요'; }
  q = Math.min(q, G.q); if (q <= 0) return '팔 수량이 없어요';
  G.cash += q * price * (1 - FEE - TAX); const pr = price / G.avg - 1; G.q -= q; if (!G.q) G.avg = 0;
  G.tr.push({ i: j, s: 'S', p: price, q, w: why }); addLog(`${why} 매도 ${fmt(q)}주 · 매도가 ${fmtP(price)}원 (${pc(pr)})`); return null;
}
function ordFix() { if (G.ord) { if (G.ord.at > G.cur) G[G.ord.s === 'B' ? 'ob' : 'os'] = { s: G.ord.s, p: G.ord.p, pct: G.ord.pct }; G.ord = null; } if (!G.resMsg) G.resMsg = []; }
function resHit(j) { // 봉 j에서 체결될 예약(시가에 가까운 순)
  const s = S, r = [];
  if (G.ob && !lockedUp(s, j) && s.l[j] <= G.ob.p) r.push(G.ob);
  if (G.os && G.q > 0 && !lockedDn(s, j) && s.h[j] >= G.os.p) r.push(G.os);
  return r.sort((a, b) => Math.abs(a.p - s.o[j]) - Math.abs(b.p - s.o[j])); }
const resTxt = o => `예약 ${o.s === 'B' ? '매수' : '매도'} ${fmtP(o.p)}원 · ${o.s === 'B' ? '현금' : '보유'} ${o.pct >= 1 ? '전부' : Math.round(o.pct * 100) + '%'}`;
function pendBar() { const el = $('pendBar'); if (!el) return; const os = [G.ob, G.os].filter(Boolean); el.hidden = !os.length;
  el.innerHTML = os.map(o => `<span class="pd ${o.s === 'B' ? 'b' : 's'}">${resTxt(o)}<button type="button" data-x="${o.s}" aria-label="예약 끄기">✕ 끄기</button></span>`).join(''); }
$('pendBar').onclick = e => { const x = e.target.dataset.x; if (!x) return; const o = x === 'B' ? G.ob : G.os; if (!o) return; G[x === 'B' ? 'ob' : 'os'] = null; addLog(resTxt(o) + ' 끔'); toast('예약을 껐어요'); refresh(true); renderTab(); };
function beHit() { // 물린 상태(직전 종가 < 평단)에서 다음 봉이 평단에 닿는지. 같은 봉에 예약·손절·익절이 걸리면 그쪽 규칙이 먼저라 안 띄움
  if (set.be === 0 || G.beOff || !G.q || !G.avg) return false; const j = G.cur + 1, s = S; if (halted(s, j)) return false;
  if (G.beArm !== G.avg) return false; // 종가가 지금 평단보다 3% 넘게 내려간 적이 있어야 함(평단이 바뀌면 새 평단 기준으로 다시)
  if (S.c[G.cur] >= G.avg || s.h[j] < G.avg) return false;
  if (resHit(j).length) return false; // 그 봉에 예약이 실제로 체결될 때만 건너뜀
  const slp = G.sl ? G.avg * (1 - G.sl / 100) : null, tpp = G.tp ? G.avg * (1 + G.tp / 100) : null;
  if ((slp && s.l[j] <= slp) || (tpp && s.h[j] >= tpp)) return false;
  return true; }
const bePx = j => S.o[j] >= G.avg ? S.o[j] : Math.min(S.h[j], ceilTick(G.avg)); // 시가가 이미 평단 위면 시가
const BE_DROP = 0.03;
const dnOpen = j => S.o[j] <= S.c[j - 1] * (1 - limRate(S.t[j]) + 0.006); // 하한가로 시작

function beTrack() { if (G.q > 0 && G.avg && S.c[G.cur] < G.avg * (1 - BE_DROP)) G.beArm = G.avg; }
function step(beOk) {
  if (G.cur >= G.end) return 'end'; if (G.cur + 1 >= S.n) return 'data';
  beTrack();
  const ulGo = G.ulGo; G.ulGo = false;
  if (!ulGo && G.q > 0 && (isUpLim(S, G.cur) || isDnLim(S, G.cur)) && !halted(S, G.cur + 1)) return 'ul'; // 상한가·하한가 다음 날: 시가만 먼저 보여 주고 고르게 함
  if (!beOk && !ulGo && beHit()) return 'be';
  G.cur++; const j = G.cur, s = S; let bought = false, filled = false;
  if (ulGo && G.ulPct > 0 && G.q > 0 && !dnOpen(j)) { const q = G.ulPct >= 1 ? G.q : Math.max(1, Math.floor(G.q * G.ulPct)); sell(s.o[j], q, j, (isUpLim(s, j - 1) ? '상한가' : '하한가') + ' 다음 날 시가'); }
  G.ulPct = 0;
  if (halted(s, j)) return null; // 거래정지 날은 예약·손절·익절 모두 안 됨
  if (beOk && G.bePct > 0) { const q = G.bePct >= 1 ? G.q : Math.max(1, Math.floor(G.q * G.bePct)); sell(bePx(j), q, j, '본전'); G.bePct = 0; }
  for (const o of resHit(j)) { // 예약은 체결되거나 끌 때까지 유지
    if (o.s === 'B') { if (!G.ob) continue; G.ob = null; const px = Math.min(o.p, s.o[j]); const e = buy(px, o.pct, j, '예약');
      if (e) { addLog('예약 매수 실패: ' + e + ' → 예약을 지움'); G.resMsg.push('예약 매수가 체결되지 못해 지웠어요: ' + e); } else { bought = filled = true; G.resMsg.push(`예약 매수 체결 ${fmtP(px)}원`); } }
    else { if (!G.os) continue; G.os = null; const px = Math.max(o.p, s.o[j]); const e = sell(px, Math.max(1, Math.floor(G.q * o.pct)), j, '예약');
      if (e) { addLog('예약 매도 실패: ' + e + ' → 예약을 지움'); G.resMsg.push('예약 매도가 체결되지 못해 지웠어요: ' + e); } else { filled = true; G.resMsg.push(`예약 매도 체결 ${fmtP(px)}원`); } }
    break; } // 같은 봉에 매수·매도 예약이 둘 다 닿으면 시가에 가까운 쪽 하나만 체결, 다른 하나는 그대로 남김
  for (const [o, lk, t] of [[G.ob, lockedUp, '상한가'], [G.os, lockedDn, '하한가']]) if (o && lk(s, j) && (o.s === 'B' ? s.l[j] <= o.p : s.h[j] >= o.p) && o.lk !== j) { o.lk = j; addLog(`예약 ${o.s === 'B' ? '매수' : '매도'}: ${t}로 묶인 봉이라 체결 안 됨(예약은 그대로)`); }
  if (filled && G.q > 0 && (G.sl || G.tp)) { // 한 봉에 예약과 손절·익절이 둘 다 닿으면 예약만 체결하고 손절·익절은 지움
    const slp = G.sl ? G.avg * (1 - G.sl / 100) : null, tpp = G.tp ? G.avg * (1 + G.tp / 100) : null;
    const hit = [slp && s.l[j] <= slp ? '손절' : null, tpp && s.h[j] >= tpp ? '익절' : null].filter(Boolean);
    if (hit.length) { G.sl = null; G.tp = null; addLog(`같은 봉에 예약 주문과 ${hit.join('·')} 가격이 모두 닿아 예약만 체결, 손절·익절 설정은 지움`); return 'clash:' + hit.join('·'); }
  }
  if (G.q > 0 && !filled) {
    const slp = G.sl ? G.avg * (1 - G.sl / 100) : null, tpp = G.tp ? G.avg * (1 + G.tp / 100) : null;
    if (slp && s.l[j] <= slp) {
      if (lockedDn(s, j)) addLog('손절 실패: 하한가로 묶여 팔리지 않음');
      else { const px = Math.min(s.o[j], roundTick(slp)); const f = G.slf ?? 1; sell(px, f >= 1 ? G.q : Math.max(1, Math.floor(G.q * f)), j, '손절'); if (f < 1) { G.sl = null; addLog('손절 실행 후 손절 설정은 꺼짐'); } }
    } else if (tpp && s.h[j] >= tpp) { const px = Math.max(s.o[j], roundTick(tpp)); const f = G.tpf ?? 1; sell(px, f >= 1 ? G.q : Math.max(1, Math.floor(G.q * f)), j, '익절'); if (f < 1) { G.tp = null; addLog('익절 실행 후 익절 설정은 꺼짐'); } }
  }
  return null;
}
const monthsBetween = (a, b) => { const y0 = Math.floor(a / 1e4), m0 = Math.floor(a / 100) % 100, d0 = a % 100, y1 = Math.floor(b / 1e4), m1 = Math.floor(b / 100) % 100, d1 = b % 100; return (y1 - y0) * 12 + (m1 - m0) - (d1 < d0 ? 1 : 0); };
function advance(n) {
  let r = null, newM = null, yearHit = false;
  let clash = null;
  let be = false;
  if (G.bePend && !G.beGo) return openBe(); // 본전 알림에서 고르기 전엔 못 넘어감
  if (G.ulPend && !G.ulGo) return openUl();
  let ul = false, haltN = 0;
  ordFix(); G.resMsg = [];
  for (let k = 0; k < n; k++) {
    if (G.cur < G.end && G.cur + 1 < S.n && halted(S, G.cur + 1)) { // 거래정지는 하루씩 넘기지 않고 한 번에 건너뜀
      beTrack(); while (G.cur + 1 < S.n && halted(S, G.cur + 1)) { G.cur++; haltN++; } G.end = Math.max(G.end, Math.min(S.n - 1, G.cur + 1)); }
    r = step(k === 0 && G.beGo); if (G.q > 0 && G.avg > 0) { const c = S.c[G.cur]; if (c < G.avg) G.ub = (G.ub || 0) + 1; G.dd = Math.min(G.dd || 0, c / G.avg - 1); } if (r === 'be') { r = null; be = true; break; } if (r === 'ul') { r = null; ul = true; break; } if (r && r.startsWith('clash')) { clash = r.slice(6); r = null; } if (r) break;
    if (G.fb != null) { const m = monthsBetween(S.t[G.fb], S.t[G.cur]); if (m > (G.mon || 0)) { if (Math.floor(m / 12) > Math.floor((G.mon || 0) / 12)) yearHit = true; G.mon = m; newM = m; } }
    if (clash || G.resMsg.length || haltN) break; } // 예약이 체결되거나 거래정지를 건너뛰면 5봉 넘기기도 그 봉에서 멈춤
  G.beGo = false; refresh(true); if (G.q > 0 && G.cur > 0 && Math.abs(S.c[G.cur] / S.c[G.cur - 1] - 1) > .07 && G.cur - (G.jolt ?? -99) >= 10) { G.jolt = G.cur; hw.jolt(S.c[G.cur] > S.c[G.cur - 1]); } if (G.resMsg.length && !clash) toast(G.resMsg.join(' · '), 3500);
  if (S.dl && G.cur >= S.n - 1) return delistEnd(haltN);
  if (be) return openBe();
  if (ul) return openUl();
  if (haltN) modal(halted(S, G.cur) ? `거래정지 ${fmt(haltN)}거래일\n아직도 거래정지라 이 종목은 여기까지예요. ${endW()}를 눌러 주세요.` : `거래정지 ${fmt(haltN)}거래일\n그동안은 사고팔 수 없었어요. 오늘부터 다시 거래돼요.`, [{ t: '확인' }], true);
  if (value() < prof.seed * BK) return weekLeft() <= 0 ? modal('파산했어요\n돈이 시드의 1% 밑으로 떨어졌어요. 첫 화면에서 새 시드를 정하고 바로 다시 시작할 수 있어요.', [{ t: '확인', f: () => endGame() }], true) : modal('파산했어요\n' + bkTxt, [{ t: '내일 할게요', f: () => endGame() }, { t: '간식 사 주러 가기', f: async () => { await endGame(true); home(); openPlay('bks'); } }], true);
  if (clash) return modal(`예약과 ${clash}이 같은 날 걸렸어요.\n어느 쪽이 먼저인지 알 수 없어서 예약만 체결했어요. 손절·익절은 지웠으니 다시 걸어 주세요.`, [{ t: '확인' }], true);
  if (haltN) {} else if (yearHit) modal(`${newM}개월 경과\n첫 매수 후 ${Math.floor(newM / 12)}년이 지났어요.`, [{ t: '확인' }], true);
  else if (newM) toast(`${newM}개월 경과`, 2000);
  if (yearHit || newM) {} else if (G.cur >= G.end) toast(`${G.end - G.s0}봉을 다 봤어요. 후추에게 츄르를 주고 30봉 더 보거나 끝내세요`);
  else if (G.cur + 1 >= S.n) toast(`이 종목은 데이터가 여기까지예요. ${endW()}를 눌러 주세요`);
}
// 상장폐지: 망해서(정리매매 뒤) 끝나면 남은 주식 0원, 합병 등(거래정지로 끝)이면 마지막 종가로 정산
function delistEnd(haltN) { const q = G.q, hs = haltN ? `거래정지 ${fmt(haltN)}거래일 뒤 ` : '';
  if (S.dl === 'm') { if (q) sell(S.c[G.cur], q, G.cur, '상장폐지 정산'); save(); return modal(`${hs}상장폐지됐어요.\n합병 같은 이유로 더는 거래되지 않아요.${q ? ' 남은 주식은 마지막 종가로 정산했어요.' : ''}`, [{ t: G.tr.length ? '결과 보기' : '첫 화면으로', f: () => dropGame() || endGame() }], true); }
  if (q) { G.tr.push({ i: G.cur, s: 'S', p: 0, q, w: '상장폐지' }); addLog(`상장폐지: ${fmt(q)}주가 0원이 됐어요`); G.q = 0; G.avg = 0; }
  G.ob = G.os = null; save(); refresh(true);
  modal(`상장폐지됐어요.\n정리매매가 끝나서 더는 거래되지 않아요.${q ? ' 남은 주식은 0원이 됐어요.' : ''}`, [{ t: G.tr.length ? '결과 보기' : '첫 화면으로', f: () => dropGame() || endGame() }], true); }
// 본전 알림: 그 봉의 고가·종가는 고르기 전엔 안 보여 줌
let beP = 1;
function openBe() { lnSync(); G.beArm = null; // 한 번 뜨면 다시 3% 넘게 내려가야 또 떠요
  const again = !!G.bePend; if (!again) G.bePend = { p: 1 }; beP = G.bePend.p; $('beStrip').hidden = true; save();
  const j = G.cur + 1, px = bePx(j), opened = S.o[j] >= G.avg;
  const draw = () => { const q = beP >= 1 ? G.q : Math.max(1, Math.floor(G.q * beP)), net = q * (px * (1 - FEE - TAX) - G.avg * (1 + FEE));
    $('beBody').innerHTML = `<div class="bbig"><small>${opened ? '평단 위에서 시작' : '평단 도착'} · 팔 수 있는 값</small><b>${fmtP(px)}원</b></div>
      <div class="chips" id="beChips">${[[.1, '10%'], [.2, '20%'], [.3, '30%'], [.5, '50%'], [1, '전부']].map(([v, t]) => `<button class="chip ${Math.abs(beP - v) < 1e-9 ? 'on' : ''}" type="button" data-v="${v}">${t}</button>`).join('')}</div>
      <p class="bnote">${fmt(q)}주 팔면 <b class="${cl(net)}">${net >= 0 ? '+' : '-'}${fmt(Math.abs(net))}원</b></p>`;
    $('beChips').onclick = e => { const v = e.target.dataset.v; if (v) { beP = G.bePend.p = +v; draw(); } }; };
  draw(); $('be').hidden = false; }
// 상한가 다음 날: 다음 봉 시가만 보여 주고, 그날 고가·저가·종가·거래량은 고르기 전엔 안 보여 줌
let ulP = 1;
function openUl() { if (!G.ulPend) G.ulPend = { p: 1 }; ulP = G.ulPend.p; $('beStrip').hidden = true; save(); refresh(true);
  const j = G.cur + 1, o = S.o[j], r = o / S.c[G.cur] - 1, lock = dnOpen(j), up = isUpLim(S, G.cur);
  $('ulT').textContent = up ? '어제 상한가였어요' : '어제 하한가였어요'; $('ulImg').src = huSrc(up ? 'H9' : 'H15');
  const draw = () => { const q = ulP >= 1 ? G.q : Math.max(1, Math.floor(G.q * ulP)), net = q * (o * (1 - FEE - TAX) - G.avg * (1 + FEE));
    $('ulBody').innerHTML = `<div class="bbig"><small>오늘 시가</small><b>${fmtP(o)}원</b><em class="${cl(r)}">${pc(r)}</em></div>` +
      (lock ? `<p class="bnote"><b>하한가로 시작해서 팔 수 없어요.</b></p>` :
      `<div class="chips" id="ulChips">${[[.1, '10%'], [.2, '20%'], [.3, '30%'], [.5, '50%'], [1, '전부']].map(([v, t]) => `<button class="chip ${Math.abs(ulP - v) < 1e-9 ? 'on' : ''}" type="button" data-v="${v}">${t}</button>`).join('')}</div>
      <p class="bnote">${fmt(q)}주 팔면 <b class="${cl(net)}">${net >= 0 ? '+' : '-'}${fmt(Math.abs(net))}원</b> (평단 대비 ${pc(o / G.avg - 1)})</p>`);
    $('ulSell').disabled = lock;
    const c = $('ulChips'); if (c) c.onclick = e => { const v = e.target.dataset.v; if (v) { ulP = G.ulPend.p = +v; save(); draw(); } }; };
  draw(); $('ul').hidden = false; }
$('ulLook').onclick = () => { $('ul').hidden = true; $('beStrip').hidden = false; const j = G.cur + 1; $('beStripT').textContent = `어제 ${isUpLim(S, G.cur) ? '상한가' : '하한가'} · 오늘 시가 ${fmtP(S.o[j])}원 (${pc(S.o[j] / S.c[G.cur] - 1)})`; };
$('ulSell').onclick = () => { $('ul').hidden = true; G.ulPend = null; G.ulPct = ulP; G.ulGo = true; advance(1); };
$('ulHold').onclick = () => { $('ul').hidden = true; G.ulPend = null; G.ulPct = 0; G.ulGo = true; addLog((isUpLim(S, G.cur) ? '상한가' : '하한가') + ' 다음 날: 계속 들고 가기'); advance(1); };
$('beLook').onclick = () => { $('be').hidden = true; $('beStrip').hidden = false; $('beStripT').textContent = `평단에 왔어요 · ${fmtP(bePx(G.cur + 1))}원`; };
$('beStripB').onclick = () => G.ulPend ? openUl() : openBe();
$('beSell').onclick = () => { $('be').hidden = true; G.bePend = null; G.bePct = beP; G.beGo = true; advance(1); };
$('beHold').onclick = () => { $('be').hidden = true; G.bePend = null; G.bePct = 0; G.beGo = true; addLog('본전 알림: 계속 들고 가기'); advance(1); };
$('beOff').onchange = e => { if (!G) return; G.beOff = e.target.checked ? 1 : 0; save(); }; // 이번 판만. 새 판은 새 G라 다시 떠요. 계속 끄기는 차트 선 메뉴(set.be)
// 업종 이름(12-23 23:36 정 님): 차트 선 메뉴에서 켜면 차트 왼쪽 위에 나옴. 처음엔 꺼 둠. 지금 상장된 회사만 자료가 있음
// 업종으로 안 보이는 큰 테마(12-24 00:07 정 님): 확실히 아는 회사만 "전기제품 · 2차전지"처럼. 표는 sector/themes.json
const THEME = { '2차전지': '373220 006400 096770 051910 086520 247540 450080 003670 066970 005070 005420 011790 336370 020150 361610 393890 078600 121600 093370 457190 006110 002710 365340 243840 416180 299030 378340 259630 413390 455180 257370 382840 302430 148930 452190', '로봇': '454910 277810 108490 056080 090710 117730 459510 475400 199430 317830 232680', '원전': '034020 052690 051600 105840 032820 126720', '태양광': '009830 010060 322000 095910 099220', '풍력': '112610 100130 044490', '수소': '336260 382900 271940', '미용의료': '145020 214450 214150 336570 216080 099430 256840 199550', '진단키트': '137310 377740 253840 205470 241820 206640 335810 363250', '신약': '028300 140410 226950', '방산': '003570', '화장품': '257720' };
const themeOf = c => Object.keys(THEME).find(t => THEME[t].includes(c)) || '';
// 네이버 증권 분류 이름을 비슷한 것끼리 모아 짧게(12-24 06:54 정 님 "제약 바이오라고 적어서 모아도"). 여기 없는 이름은 그대로
const SEC_G = { '제약·바이오': '제약,생물공학,생명과학도구및서비스', '의료기기·헬스케어': '건강관리장비와용품,건강관리업체및서비스,건강관리기술', '반도체': '반도체와반도체장비', '디스플레이': '디스플레이장비및부품,디스플레이패널', '전자제품': '전자장비와기기,전자제품', '휴대폰 부품': '핸드셋', '컴퓨터': '컴퓨터와주변기기', '가전·생활용품': '가정용기기와용품,가정용품', '통신': '다각화된통신서비스,무선통신서비스', '인터넷': '양방향미디어와서비스', '게임': '게임엔터테인먼트', '방송·엔터': '방송과엔터테인먼트', '의류·패션': '섬유|의류|신발|호화품', '호텔·레저': '호텔|레스토랑|레저,레저용장비와제품', '유통': '백화점과일반상점,식품과기본식료품소매,전문소매,인터넷과카탈로그소매', '무역': '무역회사와판매업체,판매업체', '음식료': '식품,음료,담배', '건축자재': '건축자재,건축제품', '종이·포장재': '종이와목재,포장재', '전기·가스': '전기유틸리티,가스유틸리티,복합유틸리티', '석유·가스': '석유와가스', '에너지 장비': '에너지장비및서비스', '우주항공·방산': '우주항공과국방', '운송·물류': '도로와철도운송,항공화물운송과물류,운송인프라', '보험': '생명보험,손해보험', '금융': '기타금융,창업투자,카드', '교육': '교육서비스,다각화된소비자서비스', '기업 서비스': '상업서비스와공급품' };
const SEC_M = {}; for (const g in SEC_G) for (const x of SEC_G[g].split(',')) SEC_M[x.replace(/\|/g, ',')] = g;
const secOf = c => { const m = meta(c), s0 = m && IDX.sec && m.s != null ? IDX.sec[m.s] : '', s = SEC_M[s0] || s0, t = s && themeOf(c); return t && !s.includes(t) && t !== '신약' ? s + ' · ' + t : s; };
// 차트 선 켜고 끄기
function lnSync() { $('beOff').checked = !!(G && G.beOff); }
function lnPanel() { const el = $('lnPanel');
  el.innerHTML = LINES.map(([k, t]) => `<label><input type="checkbox" data-l="${k}" ${LN(k) ? 'checked' : ''}>${t}</label>`).join('') +
    `<div class="wrset"><button class="btn ghost" type="button" data-all="1">모두 켜기</button><button class="btn ghost" type="button" data-all="0">모두 끄기</button></div><div class="wrset"><label><input type="checkbox" data-be="1" ${set.be === 0 ? '' : 'checked'}>본전 알림 (물렸다가 평단에 오면 알려 줘요)</label></div>`;
  el.onchange = e => { const k = e.target.dataset.l; set.ln = set.ln || {}; if (k) set.ln[k] = e.target.checked ? 1 : 0; if (e.target.dataset.be) { set.be = e.target.checked ? 1 : 0; if (set.be && G) G.beOff = 0; } save(); lnSync(); if (G && S) refresh(true); else if (rchart) rchart.draw?.(); };
  el.onclick = e => { const a = e.target.dataset.all; if (a == null) return; set.ln = {}; for (const [k] of LINES) set.ln[k] = +a; save(); lnPanel(); if (G && S) refresh(true); }; }
$('lnBtn').onclick = () => { if ($('lnPanel').hidden) lnPanel(); menuTog('lnPanel'); };
function renderTab() {
  segs($('tabs'), [['buy', '매수'], ['sell', '매도'], ['res', '예약'], ['stop', '손절·익절']], tab, v => { tab = v; renderTab(); });
  
  if (oneBar()) ui.bp = ui.sp = ui.mp; // 휴대폰 아래 줄의 비율을 매수·매도가 같이 씀
  const px = curPx(), el = $('tabBody'); const chips = (cur, id) => `<div class="chips" id="${id}">${[[.1, '10%'], [.2, '20%'], [.3, '30%'], [.5, '50%'], [1, '전부']].map(([v, t]) => `<button class="chip ${Math.abs(cur - v) < 1e-9 ? 'on' : ''}" type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
  if (tab === 'buy') {
    el.innerHTML = `<div class="lbl">지금 봉 종가 ${fmtP(px)}에 사요</div><div class="mkg" id="bc" data-side="b">${pctGrid('b')}</div><div class="mkr" id="bamt">${amtRow()}</div><div class="mksum" id="bsum"></div><p class="note limno" id="bover" hidden>현금보다 많아서 가진 만큼만 사요</p>${halted(S, G.cur) ? '<p class="note limno">거래정지 중이라 오늘은 못 사요</p>' : isUpLim(S, G.cur) ? '<p class="note limno">상한가라 오늘은 못 사요</p>' : ''}<button id="doB" class="btn buy${isUpLim(S, G.cur) || halted(S, G.cur) ? ' dis' : ''}" type="button">매수</button>`;
    pctEvents($('bc'), 'b'); amtEvents($('bamt'));
    $('doB').onclick = () => {
      if (halted(S, G.cur)) return modal('거래정지 중이라 오늘은 못 사요.');
      if (isUpLim(S, G.cur)) return modal('상한가라 오늘은 못 사요.\n실제로도 파는 사람이 거의 없어서 사기 어려워요. 전날 걸어 둔 예약 매수는 체결될 수 있어요.');
      if (ui.am && G.cash > 0 && !buyQ(px)) return toast('적은 금액이 1주 값보다 적어요');
      const e = buy(px, ui.am ? (G.cash > 0 ? buyCash() / G.cash * (1 + 1e-12) : 0) : ui.bp, G.cur, '시장'); if (e) toast(e); refresh(true);
    };
  } else if (tab === 'sell') {
    el.innerHTML = `<div class="lbl">가진 <b>주식</b>의 몇 %를 팔까요? (지금 봉 종가 ${fmtP(px)}에 팔아요)</div><div class="mkg" id="sc" data-side="s">${pctGrid('s')}</div><div class="est" id="sest"></div><button id="doS" class="btn sell" type="button" ${G.q ? '' : 'disabled'}>매도</button>`;
    pctEvents($('sc'), 's');
    $('doS').onclick = () => {
      if (halted(S, G.cur)) return modal('거래정지 중이라 오늘은 못 팔아요.');
      if (isDnLim(S, G.cur)) return modal('하한가라 오늘은 못 팔아요.\n실제로도 사는 사람이 거의 없어서 팔기 어려워요.');
      const q = ui.sp >= 1 ? G.q : Math.floor(G.q * ui.sp);
      if (q <= 0) return toast('팔 주식이 0주예요. %를 늘려 주세요');
      sell(px, q, G.cur, '시장'); refresh(true);
    };
  } else if (tab === 'res') {
    if (ui.rp == null || ui.rpFor !== G.cur) { ui.rp = roundTick(px); ui.rpFor = G.cur; }
    ordFix(); const os = [G.ob, G.os].filter(Boolean);
    el.innerHTML = os.map(o => `<div class="pend ${o.s === 'B' ? 'b' : 's'}"><span>${resTxt(o)} · 끌 때까지 유지</span><button class="btn ghost" type="button" data-x="${o.s}">✕ 끄기</button></div>`).join('') +
      `<div class="lbl">체결되거나 끌 때까지 유지되는 지정가 주문 (매수·매도 하나씩)</div><div class="seg" id="rs"></div>` +
      `<div class="row"><button class="btn" id="rm" type="button">−</button><input id="rpIn" type="text" inputmode="numeric" value="${fmt(ui.rp)}" style="flex:1;text-align:center"><button class="btn" id="rpl" type="button">+</button></div>` +
      `<div class="est">현재가 대비 ${pc(ui.rp / px - 1)} · 호가단위 ${fmt(tick(ui.rp))}원</div>` +
      `<div class="lbl">${ui.rs === 'B' ? '체결될 때 보유 현금의' : '체결될 때 보유 수량의'}</div>${chips(ui.rpct, 'rc')}` +
      `<button id="doR" class="btn ${ui.rs === 'B' ? 'buy' : 'sell'}" type="button">${ui.rs === 'B' ? '매수' : '매도'} 예약</button>` +
      `<p class="note">사는 예약은 저가가 이 가격까지 내려오는 봉에서, 파는 예약은 고가가 이 가격까지 올라가는 봉에서 체결돼요. 시가가 이미 더 좋은 값이면 시가에 체결돼요. 체결되면 예약은 사라지고, 같은 쪽 예약을 다시 걸면 새 가격으로 바뀌어요.</p>`;
    segs($('rs'), [['B', '매수'], ['S', '매도']], ui.rs, v => { ui.rs = v; renderTab(); }); $('rs').classList.add('bs');
    $('rm').onclick = () => { ui.rp = Math.max(1, ui.rp - tick(ui.rp - 1)); renderTab(); };
    $('rpl').onclick = () => { ui.rp = ui.rp + tick(ui.rp); renderTab(); };
    $('rpIn').onchange = e => { const v = +e.target.value.replace(/\D/g, ''); if (v > 0) ui.rp = roundTick(v); renderTab(); };
    $('rc').onclick = e => { const v = e.target.dataset.v; if (v) { ui.rpct = +v; renderTab(); } };
    for (const b of el.querySelectorAll('.pend [data-x]')) b.onclick = () => { const x = b.dataset.x, o = x === 'B' ? G.ob : G.os; G[x === 'B' ? 'ob' : 'os'] = null; if (o) addLog(resTxt(o) + ' 끔'); toast('예약을 껐어요'); refresh(true); renderTab(); };
    $('doR').onclick = () => {
      ordFix(); const o = { s: ui.rs, p: ui.rp, pct: ui.rpct }, had = G[ui.rs === 'B' ? 'ob' : 'os']; G[ui.rs === 'B' ? 'ob' : 'os'] = o;
      addLog(resTxt(o) + (had ? ' (예약 바꿈)' : '')); toast(had ? '예약 가격을 바꿨어요' : '예약을 걸었어요. 끌 때까지 유지돼요'); refresh(true); renderTab();
    };
  } else {
    const fch = (id, cur) => `<div class="chips" id="${id}">${[[.1, '10%'], [.2, '20%'], [.3, '30%'], [.5, '50%'], [1, '전부']].map(([v, t]) => `<button class="chip ${Math.abs((cur ?? 1) - v) < 1e-9 ? 'on' : ''}" type="button" data-v="${v}">${t}</button>`).join('')}</div>`;
    el.innerHTML = `<div class="lbl">평단 기준으로 자동 매도</div>` +
      `<div class="row"><span class="lbl" style="width:56px">손절 −</span><input id="slIn" type="number" inputmode="decimal" min="0" step="0.5" value="${G.sl ?? ''}" placeholder="예: 5" style="width:100px"><span class="unit">%</span><span class="est">${G.sl && G.q ? '→ ' + fmtP(roundTick(G.avg * (1 - G.sl / 100))) : ''}</span></div><div class="lbl">손절 때 보유 수량의</div>${fch('slF', G.slf)}` +
      `<div class="row"><span class="lbl" style="width:56px">익절 +</span><input id="tpIn" type="number" inputmode="decimal" min="0" step="0.5" value="${G.tp ?? ''}" placeholder="예: 10" style="width:100px"><span class="unit">%</span><span class="est">${G.tp && G.q ? '→ ' + fmtP(roundTick(G.avg * (1 + G.tp / 100))) : ''}</span></div><div class="lbl">익절 때 보유 수량의</div>${fch('tpF', G.tpf)}` +
      `<button id="doT" class="btn main" type="button">저장</button><p class="note">비워 두면 꺼집니다. 다음 봉부터 확인하고, 한 봉에서 예약 주문과 손절·익절 가격이 둘 다 닿으면 **예약만** 체결하고 손절·익절은 지웁니다. 또 하한가로 묶인 봉에서는 손절도 체결되지 않습니다. 일부만 팔도록 정하면 한 번 실행된 뒤 그 설정은 꺼지니, 다시 걸어 주세요.</p>`;
    const keepIn = () => { const a = +$('slIn').value, b = +$('tpIn').value; G.sl = a > 0 ? a : null; G.tp = b > 0 ? b : null; };
    $('slF').onclick = e => { const v = e.target.dataset.v; if (v) { keepIn(); G.slf = +v; renderTab(); } };
    $('tpF').onclick = e => { const v = e.target.dataset.v; if (v) { keepIn(); G.tpf = +v; renderTab(); } };
    $('doT').onclick = () => { const a = +$('slIn').value, b = +$('tpIn').value; G.sl = a > 0 ? a : null; G.tp = b > 0 ? b : null; const ft = f => (f ?? 1) >= 1 ? '전량' : Math.round(f * 100) + '%'; addLog(`손절 ${G.sl ? '−' + G.sl + '% ' + ft(G.slf) : '끔'} · 익절 ${G.tp ? '+' + G.tp + '% ' + ft(G.tpf) : '끔'}`); refresh(true); toast('저장했어요'); };
  }
  paintTrade();
}
$('n1').onclick = () => advance(1);
$('n5').onclick = () => advance(5);
const EXT_OFF = 50000; // 후추를 껐을 때 30봉 연장 값(현금에서 바로 빠짐, 모자라면 못 함)
$('ext').onclick = () => $('ext').classList.contains('off') ? toast(G && G.cur >= G.end ? '이 종목은 여기가 끝이라 더 볼 봉이 없어요' : `${G ? G.end - G.s0 : 60}봉을 다 보면 쓸 수 있어요`) : !huOn() ? (G.cash < EXT_OFF ? modal(`현금이 ${fmt(EXT_OFF)}원보다 적어서 연장할 수 없어요.\n주식을 팔아 현금을 만들면 할 수 있어요.`) : modal(`30봉 더 볼까요?\n${fmt(EXT_OFF)}원이 현금에서 바로 빠지고, 판 수익률엔 안 들어가요.`, [{ t: '그만 볼래' }, { t: `30봉 더 보기 (${fmt(EXT_OFF)}원)`, f: () => {
  G.end += 30; G.ext = (G.ext || 0) + 1; G.cash -= EXT_OFF; G.snk = (G.snk || 0) + EXT_OFF; G.snkIn = 1; addLog(`30봉 연장 (-${fmt(EXT_OFF)}원)`);
  prof.cash -= EXT_OFF; prof.sn = (prof.sn || []).concat({ t: Date.now(), id: 'extfee', p: EXT_OFF, gid: G.id, ext: 1 }).slice(-500);
  save(); renderAcct(); refresh(true); setTimeout(() => { const el = [$('posTot'), document.querySelector('#msum b')].find(e => e && e.offsetParent); floatAmt(el || $('ext'), '-' + fmt(EXT_OFF)); }, 60); } }])) : modal('후추: "츄르 주면 더 보여 줄게"\n1,000원은 바로 빠지고, 판 수익률엔 안 들어가요.', [{ t: '그만 볼래' }, { t: '츄르 주고 30봉 더 보기 (1,000원)', f: () => {
  // 츄르값은 누르는 순간 바로 빠져요. 현금이 모자라면 마이너스가 되고 다음 매도 때 먼저 메워져요
  G.end += 30; G.ext = (G.ext || 0) + 1; payChuru(true); } }]);
const CALM = 70; // 츄르를 먹으면 70봉 동안 얌전(12-27 정 님). 연장하면서 주는 츄르로는 다시 세지 않음
const calmT = () => !!G && !!G.calm && G.cur < (G.calmTo ?? (G.calmTo = G.cur + CALM));
function payChuru(ext) { // 판 중에 주는 츄르: 바로 1,000원 빠지고, 후추는 70봉 동안 얌전히 같이 차트를 봐요
  G.cash -= 1000; G.snk = (G.snk || 0) + 1000; G.snkIn = 1; G.calm = 1; if (!ext || G.calmTo == null) G.calmTo = G.cur + CALM; addLog(ext ? '츄르 주고 30봉 연장 (-1,000원)' : '후추에게 츄르 (-1,000원)');
  prof.cash -= 1000; prof.snack = prof.snack || {}; prof.snack.churu = (prof.snack.churu || 0) + 1; prof.sn = (prof.sn || []).concat(Object.assign({ t: Date.now(), id: 'churu', p: 1000, gid: G.id }, ext ? { ext: 1 } : {})).slice(-500);
  save(); renderAcct(); refresh(true); if (huOn()) hw.eat(); else hw.reset();
  setTimeout(() => { const el = [$('posTot'), document.querySelector('#msum b')].find(e => e && e.offsetParent); floatAmt(el || $('ext'), '-1,000'); }, 60); }
// 후추 산책: 가끔 차트 아래를 지나가고, 아주 가끔 차트 위에 엎드려요. 츄르를 주면 그 판 끝까지 등 보이고 앉아 같이 차트를 봐요. 매매 버튼 쪽엔 안 가요
// v25 화면 전체 산책: 글자와 버튼이 없는 가로 빈자리(lane)를 찾아 그 위로 걷는 후추 한 마리. 첫 화면(roamGo)과 PC 매매 화면(hw.roam)이 같이 씀
// lane은 { x0, x1, y(발이 닿는 선), w(걷는 그림 너비) }, 화면 좌표. 빈자리 밖은 clip-path로 잘려서 버튼이나 상자 뒤로 숨는 것처럼 보임
const RM = (() => {
  const el = document.createElement('div'); el.className = 'huroam'; el.hidden = true; el.innerHTML = '<div class="rmc"><span class="hwb"></span><div class="rmf"><img alt=""><img alt="" hidden></div></div><img class="rma" alt="" hidden>'; document.body.appendChild(el);
  const c = el.querySelector('.rmc'), f = el.querySelector('.rmf'), im = f.children[0], ov = f.children[1], act = el.querySelector('.rma'), bub = el.querySelector('.hwb');
  let leave = null, view = null, iv = 0, tm = [], ln = null, done = null, paused = false, lastY = null, doc = null;
  const at = (ms, g) => tm.push(setTimeout(g, ms)), hOf = w => nwOk() ? w * NWK : w * 128 / 136;
  function blocks(v, noCw) { const out = [], vh = innerHeight, add = r => { if (r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < vh) out.push({ l: r.left - 5, r: r.right + 5, t: r.top, b: r.bottom }); };
    add(document.querySelector('header.top').getBoundingClientRect()); const V = $(v), tw = document.createTreeWalker(V, NodeFilter.SHOW_TEXT), g = document.createRange(); while (tw.nextNode()) if (tw.currentNode.data.trim()) { g.selectNodeContents(tw.currentNode); for (const r of g.getClientRects()) add(r); }
    V.querySelectorAll('button:not(.cand):not(.hrow),input,select,label,.seg,#hero,' + (noCw ? '' : '#cw,.huseat,') + '.mbar,.supdock').forEach(e => add(e.getBoundingClientRect())); return out; }
  // 돌아다닐 때 못 밟는 것은 차트와 맨 윗줄, 배너, 아래에 붙은 매매 줄뿐. 버튼과 글자 위로도 다님(12-24 07:51 정 님)
  function solid(v) { return ['header.top', '#hero', '#cw', '#mbar'].map(q => document.querySelector(q)).filter(e => e && e.offsetWidth && (e.id === 'cw' ? v === 'vGame' : e.id !== 'mbar' || v === 'vGame')).map(e => e.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < innerHeight).map(r => ({ l: r.left, r: r.right, t: r.top, b: r.bottom })); }
  const free = (bl, x0, x1, y, h) => !bl.some(b => b.t < y - 1 && b.b > y - h && b.l < x1 && b.r > x0);
  function lanes(v, w) { const V = $(v), bl = solid(v), vw = document.documentElement.clientWidth, vh = innerHeight, h = hOf(w) + 3, ys = new Set([vh - 3]), out = [];
    // 발을 딛는 선: 상자와 버튼의 윗변, 차트 목록과 지난 판의 아랫변
    V.querySelectorAll('.cand,.hrow,.filters,.fsum,#dexB,#refresh,.tabs,.tabbody,.adv,.pos,.chips,.tfrow,.log').forEach(e => { if (!e.offsetWidth) return; const r = e.getBoundingClientRect(); ys.add(Math.round(r.top + 2)); if (e.matches('.cand,.hrow')) ys.add(Math.round(r.bottom - 4)); }); if (v === 'vGame') ys.add(Math.round($('cw').getBoundingClientRect().top));
    for (const y of ys) { if (y > vh || y < 60) continue; const need = Math.max(w * 1.7, 200); let x = 0; for (const b of bl.filter(b => b.t < y - 1 && b.b > y - h).sort((a, b) => a.l - b.l).concat({ l: vw, r: vw })) { if (b.l - x >= need) out.push({ x0: x, x1: b.l, y, w }); x = Math.max(x, b.r); } }
    return out; }
  // 난간 걷기(12-24): 차트 상자나 카드의 위쪽 테두리를 밟고 끝에서 끝까지 걸음. 테두리 밖 허공은 안 밟게 그 상자 폭 안에서만. 없으면 null
  // 그림 LG_1~4, 우리 보는 LG_look1은 837x521(발이 맨 아래), 한 컷에 85px x 배율, 170ms. 네 발이 다 닿는 1번에서만 멈춤
  const LGW = .82;
  function ledge(v, w) { if (!nwOk() || !ART.LG_1) return null; const W = w * LGW, h = W * 521 / 837 + 3, bl = solid(v), vw = document.documentElement.clientWidth, out = [];
    document.querySelectorAll(v === 'vGame' ? '#cw' : '#vHome .cand,#vHome .hrow,#vHome .filters').forEach(e => { if (!e.offsetWidth) return; const r = e.getBoundingClientRect(), y = Math.round(r.top) + 1, rad = Math.min(16, parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0) * .5, x0 = Math.max(0, r.left + rad), x1 = Math.min(vw, r.right - rad); if (x1 - x0 < W * 2 || y - h < 0 || y > innerHeight - 20 || !free(bl, x0, x1, y, h)) return; out.push({ x0, x1, y, w: W, edge: true }); });
    const N = out.filter(l => lastY == null || Math.abs(l.y - lastY) > 30), M = N.length ? N : out; return M[Math.floor(Math.random() * M.length)] || null; }
  function pick(v, w) { const L = lanes(v, w), M = L.filter(l => lastY == null || Math.abs(l.y - lastY) > 30), N = M.length ? M : L; let t = Math.random() * N.reduce((a, l) => a + l.x1 - l.x0, 0); return N.find(l => (t -= l.x1 - l.x0) < 0) || N[0] || null; }
  function stop() { clearInterval(iv); tm.forEach(clearTimeout); tm = []; el.hidden = true; act.hidden = true; c.hidden = false; bub.textContent = ''; view = null; done = null; paused = false; el.classList.remove('bye', 'tap'); }
  function finish(fade) { const d = done, go = () => { stop(); d && d(); }; if (!fade) return go(); clearInterval(iv); tm.forEach(clearTimeout); tm = []; done = null; el.classList.add('bye'); at(420, go); }
  // 메뉴를 열거나 목록이 바뀌어 길이 막히면 바로 사라짐. 첫 화면은 스크롤로 길이 안 보이게 돼도 끝
  function check() { if (!view || !done) return; if ($(view).hidden || !huOn()) return finish(); const y = doc.y - scrollY, x = doc.x - scrollX; if (y < 40 || y - 40 > innerHeight) return finish(true); if (!ln.thru && !free(solid(view), x, x + ln.x1 - ln.x0, y, hOf(ln.w))) finish(true); }
  document.addEventListener('click', () => view && setTimeout(check, 80), true); addEventListener('resize', () => view && finish(true));
  function go(L, v, then, o = {}) { stop(); view = v; ln = L; done = then; lastY = L.y; const W = L.w, lg = !!L.edge, H = Math.round(lg ? W * 521 / 837 : hOf(W)), len = Math.round(L.x1 - L.x0), dir0 = Math.random() < .5 ? -1 : 1, nw = nwOk(), cf = nw && o.cf && o.cf.nw ? o.cf : null, run = nw && !cf && !lg && len > W * 2.2 && Math.random() < .3 && ART.RN1, wr = !nw && wearArt('WW_'), a = lg ? (dir0 > 0 ? 0 : len - W) : dir0 > 0 ? -W : len, st0 = W * (run ? .175 : lg ? 85 / 837 : nw ? 99 / 955 : .0385); let dir = dir0, b = lg ? (dir0 > 0 ? len - W : 0) : dir0 > 0 ? len : -W, st = st0;
    doc = { x: L.x0 + scrollX, y: L.y + scrollY }; el.style.cssText = `left:${Math.round(doc.x)}px;top:${Math.round(doc.y - H)}px;width:${len}px;height:${H}px`; c.style.width = W + 'px'; c.style.height = H + 'px'; f.classList.toggle('flip', dir < 0); el.classList.toggle('tap', !!o.click); ov.hidden = !wr; if (wr) ov.src = wr;
    c.onclick = act.onclick = o.click ? e => { e.stopPropagation(); if (!paused) o.click(); } : null;
    // 쉬어 갈 자리: 길면 두 번. 우리나 차트를 보거나, 위가 비었으면 앉아서 한 가지 함
    const n = run ? 0 : len > 760 && !lg ? 2 : 1, stops = Array.from({ length: n }, (_, i) => (i + .3 + Math.random() * .4) / n); let x = a, i = 0, wait = 0, t = 0, busy = false;
    const show = k => { im.src = run ? ART['RN' + (k % 4 + 1)] : lg ? ART['LG_' + (k % 4 + 1)] : cf ? cf[k % 4] : nw ? ART['NW' + (k % 4 + 1)] : ART['HWB' + (k % 8 + 1)]; c.style.transform = `translateX(${Math.round(x)}px)`; c.style.marginTop = run ? -Math.round(W * [0, .028, 0, .009][k % 4]) + 'px' : ''; };
    const rest = () => { if (lg) { im.src = ART.LG_look1; wait = 9; return; } const U = W * .8, cx = x + W / 2, X = L.x0 + cx, bl = blocks(v), K = nw && !cf ? ['loaf', 'lie', 'lick', 'peek', 'belly', 'groom', 'bunt', 'round', 'twist', 'flip'].concat(ownCnt(1) ? ['hug', 'hugs'] : []).filter(k => { const A = ACT[k], h = U * A.h, w = h * A.r; return k !== homeAct.last && ART[A.k(A.s[0][0])] && cx - w / 2 > 0 && cx + w / 2 < len && (L.thru ? h < H * 1.1 : L.y - h > 0 && free(bl, X - w / 2, X + w / 2, L.y, h)); }) : [];
      if (!K.length || Math.random() < .3) { /* 버튼이나 글자 위에서는 오래 안 있고 잠깐 멈췄다 지나감 */ im.src = cf ? cf[0] : nw ? ART[Math.random() < .5 ? 'NWp' : 'NWu'] : ART.HWB1; wait = nw ? 16 : 30; return; }
      busy = true; const A = ACT[K[Math.floor(Math.random() * K.length)]], h = Math.round(U * A.h), w = Math.round(h * A.r); act.style.cssText = `left:${Math.round(cx - w / 2)}px;width:${w}px;height:${h}px`; act.src = ART[A.k(A.s[0][0])]; act.hidden = false; c.hidden = true; let q = 0; for (const [g, ms] of A.s) { at(q, () => { act.src = ART[A.k(g)]; }); q += ms; } at(q, () => { act.hidden = true; c.hidden = false; busy = false; }); };
    // 누르면 하던 것을 멈추고 가까운 쪽으로 조금 빠르게 걸어 나감
    leave = () => { stops.length = 0; wait = 0; paused = false; if (busy) { tm.forEach(clearTimeout); tm = []; act.hidden = true; c.hidden = false; busy = false; } dir = x + W / 2 < len / 2 ? -1 : 1; f.classList.toggle('flip', dir < 0); if (lg) { b = dir > 0 ? len - W : 0; clearInterval(iv); iv = setInterval(tick, 105); return; } /* 난간은 발자국이 맞게 걸음 폭은 그대로, 넘기는 속도만 빠르게 */ b = dir > 0 ? len : -W; st = st0 * 1.6; };
    const tick = () => { if ($(v).hidden || !huOn()) return finish(); if (++t % 12 === 0 && !$(v).hidden) { const y = doc.y - scrollY; if (y < 40 || y - 40 > innerHeight) return finish(true); } if (paused || busy) return; if (wait > 0) { wait--; return; }
      if (stops.length && (!lg || i % 4 === 0) && (x - a) * dir >= stops[0] * (lg ? len - W : len + W) && x > 4 && x + W < len - 4) { stops.shift(); return rest(); }
      if (lg && (x + dir * st - b) * dir > 0) return finish(true); x += dir * st; if (!lg && (x - b) * dir >= 0) return finish(); show(++i); };
    el.hidden = false; show(0); if (lg) { el.classList.add('bye'); void el.offsetWidth; el.classList.remove('bye'); } iv = setInterval(tick, run ? 75 : lg ? 170 : nw ? 125 : 80); }
  return { blocks, free, lanes, pick, ledge, go, stop, check, quit: () => view && done && finish(true), shoo: () => { if (view && done && leave) leave(); }, pause: p => { paused = p; if (p && act.hidden) { im.src = nwOk() ? ART.NWu : im.src; } if (!p) bub.textContent = ''; }, say: t => { bub.textContent = t; const r = c.style.transform; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }, get view() { return view; }, get lane() { return ln; }, el }; })();
const hw = (() => {
  const box = $('huW'), img = $('huWi'), bub = $('huWb'); let mode = 'off', tmr = [], next = 0, fr = 0;
  const A = k => ART[k], W = () => $('cv').clientWidth, AXW = () => (chart && chart.axW || 64) + 8, HWB = () => { const c = $('cw').getBoundingClientRect(), m = $('mbar'), mb = m && m.offsetWidth && m.getBoundingClientRect().top > c.top + 120 ? m.getBoundingClientRect().top : innerHeight; return Math.max(6 + ($('cw').querySelector('.hsb')?.offsetHeight || 0), c.bottom - Math.min(mb, innerHeight) + 6) + 'px'; };
  // 꾸미기를 골라 뒀으면 걷는 후추 위에 같은 크기 그림(WW_)을 겹침. 머리·꼬리가 안 움직여 8장 모두 같은 그림. 걷기 그림이 아닌 그림이 되면 저절로 숨음
  const ov = document.createElement('img'); ov.className = 'huwo'; ov.alt = ''; ov.hidden = true; box.appendChild(ov); let walkNow = '';
  new MutationObserver(() => { if (img.src !== walkNow) ov.hidden = true; }).observe(img, { attributes: true, attributeFilter: ['src'] });
  const walkSrc = () => { if (carryW) return carryW[fr++ % 4]; const f = A('HWB1') ? ['HWB1', 'HWB2', 'HWB3', 'HWB4', 'HWB5', 'HWB6', 'HWB7', 'HWB8'] : ['HW1', 'HW2', 'HW3', 'HW4'].filter(A); const src = f.length ? A(f[fr++ % f.length]) : A('HSMILE') || huSrc('H1');
    const w = f[0] === 'HWB1' && wearArt('WW_'); walkNow = src; if (w) { if (ov.getAttribute('src') !== w) ov.src = w; ov.hidden = false; } else ov.hidden = true; return src; };
  let ball = document.querySelector('.huball'); if (!ball) { ball = document.createElement('img'); ball.className = 'huball'; ball.alt = ''; ball.hidden = true; $('cw').appendChild(ball); }
  let carryW = null; const clr = () => { if (box.classList.contains('pet')) box.style.width = box.style.height = ''; if (box.parentNode !== $('cw')) { $('cw').appendChild(box); box.style.width = box.style.height = ''; } if (RM.view === 'vGame') RM.stop(); cEl.hidden = true; cEl.classList.remove('bye'); sBub.textContent = ''; seatShow(null); sEl.classList.remove('away', 'hopup'); carryW = null; tmr.forEach(clearTimeout); tmr = []; box.className = 'huw'; box.style.transition = 'none'; bub.textContent = ''; ball.hidden = true; hBox.hidden = true; hBox.classList.remove('up', 'lean'); hBub.textContent = ''; };
  const sc = () => box.clientHeight / +(ART.HWB_CH || 320); // 원본 1px이 화면에서 몇 px인지
  // 폴짝: 웅크리기 170ms 제자리 → 떠오르기·공중·공중·착지(그림 너비의 13·12·13·12%), 뜨는 높이는 그림 안에 있음. k로 거리 맞춤
  function hop(getX, setX, dir, done, k = 1) { const w = 340 * sc(); let t = 0; box.classList.add('hop');
    for (const [f, d, m] of [['HJ1', 170, 0], ['HJ2', 90, .13], ['HJ3', 90, .12], ['HJ3', 90, .13], ['HJ4', 110, .12]]) { at(t, () => { img.src = A(f); setX(getX() + dir * m * w * k); }); t += d; }
    at(t, () => { box.classList.remove('hop'); done(); }); }
  const at = (ms, f) => tmr.push(setTimeout(f, ms));
  const say = (t, ms = 1600) => { bub.textContent = t; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); at(ms, () => bub.textContent = ''); };
  const on = () => huOn() && G && !$('vGame').hidden;
  // 얌전히: 츄르(calmT)는 70봉 동안, 쓰다듬기(G.petTo)는 10봉 동안
  const isCalm = () => !!G && (calmT() || G.cur < (G.petTo || 0));
  function hide() { clr(); mode = 'off'; box.hidden = true; sEl.hidden = true; }
  // 잠: 40봉쯤부터 가끔 구석에서 엎드려 잠. 봉을 넘겨도 안 깸. 츄르를 주면 깨서 먹고, 앉아서 그루밍한 뒤 차트를 봄
  let slpNext = 0; const bars = () => G ? (G.cur - G.s0) : 0;
  const corner = cls => { box.hidden = false; box.classList.add('calm', ...cls); if (room()) return side(cls.includes('slp') ? 371 / 320 : 272 / 320, cls.includes('slp') ? 340 : 270); spotBox(); };
  // 휴대폰(여백이 없는 화면)에서 손가락으로 끌어 놓은 자리(12-24 21:35). 차트 칸 안에서 남는 폭과 높이의 비율로 적어 두어 가로로 돌려도 안 나감. 바닥에 앉을 때와 쉬는 자리에 같이 씀
  const topGap = () => matchMedia('(hover: none)').matches ? 26 : 0; // 오른쪽 위 전체 화면 버튼 줄
  const spotOf = () => { const p = atOf('spot'); return Array.isArray(p) ? p : null; }, spotXY = (w, h, p) => { const W0 = $('cv').clientWidth, H0 = $('cw').clientHeight - topGap(), b0 = parseFloat(HWB()); return [3 + p[0] * Math.max(0, W0 - w - 6), b0 + p[1] * Math.max(0, H0 - h - b0 - 4)]; };
  function spotBox() { const p = spotOf(); box.style.top = ''; if (!p) { box.style.left = '8px'; box.style.bottom = HWB(); return; } const [x, y] = spotXY(box.offsetWidth, box.offsetHeight, p); box.style.left = Math.round(x) + 'px'; box.style.bottom = Math.round(y) + 'px'; }
  // v25 PC에서 차트 왼쪽 여백이 56px 넘으면(좁으면 상자 왼쪽 끝에 살짝 걸침) 차트 안이 아니라 상자 밖 여백에 크게 앉음. 상자는 넘친 그림을 자르므로 #huW를 잠깐 상자 바깥(#cw의 부모)으로 옮김(clr에서 되돌림)
  const isOut = () => box.parentNode !== $('cw'), room = () => { if (innerWidth < 900 || document.body.classList.contains('fs')) return 0; const g = $('cw').getBoundingClientRect().left; return g >= 56 ? g : 0; }; let sideA = null;
  function side(r, max, min) { sideA = [r, max, min]; const c = $('cw').getBoundingClientRect(), P = $('cw').parentNode, o = P.getBoundingClientRect(), w = Math.round(Math.min(max, isCalm() ? c.left - 10 : Math.max(c.left - 14, min || (r < .6 ? 84 : 100)))), h = Math.round(w / r); if (!isOut()) P.appendChild(box); box.classList.add('mside');
    box.style.left = Math.round(Math.max(3, c.left - w - 7) - o.left) + 'px'; box.style.bottom = 'auto'; box.style.top = Math.round(c.bottom - o.top - h - 2) + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px'; }
  // 화면 크기나 전체 화면이 바뀌면 여백에 맞춰 다시 앉음
  function sideFix() { if (mode === 'pet') return box.hidden ? 0 : petBox(); seatFix(); if (mode === 'come') { const g = $('cw').getBoundingClientRect().left - 4; if (!room() || Math.abs(comeW(g) - cEl.offsetWidth) > 3) idle(); return; } if (sNow) return; if (!room() && !isOut() && ['calm', 'sit', 'sleep'].includes(mode)) return spotBox(); if (!['calm', 'sit', 'sleep', 'eat', 'jolt'].includes(mode)) return; const r = room(); if (isOut() && r) return side(...sideA); if (isOut() || (r && mode !== 'jolt')) isCalm() ? calm() : idle(); }
  new ResizeObserver(sideFix).observe($('cw')); addEventListener('resize', sideFix); $('cw').parentNode.addEventListener('click', () => requestAnimationFrame(sideFix));
  // 츄르를 안 줘도 가끔 여백에 와서 앉아 같이 차트를 봄
  function sitBy(want) { if (seatReady() && !want && (!room() || Math.random() < .5)) return seatSit('sit'); // PC는 반쯤은 자리를 잠깐 치우고 바닥에 앉음
    if (!room() || !A('HWATCH1')) return walk(); clr(); mode = 'sit'; if (!atOf('seat')) sEl.classList.add('away'); corner([]); artNeed('mov3');
    // 셋 중 하나: 장난감 안고 우리 보기(꿀벌을 산 사람), 식빵 졸기, 꼬리 살랑거리며 차트 보기
    const K = want || (Math.random() < .4 ? 'watch' : ['loaf', 'flip'].concat(ownCnt(1) ? ['hug', 'hugs'] : [])[Math.floor(Math.random() * (ownCnt(1) ? 4 : 2))]), P = ACT[K]; if (P && A(P.k(P.s[0][0])) && !wearName()) { side(P.r, 375, Math.min(375, Math.max(240, ($('cw').getBoundingClientRect().left - 14) * 1.5))); let t = 0; box.classList.add('bye'); void box.offsetWidth; box.style.transition = ''; box.classList.remove('bye'); for (let n = 0; n < 2; n++) for (const [f, ms] of P.s) { at(t, () => { img.src = A(P.k(f)); }); t += ms; } img.src = A(P.k(P.s[0][0])); return at(t, leave); } img.src = A('HWATCH1'); box.classList.add('bye'); void box.offsetWidth; box.style.transition = ''; box.classList.remove('bye');
    let t = 6000; for (let i = 0; i < 14; i++) at(1500 + i * 560, () => { img.src = A(i % 2 ? 'TL_c' : 'TL_cu') || img.src; }); t = 9600;
    for (const [f, ms] of [['HLOOK', 2600], ['HWATCH2', 7000], ['HWATCH1', 5000], ['HLOOK', 2400], ['HWATCH1', 4000]]) { at(t, () => { img.src = A(f) || img.src; }); t += ms; } at(t, leave); }
  function sleep() { if (seatSit('sleep')) return; if (!A('HSLP1')) return isCalm() ? calm() : idle(); clr(); mode = 'sleep'; corner(['slp']); img.src = A('HSLPD');
    const end = Date.now() + 30000 + Math.random() * 40000, seq = [1, 2, 3, 2]; let k = 0;
    at(900, function zz() { if (Date.now() > end) { img.src = A('HSLPW'); return at(900, () => isCalm() ? calm() : idle()); } img.src = A('HSLP' + seq[k++ % 4]); if (k === 3 && Math.random() < .5) say('쿨쿨', 1400); at(800, zz); }); }
  function eat() { const s = mode === 'sleep', S = seatReady(); if (S) { clr(); mode = 'eat'; box.hidden = true; seatShow(S.us[0]); seatSay('냠냠', 1700); return at(2100, calm); } clr(); mode = 'eat'; corner(s ? ['slp'] : []); img.src = s ? A('HSLPW') : (A('HWATCH1') || A('HBACK') || huSrc('H1'));
    at(s ? 800 : 0, () => { box.classList.remove('slp'); if (isOut()) side(272 / 320, 270); img.src = A('HWATCH1') || A('HBACK') || huSrc('H1'); say('냠냠', 1700);
      at(1900, () => { if (!A('HGRM1')) return calm(); const seq = [1, 2, 1, 2, 1, 2, 3, 3, 4, 4, 3, 4]; let k = 0;
        at(0, function gr() { if (k >= seq.length) return calm(); img.src = A('HGRM' + seq[k++]); at(550, gr); }); }); }); }
  function calm() { slpNext = Math.max(slpNext, Date.now() + 20000); if (seatSit('calm', true)) return; clr(); mode = 'calm'; corner([]);
    // 차트(오늘 봉)를 보는 후추 두 장을 천천히 번갈아, 가끔 우리를 돌아봄. 봉을 넘길 때는 반응하지 않음
    let wi = Math.random() < .5 ? 1 : 2; const base = () => A('HWATCH' + wi) || A('HBACK') || A('HLOAF') || huSrc('H1'); img.src = base();
    let tl = 0; const wag = () => { if (!box.classList.contains('look')) img.src = tl ? A('TL_' + (tl % 2 ? 'cu' : 'c')) : base(); if (tl) { tl--; at(tl % 2 ? 520 : 640, wag); } };
    const swap = () => at(6000 + Math.random() * 5000, () => { if (!box.classList.contains('look')) { wi = 3 - wi; if (!tl && A('TL_c')) tl = 12; wag(); } swap(); }); swap(); artNeed('mov3');
    artNeed('play');
    const look = () => at(9000 + Math.random() * 9000, () => { box.classList.add('look'); const back = () => { img.src = base(); box.classList.remove('look'); look(); };
      if (A('F_love0') && !wearName() && Math.random() < .4) { let t = 0; for (const [f, ms] of [[0, 900], [1, 320], [2, 1100], [1, 320], [0, 700]]) { at(t, () => { img.src = A('F_love' + f); }); t += ms; } return at(t, back); }
      img.src = A('HLOOK') || A('HSMILE') || huSrc('H2'); at(2600, back); }); look(); }
  // 차트 상자 위쪽 테두리에 앞발을 걸치고 바깥에서 들여다보기(v24): 오늘 봉 보기 → 우리 보기 → 끔뻑끔뻑, 가끔 손 흔들기
  // 차트 상자는 넘친 그림을 자르므로 #huW 대신 상자 바깥(#cw의 부모)에 붙인 #huH를 씀. 앞발 아래쪽만 차트 안으로 내려옴
  const hBox = document.createElement('div'); hBox.className = 'huh'; hBox.hidden = true; hBox.innerHTML = '<span class="hwb"></span><div class="huhc"><img alt="후추"></div>'; $('cw').parentNode.appendChild(hBox);
  const hImg = hBox.querySelector('img'), hBub = hBox.querySelector('.hwb'); let hSpot = null;
  const HANG = { l: { a: 'HGL1', b: 'HGLB', c: 'HGLC', w: 'HGLH', line: 'HGL_LINE', r: 618 / 559, pc: 78, ph: 62 }, r: { a: 'HG1', b: 'HGB', c: 'HGC', w: 'HGW', line: 'HG_LINE', r: 699 / 356, pc: 68, ph: 58 } };
  // 걸칠 때 가리면 안 되는 것: 차트 위의 글자, 버튼, 열린 메뉴와 차트 왼쪽 위 글자(직전고점 등)
  function hangBlocks() { const out = [], add = (r, d = 0) => { if (r.width > 1 && r.height > 1) out.push({ l: r.left, r: r.right, t: r.top + d, b: r.bottom }); };
    const text = (el, d) => { if (!el || !el.offsetWidth) return; const g = document.createRange(); g.selectNodeContents(el); for (const r of g.getClientRects()) add(r, d); };
    document.querySelectorAll('#vGame .gbar button, #vGame .tfrow button, #tf, #vGame .indpanel, #mbar').forEach(e => add(e.getBoundingClientRect()));
    for (const id of ['gTitle', 'gProg', 'msum']) text($(id)); for (const id of ['hl', 'pendBar']) text($(id), 7); return out; }
  // 크기를 줄여 가며 빈자리를 찾음. 왼쪽 후추는 빈자리의 왼쪽 끝, 오른쪽 후추는 오른쪽 끝. 없으면 null
  function hangSpot(k) { const H = HANG[k], c = $('cw').getBoundingClientRect(), top = $('cw').parentNode.getBoundingClientRect().top, bl = hangBlocks(), pc = innerWidth >= 900;
    for (let z = 1; z > .69; z -= .05) { const h = (pc ? H.pc : H.ph) * z, w = h * H.r, y = c.top + 1 - h * +ART[H.line]; if (y < top) continue;
      const hit = bl.filter(b => b.b > y + 1 && b.t < y + h).sort((a, b) => a.l - b.l); let x = c.left + 8; const gaps = [];
      for (const b of hit) { if (b.l - x >= w + 8) gaps.push([x, b.l]); x = Math.max(x, b.r); } if (c.right - 8 - x >= w + 8) gaps.push([x, c.right - 8]);
      if (gaps.length) { const g = k === 'l' ? gaps[0] : gaps[gaps.length - 1]; return { k, w, h, x: k === 'l' ? g[0] + 4 : g[1] - 4 - w, y }; } }
    return null; }
  function hangPut(p) { const o = hBox.offsetParent.getBoundingClientRect(), q = hBox.offsetParent; hBox.style.cssText = `left:${Math.round(p.x - o.left - q.clientLeft + q.scrollLeft)}px;top:${Math.round(p.y - o.top - q.clientTop + q.scrollTop)}px;width:${Math.round(p.w)}px;height:${Math.round(p.h)}px`; hSpot = p; }
  // 메뉴를 열거나 화면 크기가 바뀌면 자리를 다시 잡고, 자리가 없으면 바로 내려감
  function hangFix() { if (mode === 'lean') return idle(); if (mode !== 'hang') return; const p = hangSpot(hSpot.k); if (!p) return idle(); hangPut(p); }
  addEventListener('resize', hangFix); $('cw').parentNode.addEventListener('click', () => requestAnimationFrame(() => mode === 'hang' && hangFix()));
  function hang(side) { if (!A('HG1') || !A('HGL1') || document.body.classList.contains('fslow')) return walk(); clr(); box.hidden = true; mode = 'hang';
    const k = side || (Math.random() < .5 ? 'l' : 'r'); hBox.hidden = false; const p = hangSpot(k) || hangSpot(k === 'l' ? 'r' : 'l'); if (!p) { mode = 'idle'; hBox.hidden = true; return walk(); }
    hangPut(p); const K = HANG[p.k]; hImg.src = A(K.a); void hBox.offsetWidth; hBox.classList.add('up');
    let t = 300; const st = (f, ms) => { at(t, () => { hImg.src = A(K[f]); }); t += ms; };
    st('a', 2200); st('c', 3200); st('a', 1600); st('b', 220); st('a', 380); st('b', 220); st('a', 1800);
    if (Math.random() < .4) { st('w', 1300); st('a', 900); } st('c', 2600); st('b', 220); st('a', 1200);
    at(t, () => hBox.classList.remove('up')); at(t + 450, idle); }
  hBox.onclick = e => { e.stopPropagation(); hBub.textContent = '냥'; hBub.classList.remove('pop'); void hBub.offsetWidth; hBub.classList.add('pop'); at(900, () => { hBub.textContent = ''; }); };
  // 차트 왼쪽 여백에서 상자 옆면에 삐딱하게 기대 우리를 봄(여백이 넉넉한 PC만). 여백보다 큰 몸은 화면 밖으로 잘림
  function lean() { const c = $('cw').getBoundingClientRect(), gap = c.left; if (gap < 64 || document.body.classList.contains('fs') || (!sEl.hidden && !atOf('seat'))) return hang(); clr(); box.hidden = true; mode = 'lean';
    artNeed('mov2').then(ok => { if (mode !== 'lean') return; if (!ok || !A('LN_1')) return idle(); const w = Math.max(116, Math.min(210, gap / .58)), h = w * 460 / 540; hBox.hidden = false; hBox.classList.add('lean'); hangPut({ k: 'lean', x: c.left - w * .905 + 2, y: c.bottom - h - 6, w, h }); hImg.src = A('LN_1'); void hBox.offsetWidth; hBox.classList.add('up');
      let t = 500; const st = (f, ms) => { at(t, () => { hImg.src = A('LN_' + f); }); t += ms; }; st(1, 4500); st(2, 260); st(3, 1300); st(2, 260); st(1, 4500); if (Math.random() < .5) { st(2, 260); st(3, 1300); st(2, 260); st(1, 2500); } at(t, () => hBox.classList.remove('up')); at(t + 450, idle); }); }
  // v26 PC 여백에서 다가오기(23:10 정 님): 차트 왼쪽 아래에서 점점 커지며 다가와 앉아 올려다봄. 차트 구석에 조금 걸침(12-24 정 님). 발자리 표는 첫 화면과 같은 COME
  const cEl = document.createElement('div'); cEl.className = 'hucome'; cEl.hidden = true; cEl.innerHTML = '<img alt="후추">'; $('cw').parentNode.appendChild(cEl); const cIm = cEl.children[0];
  const comeS = g => Math.min(360, Math.max(168, (g - 8) * 1.5)), comeW = g => Math.max(g, comeS(g) + 14);
  function comeBy() { if (!room() || wearName()) return walk(); clr(); mode = 'come'; box.hidden = true; if (!atOf('seat')) sEl.classList.add('away'); artNeed('mov4').then(() => artNeed('mov2')).then(ok => { if (mode !== 'come') return; if (!ok || !A('CM_1')) return idle();
    const c = $('cw').getBoundingClientRect(), o = $('cw').parentNode.getBoundingClientRect(), g0 = c.left - 4, sw = comeS(g0), g = comeW(g0), m = sw / (599 * .72), H = Math.round(724 * .8 * m) + 90, xc = g > sw + 40 ? g * .5 : g / 2; cEl.style.cssText = `left:${Math.round(-o.left)}px;top:${Math.round(c.bottom - o.top - H)}px;width:${Math.round(g)}px;height:${H}px`; cEl.classList.add('bye'); cEl.hidden = false; void cEl.offsetWidth; cEl.classList.remove('bye'); // 차트 앞으로 스르륵 나타나 걸어옴(몸이 잘리지 않게 넘침을 안 자름)
    const put = (f, x, y, w, h) => { cIm.src = f.startsWith('CS_') ? sitUp(f.slice(3)) : A(f); cIm.style.cssText = `left:${Math.round(x - w / 2)}px;bottom:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`; }; let t = 0;
    for (let i = 0; i < COME.length; i++) { const [x, y, k] = COME[i]; at(t, () => put('CM_' + (i % 4 + 1), xc + 50 * m + x * m, y * m * .35, 630 * k * m, 784 * k * m)); t += 185; } t += 75;
    for (const [f, ms] of [['open', 2600], ['closed', 900], ['open', 1500], ['meow', 900], ['open', 700], ['closed', 260], ['open', 4200], ['closed', 900], ['open', 2600]]) { at(t, () => put('CS_' + f, xc, 0, 599 * .72 * m, 723 * .72 * m)); t += ms; } at(t, () => cEl.classList.add('bye')); at(t + 420, idle); }); }
  cEl.onclick = e => { e.stopPropagation(); if (mode === 'come') askChuru(() => {}); };
  // v26 골라 둔 쉬는 자리를 차트 옆에 둠(#cw의 부모에 붙인 .huseat). PC는 왼쪽 여백에 늘 놓여 있고 끌어서 옮길 수 있음(자리는 prof.own.at.seat = 차트 왼쪽 아래에서의 px). 휴대폰과 전체 화면은 후추가 앉을 때만 구석에 작게
  // 그림: 빈 자리 SE_(art_mov3), 앉은 모습은 놀이방과 같은 P_. us 우리 보기, ch 차트 보기, zz 자기, tap 누를 때
  const SEAT = { cush: { r: 256 / 264, us: ['P_cushS', 'P_cushL'], ch: ['CD_HWATCH1'], zz: ['P_cushL'], max: 180 }, hide: { r: 220 / 172, us: ['P_hide1'], ch: ['P_hide2', 'P_hide4'], zz: ['P_hide3'], max: 230 }, tower: { r: 220 / 301, us: ['P_tower1'], ch: ['P_tower2', 'P_tower4'], zz: ['P_tower3'], max: 190 }, bear: { r: 200 / 148, us: ['P_bear_look'], ch: ['P_bear_chart'], zz: ['P_bear_sleep'], max: 220 },
    bone: { r: 230 / 123, us: ['P_bone_happy'], ch: ['P_bone_bite', 'P_bone_happy'], zz: ['P_bone_happy'], kick: ['P_bone_kick1', 'P_bone_kick2'], max: 220, e: .5 }, meat: { r: 230 / 122, us: ['P_meat_happy'], ch: ['P_meat_bite', 'P_meat_happy'], zz: ['P_meat_happy'], kick: ['P_meat_kick', 'P_meat_bite'], max: 220, e: .5 } };
  const SEAT_BIG = { cush: 300, tower: 280 };
  const sEl = document.createElement('div'); sEl.className = 'huseat'; sEl.hidden = true; sEl.innerHTML = '<span class="hwb"></span><img alt="" draggable="false">'; $('cw').parentNode.appendChild(sEl); const sIm = sEl.children[1], sBub = sEl.children[0]; let sNow = null, sDrag = null, sOk = 0;
  const seatOf = () => { const p = huOn() && ownOn('place'), S = p && SEAT[p.pv]; return S ? { ...S, pv: p.pv, n: p.n } : null; }, seatReady = () => { const S = seatOf(); return S && ART['SE_' + S.pv] && ART[S.us[0]] ? S : null; };
  async function seatNeed() { const S = seatOf(); if (!S || seatReady()) return; if (sOk) return; sOk = 1; const a = await artNeed('play'), b = await artNeed('mov3'), c = await artNeed('game'); sOk = 0; if (a && b && c && S.pv === 'cush') await cushMake('HWATCH1'); if (mode === 'idle' || mode === 'roam') seatShow(null); }
  // 쉬는 자리 크기: 왼쪽 여백을 채우되 차트는 안 가림. 높은 것(캣타워)은 매매 화면 위로 안 나가게
  const seatW = (S, c) => Math.max(44, Math.min(SEAT_BIG[S.pv] || 340, c.left - 9, (c.bottom - $('vGame').getBoundingClientRect().top - 4) * S.r));
  // f가 없으면 빈 자리. PC에서는 늘 보이고, 자리가 좁은 화면에서는 앉아 있을 때만
  function seatShow(f) { const S = seatReady(), pc = room(); sNow = f; if (!S || !on() || (!f && !pc)) { sEl.hidden = true; return; } const c = $('cw').getBoundingClientRect(), o = $('cw').parentNode.getBoundingClientRect(), low = document.body.classList.contains('fslow'), k = f ? 1 : S.e || 1;
    let w = pc ? seatW(S, c) : Math.round((low ? 46 : innerWidth >= 900 ? 110 : 76) * Math.min(1.25, S.r)), h = w / S.r, x = pc ? Math.max(3, c.left - w - 6) : c.left + (low ? 90 : 104) /* 거래량 글자 오른쪽 */, y = pc ? c.bottom : c.bottom - parseFloat(HWB()); if (!pc && spotOf()) { const q = spotXY(w, h, spotOf()); x = c.left + q[0]; y = c.bottom - q[1]; } const at = pc && atOf('seat'); if (at) { const w2 = Math.min(S.max, w), on = c.left + at[0] + w2 / 2 > c.left; // 차트 위에 일부러 올려 둔 것은 예전 크기 그대로
      if (on) { const X = c.left + at[0], Y = c.bottom + at[1]; if (seatFree(X, Y, w2, w2 / S.r)) { x = X; y = Y; w = w2; h = w / S.r; } }
      else { const X = Math.max(3, Math.min(c.left + at[0], c.left - w - 6)), Y = Math.max($('vGame').getBoundingClientRect().top + 4 + h, Math.min(c.bottom + at[1], innerHeight - 2)); if (seatFree(X, Y, w, h)) { x = X; y = Y; } } }
    const im = f ? ART[f] : ART['SE_' + S.pv]; if (!im) return; if (sIm.getAttribute('src') !== im) sIm.src = im; sIm.alt = f ? '후추' : S.n; sIm.style.width = Math.round(k * 100) + '%'; sEl.classList.toggle('mv', !!pc); sEl.style.cssText = `left:${Math.round(x - o.left)}px;top:${Math.round(y - o.top - h)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`; sEl.hidden = false; }
  // 글자와 버튼 위에는 못 놓음(차트 위는 됨)
  const seatFree = (x, y, w, h) => x >= 0 && x + w <= document.documentElement.clientWidth && y <= innerHeight && y - h >= 0 && RM.free(RM.blocks('vGame', true), x + 6, x + w - 6, y - 4, h - 10);
  const seatSay = (t, ms = 1500) => { sBub.textContent = t; sBub.classList.remove('pop'); void sBub.offsetWidth; sBub.classList.add('pop'); at(ms, () => { sBub.textContent = ''; }); };
  const seatFix = () => { if (!sDrag) seatShow(sNow); };
  // 앉아서 차트와 우리를 번갈아 봄. stay면 계속(츄르), 아니면 30초쯤 뒤 내려감
  function seatSit(m, stay) { const S = seatReady(); if (!S) return false; clr(); mode = m; box.hidden = true; const L = k => { const a = S[k].filter(A); return a[Math.floor(Math.random() * a.length)] || S.us[0]; };
    if (m === 'sleep') { seatShow(L('zz')); const end = Date.now() + 30000 + Math.random() * 30000; at(1200, function z() { if (Date.now() > end) return isCalm() ? calm() : idle(); if (Math.random() < .5) seatSay('쿨쿨', 1400); at(3200, z); }); return true; }
    let n = 0; const turn = () => { if (!stay && n >= 5) return idle(); const us = n++ % 2; if (us && S.kick && Math.random() < .5) { let i = 0; seatSay('팡팡', 1400); const k = () => { if (i >= 8) return turn(); seatShow(S.kick[i++ % 2]); at(190, k); }; return k(); } seatShow(L(us ? 'us' : 'ch')); at(us ? 3000 + Math.random() * 1500 : 6500 + Math.random() * 5000, turn); }; turn(); return true; }
  sEl.addEventListener('pointerdown', e => { if (e.button > 0) return; const pc = room() && e.pointerType === 'mouse'; e.preventDefault(); const r = sEl.getBoundingClientRect(); sDrag = { pc, x: e.clientX, y: e.clientY, l: r.left, b: r.bottom, w: r.width, h: r.height, on: false }; try { sEl.setPointerCapture(e.pointerId); } catch (x) {} });
  sEl.addEventListener('pointermove', e => { const d = sDrag; if (!d || !d.pc) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on && Math.hypot(dx, dy) < 6) return; d.on = true; d.X = d.l + dx; d.Y = d.b + dy; const o = $('cw').parentNode.getBoundingClientRect(); sEl.style.left = d.X - o.left + 'px'; sEl.style.top = d.Y - d.h - o.top + 'px'; sEl.classList.add('drag'); sEl.classList.toggle('no', !seatFree(d.X, d.Y, d.w, d.h)); });
  sEl.addEventListener('pointercancel', () => { sDrag = null; sEl.classList.remove('drag', 'no'); seatFix(); });
  sEl.addEventListener('pointerup', () => { const d = sDrag; sDrag = null; sEl.classList.remove('drag', 'no'); if (!d) return; if (d.on) { const c = $('cw').getBoundingClientRect(), own = ownInit(); if (seatFree(d.X, d.Y, d.w, d.h)) { own.at = own.at || {}; const home = Math.abs(d.X - Math.max(3, c.left - d.w - 6)) < 14 && Math.abs(d.Y - c.bottom) < 14; if (home) delete own.at.seat; else own.at.seat = [Math.round(d.X - c.left), Math.round(d.Y - c.bottom)]; save(); } else toast('글자나 버튼 위에는 못 놓아요'); return seatFix(); }
    if (mode === 'calm' && !calmT()) return askChuru(() => {}); if (mode === 'calm') return seatSay(Math.random() < .5 ? '고롱고롱' : '같이 보는 중'); if (mode === 'sleep' && calmT()) return seatSay('쿨쿨', 900); if (sNow && (mode === 'sit' || mode === 'sleep')) return askChuru(() => {}); if (!sNow && mode === 'idle') { if (seatSit('sit')) seatSay('냥', 900); } });
  // 휴대폰에서 끌어 옮기기: 8px 넘게 움직이면 잡은 것으로 봄. 덜 움직이면 예전처럼 누르기. 놓으면 그 자리에 앉고, 다음에도 거기 앉음
  let hold = null, heldAt = 0;
  for (const el of [box, sEl, hBox]) { el.querySelectorAll('img').forEach(i => { i.draggable = false; }); el.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
    el.addEventListener('pointerdown', e => { if (e.button > 0 || hold || room() || !e.isPrimary) return; hold = { el, id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; });
    el.addEventListener('click', e => { if (Date.now() - heldAt < 400) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); }
  addEventListener('pointermove', e => { const d = hold; if (!d || d.id !== e.pointerId) return; if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; if (!on() || room() || mode === 'jolt' || mode === 'pet') { hold = null; return; } d.on = true; sDrag = null; heldAt = Date.now();
      if (d.el === sEl) { const r = sEl.getBoundingClientRect(); d.ox = d.x - r.left; d.oy = d.y - r.top; tmr.forEach(clearTimeout); tmr = []; sBub.textContent = ''; sEl.classList.add('drag'); }
      else { const hb = d.el === hBox; clr(); if (hb) { hBox.hidden = false; hBox.style.opacity = 0; } box.className = 'huw calm held'; box.hidden = false; box.style.top = ''; img.src = A('HLOOK') || A('HSMILE') || huSrc('H1'); d.ox = box.offsetWidth / 2; d.oy = box.offsetHeight * .6; }
      mode = 'held'; }
    const c = $('cw').getBoundingClientRect(), t = d.el === sEl ? sEl : box, w = t.offsetWidth, h = t.offsetHeight, b0 = parseFloat(HWB()), fx = Math.max(0, Math.min(1, (e.clientX - d.ox - c.left - 3) / Math.max(1, $('cv').clientWidth - w - 6))), fy = Math.max(0, Math.min(1, (c.bottom - b0 - (e.clientY - d.oy + h)) / Math.max(1, c.height - topGap() - h - b0 - 4))); d.p = [+fx.toFixed(3), +fy.toFixed(3)];
    const [x, y] = spotXY(w, h, d.p); if (t === box) { box.style.left = Math.round(x) + 'px'; box.style.bottom = Math.round(y) + 'px'; } else { const o = $('cw').parentNode.getBoundingClientRect(); sEl.style.left = Math.round(c.left + x - o.left) + 'px'; sEl.style.top = Math.round(c.bottom - y - h - o.top) + 'px'; } });
  const holdEnd = e => { const d = hold; if (!d || d.id !== e.pointerId) return; hold = null; if (!d.on) return; heldAt = Date.now(); hBox.style.opacity = ''; if (d.p) { const own = ownInit(); own.at = own.at || {}; if (d.p[0] < .03 && d.p[1] < .03) delete own.at.spot; else own.at.spot = d.p; save(); }
    if (!on()) return hide(); if (isCalm()) return calm(); if (d.el === sEl) return void (seatSit('sit') || idle()); clr(); mode = 'sit'; corner([]); img.src = A('HLOOK') || A('HSMILE') || huSrc('H1'); say('냥', 900); at(3000, () => { img.src = A('HWATCH1') || A('HBACK') || img.src; }); at(30000, leave); };
  addEventListener('pointerup', holdEnd); addEventListener('pointercancel', holdEnd);
  let carryOn = null;
  // 새 걷기: 한 장 125ms에 그림 너비의 99/955만큼(뒷발이 앞발 자국을 밟는 거리). 가운데쯤 멈춰 우리나 차트를 봄. cf면 장난감을 문 네 컷
  // v25 PC는 차트 상자 밖까지: 창 왼쪽 끝에서 차트 밑바닥을 지나 가격 눈금 뒤로, 또는 상자 밖 빈자리(RM.lanes)
  function siteLane() { if (innerWidth < 900 || document.body.classList.contains('fs')) return null; const c = $('cw').getBoundingClientRect(), L = RM.lanes('vGame', 168), thru = c.left >= 40 ? { x0: 0, x1: c.right - AXW(), y: c.bottom - parseFloat(HWB()), w: 104, thru: true } : null; return L.length && (!thru || Math.random() < .7) ? L[Math.floor(Math.random() * L.length)] : thru; }
  function roam(cf, L) { clr(); mode = 'roam'; box.hidden = true; RM.go(L, 'vGame', () => mode === 'roam' && idle(), { cf, click: () => { RM.say('냥'); RM.shoo(); } }); }
  // 난간 걷기: PC는 차트 상자 위쪽 테두리, 휴대폰과 전체 화면은 차트 맨 아랫줄에서 같은 걸음으로
  function ledge() { if (!A('LG_1') || wearName()) return walk(); if (innerWidth >= 900 && !document.body.classList.contains('fs')) { const L = RM.ledge('vGame', 168); return L ? roam(null, L) : walk(); } clr(); mode = 'walk'; walkN(null, true); }
  function walkN(cf, lg) { const sl = !lg && siteLane(); if (sl) return roam(cf, sl); const r2l = Math.random() < .5, dir = r2l ? -1 : 1; box.className = 'huw nw' + (lg ? ' lg' : '') + (r2l ? ' flip' : ''); box.hidden = false; box.style.bottom = HWB(); box.style.top = ''; box.style.transition = 'none'; const w = box.clientWidth, R = W() - AXW(), x0 = r2l ? R - w : -w, x1 = r2l ? -w - 6 : R - w, st = w * (lg ? 85 / 837 : 99 / 955), mid = (x0 + x1) / 2 + (Math.random() - .5) * R * .3;
    let x = x0, i = 0, wait = 0, seen = false; const f = k => cf ? cf[k % 4] : A((lg ? 'LG_' : 'NW') + (k % 4 + 1)); box.style.left = Math.round(x) + 'px'; img.src = f(0);
    const an = setInterval(() => { if (wait > 0) { wait--; return; } i++; x += dir * st; box.style.left = Math.round(x) + 'px'; img.src = f(i);
      if (lg && !seen && i % 4 === 0 && (x - mid) * dir >= 0) { seen = true; wait = 9; img.src = A('LG_look1'); }
      else if (!lg && !seen && (x - mid) * dir >= 0) { seen = true; wait = 18; const pk = cf || Math.random() < .4 ? null : walkN.want || deckDraw('p', ['loaf', 'lie', 'lick', 'peek', 'belly', 'groom', 'bunt', 'round', 'twist', 'flip'].concat(ownCnt(1) ? ['hug', 'hugs'] : [])), P = pk && ACT[pk]; walkN.want = null; artNeed('mov2');
        if (P && A(P.k(P.s[0][0]))) { wait = Infinity; box.classList.add('pose'); let t = 0; for (const [f, ms] of P.s) { at(t, () => { img.src = A(P.k(f)); }); t += ms; } at(t, () => { box.classList.remove('pose'); wait = 0; }); } else if (!cf) { const up = Math.random() < .5; img.src = A(up ? 'NWp' : 'NWu'); if (!up && Math.random() < .4) say('냥'); } }
      else if ((x - x1) * dir >= 0) { clearInterval(an); r2l ? idle() : leave(); } }, lg ? 170 : 125); tmr.push(an); }
  // 우다다: 한 장 75ms, 너비의 155/885씩. 한 번 가로질러 갔다가 반대로 돌아올 때도 있음
  function dash(back) { if (!A('RN1') || wearName() || document.body.classList.contains('fslow')) return walk(); clr(); mode = 'dash'; const r2l = back != null ? back : Math.random() < .5, dir = r2l ? -1 : 1; box.className = 'huw nw run' + (r2l ? ' flip' : ''); box.hidden = false; const b0 = parseFloat(HWB()); box.style.bottom = b0 + 'px'; box.style.top = '';
    const w = box.clientWidth, R = W() - AXW(), x1 = r2l ? -w - 6 : R - w, st = w * .175; let x = r2l ? R - w : -w, i = 0; box.style.left = Math.round(x) + 'px'; img.src = A('RN1');
    const an = setInterval(() => { i++; x += dir * st; box.style.left = Math.round(x) + 'px'; box.style.bottom = b0 + Math.round(w * [0, .028, 0, .009][i % 4]) + 'px'; img.src = A('RN' + (i % 4 + 1)); if ((x - x1) * dir >= 0) { clearInterval(an); if (back == null && Math.random() < .5) at(500, () => dash(!r2l)); else r2l ? idle() : leave(); } }, 75); tmr.push(an); }
  function walk() { const cf = carryOn; carryOn = null; clr(); mode = 'walk'; if (A('NW1') && !wearName() && (!cf || cf.nw)) return walkN(cf); carryW = cf; if (cf) box.classList.add('carry'); box.hidden = false; const r2l = Math.random() < .5, x0 = r2l ? W() - AXW() - 70 : -70, x1 = r2l ? -80 : W() - AXW() - 60, mid = (x0 + x1) / 2 + (Math.random() - .5) * 80;
    box.classList.add('walk'); box.classList.toggle('flip', r2l); box.style.bottom = HWB(); box.style.top = ''; box.style.transition = 'none'; box.style.left = x0 + 'px'; img.src = walkSrc();
    // 새 걷기 그림(HWB1~8): 0.09초마다 한 장, 그림이 바뀔 때만 원본 너비 340의 3.85%만큼 앞으로 → 발이 바닥에 붙어 보임
    const nb = A('HWB1'), FR = nb ? 90 : 180, ch = +(ART.HWB_CH || 315), step = nb ? 0.0385 * 340 * box.clientHeight / ch : 40 * FR / 1000, dir = r2l ? -1 : 1;
    let x = x0, phase = 0, wait = 0, busy = false, hopAt = !cf && nb && A('HJ1') && Math.random() < .6 ? x0 + (x1 - x0) * (Math.random() < .5 ? .2 + Math.random() * .15 : .65 + Math.random() * .15) : null;
    const anim = setInterval(() => {
      if (busy) return;
      if (phase === 1) { if (--wait <= 0) { phase = 2; box.classList.add('walk'); } return; }
      if (hopAt != null && (x - hopAt) * dir >= 0) { hopAt = null; busy = true; hop(() => x, v => { x = v; box.style.left = Math.round(x) + 'px'; }, dir, () => { busy = false; }); return; }
      img.src = walkSrc(); x += dir * step; box.style.left = Math.round(x) + 'px';
      if (phase === 0 && (x - mid) * dir >= 0) { phase = 1; wait = Math.round(2200 / FR); box.classList.remove('walk'); fr = 0; img.src = cf ? cf[0] : A('HSMILE') || huSrc('H1'); if (!cf && Math.random() < .4) say('두리번'); }
      else if (phase === 2 && (x - x1) * dir >= 0) { clearInterval(anim); idle(); } }, FR);
    tmr.push(anim); }
  // 실타래: 공이 먼저 굴러 들어와 느려지며 멈춤 → 후추가 걸어와 폴짝 덮침 → 공 갖고 놂 → 공이 천천히 굴러가 멈춤 → 후추가 톡 치고 공을 몰고 천천히 나감
  function yarn() { if (!A('HBALL') || !A('HPLAY') || !A('HJ1')) return walk(); clr(); mode = 'yarn'; box.hidden = false;
    const r2l = Math.random() < .5, dir = r2l ? -1 : 1, Wd = W() - AXW(), s = sc(), iw = 340 * s, bd = 79 * s, off = (r2l ? 1 - .775 : .775) * iw, step = 0.0385 * iw;
    box.classList.add('walk', 'yarn'); box.classList.toggle('flip', r2l); box.style.bottom = HWB(); box.style.top = ''; box.style.transition = 'none';
    ball.src = A('HBALL'); ball.style.width = ball.style.height = bd + 'px'; ball.style.bottom = box.style.bottom; ball.hidden = false;
    const c0 = r2l ? Wd + bd : -bd, cS = r2l ? Wd * (.55 + Math.random() * .2) : Wd * (.25 + Math.random() * .2); let bc = c0;
    const putBall = (c, from) => { bc = c; ball.style.left = Math.round(c - bd / 2) + 'px'; ball.style.transform = `rotate(${((c - from) / (Math.PI * bd) * 360).toFixed(1)}deg)`; };
    putBall(c0, c0); const T = 2200, t0 = Date.now(); let stopped = false;
    const roll = setInterval(() => { const u = Math.min(1, (Date.now() - t0) / T); putBall(c0 + (cS - c0) * (1 - (1 - u) ** 3), c0); if (u >= 1) { clearInterval(roll); stopped = true; } }, 30); tmr.push(roll);
    let x = r2l ? Wd + 20 : -iw - 20, busy = false; box.style.left = Math.round(x) + 'px';
    const setX = v => { x = v; box.style.left = Math.round(x) + 'px'; };
    at(300, () => { const anim = setInterval(() => { if (busy) return; const xt = cS - off, rem = (xt - x) * dir;
      if (stopped && rem <= .5 * iw) { busy = true; clearInterval(anim); box.classList.remove('walk'); hop(() => x, setX, dir, play, Math.max(.2, rem / (.5 * iw))); return; }
      img.src = walkSrc(); setX(x + dir * step); }, 60); tmr.push(anim); }); // 쫓을 땐 그림을 빨리 넘겨 종종걸음
    function play() { setX(cS - off); ball.hidden = true; img.src = A('HPLAY'); const bx = x; let k = 0; if (Math.random() < .5) say(Math.random() < .5 ? '냥냥' : '잡았다');
      const wig = setInterval(() => { k++; box.style.left = Math.round(bx + (k % 2 ? 1 : -1) * .01 * iw) + 'px'; }, 130); tmr.push(wig);
      at(2600, () => { clearInterval(wig); setX(bx); ball.hidden = false; putBall(cS, c0);
        // 공이 천천히 굴러가다 느려져 멈춤(급가속 없음) → 후추가 걸어가 앞발로 톡 → 공을 몰고 같은 빠르기로 천천히 나감
        const t1 = Date.now(), cM = cS + dir * Math.min(Wd * .22, 2.2 * iw); let rest = false;
        const roll2 = setInterval(() => { const u = Math.min(1, (Date.now() - t1) / 1900); putBall(cS + (cM - cS) * (1 - (1 - u) ** 2), c0); if (u >= 1) { clearInterval(roll2); rest = true; } }, 30); tmr.push(roll2);
        box.classList.add('walk');
        at(700, () => { const anim = setInterval(() => { const xt = cM - off - dir * .12 * iw;
          if (rest && (xt - x) * dir <= step) { clearInterval(anim); box.classList.remove('walk'); setX(xt); tap(); return; }
          if ((xt - x) * dir > step) { img.src = walkSrc(); setX(x + dir * step); } }, 70); tmr.push(anim); });
        function tap() { img.src = A('HJ1'); // 웅크려 노려보다가
          at(800, () => { setX(cM - off); ball.hidden = true; img.src = A('HPLAY'); if (Math.random() < .5) say('톡'); at(320, () => { ball.hidden = false; putBall(cM, c0); img.src = A('HJ1');
            let v = 0; const sp = step * 30 / 70; // 걷는 빠르기와 같게
            const roll3 = setInterval(() => { v = Math.min(sp, v + sp / 12); putBall(bc + dir * v, c0); if (r2l ? bc < -bd * 2 : bc > Wd + bd * 2) { clearInterval(roll3); ball.hidden = true; } }, 30); tmr.push(roll3);
            at(450, () => { box.classList.add('walk'); const anim = setInterval(() => { img.src = walkSrc(); setX(x + dir * step); if (r2l ? x < -iw - 10 : x > Wd + 10) { clearInterval(anim); idle(); } }, 70); tmr.push(anim); }); }); }); } }); }
  }
  // 데굴데굴: 차트 아래에서 뒹굴다가 누워서 쉼
  function roll() { if (!A('HROLL1') || wearName() || document.body.classList.contains('fslow')) return walk(); clr(); mode = 'walk'; box.className = 'huw roll'; box.hidden = false; box.style.top = ''; box.style.bottom = HWB(); box.style.left = Math.round(8 + Math.random() * Math.max(0, W() - AXW() - 110)) + 'px';
    let t = 0; for (const [f, ms] of [[1, 500], [2, 380], [3, 380], [4, 380], [3, 380], [2, 380], [3, 380], [4, 380], [1, 500]]) { at(t, () => { img.src = A('HROLL' + f); }); t += ms; } at(t, () => { img.src = A('HREST'); }); at(t + 3000, leave); }
  function flop() { if (document.body.classList.contains('fslow') || !$('modal').hidden || document.querySelector('.modal:not([hidden])') || !$('info').hidden) return idle(); clr(); mode = 'flop'; box.hidden = false; box.classList.add('flop');
    box.style.left = Math.max(6, Math.min(W() * .28, W() - AXW() - 236)) + 'px'; box.style.bottom = ''; box.style.top = '32%'; img.src = A('HFLOP') || A('HLOAF') || huSrc('H3'); say('철퍼덕', 1300);
    at(6500, () => leave()); }
  function leave() { box.style.transition = ''; box.classList.add('bye'); at(500, () => idle()); }
  // 누르면 그 자리에 멈춰 앉아 한마디. 그다음 구석에 가서 잠깐 앉아 있거나(sit), 냥 하고 사라짐. 말풍선이 보일 시간을 두고 움직임
  function stop() { const f = mode === 'flop', x = parseFloat(box.style.left) || 0; clr(); mode = 'talk'; if (f) box.classList.add('flop'); else { box.style.left = Math.round(clamp(x, 6, W() - AXW() - 72)) + 'px'; img.src = A('HSMILE') || huSrc('H1'); } }
  function poof() { stop0(); say('냥', 1500); at(1200, leave); }
  function toCorner() { stop0(); say('츄르츄르', 1500); at(1300, () => { box.style.transition = ''; box.classList.add('bye'); }); at(1750, () => { clr(); mode = 'sit'; corner([]); img.src = A('HLOOK') || A('HSMILE') || huSrc('H1'); at(3000, () => { img.src = A('HWATCH1') || A('HBACK') || huSrc('H1'); }); at(20000, leave); }); }
  const stop0 = () => { if (mode !== 'talk') stop(); else { tmr.forEach(clearTimeout); tmr = []; } }, shoo = () => Math.random() < .5 ? toCorner() : poof();
  // 벌떡: 왼쪽 아래 구석에서 뒷발로 서서 차트를 봄(뒷모습) 3초. 자거나 먹거나 걸쳐 있을 땐 안 함. 끝나면 하던 대로(츄르 받은 판이면 다시 앉음)
  function jolt(up) { if (ART_HOLD.jolt || !on() || !A('HST_B') || ['held', 'pet', 'sleep', 'eat', 'hang', 'lean'].includes(mode)) return; const back = isCalm(); if (sNow || (room() && seatReady() && !sEl.hidden && !sEl.classList.contains('away') && ['idle', 'calm', 'sit'].includes(mode))) return joltSeat(up, back, !!sNow); clr(); mode = 'jolt';
    box.hidden = false; box.classList.add('stand'); if (room() && A('PQ_r') && sEl.hidden) side(140 / 286, 118); else { box.style.left = '8px'; box.style.top = ''; box.style.bottom = HWB(); } let t = 0; const st = (k, ms) => { at(t, () => { img.src = A(k); }); t += ms; };
    if (A('PQ_r')) { st('PQ_f', 300); st('PQ_r', 1100); st('PQ_u', 900); st('PQ_r', 700); } else { st('HST_R', 250); st('HST_B', 800); st('HST_BL', 650); st('HST_BR', 650); st('HST_B', 650); } at(300, () => say(up ? '오!' : '헉', 1500)); at(t, () => back ? calm() : idle()); }
  // 쉬는 자리에 있을 땐 그 자리에서 놀람(12-24 06:59 정 님): 방석은 그 위에 두 발로 서고, 숨숨집처럼 설 수 없는 자리는 앉은 채 들썩
  async function joltSeat(up, back, sat) { const S = seatReady(), F = ['PQ_f', 'PQ_r', 'PQ_u'], done = () => back ? calm() : sat && seatSit('sit') ? 0 : idle(); clr(); mode = 'jolt'; box.hidden = true; const me = tmr; if (S.pv === 'cush' && F.every(A)) { seatShow(S.us[0]); await Promise.all(F.map(cushMake)); if (mode !== 'jolt' || tmr !== me) return; }
    const st = S.pv === 'cush' && F.every(k => A('CD_' + k)); let t = 0; const say2 = () => seatSay(up ? '오!' : '헉', 1500);
    if (st) for (const [k, ms] of [['PQ_f', 300], ['PQ_r', 1100], ['PQ_u', 900], ['PQ_r', 700]]) { at(t, () => seatShow('CD_' + k)); t += ms; } else { seatShow(S.us[0]); sEl.classList.add('hopup'); at(450, () => { sEl.classList.remove('hopup'); seatShow(S.ch.filter(A)[0] || S.us[0]); }); t = 3000; }
    at(st ? 300 : 60, say2); at(t, done); }
  function idle() { clr(); mode = 'idle'; box.hidden = true; next = Date.now() + 20000 + Math.random() * 35000; if (A('HWB1')) artNeed('mov4'); }
  // 창은 제목 한 줄과 버튼 둘(12-24 22:27 정 님 "더 어수선해지지 않게 깔끔하게")
  const askChuru = no => { modal('후추랑 같이 볼까요?', [{ t: '쓰다듬기', f: pet }, { t: '츄르 1,000원', f: () => payChuru(false) }, { t: '그냥 둘래', f: no }]); $('modal').classList.add('hpk'); $('mBtns').innerHTML = '<button class="btn ghost" type="button" data-k="0">쓰다듬기<small>10봉 동안 얌전히</small></button><button class="btn main" type="button" data-k="1">츄르 1,000원<small>70봉 동안 얌전히</small></button><button class="hno" type="button" data-k="2">그냥 둘래</button>'; };
  // 공짜 쓰다듬기: 한 판에서 첫 번째는 살살, 두 번째는 격하게(12-24 22:34 정 님), 그 뒤로는 번갈아. 5초쯤 하고 손이 사라지면 10봉 동안 얌전히. 그림은 놀이방 것(F_pet, RB_). PC는 여백에서
  let petRb = false; const petBox = () => { const c = $('cw').getBoundingClientRect(), k = petRb ? 249 / 430 : 166 / 210, low = document.body.classList.contains('fslow') ? .62 : 1; sEl.hidden = true;
    if (room()) { const P = $('cw').parentNode, o = P.getBoundingClientRect(), w = Math.round(Math.max(petRb ? 150 : 110, Math.min(petRb ? 300 : 230, c.left - 10))) /* 여백이 좁으면 거래량 왼쪽 끝에 잠깐 걸침 */, h = Math.round(w * k); if (!isOut()) P.appendChild(box); box.classList.add('mside'); box.style.cssText = `left:${Math.round(Math.max(3, c.left - w - 7) - o.left)}px;bottom:auto;top:${Math.round(c.bottom - o.top - h - 2)}px;width:${w}px;height:${h}px`; return; }
    if (isOut()) { $('cw').appendChild(box); box.classList.remove('mside'); } const w = Math.round((petRb ? 140 : 112) * low); box.style.cssText = `width:${w}px;height:${Math.round(w * k)}px`; spotBox(); };
  async function pet() { if (!on()) return; const g = G; petRb = (g.petN || 0) % 2 === 1; clr(); box.hidden = true; mode = 'pet'; const me = tmr, fs = petRb ? ['RB_rest', 'RB_touch', 'RB_pull1', 'RB_pull2', 'RB_pull3', 'RB_back'] : ['F_pet1', 'F_pet2', 'F_pet3', 'F_pet4'];
    const ok = await artNeed(petRb ? 'mov4' : 'play'); if (ok) await Promise.all(fs.map(f => { const i = new Image(); i.src = A(f); return i.decode ? i.decode().catch(() => 0) : 0; }));
    if (G !== g || mode !== 'pet' || tmr !== me) return; g.petN = (g.petN || 0) + 1; g.petTo = g.cur + 10; save(); if (!ok || !fs.every(A)) return calm();
    box.classList.add('pet'); if (petRb) box.classList.add('rb'); box.hidden = false; petBox(); let t = 0; const st = (f, ms) => { at(t, () => { img.src = A(f); }); t += ms; }; img.src = A(fs[0]);
    if (petRb) { st('RB_rest', 350); for (let i = 0; i < 2; i++) for (const [f, ms] of [['touch', 340], ['pull1', 320], ['pull2', 320], ['pull3', 700], ['back', 430], ['rest', 260]]) { if (f === 'pull3') at(t + 120, () => say(PLAY_SAY.rub[i], 900)); st('RB_' + f, ms); } }
    else { for (const f of [1, 2, 3, 4, 3, 4, 3, 4, 2, 4]) st('F_pet' + f, 500); at(1300, () => say('고롱고롱', 2000)); }
    at(t, calm); }
  box.onclick = e => { e.stopPropagation();
    if (mode === 'talk' || mode === 'pet') return; if (mode === 'flop') return shoo();
    if (mode === 'calm' && !calmT()) return askChuru(() => {});
    if (mode === 'calm') { say(Math.random() < .5 ? '고롱고롱' : '같이 보는 중'); return; }
    if (mode === 'jolt') { say('냥', 900); return; }
    if (mode === 'eat') return;
    if (mode === 'sleep' && calmT()) { say('쿨쿨', 900); return; }
    const ask = () => askChuru(() => { if (mode === 'talk') shoo(); });
    if (mode === 'sleep' || mode === 'sit') return ask();
    stop(); say('츄르츄르', 60000); at(800, () => { if (G && !$('vGame').hidden && $('modal').hidden) ask(); else shoo(); }); };
  setInterval(() => { if (!on()) { if (mode !== 'off') hide(); return; } seatNeed();
    if (mode === 'jolt' || mode === 'held' || mode === 'pet') return;
    if (isCalm()) { if (mode === 'sleep' || mode === 'eat') return; if (mode !== 'calm') return calm();
      if (bars() >= 40 && Date.now() > slpNext && document.visibilityState === 'visible') { slpNext = Date.now() + 40000 + Math.random() * 40000; if (Math.random() < .4) sleep(); } return; }
    if (mode === 'sleep' || mode === 'talk' || mode === 'sit') return;
    if (mode === 'off' || mode === 'calm') return idle();
    if (mode === 'idle' && Date.now() > next && document.visibilityState === 'visible') { if (!A('HWB1') && !A('HW1')) { artNeed('game'); next = Date.now() + 3000; return; } if ((room() || seatReady()) && Math.random() < .36) return room() && A('NW1') && !wearName() && Math.random() < .4 ? comeBy() : sitBy();
      // 40봉 전과 뒤의 카드 뭉치(12-27 정 님 확정: 우다다 10분에 40봉 전 2번, 뒤 1.5번쯤)
      const late = bars() >= 40, C = { dash: 4, walk: 5, hang: 2, lean: 2, yarn: 2, flop: 2, ledge: 2, roll: 2 }; if (late) C.sleep = 5;
      const k = deckDraw(late ? 'c1' : 'c0', Object.entries(C).flatMap(([k, n]) => Array(n).fill(k)));
      if (k === 'sleep') return sleep(); if (k === 'flop') return flop(); if (k === 'yarn') return yarn(); if (k === 'dash') return dash(); if (k === 'roll') return roll();
      if ((k === 'hang' || k === 'lean') && A('HG1') && !document.body.classList.contains('fslow')) return k === 'lean' ? lean() : hang(); if (k === 'ledge' && A('LG_1') && !wearName()) return ledge();
      carryToy() && Math.random() < .6 ? (next = Date.now() + 8000, carryMake().then(f => { if (mode !== 'idle') return; carryOn = f; walk(); })) : walk(); }
  }, 1000);
  return { comeBy, seatSit, seatShow, seatReady, walkN, get seatEl() { return sEl; }, reset() { mode = 'off'; clr(); box.hidden = true; }, walkCarry() { carryMake().then(f => { carryOn = f; walk(); }); }, hang, lean, sitBy, siteLane, roam, walk, ledge, dash, roll, flop, yarn, sleep, eat, jolt, poof, toCorner, get mode() { return mode; } };
})();
// 의견 보내기: 구글 설문지(로그인 없이). 닉네임 칸은 미리 채움. 링크가 안 열리면 주소 복사
const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScmEASEE2xAD0tudNt9WVJ1f5B3KGyC6GywpSfkwaczAhajwQ/viewform'; // 예: https://docs.google.com/forms/d/e/…/viewform
const FORM_NICK = 'entry.64162837'; // 닉네임 칸 미리 채우기용 entry 번호, 예: entry.123456
function fbUrl() { if (!FORM_URL) return ''; const u = new URL(FORM_URL); if (FORM_NICK && set.nick) { u.searchParams.set('usp', 'pp_url'); u.searchParams.set(FORM_NICK, nickOf()); } return u.toString(); }
$('fbB').onclick = () => { const u = fbUrl();
  if (!u) return modal('의견 보내기 설문지를 준비하고 있어요. 조금만 기다려 주세요.');
  let w = null; try { w = window.open(u, '_blank', 'noopener'); } catch (e) {}
  modal('의견 보내기 설문지가 새 창에서 열려요.\n안 열리면 아래 주소를 복사해서 인터넷 창에 붙여 넣어 주세요.\n\n' + u, [{ t: '주소 복사', f: () => { cpUrl(u); } }, { t: '다시 열기', f: () => { try { window.open(u, '_blank', 'noopener'); } catch (e) {} } }, { t: '닫기' }]); };
// 테스트용에만: 제목 옆에 배포용(친구용)으로 가는 작은 버튼. 친구용(PFX 'cg')에는 안 생김
const FRIEND_URL = 'https://claude.ai/artifact/8oxwDwnMzEzfKiYoNwNKer';
if (PFX === 'cgt') { const t = document.querySelector('header.top .brandrow'); if (t && !$('toFriend')) {
  // window.open은 컴퓨터(Claude 앱·일부 브라우저)에서 막혀서, 진짜 링크(a target=_blank)로 엶. 새 창이 안 떴으면(이 창이 그대로 보이면) 주소 복사 창을 띄움
  const a = document.createElement('a'); a.id = 'toFriend'; a.className = 'tofriend'; a.href = FRIEND_URL; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = '배포용 ↗'; t.appendChild(a); const mb = a.cloneNode(); mb.id = 'toMob'; mb.className = 'tofriend mob'; mb.href = 'https://claude.ai/artifact/2ArLFx6rwaR7QWEkff9AJB#mobile'; mb.textContent = '모바일 ↗'; t.appendChild(mb);
  const copy = () => cpUrl(FRIEND_URL);
  a.addEventListener('click', () => { let left = false; const off = () => { left = true; }; window.addEventListener('blur', off, { once: true }); document.addEventListener('visibilitychange', off, { once: true });
    setTimeout(() => { window.removeEventListener('blur', off); if (!left && !document.hidden) modal('배포용이 안 열렸으면 주소를 복사해서 인터넷 창에 붙여 넣어 주세요.\n' + FRIEND_URL, [{ t: '닫기' }, { t: '주소 복사', f: copy }]); }, 900); }); } }
function huPanel() { const el = $('huPanel');
  if (!huOn()) { el.innerHTML = '<label><input type="checkbox" id="huWalkC">후추와 함께 하기 (켜면 후추가 다시 나와요)</label>'; $('huWalkC').onchange = e => { if (e.target.checked) { menuTog(null); huSet(true); } }; return; }
  el.innerHTML = `<div class="wrset"><button class="btn buy" type="button" id="huChuru">후추에게 츄르 주기 (1,000원)</button></div><p class="note">${calmT() ? '츄르를 받아서 얌전히 같이 차트를 보고 있어요.' : '츄르를 주면 70봉 동안 돌아다니지 않고 구석에 앉아 같이 차트를 봐요.'}</p><label><input type="checkbox" id="huWalkC" checked>후추와 함께 하기 (끄면 후추가 안 나와요. 이 버튼이나 첫 화면에서 다시 켤 수 있어요)</label>`;
  $('huChuru').onclick = () => { menuTog(null); if (calmT()) { toast('이미 츄르 먹고 얌전히 있어요'); return; } payChuru(false); };
  $('huWalkC').onchange = e => { if (!e.target.checked) { menuTog(null); huSet(false); } }; }
$('huBtn').onclick = () => { if ($('huPanel').hidden) huPanel(); menuTog('huPanel'); };
$('endG').onclick = () => dropGame() || modal('이번 판을 끝낼까요?\n들고 있는 주식은 지금 봉 종가에 판 걸로 계산해요.', [{ t: '계속하기' }, { t: '종료', f: () => endGame() }]);
document.addEventListener('keydown', e => { if ($('vGame').hidden || e.target.tagName === 'INPUT' || !$('modal').hidden) return; if (e.key === 'ArrowRight' && !$('n1').disabled) advance(1); });

/* ===== 매매 습관 합계 =====
   판이 끝날 때마다 숫자만 더해요(평균 대신 개수와 합). 보여 주는 화면은 아직 없어요.
   g 판 수, nb0 안 사고 끝낸 판, bars 본 봉 수 합, ext 30봉 연장, wg/lg 번·잃은 판, wr/lr 수익·손실률 합(만분율), wh/lh 첫 매수부터 끝까지 봉 수 합,
   nb 매수 횟수, fp 첫 매수에 쓴 돈 비율 합(천분율), dn 물타기, up 불타기, s+[m 직접 r 예약 s 손절 t 익절 b 본전 x 기타] 매도 횟수, sp 나눠 판 횟수,
   ub 평단 아래 봉 수 합, dd 가장 깊게 물린 비율 합(만분율), t0~2(+w) 사기 전 5봉 내림·보통·오름(이긴 판), al/alp 잃은 다음 판 수·첫 매수 비율 합,
   m0~2(+w) 양봉 마감·완전 랜덤·조건 검색, c0~4(+w) 회사 크기, h0~3(+w) 시간대(0-6·6-12·12-18·18-24시) */
const HB_MODE = ['up', 'rand', 'cs'], HB_CAP = ['all', 'big', 'mid', 'small', 'over3'];
function hbAdd(r, g, S) { const b = prof.hb; if (!b || !r) return; const inc = (k, v = 1) => { b[k] = (b[k] || 0) + v; };
  const tr = r.tr || [], buys = tr.filter(t => t.s === 'B'), win = r.ret > 0; inc('g'); inc('bars', Math.max(0, (r.cur ?? r.s0) - r.s0)); if (g && g.ext) inc('ext', g.ext);
  const lost = b._l; b._l = buys.length && !win ? 1 : 0;
  if (!buys.length) { inc('nb0'); return; }
  const f = buys[0], fp = Math.round(f.p * f.q / (r.start || 1) * 1000), hold = Math.max(0, (r.cur ?? f.i) - f.i);
  if (win) { inc('wg'); inc('wr', Math.round(r.ret * 1e4)); inc('wh', hold); } else { inc('lg'); inc('lr', Math.round(-r.ret * 1e4)); inc('lh', hold); }
  inc('nb', buys.length); inc('fp', fp); if (lost) { inc('al'); inc('alp', fp); }
  let q = 0, avg = 0; for (const t of tr) { if (t.s === 'B') { if (q > 0) { if (t.p < avg) inc('dn'); else if (t.p > avg) inc('up'); } avg = (avg * q + t.p * t.q) / (q + t.q); q += t.q; }
    else { const w = { '시장': 'm', '예약': 'r', '손절': 's', '익절': 't', '본전': 'b' }[t.w] || 'x'; inc('s' + w); if (t.q < q) inc('sp'); q -= t.q; if (q <= 0) { q = 0; avg = 0; } } }
  if (g) { if (g.ub) inc('ub', g.ub); if (g.dd) inc('dd', Math.round(-g.dd * 1e4)); }
  const W = (k) => { inc(k); if (win) inc(k + 'w'); };
  if (S && S.c && f.i >= 5) { const ch = S.c[f.i] / S.c[f.i - 5] - 1; W('t' + (ch < -0.03 ? 0 : ch > 0.03 ? 2 : 1)); }
  if (g && HB_MODE.includes(g.md)) W('m' + HB_MODE.indexOf(g.md)); if (g && HB_CAP.includes(g.cp)) W('c' + HB_CAP.indexOf(g.cp));
  W('h' + Math.floor(new Date(r.at || r.id).getHours() / 6)); }
/* 매매한 판 수와 게임 속 기간(12-24 03:47 정 님). 매수를 한 번도 안 한 판은 빼고, 기간은 첫 매수부터 판이 끝날 때까지 거래일. 전체는 위 합계 [wg+lg, wh+lh]라 지난 판이 지워져도 남음
   prof.sb = 지금 시드를 시작할 때의 전체 합계(전체에서 빼면 이 시드 몫). 0이면 옛 기록이 모자라 모름 → 그 줄은 안 나옴 */
const hbTot = () => { const b = (prof && prof.hb) || {}; return [(b.wg || 0) + (b.lg || 0), (b.wh || 0) + (b.lh || 0)]; };
const hbMiss = () => { const b = prof.hb || {}; return Math.max(0, prof.ng || 0, b.g || 0) - (b.nb0 || 0) - hbTot()[0] > 0; }; // 자세한 기록 없이 넘어온 옛 판이 있는지
const rTr = r => { const f = (r.tr || []).find(t => t.s === 'B'); return f ? [1, Math.max(0, (r.cur ?? f.i) - f.i)] : [0, 0]; };
const rAt = r => r.at || r.id;
// 지금 시드로 한 판들(오래된 순). 빠진 판이 있을 수 있으면 null
function seedGames() { const T = Math.max(prof.lastReset || 0, ...(prof.ev || []).filter(e => e.k === 'reset' || e.k === 'bk').map(e => e.t)), L = H.filter(r => rAt(r) > T).sort((a, b) => rAt(a) - rAt(b)); if (L.some(r => r.lite) || (H.length >= 300 && L.length === H.length)) return null; return L.length === H.length && hbMiss() ? null : L; }
function hbReady() { hbInit(); if (prof.sb !== undefined) return; const L = seedGames(); if (!L) { prof.sb = 0; return; } const [n, d] = hbTot(), s = L.map(rTr); prof.sb = [Math.max(0, n - s.reduce((a, x) => a + x[0], 0)), Math.max(0, d - s.reduce((a, x) => a + x[1], 0))]; }
const seedTot = () => { const s = prof.sb; if (!s) return null; const [n, d] = hbTot(); return n > s[0] ? [n - s[0], d - s[1]] : null; };
// 업데이트 전에 이미 넘은 단계: 남은 기록에서 처음 넘은 판까지 셈. 못 찾으면 null
function seedAt(m) { const L = prof.sb ? seedGames() : null; if (!L) return null; let n = 0, d = 0; for (const r of L) { const [a, b] = rTr(r); n += a; d += b; if (r.endV >= prof.seed * m / 10 - .5) return n ? [n, d] : null; } return null; }
const gDur = d => { if (d < 5) return Math.max(1, d) + '거래일'; if (d < 21) return `약 ${Math.round(d / 5)}주`; const m = Math.round(d * 12 / 252), y = Math.floor(m / 12); return '약 ' + [y && y + '년', m % 12 && m % 12 + '개월'].filter(Boolean).join(' '); };
/* ===== 자랑 카드 모으기(카드첩) =====
   받는 때·글자는 CARD_T만 고치면 돼요. 카드 하나 = [종류, 판 id, 장면 번호, 수익률×1000, 덤(본전 탈출이면 가장 깊었던 −%×1000)]
   여섯째 칸 1 = v28부터 받은 카드: 장면 번호대로 그리고, 고른 쉬는 자리와 장난감은 바닥에 작게 놓음. 1이 없으면 예전 방식(쉬는 자리 장면이 배경)
   장면 그림은 data/card/{이름}.jpg. 새 장면은 CARD_SC 끝에 이름을 더하고 CARD_PICK에도 넣기(앞 순서는 바꾸지 말 것) */
const CARD_SC = ['fire', 'snow', 'kotatsu', 'tree', 'snowman', 'stars', 'kosleep', 'kobutt',
  // v28 새 장면 36장. 작은 그림은 파일 수를 아끼려고 data/art_cards.json 하나에(CDS_이름)
  'roofmoon', 'roofpeek', 'roofwalk', 'citysit', 'cityrun', 'villoaf', 'vilbirds', 'vilcome', 'roomwin', 'roomfire', 'roomtree', 'firebee', 'firelick', 'firepile', 'firestretch', 'snowrun', 'snowstand', 'fgoldjump', 'fgoldsit', 'fjump', 'fbelly', 'fwave', 'fsmile', 'fbirds', 'fsun', 'ffat', 'fcola', 'forange', 'fflower', 'fcap', 'fribbon', 'fbear', 'fhide', 'fbutt', 'xsanta', 'xbunny'];
// 카드 종류마다 어울리는 장면. 새 카드는 여기서 골라요(이미 받은 카드는 안 바뀜)
const CARD_PICK = {
  best: 'stars roofmoon cityrun vilbirds snowstand fgoldjump fgoldsit fbirds xsanta',
  p50: 'cityrun firepile snowstand fgoldjump fgoldsit fcola xbunny',
  p20: 'tree snowman citysit roomfire roomtree snowrun fjump fbelly fsmile ffat fcola fbutt xsanta',
  p10: 'fire snow kotatsu kobutt roofpeek roofwalk villoaf vilcome roomtree firebee firelick fjump fwave fsmile fsun fflower fcap xbunny',
  w5: 'snow snowman roofwalk vilbirds roomwin roomfire firelick snowrun fbelly fwave fbirds fcap fribbon fbutt',
  be: 'fire kotatsu kosleep kobutt roofpeek villoaf roomwin firebee firestretch fsun fflower fbear fhide',
  g50: 'tree kosleep citysit vilcome firestretch ffat forange fhide',
  g100: 'stars roofmoon firepile forange fribbon fbear' };
// 시드 1.5·2·3·4·5배 스페셜 카드(12-24 03:40 정 님). 현재 자산 ÷ 시드(첫 화면 수익률과 같은 셈)가 단계를 넘으면 단계마다 한 번. 그림은 단계마다 하나로 정해져 있음
// 받은 가장 높은 단계는 prof.mul(시드를 새로 정하면 prof가 새로 만들어져 다시 도전). 카드 = ['mul', 받은 때, 0, 총 수익률×1000, 배수×10, 1, 시드, 매매한 판 수, 거래일](뒤 둘은 모르면 없음)
// 그림: data/card/mul15.jpg 등과 작은 그림 CDS_mul15 등. MUL_ART에 있는 단계만 줌
const MUL = [15, 20, 30, 40, 50], MUL_ART = [15, 20, 30, 40, 50];
const mulT = m => (m / 10) + '배';
function mulCheck(now) { if (!prof || !(prof.seed > 0) || !MUL_ART.length) return []; const x = prof.cash / prof.seed * 10 + 1e-9, L = MUL.filter(m => m > (prof.mul || 0) && x >= m && MUL_ART.includes(m)); if (!L.length) return []; cardInit(); const t = Date.now(); // 장난감 산이 그림에 있어 사 준 물건은 따로 안 얹음
  L.forEach((m, i) => { prof.cd.push(['mul', t + i, 0, Math.round((prof.cash / prof.seed - 1) * 1000), m, 1, prof.seed, ...((now ? seedTot() : seedAt(m)) || [])]); }); prof.mul = L[L.length - 1]; save(); return L; }
// 받은 스페셜 카드를 화면을 덮는 창으로 크게(12-24 03:43 정 님). 판이 끝나면 복기 화면에서, 업데이트 전에 넘은 단계는 첫 화면에서. 다른 창이 떠 있으면 닫힌 뒤에. 여러 장이면 낮은 단계부터 차례로
let mulQ = [], mulN = 0, mulW = 0, mulSay = '';
function mulShow(L) { if (!L.length) return; mulQ.push(...prof.cd.filter(c => c[0] === 'mul').slice(-L.length)); if (!mulW && $('mulV').hidden) { mulN = 0; mulWait(900); } }
function mulWait(ms) { mulW = setTimeout(() => { mulW = 0; if (tutK || ($('vRev').hidden && $('vHome').hidden) || [...document.querySelectorAll('.modal')].some(m => !m.hidden)) return mulWait(700); mulDraw(); }, ms); }
async function mulDraw() { const c = mulQ[mulN]; if (!c) return; $('mulV').hidden = false; const n = mulQ.length; $('mulT').textContent = `축하해요! 시드 ${mulT(c[4])}`; $('mulC').textContent = n > 1 ? `${mulN + 1} / ${n}` : ''; $('mulNx').hidden = mulN >= n - 1; $('mulI').src = DEX_GIF; const u = await drawCard(c); if (mulQ[mulN] === c) $('mulI').src = u; }
$('mulNx').onclick = () => { if (mulN < mulQ.length - 1) { mulN++; mulDraw(); } };
$('mulX').onclick = $('mulOk').onclick = () => { $('mulV').hidden = true; mulQ = []; mulN = 0; if (mulSay) toast(mulSay); mulSay = ''; };
$('mulS').onclick = () => $('bragSave').onclick();
document.addEventListener('keydown', e => { if ($('mulV').hidden) return; if (e.key === 'Escape') $('mulX').click(); else if (e.key === 'ArrowRight') $('mulNx').click(); });
const CARD_FR = n => /^(f(?!ire)|x|mul)/.test(n); // 테두리 있는 장면(발도장을 테두리 안쪽에 찍음)
const cardThumb = sc => ART['CDS_' + sc] || `data/card/${sc}_s.jpg`;
// v28 장면에서 물건 놓는 바닥 자리 [장난감, 쉬는 자리(없으면 둘째 장난감), 셋째] = [가운데 x, 바닥 y]. 없는 장면은 g(배경)·f(테두리)
const CARD_AT = { g: [[620, 955], [105, 955], [520, 975]], f: [[600, 922], [132, 922], [518, 928]], xsanta: [[565, 905], [172, 905], [482, 915]], xbunny: [[565, 905], [172, 905], [482, 915]] };
// 쉬는 자리 장면(data/card/own_*.jpg)에서 장난감 놓는 바닥 자리(가운데 x, 바닥 y)
const CARD_SPOT = { cushion: [585, 925], tower: [545, 900], hideout: [580, 905], bear: [560, 900], meat: [610, 955] };
const CARD_T = {
  best: { t: '최고 수익률', s: c => '지금까지 가장 많이 번 판' },
  p50: { t: '+50% 카드', s: c => '한 판 만에 +50% 넘기기' },
  p20: { t: '+20% 카드', s: c => '한 판 만에 +20% 넘기기' },
  p10: { t: '+10% 카드', s: c => '한 판 만에 +10% 넘기기' },
  w5: { t: '연승 카드', s: c => `${c[4] || 5}판 연속 수익` },
  be: { t: '본전 탈출', s: c => `${(c[4] / 10).toFixed(1)}%까지 물렸다가 본전 넘김` },
  g50: { t: '50판 기념', s: c => '50번째 판' }, rich: { t: '장난감 부자 카드', s: c => '후추에게 장난감을 잔뜩 사 줬어요' }, g100: { t: '100판 기념', s: c => '100번째 판' },
  mul: { t: '시드 스페셜', s: c => `${won(c[6])} 원이 ${won(Math.round(c[6] * (1 + c[3] / 1000)))} 원이 됐어요` }
};
// 판 하나가 끝났을 때 받을 카드. x = { best: 지금까지 최고 수익률, stk: 연속 수익 판 수, n: 몇 번째 판, dd: 가장 깊이 물린 정도(평단 대비, 음수) }
function cardsFor(r, x) {
  const out = [], ret = r.ret, add = (k, e) => out.push([k, r.id, 0, Math.round(ret * 1000), e || 0]); // 장면은 cardScene이 고름
  if (ret > 0.03 && ret > (x.best ?? -1)) add('best');
  if (ret >= 0.5) add('p50'); else if (ret >= 0.2) add('p20'); else if (ret >= 0.1) add('p10');
  if (ret > 0 && x.stk >= 5 && x.stk % 5 === 0) add('w5', x.stk);
  if (x.dd != null && x.dd <= -0.1 && ret >= 0) add('be', Math.round(x.dd * 1000));
  if (x.n === 50) add('g50'); if (x.n === 100) add('g100');
  return out;
}
// 장면 고르기: 카드 종류에 어울리는 것 중에서, 최근에 나온 장면은 빼고. 쉬는 자리를 골라 둔 사람은 가끔 그 자리 장면(3번에 1번쯤)
function cardScene(c, rnd) { const seen = prof.cd.filter(x => x !== c && x[0] !== 'rich' && x[0] !== 'mul').slice(-10).map(cardSc), pl = cardOwn(c).map(ownOf).find(o => o && o.kind === 'place'), own = pl && pl.scene ? 'own_' + pl.scene : '';
  if (own && !seen.slice(-2).includes(own) && rnd() < 1 / 3) { c.length = 5; return; }
  const L = CARD_PICK[c[0]].split(' '); let F = []; for (let n = 10; !F.length; n--) { const s = n > 0 ? seen.slice(-n) : []; F = L.filter(x => !s.includes(x)); }
  c[2] = CARD_SC.indexOf(F[Math.floor(rnd() * F.length)]); c[5] = 1; }
function cardInit() { // 처음 한 번: 남아 있는 지난 판으로 카드를 채움(본전 탈출은 기록이 없어 빼요)
  if (prof.cd) return; prof.cd = []; let best = null, stk = 0, n = 0;
  for (const r of H.slice().sort((a, b) => (a.at || a.id) - (b.at || b.id))) { n++; stk = r.ret > 0 ? stk + 1 : 0; prof.cd.push(...cardsFor(r, { best, stk, n, dd: null })); if (best == null || r.ret > best) best = r.ret; }
  const all = prof.cd; prof.cd = []; for (const c of all) { let h = Math.floor(c[1] / 1000) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15; prof.cd.push(c); cardScene(c, () => (h >>> 0) / 4294967296); } // 채운 카드는 판마다 장면이 늘 같게
}
function cardAdd(r, g) { cardInit(); const best = H.filter(x => x !== r).reduce((m, x) => Math.max(m, x.ret), -1);
  const got = cardsFor(r, { best: H.length > 1 ? best : null, stk: prof.stk || 0, n: prof.ng || H.length, dd: g && g.dd != null ? g.dd : null });
  const ow = ownCard(); if (ow && got.length) (prof.cdo = prof.cdo || {})[r.id] = ow; for (const c of got) { prof.cd.push(c); cardScene(c, Math.random); } return got; }
function ownCard() { if (!prof || !prof.own) return ''; const pl = ownOn('place'), on = ownOn('toy'), L = toyList(); const toys = (on ? [on, ...L.filter(x => x.id !== on.id)] : L).slice(0, 3).map(x => x.id);
  const ids = (pl ? [pl.id] : []).concat(toys); return ids.length ? 'v2|' + ids.join(',') : ''; }
// 사 준 물건(앞으로: 장난감·쿠션 등, prof.own = { have: {번호: 산 때}, on: [지금 놓거나 물고 있는 번호] }).
// 카드를 받을 때 그때의 물건 번호를 prof.cdo[카드 시각]에 '번호,번호' 글자로 남김 → 자랑 카드 그릴 때 cardOwn(c)로 꺼내 같이 그림. prof 안이라 기록 옮기기에도 따라감
// 놀이방 물건 목록. id는 바꾸지 않기(기록에 번호로 남음). 그림은 data/art_play.json(필요할 때 받음)
// { id, n: 이름, d: '상품 설명 한 줄', p: 값, kind: 'toy'|'place'|'dress', art: 그림 키, scene: (place) 카드 배경 장면, cs: (toy) 물 때 크기 비율 }
// 큰 물건(쉬는 자리)은 카드에서 그 물건이 든 배경 장면을, 장난감은 장면 위 정해진 자리를 씀(카드 그림이 나오면 cardOwnLay로)
const OWN = [
  { id: 1, kind: 'toy', art: 'T_bee', n: '범블비이이', d: '하늘색 날개를 단 통통한 꿀벌. 물고 다니기 딱 좋은 크기예요.', p: 5000 },
  { id: 2, kind: 'toy', art: 'T_lacucaracha', n: '라카꾸라짜', d: '긴 더듬이에 눈알이 동글동글. 자세히 보면 귀여워요.', p: 5000 },
  { id: 3, kind: 'toy', art: 'T_redball', n: '로얄 캐닌 빨간 공', d: '털이 보송보송한 작은 공. 톡 치면 데굴데굴 굴러가요.', p: 5000, cs: .5 },
  { id: 4, kind: 'toy', art: 'T_monster', n: '초록 괴물 공룡', d: '주황 입에 이빨 두 개. 무서운 척하지만 말랑해요.', p: 5000 },
  { id: 5, kind: 'toy', art: 'T_chicken', n: '노란 닭', d: '빨간 볏이 포인트. 품에 쏙 들어와요.', p: 5000 },
  { id: 6, kind: 'toy', art: 'T_mouse', n: '깃털 꼬리 쥐', d: '알록달록 깃털 꼬리. 흔들면 저절로 눈이 가요.', p: 5000 },
  { id: 7, kind: 'toy', art: 'T_pinkdino', n: '분홍 목 긴 공룡', d: '목이 길쭉한 분홍 공룡. 배 무늬가 귀여워요.', p: 5000 },
  { id: 8, kind: 'toy', art: 'T_greydino', n: '회색 공룡', d: '눈이 커다란 회색 공룡. 등에 동글동글 돌기가 있어요.', p: 5000 },
  { id: 9, kind: 'toy', art: 'T_mintdino', n: '민트 공룡', d: '분홍 점박이에 노란 볏. 꼭 깨물어 주고 싶어요.', p: 5000 },
  { id: 10, kind: 'toy', art: 'T_candy', n: '초록 사탕', d: '사탕 모양 인형. 양쪽 끝을 물고 흔들기 좋아요.', p: 5000 },
  { id: 11, kind: 'toy', art: 'T_worm', n: '꼬물이 지렁이', d: '길쭉하고 말랑한 연두 친구. 눈이 툭 튀어나왔어요.', p: 5000 },
  { id: 12, kind: 'toy', art: 'T_mole', n: '두더지', d: '분홍 코가 콕 박힌 베이지 두더지예요.', p: 5000 },
  { id: 13, kind: 'toy', art: 'T_greylong', n: '볼 빨간 친구', d: '회색 몸에 분홍 볼. 길쭉해서 끌어안기 좋아요.', p: 5000 },
  { id: 14, kind: 'toy', art: 'T_croc', n: '청록 악어', d: '통통한 청록 악어 인형. 웃는 입에 하얀 이빨이 콕.', p: 5000 },
  { id: 15, kind: 'toy', art: 'T_shark', n: '회색 상어', d: '빨간 입을 쩍 벌린 상어 인형. 목에 갈색 띠를 둘렀어요.', p: 5000 },
  { id: 21, kind: 'place', art: 'I_cush', pv: 'cush', n: '방석', d: '초록 방석에 하얀 꽃. 가운데 해님이 웃고 있어요.', p: 20000, scene: 'cushion' },
  { id: 22, kind: 'place', art: 'I_hide', pv: 'hide', n: '숨숨집', d: '동그란 펠트 집. 안에 알록달록 방석이 깔려 있어요.', p: 50000, scene: 'hideout' },
  { id: 23, kind: 'place', art: 'I_tower', pv: 'tower', n: '캣타워', d: '하얀 2단 캣타워. 높은 데서 내려다봐요.', p: 200000, scene: 'tower' },
  { id: 24, kind: 'place', art: 'I_bear', pv: 'bear', n: '곰돌이 쿠션', d: '복슬복슬 곰돌이가 꼭 안아 주는 쿠션이에요.', p: 30000, scene: 'bear' },
  { id: 25, kind: 'place', art: 'I_bone', pv: 'bone', n: '뼈다귀 쿠션', d: '끌어안고 뒷발로 팡팡 차기 좋은 뼈다귀예요.', p: 5000 },
  { id: 26, kind: 'place', art: 'I_meat', pv: 'meat', n: '고기 쿠션', d: '하얀 뼈가 쏙 튀어나온 고기 모양 쿠션. 끌어안고 뒷발로 팡팡 차요.', p: 5000, scene: 'meat' },
  { id: 38, kind: 'gear', art: 'I_feeder', n: '자동 급식기', d: '밥그릇 옆에 늘 서 있어요. 누르면 사료가 와르르 나오고 후추가 달려와요.', p: 200000 },
  { id: 31, kind: 'dress', art: 'W_cap', pv: 'cap', n: 'HooChu 모자', d: '물 빠진 하늘색 야구 모자. 이름이 새겨져 있어요.', p: 5000 },
  { id: 32, kind: 'dress', art: 'W_eartie', pv: 'eartie', n: '귀에 건 머리끈', d: '귀에 쏙 건 빨간 곱창 머리끈이에요.', p: 5000 },
  { id: 33, kind: 'dress', art: 'W_hairtie', pv: 'hairtie', n: '묶은 머리끈', d: '정수리 털을 쏙 묶은 빨간 머리끈이에요.', p: 5000 },
  { id: 34, kind: 'dress', art: 'W_bunny', pv: 'bunny', n: '토끼 머리띠', d: '분홍 토끼 귀가 달린 머리띠. 쓰면 괜히 새침해져요.', p: 5000 },
  { id: 35, kind: 'dress', art: 'W_tailrib', pv: 'tailrib', n: '꼬리 빨간 리본', d: '꼬리 끝에 묶은 빨간 리본. 살랑살랑 따라 움직여요.', p: 5000 },
  { id: 36, kind: 'dress', art: 'W_mintrib', pv: 'mintrib', n: '목 민트 리본', d: '목에 맨 민트색 리본. 눈 색이랑 잘 어울려요.', p: 5000 },
  { id: 37, kind: 'dress', art: 'W_collar', pv: 'collar', n: '빨간 목줄', d: '가는 빨간 목줄에 은색 이름표. 이름표에 "후추"라고 적혀 있어요.', p: 5000 },
  { id: 39, kind: 'dress', art: 'W_flower', pv: 'flower', n: '꽃 넥카라', d: '연보라 꽃잎 넥카라. 씌우면 고장 난 듯 얌전해져요.', p: 5000 }];
// 자리·꾸미기 모습(그림 키): 평소 여러 장 중 하나, 누르면 tap
const OWN_LOOK = { cush: { a: ['P_cushS', 'P_cushL'], tap: ['P_cushL', 'P_cushS'], cu: 1 }, hide: { a: ['P_hide1', 'P_hide2', 'P_hide3', 'P_hide4'], tap: ['P_hideb', 'P_hide1'] },
  tower: { a: ['P_tower1', 'P_tower2', 'P_tower3', 'P_tower4'], tap: ['P_towerb', 'P_tower1'], tw: 1 }, bear: { a: ['P_bear_look', 'P_bear_chart', 'P_bear_sleep'], tap: ['P_bear_sleep', 'P_bear_look'] },
  bone: { a: ['P_bone_happy', 'P_bone_bite'], tap: ['P_bone_kick1', 'P_bone_kick2', 'P_bone_kick1', 'P_bone_kick2', 'P_bone_happy'], say: '팡팡', kick: ['P_bone_kick1', 'P_bone_kick2'] },
  meat: { a: ['P_meat_happy', 'P_meat_bite'], tap: ['P_meat_kick', 'P_meat_bite', 'P_meat_kick', 'P_meat_happy'], say: '팡팡', kick: ['P_meat_kick', 'P_meat_bite'] },
  bunny: { a: ['W_bunny', 'W_bunny_side'], tap: ['W_bunny_side', 'W_bunny'], say: '흥' }, tailrib: { a: ['W_tailrib', 'W_tailrib_side'], tap: ['W_tailrib_side', 'W_tailrib'] }, mintrib: { a: ['W_mintrib', 'W_mintrib_side'], tap: ['W_mintrib_side', 'W_mintrib'] }, collar: { a: ['W_collar'], tap: ['W_collar'], say: '냥' },
  flower: { a: ['W_flower', 'W_flower_side', 'W_flower_nap'], tap: ['W_flower_side', 'W_flower_nap', 'W_flower'], say: '흥' },
  cap: { a: ['W_cap', 'W_cap_side'], tap: ['W_cap_side', 'W_cap'], say: '흥' }, eartie: { a: ['W_eartie', 'W_eartie_side'], tap: ['W_eartie_side', 'W_eartie'], say: '흥' }, hairtie: { a: ['W_hairtie', 'W_hairtie_side'], tap: ['W_hairtie_side', 'W_hairtie'], say: '흥' } };
const ownOf = id => OWN.find(o => o.id === +id);
function ownInit() { prof.own = prof.own || { have: {}, on: [] }; prof.own.have = prof.own.have || {}; prof.own.on = prof.own.on || []; return prof.own; }
const ownOn = kind => { const o = prof && prof.own; return o && o.on ? (o.on.map(ownOf).find(x => x && x.kind === kind) || null) : null; };
function ownSet(it, on) { const o = ownInit(), pl = ownOn('place'); o.on = o.on.filter(id => { const x = ownOf(id); return x && x.kind !== it.kind && !(it.kind !== 'toy' && x.kind !== 'toy' && it.pv !== 'cush' && x.pv !== 'cush'); }); if (on) o.on.push(it.id);
  // 숨숨집·캣타워 등에 있다가 꾸미면 방석이 있을 때 방석으로 옮겨 앉고, 꾸미기를 빼면 있던 자리로 돌아감(o.lp)
  if (it.kind === 'place') delete o.lp; else if (it.kind === 'dress') { if (on && pl && pl.pv !== 'cush') { o.lp = pl.id; if (ownCnt(21)) o.on.push(21); } else if (!on && o.lp && ownCnt(o.lp)) { o.on = o.on.filter(id => (ownOf(id) || {}).kind !== 'place').concat(o.lp); delete o.lp; } }
  save(); carryF = null; } // 자리 하나, 꾸미기 하나, 장난감 하나. 자리와 꾸미기는 방석일 때만 같이 됨(꾸민 채로 방석에 앉음)
// 예전에 꾸미기를 고르면서 방석에서 내려온 기록: 산 자리가 있는데 비어 있으면 한 번만 다시 앉혀 둠
function ownSeat() { const o = prof && prof.own; if (!o || !o.have || o.v) return; o.v = 1; o.on = o.on || []; if (!ownOn('place')) { const L = OWN.filter(x => x.kind === 'place' && ownCnt(x.id)), it = L.find(x => x.pv === 'cush') || (ownOn('dress') ? null : L[0]); if (it) o.on.push(it.id); } save(); }
// 꾸민 후추 그림을 빈 방석 그림 위에 얹음. 만든 그림은 ART['CD_'+이름]에 두고 다시 씀
const cushP = {};
function cushMake(k) { return cushP[k] || (cushP[k] = (async () => { const ld = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; }), [cu, ct] = await Promise.all([ld(ART.I_cush), ld(ART[k])]); if (!cu || !ct) { delete cushP[k]; return; }
  const W = 220, ch = Math.round(W * cu.height / cu.width), cw = /^PQ_/.test(k) ? 88 : ct.height > ct.width * 1.05 ? 118 : 140, h = Math.round(cw * ct.height / ct.width), y0 = Math.round(ch * .6), H0 = h + ch - y0, cv = document.createElement('canvas'); cv.width = W; cv.height = H0; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(cu, 0, H0 - ch, W, ch); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(W / 2, h - 5, cw * .46, 9, 0, 0, 7); x.fill(); x.drawImage(ct, Math.round((W - cw) / 2), 0, cw, h); ART['CD_' + k] = cv.toDataURL(); })()); }
// 지금 골라 둔 모습. 방석과 꾸미기를 같이 골랐으면 얹은 그림(아직 만드는 중이면 만들고 나서 then을 부름)
function lookOf(then) { const pl = ownOn('place'), dr = ownOn('dress'), lk = pl || dr, L = lk && OWN_LOOK[lk.pv]; if (!L) return null; const D = pl && pl.pv === 'cush' && dr && OWN_LOOK[dr.pv]; if (!D || !ART.I_cush) return L;
  const ks = [...new Set([...D.a, ...D.tap])]; if (ks.some(k => !ART[k])) return L; if (ks.some(k => !ART['CD_' + k])) { Promise.all(ks.map(cushMake)).then(() => ks.every(k => ART['CD_' + k]) && then && then()); return L; }
  return { a: D.a.map(k => 'CD_' + k), tap: D.tap.map(k => 'CD_' + k), say: D.say, cd: true }; }
function cardOwnLay(c) { const its = cardOwn(c).map(ownOf).filter(Boolean); const pl = its.find(o => o.kind === 'place');
  return { scene: pl && !c[5] ? pl.scene : null, item: c[5] && pl ? pl : null, toys: its.filter(o => o.kind === 'toy') }; } // 자랑 카드 그릴 때 씀(카드 장면 그림이 나오면)
// 장난감 물고 걷는 그림: 입 벌린 후추 한 벌(HC1~4) + 장난감 + 앞에 겹치는 입(HCF1~4)을 겹쳐 4장을 만들어 둠
let carryF = null;
// 걷는 후추 꾸미기 그림 이름(art_wear.json). 꾸미기를 골라 두지 않았으면 null
const WEAR_N = { cap: 'cap', eartie: 'scrunchie', hairtie: 'topknot', bunny: 'bunny', tailrib: 'tail_ribbon', mintrib: 'mint_collar', collar: 'red_collar' };
function wearName() { const d = ownOn('dress'); return d && WEAR_N[d.pv] || null; }
function wearArt(pre, i = '') { const n = wearName(); if (!n) return null; if (!ART_PK.wear) { artNeed('wear'); return null; } return ART[pre.replace('#', i) + n] || null; }
async function carryMake() { const t = carryToy(); if (!t || !huOn()) return null; const wn = wearName(), key = t.id + '/' + wn; if (carryF && carryF.id === key) return carryF.f;
  // 꾸미지 않았으면 새 걷기 네 컷에 장난감을 문 입(OV_, 틀 안 자리 715,100)을 겹침. 앞 수염은 지우고 문 얼굴 것으로
  const ov = !wn && await artNeed('mov') && ART['OV_' + t.art.slice(2)]; if (ov && ART.NW1) { const K = 320 / 955, L1 = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; }), o = await L1(ov), f = [];
    for (let i = 1; o && i <= 4; i++) { const b = await L1(ART['NW' + i]), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); x.clearRect(Math.round(858 * K), Math.round(118 * K), 60, Math.round(142 * K)); x.drawImage(o, Math.round(715 * K), Math.round(100 * K)); f.push(c.toDataURL()); }
    if (f.length === 4) { f.nw = 1; carryF = { id: key, f }; return f; } }
  if (!(await artNeed('game')) || !(await artNeed('play')) || !ART.HC1 || (wn && !(await artNeed('wear')))) return null;
  const ld = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
  const toy = await ld(ART[t.art]); if (!toy) return null; const f = [];
  for (let i = 1; i <= 4; i++) { const [b, fr] = await Promise.all([ld(ART['HC' + i]), ld(ART['HCF' + i])]); if (!b) return null;
    const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(b, 0, 0);
    const wi = wn ? await ld(ART['WC' + i + '_' + wn]) : null, neck = /collar|tail/.test(wn || ''); if (wi && neck) x.drawImage(wi, 0, 0, c.width, c.height); // 순서: 후추 → 목·꼬리 물건 → 장난감 → 앞 입 → 머리 물건
    const sz = 72 * (t.cs || 1), k = sz / Math.max(toy.width, toy.height), tw = (t.cs ? sz : toy.width * k), th = (t.cs ? sz : toy.height * k), [mx, my] = (ART.HC_M || [])[i - 1] || [260, 87];
    if (t.cs) x.drawImage(toy, toy.width / 4, toy.height / 2, toy.width / 2, toy.height / 2, Math.round(mx - tw * .45), Math.round(my - th * .28), Math.round(tw), Math.round(th)); /* 공 그림은 라카꾸라짜 절반 크기로 보이게 둘레를 비워 둠 */ else x.drawImage(toy, Math.round(mx - tw * .45), Math.round(my - th * .28), Math.round(tw), Math.round(th)); if (fr) x.drawImage(fr, 0, 0); if (wi && !neck) x.drawImage(wi, 0, 0, c.width, c.height); f.push(c.toDataURL()); }
  carryF = { id: key, f }; return f; }
// 놀아주기 대답: 정해진 문구라 바꾸지 말 것. 순서(prof.pn)는 저장해서 한참 뒤나 새로고침 뒤, 다른 기기로 옮긴 뒤에도 다음 말부터 이어짐
const PLAY_CLS = ['wide', 'tall', 'toyp', 'bnt', 'knd', 'rub'];
const PLAY_SAY = { pet: ['행복해', '곁에만 있어도 좋아', '거기 좋아', '조금 더', '손 따뜻하다', '턱 밑도 해 줘', '눈이 감겨', '고롱고롱 소리 들려?', '귀 뒤는 살살', '그만두지 마'],
  hug: ['행복해', '곁에만 있어도 좋아', '꼭 안아 줘', '여기 제일 편해', '잠깐만 이러고 있자', '심장 소리 들린다', '내려놓지 마', '숨 막혀. 그래도 좋아', '네 냄새 난다', '오늘 힘들었어?'], love: ['괜찮아. 항상 알고 있었어. 고마워.', '나는 잘 지내고 있어. 걱정 마.', '항상 곁에 있어', '행복할 거야', '나도 사랑해', '정말 사랑해', '알고 있어, 나도 사랑해'],
  // 궁디팡팡(v23): butt는 토닥이는 2초 동안, buttEnd는 손이 멈춘 뒤 한쪽 눈 뜨고 하는 말. 문구는 초안, 정 님이 고치실 수 있음
  // 그림 F_butt1(손 뗌)·F_butt4(내려오는 손)·F_butt2(손 닿음)·F_butt0(손 없음)·F_butt3(한쪽 눈 뜸)은 art_play.json, 만드는 코드 tools/play/butt.py
  butt: ['시원하다', '거기다, 거기!', '멈추지 마라', '엉덩이가 저절로 올라가', '너 좀 잘한다', '박자가 좋아', '살살 말고 팡팡', '꼬리 위, 바로 거기'],
  toyplay: ['내 거야!', '잡았다!', '또 던져 줘!', '어디 갔지?', '한 번만 더!', '이번엔 안 놓쳐', '가만있어 봐, 노리는 중', '봤어? 내 앞발', '숨 좀 돌리고', '너도 잡아 봐'], // 장난감으로 놀아주기(v26). 문구는 초안
  rub: ['윽', '아유', '으윽', '아유우', '끙'], // 격하게 쓰다듬기(12-24 20:48 정 님 확정, 이 순서로)
  buttEnd: ['더 해 줘', '계속해 줘', '조금 더 해라', '계속해라', '왜 멈추냥?', '한 번만 더. 아니, 백 번 더'],
  // 사 줬을 때 하는 말. 줄마다 말을 더 넣으면 됨(섞어서 한 번씩 다 나옴)
  snack: ['냠냠냠', '한 입만 더!', '맛있어! 너도 먹을래?', '배가 따뜻해', '입에 묻었어? 헤헤', '천천히 먹으려고 했는데 다 먹었어', '이거 또 있어?', '냄새부터 좋아', '너랑 먹으니까 더 맛있어', '배 빵빵해. 만져 봐', '봉지 소리 다 들었어', '아껴 먹을 거야. 냠. 없어졌다', '최고야, 최고!', '다 먹고 옆에 붙어 있을래', '고마워'],
  toy: ['이거 내 거야? 진짜?', '우와, 우와!', '물고 다닐래', '오늘은 이거랑 잘 거야', '같이 놀자!', '이거 제일 좋아. 너 다음으로', '킁킁. 새 냄새 나', '내가 지켜 줄 거야', '또 던져 줘!', '안 빌려줄 거야. 너는 빼고', '신난다! 꼬리가 막 움직여', '여기 숨겨 둘래. 비밀이야', '앙! 잡았다', '나 이거 갖고 싶었어', '고마워'],
  place: ['고마워', '네 옆에 놔 줘', '어디 한번 앉아 볼까', '오, 여기 괜찮다', '폭신하네. 합격', '햇볕 드는 데가 좋아', '나 잘 테니까 차트 잘 봐', '여기서 다 보여. 너도 보이고', '한숨 자고 놀자', '힘들면 너도 와서 쉬어'],
  gear: ['고마워', '이제 밥이 저절로 나와?', '기계야, 잘 부탁해', '많이 나오게 해 줘', '시간 되면 뛰어올게', '밥 소리 들리면 깨워 줘', '이거 때리면 더 나올까'],
  dress: ['고마워', '좀 간지러운데… 참을게', '불편해. 근데 네가 좋다니까', '딱 5분만이다?', '하, 이번만 봐준다', '좀 답답해… 예쁘긴 해?', '사진 빨리 찍어. 벗을 거야', '네가 웃으니까 됐어', '나 지금 참는 거야', '투덜투덜. 그래도 고마워'] };
PLAY_SAY.hero = HERO_LINES; // 첫 화면 인사도 같은 방식
// 격하게 쓰다듬기(rub)만 정한 순서, 나머지는 모두 섞은 순서로, 모두 한 번씩 나온 뒤에 다시 섞음. 남은 순서(q)와 마지막 말(l)은 prof.pn.loveQ에 저장. 새로 섞을 때 방금 한 말이 맨 앞에 오지 않게
function sayMix(k) { const N = PLAY_SAY[k].length, p = prof.pn = prof.pn || {}; let S = p[k + 'Q']; if (!S || S.n !== N || !Array.isArray(S.q)) S = { n: N, q: [], l: -1 };
  if (!S.q.length) { const q = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } if (q[0] === S.l) { const j = 1 + Math.floor(Math.random() * (N - 1)); [q[0], q[j]] = [q[j], q[0]]; } S.q = q; }
  S.l = S.q.shift(); if (k === 'love') p.lv = (p.lv || 0) | 1 << S.l; p[k + 'Q'] = S; save(); return PLAY_SAY[k][S.l]; }
function sayNext(k) { if (k !== 'rub') return sayMix(k); const L = PLAY_SAY[k], p = prof.pn = prof.pn || {}, i = (p[k] | 0) % L.length; p[k] = (i + 1) % L.length; save(); return L[i]; }
let playNow = null, playT = []; // playNow: 지금 놀아주는 중 {kind, n, say, wait}
function heroHeart(n, box) { const hb = box || document.querySelector('#hero .hbox'); if (!hb) return; for (let i = 0; i < n; i++) playT.push(setTimeout(() => { const s = document.createElement('i'); s.className = 'hheart'; s.textContent = '♥'; s.style.left = (30 + Math.random() * 40) + '%'; hb.appendChild(s); setTimeout(() => s.remove(), 1700); }, i * 380)); }
function heroSay(t, el) { const bb = el || $('heroBub'); bb.textContent = t; bb.classList.toggle('lg', t.length > 13); bb.classList.remove('pop'); void bb.offsetWidth; bb.classList.add('pop'); }
// 놀아주기는 놀이방 창 맨 위 후추 자리에서 바로 함(창을 닫지 않음). 첫 화면에는 결과(쌓인 장난감·꾸미기·쉬는 자리)만 남음
// 그림은 창을 열 때 미리 받아 풀어 둠(playPre). 움직이는 중에 다시 누르면 하던 걸 멈추고 새로 시작
let playPreP = null;
function playPre() { return playPreP || (playPreP = Promise.all([artNeed('play'), artNeed('mov4')]).then(a => a.every(Boolean)).then(ok => { if (!ok) { playPreP = null; return false; } return Promise.all(Object.keys(ART).filter(k => /^(F_|P_|W_|T_|I_|LB_|KN_|RB_)/.test(k)).map(k => { const i = new Image(); i.src = ART[k]; return i.decode ? i.decode().catch(() => 0) : 0; })).then(() => true); })); }
let stageT = [];
function stageClr() { stageT.forEach(clearTimeout); stageT = []; document.querySelectorAll('#playStage .tyx').forEach(x => x.remove()); const st = $('playStage'); if (st) { st.classList.remove(...PLAY_CLS); st.querySelectorAll('.hheart').forEach(x => x.remove()); } }
// 지금 모습: 쉬는 자리·꾸미기를 골라 뒀으면 그 그림, 아니면 첫 화면 후추 그림
function lookNow() { const L = lookOf(() => !$('play').hidden && huBusy !== 'play' && stageDraw()); if (L && ART[L.a[0]]) return { src: ART[L.a[0]], own: true, L }; return { src: ART.HSMILE && !heroId ? ART.HSMILE : ($('heroHu').src || huSrc('H1')), own: false }; }
function stageDraw() { const st = $('playStage'); if (!st || !prof) return; const lk = lookNow(); $('playHu').src = lk.src; st.classList.toggle('own', lk.own); st.classList.toggle('cushd', !!(lk.L && lk.L.cd)); $('playPile').innerHTML = pileHtml(); }
// 놀이방 창 후추 옆에도 같은 무더기
function pileHtml() { const seq = heapSeq(null), tot = ownToyN(); if (!tot) return ''; return heapHtml(seq, innerWidth <= 480 ? 20 : 25, x => `calc(var(--b) + ${x}px)`) + (tot > seq.length ? `<b>×${tot}</b>` : ''); }
async function playDo(kind) { if (!huOn() || !prof) return; if (huBusy && huBusy !== 'play') return; if (kind === 'toyplay' && !toyList().length) { playTab = 'toy'; renderPlay(); return toast('장난감을 하나 사 주면 같이 놀 수 있어요'); }
  // 연달아 누르면 기다리지 않고 바로 다음 말. 아직 안 나온 말이 있으면 그 말부터
  const bub = $('playBub'); stageClr(); huBusy = 'play';
  const me = playNow = { kind }, im = $('playHu'), h = $('playStage'), bx = h.querySelector('.psbox'), at = (ms, f) => stageT.push(setTimeout(f, ms));
  const done = () => { if (kind === 'rub') bub.textContent = ''; h.classList.remove(...PLAY_CLS); bx.querySelectorAll('.tyx').forEach(x => x.remove()); huBusy = null; playNow = null; stageDraw(); };
  const talk = k => heroSay(sayNext(k || kind), bub);
  // 하트. 다섯 번에 한 번쯤(BURST)은 평소보다 많이 쏟아짐
  const BURST = .2, hearts = c => { const big = Math.random() < BURST, n = big ? 16 : c; for (let i = 0; i < n; i++) at(big ? i * 90 : i * 380, () => { const s = document.createElement('i'); s.className = 'hheart'; s.textContent = '♥'; s.style.left = (big ? 4 + Math.random() * 88 : 30 + Math.random() * 40) + '%'; if (big) { s.style.fontSize = 14 + Math.random() * 14 + 'px'; s.style.bottom = 20 + Math.random() * 35 + '%'; } bx.appendChild(s); setTimeout(() => s.remove(), 1700); }); };
  if (kind === 'butt' || kind === 'hug') { const p = prof.pn = prof.pn || {}, k = kind === 'butt' ? 'nb' : 'nh'; p[k] = Math.min(99, (p[k] || 0) + 1); }
  // 사랑한다 말해주기는 누를 때마다 헤드번팅(LB_)과 꾹꾹이(KN_)가 번갈아(12-24 04:26 정 님). 순서는 기록에 남음
  let kn = false; if (kind === 'love') { const p = prof.pn = prof.pn || {}; kn = p.lk === 1; p.lk = kn ? 0 : 1; }
  if (kind === 'rub') bub.textContent = ''; else talk(); // 격하게 쓰다듬기는 손이 끝까지 당긴 뒤에 말함
  dexCheck(); if (kind === 'love') hearts(8); // 말과 하트는 그림을 기다리지 않고 누르자마자 같이
  if (!(await playPre()) || (kind === 'toyplay' && !(await artNeed('mov3')))) { if (playNow !== me) return; huBusy = null; playNow = null; return toast('그림을 못 불러왔어요. 잠시 뒤에 다시 해 주세요'); }
  if (playNow !== me || $('play').hidden) return; // 그새 다시 눌렀거나 창을 닫았으면 그만
  h.classList.remove('own'); h.classList.add(kind === 'toyplay' ? 'toyp' : kind === 'rub' ? 'rub' : kind === 'love' ? (kn ? 'knd' : 'bnt') : kind === 'pet' || kind === 'butt' ? 'wide' : kind === 'hug' ? 'tall' : 'sit');
  let t = 0; const seq = (ks, ms) => { for (const k of ks) { at(t, () => { im.src = ART[k]; }); t += ms; } };
  if (kind === 'pet') { seq(['F_pet1', 'F_pet2', 'F_pet3', 'F_pet4', 'F_pet3', 'F_pet4', 'F_pet2', 'F_pet4'], 520); hearts(4); seq(['F_bunt2'], 350); seq(['F_bunt3', 'F_bunt4', 'F_bunt3', 'F_bunt4'], 620); t += 600; }
  else if (kind === 'toyplay') { // 장난감이 굴러오면 엎드려 노려보다(눈 반짝, 엉덩이 씰룩) 앞발로 톡, 튀어 오르면 또 노려보다가 끌어안고 뒹굼
    const T = carryToy(), ty = document.createElement('img'); ty.className = 'tyx tyt'; ty.alt = ''; ty.src = ART[T.art]; bx.appendChild(ty); const mv = (c, ms) => { at(t, () => { ty.className = 'tyx tyt ' + c; }); t += ms; }, spark = () => at(t, () => { for (const c of ['a', 'b']) { const q = document.createElement('img'); q.src = ART.FX_spark; q.alt = ''; q.className = 'tyx tys ' + c; bx.appendChild(q); setTimeout(() => q.remove(), 1500); } });
    im.src = ART.TY_1; mv('in', 60); mv('near', 900); spark(); seq(['TY_1', 'TY_2', 'TY_1', 'TY_2', 'TY_1', 'TY_2'], 200); at(t, () => { im.src = ART.TY_3; }); mv('hit', 420); seq(['TY_1'], 260); mv('near', 500); spark(); seq(['TY_1', 'TY_2', 'TY_1', 'TY_2'], 200); at(t, () => { im.src = ART.TY_3; }); mv('hit', 420); mv('near', 380); at(t, () => { im.src = ART.TY_4; }); mv('got', 500); hearts(3); mv('got wig', 2600); }
  else if (kind === 'hug') { seq(['F_hug1', 'F_hug2', 'F_hug3', 'F_hug2', 'F_hug3'], 700); hearts(5); t += 1200; }
  else if (kind === 'butt') { for (let i = 0; i < 8; i++) { seq(['F_butt4'], 40); seq(['F_butt1'], 90); seq(['F_butt4'], 40); seq(['F_butt2'], 80); } hearts(3); seq(['F_butt0'], 500); at(t, () => talk('buttEnd')); seq(['F_butt3'], 3600); } // 2초 토닥토닥 → 멈추면 한쪽 눈 뜨고 더 해 달라고 함
  else if (kind === 'rub') { // 격하게 쓰다듬기: 머리에서 등까지 천천히 세 번
    seq(['RB_rest'], 700); hearts(4); for (let i = 0; i < 3; i++) for (const [f, ms] of [['touch', 380], ['pull1', 340], ['pull2', 340], ['pull3', 760], ['back', 480], ['rest', 320]]) { if (!i && f === 'pull3') at(t + 120, () => talk()); seq(['RB_' + f], ms); } seq(['RB_rest'], 1600); }
  else if (kn) { for (let i = 0; i < 5; i++) seq(['KN_left', 'KN_right'], 480); seq(['KN_left'], 900); }
  else { seq(['LB_mid'], 300); for (let i = 0; i < 4; i++) for (const [f, ms] of [['down', 260], ['up', 340], ['rest', 220], ['mid', 200]]) seq(['LB_' + f], ms); seq(['LB_rest'], 900); }
  at(t, done); }
// 밥시간: 첫 화면에 있을 때 2시간에 한 번쯤. 급식기에 사료가 떨어지면 후추가 달려와 먹고 입맛 다시고 감. 처음 켠 사람은 1분쯤 뒤 한 번
const MEAL_GAP = 2 * 3600e3;
async function mealTry() { if (!prof || !huOn() || huBusy || $('vHome').hidden || !$('modal').hidden || document.visibilityState !== 'visible') return;
  if (set.mealT == null) { set.mealT = Date.now() - MEAL_GAP + 60e3; save(); return; } if (Date.now() - set.mealT < MEAL_GAP) return;
  huBusy = 'meal'; if (!(await mealNeed())) { huBusy = null; return; } if (huBusy !== 'meal') return; set.mealT = Date.now(); save(); mealGo(); }
setInterval(mealTry, 30000);
// 놀이방 창
let playTab = 'play';
const bkBar = () => `<div class="bkbar"><div class="bkt"><span>외상으로 사 준 간식</span><b>${fmt(Math.min(bkFed(), BKS))}원 / ${fmt(BKS)}원</b></div><div class="bkg"><i style="width:${Math.min(100, bkFed() / BKS * 100)}%"></i></div></div>`;
const bkSeed = () => { closePlay(); G = null; save(); seedScreen(true); scrollTo(0, 0); };
async function bkFeed(id, b) { const s = SNACK.find(x => x.id === id); if (!s || !isBroke() || bkNow() || G) return; prof.bkS = bkFed() + s.p; prof.snack = prof.snack || {}; prof.snack[id] = (prof.snack[id] || 0) + 1; save(); floatAmt(b, '+' + fmt(s.p)); renderAcct();
  stageClr(); huBusy = 'play'; const me = playNow = { kind: 'bks' }, bub = $('playBub'); renderPlay(); heroSay(bkNow() ? '배불러! 이제 다시 해 보자' : sayNext('snack'), bub); dexCheck(); if (bkNow()) home();
  if (!(await artNeed('home')) || playNow !== me || $('play').hidden) return; const f = id === 'potato' ? ['EA_pot1', 'EA_pot2'] : ['EA_' + id], st = $('playStage'); st.classList.remove('own'); st.classList.add('sit', 'eat'); heroHeart(3, st.querySelector('.psbox'));
  for (let i = 0; i < 6; i++) stageT.push(setTimeout(() => { $('playHu').src = ART[f[i % f.length]] || ART.HSMILE || $('playHu').src; }, i * 420)); stageT.push(setTimeout(() => { st.classList.remove('sit', 'eat'); huBusy = null; playNow = null; stageDraw(); }, 2800)); }
function renderPlay() { const o = prof ? ownInit() : { have: {}, on: [] }, bk = isBroke() && !G; if (!(playNow && playNow.kind === 'bks')) stageDraw(); if (!bk && playTab === 'bks') playTab = 'play';
  segs($('playTabs'), [...(bk ? [['bks', '간식']] : []), ['play', '애정 표현'], ['toy', '장난감'], ['place', '쉬는 자리'], ['dress', '꾸미기']], playTab, v => { playTab = v; renderPlay(); $('playList').scrollTop = 0; });
  $('playList').classList.toggle('care', playTab === 'play'); $('playList').classList.toggle('toys', playTab === 'toy');
  if (playTab === 'bks') { const now = bkNow(); $('playNote').innerHTML = bkFed() || !now ? bkBar() : ''; // 여기에는 설명 글 없이 막대만(12-24 21:46 정 님)
    const have = prof.snack || {}; $('playList').innerHTML = now ? '<button class="btn main bkdone" type="button" data-bkgo="1">새 시드 정하기</button>' : SNACK.slice().sort((a, b) => b.p - a.p).map(s => `<div class="shopit"><div class="spic">${snackPic(s.id)}</div><b>${esc(s.n)}</b><span>${fmt(s.p)}원</span><small>지금까지 ${have[s.id] || 0}개</small><button class="btn main" type="button" data-bks="${s.id}">사 주기</button></div>`).join(''); return; }
  if (playTab === 'play') { $('playNote').textContent = '누르면 위의 후추에게 바로 해 줘요.';
    $('playList').innerHTML = [['pet', '쓰다듬기', 'F_pet4'], ['hug', '안아주기', 'F_hug3'], ['love', '사랑한다 말해주기', 'F_love2']].concat(ART.F_butt1 && ART.F_butt2 && ART.F_butt3 ? [['butt', '궁디팡팡', 'F_butt1']] : []).concat([['rub', '격하게 쓰다듬기', 'RB_pull3'], ['toyplay', '장난감으로 놀아주기', (toyList()[0] || { art: 'T_mouse' }).art]]).map(([k, n, a]) => `<div class="shopit"><div class="spic">${ART[a] ? `<img src="${ART[a]}" alt="">` : ''}</div><b>${n}</b><button class="btn main" type="button" data-play="${k}">${n}</button></div>`).join(''); return; }
  $('playNote').textContent = playTab === 'toy' ? `가진 장난감 ${ownToyN()}개. 같은 것도 여러 개 사 줄 수 있어요. 하나를 골라 두면 매매 화면에서 그걸 물고 다니고, 안 고르면 돌아가며 물어요.` : playTab === 'place' ? '사 주면 후추가 바로 올라가 앉아요. 첫 화면에서 다른 자리를 누르면 그리로 옮겨 앉아요.' : '꾸미기를 골라 두면 후추가 쓰고 있어요. 꾸민 채로 앉는 건 방석에서만 돼요.';
  $('playList').innerHTML = OWN.filter(x => x.kind === playTab || (playTab === 'place' && x.kind === 'gear')).map(x => { const c = ownCnt(x.id), gr = x.kind === 'gear', on = gr ? c : o.on.includes(x.id), toy = x.kind === 'toy';
    const onB = c && !gr ? `<button class="btn ${on ? 'ghost' : 'main'}" type="button" data-on="${x.id}">${on ? (x.kind === 'dress' ? '벗기기' : toy ? '고른 것 풀기' : '치우기') : x.kind === 'dress' ? '씌우기' : x.kind === 'place' ? '앉히기' : '골라 두기'}</button>` : '';
    const buyB = !c || toy ? `<button class="btn ${c ? 'ghost' : 'main'}" type="button" data-buy="${x.id}">${c ? '하나 더 (' + fmt(x.p) + '원)' : '사 주기'}</button>` : '';
    return `<div class="shopit${on ? ' on' : ''}"><div class="spic">${ART[x.art] ? `<img src="${ART[x.art]}" alt="">` : ''}</div><b>${esc(x.n)}</b><small class="pd">${esc(x.d)}</small><span>${c ? (toy ? `<b class="cnt">×${c}</b> 가짐` : on ? (gr ? '밥그릇 옆에 서 있음' : '골라 둠') : '내 것') : fmt(x.p) + '원'}</span>${onB}${buyB}</div>`; }).join(''); }
async function openPlay(tab) { goStop(); playTab = tab || (isBroke() && !G && !bkNow() ? 'bks' : playTab) || 'play'; if (playTab === 'bks') await artNeed('home'); $('play').hidden = false; $('playList').innerHTML = '<p class="note">불러오는 중…</p>'; stageClr(); await playPre(); renderPlay(); }
$('playX').onclick = () => closePlay();
$('play').onclick = e => { if (e.target.id === 'play') closePlay(); };
function closePlay() { $('play').hidden = true; stageClr(); if (huBusy === 'play') huBusy = null; if (!$('vHome').hidden && prof) { if (isBroke() && !G && !$('pick').hidden) home(); else renderHero(); } }
$('playList').onclick = e => { if (e.target.closest('[data-bkgo]')) return bkSeed(); const kb = e.target.closest('button[data-bks]'); if (kb) return bkFeed(kb.dataset.bks, kb); const p = e.target.closest('button[data-play]'); if (p) return playDo(p.dataset.play);
  const ob = e.target.closest('button[data-on]'); if (ob) { const it = ownOf(ob.dataset.on); ownSet(it, !prof.own.on.includes(it.id)); stageClr(); if (huBusy === 'play') huBusy = null; renderPlay(); return; }
  const b = e.target.closest('button[data-buy]'); if (!b || !prof) return; const it = ownOf(b.dataset.buy);
  if (G) return toast('판을 끝낸 다음에 사 줄 수 있어요'); if (isBroke() || prof.cash - it.p < prof.seed * 0.01) return toast('돈이 모자라요');
  const more = ownCnt(it.id) > 0;
  modal(`${it.n}을(를) ${more ? '하나 더 ' : ''}사 줄까요?\n${fmt(it.p)}원이 게임 돈에서 빠져요. 한 번 사면 계속 내 것이에요.`, [{ t: '그만두기' }, { t: '사 주기', f: () => {
    const o = ownInit(); prof.cash -= it.p; o.have[it.id] = ownCnt(it.id) + 1; if (it.kind === 'toy') { toyNew = it.id; setTimeout(() => { toyNew = 0; }, 900); } prof.sn = (prof.sn || []).concat({ t: Date.now(), id: 'o' + it.id, p: it.p }).slice(-500);
    if (it.kind === 'gear') save(); else if (it.kind !== 'toy' || !ownOn('toy')) ownSet(it, true); else save();
    renderAcct(); stageClr(); if (huBusy === 'play') huBusy = null; renderPlay(); heroSay(sayNext(it.kind), $('playBub')); floatAmt(b.isConnected ? b : $('playX'), '-' + fmt(it.p)); toyRichCheck(); dexCheck(); } }]); };
// 가진 개수: 예전엔 산 시각을 적었으니 1개로 봄
const ownCnt = id => { const v = prof && prof.own && prof.own.have ? prof.own.have[id] : 0; return !v ? 0 : v > 1e6 ? 1 : v; };
const toyList = () => OWN.filter(x => x.kind === 'toy' && ownCnt(x.id) > 0);
const ownToyN = () => toyList().reduce((a, t) => a + ownCnt(t.id), 0);
// 장난감 부자 카드: 모두 합쳐 TOY_RICH개째에 받음. 카드 그림이 오면 도감 새 번호로 넣고 여기서 주기(지금은 세기만)
const TOY_RICH = 20;
function toyRichCheck() { if (ownToyN() < TOY_RICH || (prof.dex && prof.dex.H31)) return false; huGive(['H31']); cardInit(); prof.cd.push(['rich', Date.now(), 0, 0, ownToyN()]); save();
  setTimeout(() => huPop('H31', '장난감 부자가 됐어요', true), 500); return true; }
// 물고 다닐 장난감: 골라 둔 것, 안 골랐으면 가진 것 중에서 돌아가며
function carryToy() { const on = ownOn('toy'); if (on) return on; const L = toyList(); return L.length ? L[Math.floor(Math.random() * L.length)] : null; }
function ownNow() { const o = prof && prof.own; return o && o.on && o.on.length ? o.on.join(',') : ''; }
function cardOwn(c) { const v = (prof && prof.cdo && prof.cdo[c[1]]) || ''; return v.startsWith('v2|') ? v.slice(3).split(',').filter(Boolean) : []; } // v2 전 카드는 물건 없이(이미 받은 카드는 안 바뀜)
const cardGame = c => H.find(x => x.id === c[1]);
const cardSc = c => { const lay = cardOwnLay(c); return c[0] === 'rich' ? 'own_toyrich' : c[0] === 'mul' ? 'mul' + c[4] : lay.scene ? 'own_' + lay.scene : CARD_SC[c[2]] || CARD_SC[0]; };
function cardInfo(c) { const T = CARD_T[c[0]] || { t: '자랑 카드', s: () => '' }, r = cardGame(c), at = r ? (r.at || r.id) : c[1];
  const sc = cardSc(c);
  return { t: T.t, s: T.s(c), ret: c[3] / 1000, at, sc, name: r && r.n, rich: c[0] === 'rich', mul: c[0] === 'mul' ? c[4] : 0 }; }
async function drawCard(c) {
  const d = cardInfo(c), W = 720, Hh = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d');
  const F = (w, s) => `${w} ${s}px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  const ld = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const lay = cardOwnLay(c); if (lay.toys.length || lay.item) await artNeed('play');
  const up = d.ret >= 0, [bg, stp] = await Promise.all([ld(`data/card/${d.sc}.jpg`), ld(up ? ART.D_paw : null)]);
  if (bg) x.drawImage(bg, 0, 0, W, Hh); else { x.fillStyle = '#3a2a22'; x.fillRect(0, 0, W, Hh); }
  // 사 준 장난감: 쉬는 자리 장면이면 비워 둔 바닥 자리, 아니면 오른쪽 아래 바닥. 그림자와 함께, 둘째·셋째는 뒤에 작게
  if (c[5]) { const its = (lay.item ? [lay.toys[0], lay.item, lay.toys[1]] : lay.toys).map((t, i) => t && [t, i]).filter(Boolean), sp = CARD_AT[d.sc] || CARD_AT[CARD_FR(d.sc) ? 'f' : 'g'], ims = await Promise.all(its.map(([t]) => ld(ART[t.art])));
    its.forEach(([t, i], j) => { const im = ims[j]; if (!im) return; const place = t.kind === 'place', [px, py] = sp[i], sz = place ? (t.pv === 'tower' ? 150 : 112) : 84 * (t.cs ? .8 : 1), r = sz / Math.max(im.width, im.height), w = im.width * r, h = im.height * r;
      x.save(); x.fillStyle = 'rgba(0,0,0,.34)'; x.beginPath(); x.ellipse(px, py - 1, w * .46, Math.max(4, h * .07), 0, 0, Math.PI * 2); x.fill(); x.restore(); x.drawImage(im, px - w / 2, py - h, w, h); }); }
  else if (lay.toys.length) { const [sx, sy] = CARD_SPOT[lay.scene] || [585, 930]; const ims = await Promise.all(lay.toys.map(t => ld(ART[t.art])));
    [[2, -62, .72], [1, 52, .8], [0, 0, 1]].forEach(([i, dx, k]) => { const im = ims[i]; if (!im) return; const s0 = 96 * k, r = s0 / Math.max(im.width, im.height), w = im.width * r, h = im.height * r, cx = Math.min(W - w / 2 - 8, sx + dx), by = sy - (i ? 6 : 0);
      x.save(); x.fillStyle = 'rgba(0,0,0,.32)'; x.beginPath(); x.ellipse(cx, by, w * .45, Math.max(5, h * .09), 0, 0, Math.PI * 2); x.fill(); x.restore(); x.drawImage(im, cx - w / 2, by - h + h * .04, w, h); }); }
  const dy = lay.scene === 'tower' ? -50 : 0; x.translate(0, dy);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const T = (t, y, f, col, sw) => { x.font = f; if (sw) { x.lineWidth = sw; x.strokeStyle = '#141014'; x.strokeText(t, W / 2, y); } x.fillStyle = col; x.fillText(t, W / 2, y); };
  T('말랑말랑 차트게임', 125, F(700, 24), '#fff7ea', 5);
  T(d.t, 195, F(800, 32), '#ffc861', 6);
  const pt = d.rich ? `장난감 ${c[4]}개` : d.mul ? '시드 ' + mulT(d.mul) : pc(d.ret, 1); let fs = 120; do { x.font = F(900, fs); } while (x.measureText(pt).width > W - 140 && --fs > 50);
  T(pt, 300, F(900, fs), d.rich ? '#ffd166' : up ? '#ff6b5e' : '#6ea8ff', 16);
  const dur = d.mul && c[7] ? `${fmt(c[7])}판, 게임 속 ${gDur(c[8])} 만에` : ''; if (dur) T(dur, 432, F(800, 25), '#ffe9b0', 6);
  T(d.s, dur ? 392 : 397, F(800, 28), '#ffffff', 6);
  T(`${nickOf()} · ${new Date(d.at).toLocaleDateString('ko-KR')}`, dur ? 469 : 440, F(600, 20), '#f3eadb', 5);
  if (stp) { x.save(); if (CARD_FR(d.sc)) x.translate(590, 185); else x.translate(W - 80, 225); x.rotate(0.2); x.imageSmoothingEnabled = false; x.drawImage(stp, -50, -50, 100, 100); x.restore(); }
  bragBlob = null; cv.toBlob(b => { bragBlob = b; }, 'image/png');
  return cv.toDataURL('image/png');
}
function hbInit() { if (prof.hb) return; prof.hb = { v: 1 }; for (const r of H.slice().sort((a, b) => (a.at || a.id) - (b.at || b.id))) if (!r.lite) hbAdd(r, null, null); else { prof.hb.g = (prof.hb.g || 0) + 1; } }
async function endGame(silent) {
  S = await load(G.c); const v = value();
  const r = { id: G.id, c: G.c, n: S.name, m: S.mkt, s0: G.s0, cur: G.cur, t0: S.t[G.s0], t1: S.t[G.cur], start: G.startCash, endV: v, ret: v / G.startCash - 1, tr: G.tr, at: Date.now() }; if (G.dr && G.dr.length) r.dr = G.dr; // 그린 것은 결과 화면에도
  const snk = G.snk || 0; if (snk && G.snkIn) { r.snk = snk; r.snkIn = 1; r.endV = v + snk; r.ret = r.endV / G.startCash - 1; } // 판 성적엔 간식값 안 넣음
  prof.cash = v; if (snk && !G.snkIn) { r.snk = snk; prof.cash = v - snk; prof.snack = prof.snack || {}; prof.snack.churu = (prof.snack.churu || 0) + snk / 1000; prof.sn = (prof.sn || []).concat(Array.from({ length: snk / 1000 }, (_, i) => ({ t: r.at + 1 + i, id: 'churu', p: 1000, ext: 1 }))).slice(-500); } // 예전 방식으로 하던 판
  if (isBroke()) { r.bk = true; prof.bk = (prof.bk || 0) + 1; prof.bkAt = Date.now(); }
  try { hbReady(); } catch (e) {} // 처음 한 번: 지금까지 판으로 합계를 만듦(이번 판은 아래에서 따로 더함)
  H.push(r); if (H.length > 300) H.shift();
  try { hbAdd(r, G, S); } catch (e) {}
  for (const cd of cands || []) if (cd.c === G.c && cd.i === G.s0) cd.done = r.id; // 끝낸 차트는 목록에 남기되 어둡게
  try { huAward(r); } catch (e) {}
  try { const got = cardAdd(r, G), mu = mulCheck(1); const say = got.length ? `자랑 카드 ${got.length}장을 받았어요` : ''; if (mu.length) mulSay = say; else if (say) setTimeout(() => toast(say, 2600), 1200); /* 창이 뜨면 알림은 창을 닫은 뒤에 */ mulShow(mu); } catch (e) {}
  try { ttCheck(); } catch (e) {}
  G = null; save(); renderAcct(); fsOff();
  rFrom = null; if (!silent) review(r.id);
}

/* ===== 5차: 복기 ===== */
let rchart = null, rtf = 'D', rid = null, rFrom = null; // rFrom: 어디서 눌러 들어왔는지(뒤로 가면 그 자리로)
function revBack() { const f = rFrom; rFrom = null; home(); if (!f) return;
  if (f.k === 'asset') { window.scrollTo(0, f.wy); $('asset').hidden = false; renderAsset(); $('asset').querySelector('.mbox').scrollTop = f.y; return; }
  // 누른 줄이 화면에서 있던 높이에 다시 오게. 위쪽 그림이 늦게 떠서 밀리는 동안(1.5초)만 맞추고, 손대면 바로 그만
  const t1 = Date.now() + 1500, ac = new AbortController(), stop = () => ac.abort(); for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, stop, { signal: ac.signal, passive: true });
  const fit = () => { if (ac.signal.aborted || $('vHome').hidden) return stop(); const b = $('hist').querySelector(`[data-id="${f.id}"]`); if (b) { const d = b.getBoundingClientRect().top - f.y; if (Math.abs(d) > 1) window.scrollBy(0, d); } if (Date.now() < t1) setTimeout(fit, 60); else stop(); };
  fit(); const b = $('hist').querySelector(`[data-id="${f.id}"]`); if (b) { b.classList.add('seen'); setTimeout(() => b.classList.remove('seen'), 1800); } }
$('rBack').onclick = revBack;
async function review(id) {
  rid = id; const r = H.find(x => x.id === id); if (!r) return home(); if (r.lite || !histFull().includes(r)) return toast('자세한 기록은 최근 20판과 테두리 있는 판만 볼 수 있어요', 3000); let s;
  try { s = await load(r.c); if (supNeed()) await ensureSup(s); } catch (e) { return modal('차트를 못 받았어요.\n인터넷을 확인하고 다시 받아 주세요.', [{ t: '닫기' }, { t: '⟳ 다시 받기', f: () => review(id) }]); }
  show('vRev'); renderAcct(); maybeTut('rev');
  if (!rchart) rchart = makeChart($('rcv'), $('rcw'), $('rhl'), $('rinfo'), true);
  rchart.needSup = async () => { await ensureSup(s); review(id); if (s.supErr) netFail('수급 자료를 못 받았어요', () => { s.supErr = 0; rchart.needSup(); }); };
  segs($('rtf'), [['D', '일봉'], ['W', '주봉'], ['M', '월봉'], ['Y', '년봉']], rtf, v => { rtf = v; review(id); });
  $('rIndBtn').onclick = () => menuTog('rIndPanel');
  indPanel($('rIndPanel'), rchart);
  const same = H.filter(x => x.c === r.c);
  const B = makeBars(s, s.n - 1, rtf);
  rchart.marks = same.flatMap(x => rTrs(x).map(t => ({ b: B.d2b[t.i], s: t.s, cur: x.id === id, lbl: x.id === id })));
  const iv = rInv(r); rchart.wide = [B.d2b[r.s0], B.d2b[r.cur]]; rchart.range = iv ? [B.d2b[iv.i0], B.d2b[iv.i1]] : null; rchart.hlAt = B.d2b[r.cur]; $('toast').hidden = true;
  const endB = Math.min(B.n - 1, B.d2b[r.cur] + (rtf === 'D' ? 20 : 6)); rchart.vis = rtf === 'Y' ? 20 : Math.max(rtf === 'D' ? 120 : 70, endB - B.d2b[r.s0] + 30);
  rchart.setDr(r.dr || []); rchart.set(B, B.n - 1, false); rchart.end = endB; rchart.last = B.n - 1; rchart.draw();
  const sec = secOf(r.c);
  $('rTitle').innerHTML = `${esc(r.n)} <small>(${esc(r.c)}) · ${r.m === 'KOSPI' ? '코스피' : r.m === 'KOSDAQ' ? '코스닥' : '상장폐지된 회사'}${sec ? ' · ' + esc(sec) : ''}</small><span class="rdate">${iv ? `매매 기간 ${dstr(s.t[iv.i0])} ~ ${dstr(s.t[iv.i1])}` : `차트 기간 ${dstr(r.t0)} ~ ${dstr(r.t1)}`} (${iv ? iv.i1 - iv.i0 : r.cur - r.s0}거래일) · 플레이 ${new Date(r.at || r.id).toLocaleDateString('ko-KR', { year: 'numeric', month: 'numeric', day: 'numeric' })}</span>`;
  const dd = iv ? iv.i1 - iv.i0 : r.cur - r.s0, gain = Math.round(r.endV - r.start), mr = iv ? iv.ret : 0;
  const span = dd >= 252 ? `약 ${Math.floor(dd / 252)}년${Math.round(dd % 252 / 21) ? ' ' + Math.round(dd % 252 / 21) + '개월' : ''}` : dd >= 21 ? `약 ${Math.round(dd / 21)}개월` : dd >= 5 ? `약 ${Math.round(dd / 5)}주` : '';
  const say = !iv ? '사지 않고 넘긴 판이에요' : (dd ? `${dd}거래일${span ? '(' + span + ')' : ''} 동안 ` : '산 날 바로 팔아서 ') + (gain > 0 ? `<b class="up">${wonKo(gain)}</b> 벌었어요` : gain < 0 ? `<b class="dn">${wonKo(gain)}</b> 잃었어요` : '본전이에요');
  $('rHu').innerHTML = huBox(r);
  $('rSum').innerHTML = `<div class="retrow"><div class="ret ${cl(mr)}">${pc(mr)}</div>${iv ? `<div class="rbuy">매수 금액 <b>${wonKo(iv.top)}</b></div>` : ''}</div><div class="say">${say}</div>${iv ? `<p class="racc">총 계좌 <b class="${cl(r.ret)}">${pc(r.ret)}</b><span>${fmt(r.start)}원 → <b>${fmt(r.endV)}</b>원</span></p>` : ''}` +
    `<p class="note">${iv ? `진한 노란 칸이 산 날부터 판 날까지, 연한 칸은 지켜본 날이에요.${r.tr.filter(t => t.s === 'B').length > 1 ? ' 매수 금액은 주식에 가장 많이 들어가 있던 때 기준이에요.' : ''}` : '노란 칸이 이번 판이에요.'}${same.length > 1 ? ` 흐린 화살표는 같은 종목 다른 판(${same.length - 1}판)에서 사고판 곳이에요.` : ''}</p>`;
  $('rTrades').innerHTML = r.tr.length ? rTrs(r).map(t => `<div><b class="${t.s === 'B' ? 'up' : 'dn'}">${t.s === 'B' ? '매수' : '매도'}</b> ${dstr(s.t[t.i])} · ${fmt(t.q)}주 · ${t.s === 'B' ? '매수가' : '매도가'} ${fmtP(t.p)}원 <span>${t.w === '시장' ? '' : '(' + (t.w === '종료' ? '판이 끝날 때 종가로 계산' : esc(t.w)) + ')'}</span></div>`).join('') : '<div>이번 판은 매매가 없었어요.</div>';
  $('again').onclick = home;
}
// 한 번도 안 사고판 판은 안 건드린 것으로 치고 결과·기록 없이 첫 화면으로(12-25 정 님). 예약은 같이 없어지고, 이미 낸 츄르·연장 값은 돌려주지 않음
function seenAt() { // 목록 그림도 마지막으로 본 봉까지. 더 볼 봉이 없으면 fin
  const at = { cur: G.cur, end: G.end, ext: G.ext || 0, calm: G.calm || 0, calmTo: G.calmTo };
  if (S && S.code === G.c) { const a = Math.max(0, G.cur - 49), b = G.cur + 1; Object.assign(at, { o: S.o.slice(a, b), h: S.h.slice(a, b), l: S.l.slice(a, b), x: S.c.slice(a, b) }); if (b >= S.n) at.fin = 1; }
  return at;
}
function dropGame() {
  if (!G || G.tr.length) return false;
  { const cd = (cands || []).find(x => x.c === G.c && x.i === G.s0 && !x.done); if (cd && (G.cur > G.s0 || G.ext)) cd.at = seenAt(); } // 봉을 넘겼으면 마지막으로 본 봉부터 이어 보기(12-25 02:26 정 님)
  for (const e of prof.sn || []) if (e.gid === G.id) delete e.gid; // 판 기록이 없으니 자산 기록에서 따로 산 간식처럼 셈(안 그러면 '리셋'으로 잘못 보임)
  G = null; save(); fsOff(); home(); return true;
}
function goBack() {
  if (!G) return home();
  if (dropGame()) return;
  modal('이미 사고판 판이라 목록으로 가면 이 판은 끝나요.\n들고 있는 주식은 지금 봉 종가에 판 걸로 계산해요.', [{ t: '계속하기' }, { t: '종료하고 나가기', f: () => endGame() }]);
}
$('back').onclick = goBack;
/* 지표 숨기기 */
function hideLbl() { for (const id of ['hideB', 'rHideB']) $(id).textContent = set.hideAll ? '지표 보이기' : '지표 숨기기'; }
for (const id of ['hideB', 'rHideB']) $(id).onclick = () => { set.hideAll = !set.hideAll; save(); hideLbl(); chart && chart.draw(); rchart && rchart.draw(); };
hideLbl();
/* 휴대폰 배치: A=아래 바, B=오른쪽 세로 */
function applyLay() { document.body.classList.toggle('layA', (set.lay || 'A') === 'A'); document.body.classList.toggle('layB', set.lay === 'B'); { const a = (set.lay || 'A') === 'A', t = a ? '매매 버튼: 아래' : '매매 버튼: 오른쪽', b = $('layB'); b.title = t; b.setAttribute('aria-label', t); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.5" width="14" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/>${a ? '<rect x="7.6" y="15" width="8.8" height="4" rx=".8" fill="currentColor"/>' : '<rect x="12.8" y="5" width="3.7" height="14" rx=".8" fill="currentColor"/>'}</svg>`; } chart && setTimeout(() => chart.draw(), 0); }
$('layB').onclick = () => { set.lay = (set.lay || 'A') === 'A' ? 'B' : 'A'; save(); applyLay(); };
applyLay();
// 휴대폰 '오른쪽' 배치: 옆 칸은 좁아서 "직접" 버튼만 두고, 누르면 차트 아래 입력 칸(mDir)으로 내려감(12-27 정 님)
function renderMbar() {
  $('mChips').dataset.side = 'm'; $('mChips').innerHTML = pctGrid('m') + '<button class="chip mgo" type="button">직접</button>'; $('mAmt').innerHTML = amtRow();
  $('mDir').innerHTML = `<div class="mdrow"><div data-side="m" class="mdpct"><span class="mkl">비율</span>${pctGrid('m').match(/<label[\s\S]*<\/label>/)[0]}</div><div class="mkr">${amtRow()}</div></div><div class="mdbtns"><button class="btn buy" type="button" data-go="mBuy">매수</button><button class="btn sell" type="button" data-go="mSell">매도</button></div>`;
  pctEvents($('mChips'), 'm'); amtEvents($('mAmt')); pctEvents($('mDir').querySelector('.mdpct'), 'm'); amtEvents($('mDir'));
  $('mDir').querySelector('.mdbtns').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { document.activeElement?.blur(); $(b.dataset.go).click(); } };
  $('mChips').querySelector('.mgo').onclick = () => scrollTo({ top: $('mDir').getBoundingClientRect().top + scrollY - (topH.v || 0) - 8, behavior: 'smooth' });
  paintTrade();
}
// 휴대폰 세로 + 버튼: 아래: 비율은 아래 줄 하나로 같이 씀(직접 입력도 여기로). 매수·매도 버튼도 아래 줄 것만
const oneBar = () => document.body.classList.contains('layA') && !document.body.classList.contains('fs') && matchMedia('(max-width:899px) and (orientation:portrait)').matches;
$('endT').onclick = () => $('endG').click();
$('mBuy').onclick = () => { if (!document.body.classList.contains('fs') && !ui.am) ui.bp = ui.mp; tab = 'buy'; renderTab(); $('doB').click(); };
$('mSell').onclick = () => { if (!document.body.classList.contains('fs')) ui.sp = ui.mp; tab = 'sell'; renderTab(); $('doS').click(); };
$('mN1').onclick = () => $('n1').click(); $('mN5').onclick = () => $('n5').click(); $('mExt').onclick = () => $('ext').click(); $('mEnd').onclick = () => $('endG').click();
renderMbar();
$('brand').onclick = $('homeB').onclick = () => { if (!$('vGame').hidden) return goBack(); home(); window.scrollTo(0, 0); };
/* 전체화면 */
function fsIcon() { const on = document.body.classList.contains('fs'), b = $('fsB'); b.textContent = on ? '✕' : '⛶'; b.title = on ? '전체화면 닫기' : '전체화면'; b.setAttribute('aria-label', b.title); }
// 복기(판이 끝난 화면) 전체 화면: 차트만 꽉 채움. 매수·매도·다음 봉 버튼은 없음
function rfsIcon() { const b = $('rfsB'); if (!b) return; const on = document.body.classList.contains('rfs'); b.textContent = on ? '✕' : '⛶'; b.title = on ? '전체화면 닫기' : '전체화면'; b.setAttribute('aria-label', b.title); }
function rfs(on) { document.body.classList.toggle('rfs', on); rfsIcon(); if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); for (const t of [0, 120, 400]) setTimeout(() => rchart && rchart.draw && rchart.draw(), t); }
addEventListener('resize', () => { if (document.body.classList.contains('rfs') && rchart && rchart.draw) rchart.draw(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('rfs')) rfs(false); });
function fsOff() { document.body.classList.remove('fs', 'tcopen'); fsIcon(); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); if (G) renderTab(); }
$('fsB').onclick = () => { const on = !document.body.classList.contains('fs'); if (on) { document.body.classList.add('fs'); document.documentElement.requestFullscreen?.().catch(() => {}); } else fsOff(); fsIcon(); if (G) renderTab(); requestAnimationFrame(() => { fsPlace(); fitChart(); }); };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('rfs')) rfs(false); if (!document.fullscreenElement && document.body.classList.contains('fs')) { document.body.classList.remove('fs', 'tcopen'); fsIcon(); fsPlace(); if (G) renderTab(); } });

/* ===== ⓘ 설명 ===== */
const HELP = {
  tot: '총자산\n지금 가진 현금에, 들고 있는 주식을 지금 값에 팔면 받을 돈(수수료·세금 뺀 돈)을 더한 거예요. 30봉 더 보려고 준 츄르값도 바로 빠져 있어요.',
  ret: '총 수익률\n내 돈 전체(현금+주식)가 이번 판을 시작할 때보다 얼마나 늘었는지예요.',
  pl: '평가손익\n지금 들고 있는 주식만 보고, 산 값(평단)보다 지금 값이 얼마나 올랐는지예요. 이미 판 주식은 빼고 계산해요.',
  avg: '평단(평균 단가)\n여러 번 나눠 샀을 때 한 주를 평균 얼마에 샀는지예요. 손절·익절도 이 값으로 계산해요.'
};
document.addEventListener('click', e => { const b = e.target.closest('.ib'); if (b && HELP[b.dataset.h]) modal(HELP[b.dataset.h]); });

/* ===== 수급 표 ===== */
// 저장된 수급은 금액(순매수 수량 × 그날 실제 종가)이라, 수정주가로 나눠 수정주가 기준 수량으로 바꿔 보여 줌
// 넓은 화면(PC)은 차트 아래 칸, 좁은 화면(휴대폰)은 아래에서 올라오는 창
let sheetN = 20, sheetSel = null, supOn = false;
const wide = () => window.matchMedia('(min-width:900px)').matches;
// PC와 휴대폰 세로는 차트 밑 칸, 휴대폰 가로는 차트 왼쪽에 겹치는 창(#sheet, 매매 버튼은 안 가림). 칸 높이는 set.dockH(PC)·set.dockM(휴대폰), 차트와 나누는 계산은 fitChart
const supM = () => !wide() && innerHeight > innerWidth, docked = () => wide() || supM();
const supBox = () => docked() ? $('dockBody') : $('sheetBody');
let supFor = null; // 수급을 펼쳐 둔 종목
function closeSup() { supOn = false; document.body.classList.remove('supm'); setTimeout(fitChart, 0); $('supB').classList.remove('open'); $('sheet').hidden = true; $('supDock').hidden = true; chart && chart.draw(); }
async function openSheet() {
  if (!S || !G) return; if (supOn) return closeSup();
  const s0 = S, m = meta(S.code); supOn = true; supFor = S.code; sheetN = 20; sheetSel = null; $('supB').classList.add('open');
  if (docked()) { $('supDock').hidden = false; document.body.classList.toggle('supm', supM()); fitChart(); } else $('sheet').hidden = false;
  const el = supBox(); el.innerHTML = '<p class="note">불러오는 중…</p>'; chart.draw();
  if (!IDX.supply || (m && m.q == null && m.p != null)) { el.innerHTML = '<p class="note">이 종목은 수급 데이터가 없어요.</p>'; return; }
  await ensureSup(S); if (S !== s0 || !supOn) return; if (S.supErr) { el.innerHTML = '<div class="neterr"><p class="note">수급 자료를 못 받았어요. 인터넷을 확인하고 다시 받아 주세요.</p><button class="btn main" type="button" id="supRe">⟳ 다시 받기</button></div>'; $('supRe').onclick = () => { S.supErr = 0; closeSup(); openSheet(); }; return; }
  if (S.noSup || !S.fr) { el.innerHTML = `<p class="note">${S.noSup === 'none' ? '이 종목은 수급 자료가 없어요.' : '수급 데이터를 불러오지 못했어요.'}</p>`; return; }
  renderSheet();
}
function renderSheet() {
  if (!supOn || !S || !S.fr || !G) return; const q = (v, i) => v / S.c[i];
  const cell = (v, i) => { const x = Math.round(q(v, i)); return `<td class="${cl(x)}">${x > 0 ? '+' : ''}${fmt(x)}</td>`; };
  let h = '<table class="stab"><thead><tr><th>날</th><th>개인</th><th>외국인</th><th>기관</th></tr></thead><tbody>';
  let k = 0;
  for (let i = G.cur; i >= 0 && k < sheetN; i--, k++) {
    const none = !S.fr[i] && !S.in[i] && !S.pe[i];
    h += `<tr data-i="${i}" class="${sheetSel === i ? 'on' : ''}"><td>${k === 0 ? '오늘' : k + '일 전'}</td>` + (none ? '<td>-</td><td>-</td><td>-</td>' : cell(S.pe[i], i) + cell(S.fr[i], i) + cell(S.in[i], i)) + '</tr>';
  }
  h += '</tbody></table>' + (G.cur + 1 > sheetN ? '<button class="btn ghost smore" type="button" style="width:100%;margin-top:8px">전체 보기 (' + fmt(G.cur + 1) + '거래일)</button>' : '') +
    '<p class="note">단위: 주(수정주가 기준으로 바꾼 순매수 수량). 빨강은 산 쪽이 많은 날, 파랑은 판 쪽이 많은 날이에요. "오늘"은 지금 보이는 마지막 봉이고, 그 뒤는 안 보여 줘요. 줄을 누르면 차트에서 그 봉을 짚어 줘요.</p>';
  const el = supBox(); el.innerHTML = h;
  const mo = el.querySelector('.smore'); if (mo) mo.onclick = () => { sheetN = G.cur + 1; renderSheet(); };
}
function supRow(e) { const tr = e.target.closest('tr[data-i]'); if (!tr) return; const i = +tr.dataset.i; sheetSel = i;
  const B = chart.B, b = B.d2b[i]; chart.sel = b; chart.cy = null;
  const a = chart.end - chart.vis + 4; if (b < a || b > chart.end) chart.end = clamp(b + Math.floor(chart.vis / 3), 0, chart.last);
  chart.draw(); renderSheet(); }
// 컴퓨터에서는 켜 둔 걸 기억해서 새 판에서도 펼쳐 둠(set.supOpen). 휴대폰 세로도 같음
$('supB').onclick = () => { menuTog(null); if (docked()) { set.supOpen = supOn ? 0 : 1; save(); } openSheet(); };
function supKeep() { if (!docked() || !set.supOpen) return; if (supOn && supFor === S.code) return; supOn = false; openSheet(); }
$('sheetX').onclick = closeSup; $('dockX').onclick = () => { set.supOpen = 0; save(); closeSup(); };
$('sheet').onclick = supRow; for (const t of ['touchstart', 'touchmove', 'pointerdown', 'pointermove', 'pointerup', 'wheel']) $('sheet').addEventListener(t, e => e.stopPropagation(), { passive: true }); // 차트 칸 안에 있어서 차트가 같이 움직이지 않게
$('dockBody').onclick = supRow;
{ // 수급 칸 높이: 아래 손잡이를 끌어서 조절(전체 화면에서는 위 손잡이). 차트는 그 자리에 두고 화면이 길어짐
  let d = null; const g = $('dockGrip'), key = () => wide() ? 'dockH' : 'dockM', ck = () => wide() ? 'chH' : 'chM';
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); d = { y: e.clientY, h: $('supDock').offsetHeight, fs: document.body.classList.contains('fs') }; g.classList.add('on'); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (!d) return; const dy = e.clientY - d.y; if (!d.mv && Math.abs(dy) < 4) return; d.mv = 1; if (!d.fs && !set[ck()] && $('chGrip').offsetHeight) set[ck()] = $('cw').offsetHeight; set[key()] = Math.round(d.h + (d.fs ? -dy : dy)); fitChart(); chart && chart.draw(); });
  g.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // 손가락이 바로 위 표를 누른 걸로 잡히지 않게
  const up = () => { if (d) { const k = key(); g.classList.remove('on'); if (d.mv) set[k] = $('supDock').offsetHeight; d = null; save(); } }; g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
{ // 차트 칸 아래 손잡이: 끌면 차트와 보조지표가 길어지고, 두 번 누르면 한 화면으로
  let d = null, last = 0; const g = $('chGrip'), key = () => wide() ? 'chH' : 'chM';
  const natural = () => { const k = key(), v = set[k]; delete set[k]; fitChart(); const h = $('cw').offsetHeight; if (v) set[k] = v; fitChart(); return h; };
  g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); const min = natural(); d = { y: e.clientY + scrollY, h: $('cw').offsetHeight, min }; g.classList.add('on'); e.preventDefault(); });
  g.addEventListener('pointermove', e => { if (!d) return; const dy = e.clientY + scrollY - d.y; if (!d.mv && Math.abs(dy) < 4) return; d.mv = 1; const h = Math.round(Math.min(d.h + dy, 2400)); if (h > d.min + 6) set[key()] = h; else delete set[key()]; fitChart(); });
  g.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  const up = e => { if (!d) return; const mv = d.mv; d = null; g.classList.remove('on'); if (!mv && e.type === 'pointerup') { if (Date.now() - last < 450 && set[key()]) { delete set[key()]; fitChart(); toast('한 화면으로 돌아왔어요'); last = 0; } else last = Date.now(); } save(); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
window.addEventListener('resize', () => { if (!supOn) return; const w = docked(); if (w !== !$('supDock').hidden) { closeSup(); } });

/* ===== 후추(마스코트) ===== */
const HU = [
  { id: 'H1', c: 'base', n: '뒤집어 누운 후추' },
  { id: 'H2', c: 'base', n: '얌전히 앉은 후추' },
  { id: 'H3', c: 'base', n: '쿨쿨 자는 후추' },
  { id: 'H4', c: 'base', n: '먼지 쓴 후추' },
  { id: 'H5', c: 'base', n: '그루밍하는 후추' },
  { id: 'H6', c: 'base', n: '쭉 뻗은 후추' },
  { id: 'H7', c: 'base', n: '배 보이는 후추' },
  { id: 'H8', c: 'win', n: '금화 점프 후추' },
  { id: 'H9', c: 'win', n: '신나서 뛰는 후추' },
  { id: 'H10', c: 'win', n: '금화 방석 후추' },
  { id: 'H11', c: 'win', n: '벌떡 선 후추' },
  { id: 'H12', c: 'win', n: '산타 후추' },
  { id: 'H13', c: 'loss', n: '숨숨집 속 후추' },
  { id: 'H14', c: 'loss', n: '빈 밥그릇 후추' },
  { id: 'H15', c: 'loss', n: '시무룩한 후추' },
  { id: 'H16', c: 'loss', n: '밥 기다리는 후추' },
  { id: 'H17', c: 'loss', n: '차트 보는 후추' },
  { id: 'H18', c: 'loss', n: '쿠션에 늘어진 후추' },
  { id: 'H19', c: 'sp', n: '귤 든 후추', k: 'g10' },
  { id: 'H20', c: 'sp', n: '귤 얹은 후추', k: 'g50' },
  { id: 'H21', c: 'sp', n: '인형 껴안은 후추', k: 'r20' },
  { id: 'H22', c: 'sp', n: '후추콜라', k: 'r50' },
  { id: 'H23', c: 'sp', n: '펩추', k: 's5' },
  { id: 'H24', c: 'sp', n: '실수한 후추', k: 'bk1' },
  { id: 'H25', c: 'sp', n: '숨숨집 엉덩이 후추', k: 'l20' },
  { id: 'H26', c: 'sp', n: '먼지 뒤집어쓴 후추', k: 'back7' },
  { id: 'H27', c: 'sp', n: '사탕 낚시 후추', k: 'luck' },
  { id: 'H28', c: 'sp', n: '사탕 껴안은 후추', k: 'luck' },
  { id: 'H29', c: 'sp', n: '사탕 핥는 후추', k: 'luck' },
  { id: 'H30', c: 'sp', n: '궁디 팡팡 후추', k: 'pat' },
  { id: 'H31', c: 'sp', n: '장난감 부자 후추', k: 'toy20' },
  // v28 새 카드 70장. 그림은 data/art_dex.json(필요할 때 받음)
  { id: 'H32', c: 'base', n: '식빵 굽는 후추' },
  { id: 'H33', c: 'base', n: '누워서 핥는 후추' },
  { id: 'H34', c: 'base', n: '코 핥는 후추' },
  { id: 'H35', c: 'base', n: '기웃거리는 후추' },
  { id: 'H36', c: 'base', n: '기지개 켜는 후추' },
  { id: 'H37', c: 'base', n: '하품하는 후추' },
  { id: 'H38', c: 'base', n: '세수하는 후추' },
  { id: 'H39', c: 'base', n: '산책하는 후추' },
  { id: 'H40', c: 'base', n: '다가오는 후추' },
  { id: 'H41', c: 'base', n: '올려다보는 후추' },
  { id: 'H42', c: 'base', n: '같이 차트 보는 후추' },
  { id: 'H43', c: 'base', n: '손 흔드는 후추' },
  { id: 'H44', c: 'win', n: '다리 까딱 후추' },
  { id: 'H45', c: 'win', n: '우다다 후추' },
  { id: 'H46', c: 'win', n: '민트 털실 후추' },
  { id: 'H47', c: 'win', n: '폴짝 뛰는 후추' },
  { id: 'H48', c: 'win', n: '앞발 톡 후추' },
  { id: 'H49', c: 'win', n: '얼굴 쑥 후추' },
  { id: 'H50', c: 'win', n: '머리 비비는 후추' },
  { id: 'H51', c: 'win', n: '대롱대롱 후추' },
  { id: 'H52', c: 'loss', n: '깜짝 놀란 후추' },
  { id: 'H53', c: 'loss', n: '철퍼덕 후추' },
  { id: 'H54', c: 'loss', n: '딴청 피우는 후추' },
  { id: 'H55', c: 'loss', n: '등 돌린 후추' },
  { id: 'H56', c: 'loss', n: '못 본 척 후추' },
  { id: 'H57', c: 'loss', n: '멍하니 보는 후추' },
  { id: 'H58', c: 'loss', n: '노려보는 후추' },
  { id: 'H59', c: 'loss', n: '위로받는 후추' },
  { id: 'H60', c: 'sp', n: '데굴데굴 후추', k: 's3' },
  { id: 'H61', c: 'sp', n: '물까치 손님', k: 's10' },
  { id: 'H62', c: 'sp', n: '까치 손님', k: 'd5' },
  { id: 'H63', c: 'sp', n: '별 보는 후추', k: 'x2' },
  { id: 'H64', c: 'sp', n: '방석 위 후추', k: 'g100' },
  { id: 'H65', c: 'sp', n: '방석에 누운 후추', k: 'r100' },
  { id: 'H66', c: 'sp', n: '꿈나라 후추', k: 'night' },
  { id: 'H67', c: 'sp', n: '햇살 뒹구는 후추', k: 'noon' },
  { id: 'H68', c: 'sp', n: '기대서 하품하는 후추', k: 'ext2' },
  { id: 'H69', c: 'sp', n: '빨간 털실 후추', k: 'dec' },
  { id: 'H70', c: 'sp', n: '메롱 후추', k: 'sn10' },
  { id: 'H71', c: 'sp', n: '야옹 후추', k: 'sn1' },
  { id: 'H72', c: 'sp', n: '통통 식빵 후추', k: 'fat6' },
  { id: 'H73', c: 'sp', n: '통통한 후추', k: 'sn30' },
  { id: 'H74', c: 'sp', n: '배 빵빵 후추', k: 'sn50' },
  { id: 'H75', c: 'sp', n: '육수 먹는 후추', k: 'gold9' },
  { id: 'H76', c: 'sp', n: '우유 마시는 후추', k: 'smilk' },
  { id: 'H77', c: 'sp', n: '고구마 뜯는 후추', k: 'spotato' },
  { id: 'H78', c: 'sp', n: '연어회 먹는 후추', k: 'sssashimi' },
  { id: 'H79', c: 'sp', n: '육회 먹는 후추', k: 'syukhoe' },
  { id: 'H80', c: 'sp', n: '꿀벌 안은 후추', k: 'o1' },
  { id: 'H81', c: 'sp', n: '더미에서 빼꼼 후추', k: 'toy30' },
  { id: 'H82', c: 'sp', n: '더미에 엉덩이 후추', k: 'toy40' },
  { id: 'H83', c: 'sp', n: '꼬리만 보이는 후추', k: 'toy50' },
  { id: 'H84', c: 'sp', n: '더 해 달라는 후추', k: 'butt10' },
  { id: 'H85', c: 'sp', n: '안긴 후추', k: 'hug10' },
  { id: 'H86', c: 'sp', n: '눈인사 후추', k: 'love7' },
  { id: 'H87', c: 'sp', n: '초록 방석 후추', k: 'o21' },
  { id: 'H88', c: 'sp', n: '집들이 후추', k: 'o22' },
  { id: 'H89', c: 'sp', n: '캣타워 후추', k: 'o23' },
  { id: 'H90', c: 'sp', n: '곰돌이 품 후추', k: 'o24' },
  { id: 'H91', c: 'sp', n: '갈색 곰돌이 후추', k: 'pl6' },
  { id: 'H92', c: 'sp', n: '뼈다귀 팡팡 후추', k: 'o25' },
  { id: 'H93', c: 'sp', n: '고기 안은 후추', k: 'o26' },
  { id: 'H94', c: 'sp', n: '모자 쓴 후추', k: 'o31' },
  { id: 'H95', c: 'sp', n: '귀에 머리끈 후추', k: 'o32' },
  { id: 'H96', c: 'sp', n: '꽁지 머리 후추', k: 'o33' },
  { id: 'H97', c: 'sp', n: '토끼 후추', k: 'o34' },
  { id: 'H98', c: 'sp', n: '꼬리 리본 후추', k: 'o35' },
  { id: 'H99', c: 'sp', n: '민트 리본 후추', k: 'o36' },
  { id: 'H100', c: 'sp', n: '이름표 단 후추', k: 'o37' },
  { id: 'H101', c: 'sp', n: '꽃 넥카라 후추', k: 'o39' }
];
const HU0 = 31; // 앞 31장: 그림이 art.json에 있고, 첫 화면 후추와 예전 판 기록은 여기서만 고름
const HU_OFF = []; // H30 궁디 팡팡: 그림 오면 여기서 빼고 art.json에 H30 넣기 // 뺀 그림 번호: 새로 안 나오고, 이미 모은 사람 도감엔 남음
const HU_K = { s3: '3판 연속으로 벌기', s10: '10판 연속으로 벌기', d5: '하루에 5판 벌기', x2: '현재 자산을 시드의 2배로', g100: '100판 하기', r100: '한 판에 100% 넘게 벌기', night: '밤 12시 넘어 한 판 끝내기', noon: '낮 12시~3시에 한 판 끝내기', ext2: '30봉 연장을 두 번 한 판', dec: '12월에 한 판 하기', sn10: '간식 10번 주기', sn1: '간식 처음 주기', fat6: '하루에 간식 6번 주기', sn30: '간식 30번 주기', sn50: '간식 50번 주기', gold9: '금빛육수컵 아홉 맛 다 주기', smilk: '우유 주기', spotato: '고구마 주기', sssashimi: '연어회 주기', syukhoe: '육회 주기', o1: '범블비이이 사기', toy30: '장난감 30개 사기', toy40: '장난감 40개 사기', toy50: '장난감 50개 사기', butt10: '궁디팡팡 10번', hug10: '안아주기 10번', love7: '사랑한다는 말 7가지 다 듣기', o21: '방석 사기', o22: '숨숨집 사기', o23: '캣타워 사기', o24: '곰돌이 쿠션 사기', pl6: '쉬는 자리 여섯 가지 다 사기', o25: '뼈다귀 쿠션 사기', o26: '고기 쿠션 사기', o31: 'HooChu 모자 사기', o32: '귀에 건 머리끈 사기', o33: '묶은 머리끈 사기', o34: '토끼 머리띠 사기', o35: '꼬리 빨간 리본 사기', o36: '목 민트 리본 사기', o37: '빨간 목줄 사기', o39: '꽃 넥카라 사기',
  toy20: '장난감 20개 사 주기', g10: '10판 하기', g50: '50판 하기', r20: '한 판에 20% 넘게 벌기', r50: '한 판에 50% 넘게 벌기', s5: '5판 연속으로 벌기', bk1: '처음 파산하기', l20: '한 판에 20% 넘게 잃기', back7: '7일 넘게 쉬었다 다시 오기', luck: '판이 끝날 때 가끔 깜짝 등장', pat: '첫 화면 후추를 누르면 가끔' };
const HU_PRI = ['r50', 'r20', 'l20', 'bk1', 's5', 'g50', 'g10', 'back7', 'luck'];
const huOf = id => HU.find(h => h.id === id);
let ART = {}; // 그림 묶음(data/art.json): 파일 수 한도 때문에 한 파일로 묶음
// 새 카드(H32~) 그림을 아직 안 받았으면 빈 그림을 두고, 받는 대로 바꿔 끼움
const DEX_GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==#';
const huNew = id => +String(id).slice(1) > HU0;
function huSrc(id) { if (ART[id]) return ART[id]; if (!huNew(id)) return 'data/hu/' + id + '.png';
  artNeed('dex').then(ok => { if (ok) for (const e of document.querySelectorAll(`img[src^="${DEX_GIF}"]`)) { const a = ART[e.src.slice(DEX_GIF.length)]; if (a) e.src = a; } }); return DEX_GIF + id; }
// 나중 그림 묶음: data/art_{이름}.json을 필요할 때 한 번만 받아 ART에 더함. game=매매 화면 후추 움직임, xbg=12월 배경
const ART_PK = {}, ART_AB = {};
function artStop(n) { if (ART_AB[n]) { ART_AB[n].abort(); delete ART_AB[n]; } } // 받는 중이면 멈춤(다음에 다시 받음)
let artGo; const artOk = new Promise(r => artGo = r); // 후추 기본 그림(art.json)이 끝나면 풀림
function artNeed(n) { return ART_PK[n] || (ART_AB[n] = new AbortController(), ART_PK[n] = (n === 'title' ? Promise.resolve() : artOk).then(() => fetch(`data/art_${n}.json?v=${APP_VER}b`, { signal: ART_AB[n]?.signal })).then(r => r.ok ? r.json() : Promise.reject()).then(o => { Object.assign(ART, o); delete ART_AB[n]; if (n === 'game') artNeed('mov'); return true; }).catch(() => { delete ART_PK[n]; delete ART_AB[n]; return false; })); }
// 후추 할 일 자리(밥시간·햇살·놀이방처럼 앞으로 넣을 것). 지금은 비어 있음.
// huAct({ id, at: 'home'|'game', pack: '그림 묶음 이름', when: () => 조건, w: 고를 무게, run(done) }) 로 넣고, huTry('home')처럼 부름.
// 한 번에 하나만 하고(huBusy), 후추를 끄면 아무것도 안 함. 사 준 물건은 prof.own에 두면 기록 옮기기에 같이 따라감(prof 통째로 옮김)
const HU_ACT = []; let huBusy = null;
function huAct(a) { HU_ACT.push(a); }
async function huTry(at) { if (!huOn() || huBusy) return false; const c = HU_ACT.filter(a => a.at === at && (!a.when || a.when())); if (!c.length) return false;
  let t = Math.random() * c.reduce((x, a) => x + (a.w || 1), 0); const a = c.find(x => (t -= (x.w || 1)) < 0) || c[0]; huBusy = a.id;
  if (a.pack && !(await artNeed(a.pack))) { huBusy = null; return false; } try { a.run(() => { huBusy = null; }); } catch (e) { huBusy = null; } return true; }
// 켜고 끄기: 끄면 첫 화면 인사 칸·간식 주기·매매 화면 후추 버튼·돌아다니는 후추가 숨고, 그 자리에 스위치 한 줄만 남음. 도감·자랑 카드·모은 것은 그대로
function huApply() { const on = huOn(); document.body.classList.toggle('huoff', !on); const c = $('huOnC'); if (c) c.checked = on; $('huOnT').textContent = on ? '후추와 함께' : '후추 쉬는 중';
  if (!on) hw.reset(); else if (G && !$('vGame').hidden) artNeed('game'); }
function huSet(v) { set.hu = v ? 1 : 0; save(); goStop(); huApply(); if (!$('vHome').hidden && prof) renderHero(); if (G && !$('vGame').hidden) renderTab(); }
// 첫 화면 버튼 아이콘 넷(도감·자랑·자산·의견). 후추는 있는 그림(H2·H10·카드 웃는 얼굴), 의견 버튼은 HSMILE을 fillArt가 넣음
const IC_IMG = {"h2": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAdlElEQVR4nO2da5AcV3XHz87MTs/OzE7PerUre4WxZFZrUKC0iQUuEkB+BTv5kBRV+UCRwoa4QvhAqDyKolx58iWBJHKlijiFkAHZOI5DVeJQIURAUWIDVJEgwapwQFkvkYgi2dIia3qe27PzyIdRz07fvjN9+3kffX5VKmlaPd23e/qevud/zj0XAEEQBEEQBEEQBEEQBEEQpZni3YCslu/P6mVP36kZFWibTe5tVw0/vwUAwPVrV/C3kJQU7wb4wc9DiiCIEykNAIIg4YAGAEESDBoABEkwsYo384tLfXLboZUV6Oy0J34vM52FH25suB4fxSh2WAW/lQP7bZ9Lug6n19aYdBj8PcSH6wigZlRcOz8AQD4/E0NrkLDQshrvJiCMcHcBMtNZ3k1AkMTC3QAgCMIP7gYgneLeBCRkzLbJuwkIIxneDWCh2WzB3oUF27arW1uO/Y4dO9b/0fkNuGVOh1dvGAAA8NSJ4yhEAcBzzz3fX1//HgAAvHrDgGee+bxjn5UD+8GoN0AvFsCoN6jHaTZbsLx80LZtc/MlTM6SFO4GwDS3Xffp7LRBLxZs22gG4M8+ccz2uWZUArVNFU6d+kr/1x95v20brcOWdH34b/J+W9B+C0RelB5/41sJQSbD3QBgFCB68gV8YyN0uBuAKEEXIHxYDTbeezngrgGQiUDXLv4Y/uXJvwQAgFarCcWFJQAAeN+ffNy235HVw45j0TLUslrekX2o8lTi+cWlPtn5HnzwnY77Qrt/VcNwbPvMRz5o+5wuluGXH/1NWNz/usBtRfjD3QCQXKrU4Dvf/iZMT1l99HuwvPJ6x360h5WEpgGo/mbau7AANaPiqn+w3D8AgO+f/ir0tPzw8/LK66HST8PihO9oWQ1qTEdHeCO0C7DTH7y8s4W8y56Ixe37lng3AfMAJEI4A2C9uXb6/eEooN1ocmyRXFQNI/Loh+qjqCQhnAHAhysYo7F8BHFDOA3AYlcDGHDt4o+h0k8PP5PTVC1GDUgS8wCazdbY/3Mzrka9AeZPX7FvPHKn5zagBiAPwhkAWqfd3DgPz37so0MtoN1owmOffNqRkXbf0aOO755ZP+c4fs0AJSIDtAjHf3z3Px33cOXAfshMZ23Tqmki4Kk//yhsGVWby7W5cd6xn5thRQ1AHoQzAOMYfRAtcZCEfKjHDYfJB1hmt4NllDPI7weoGpNrL1y+8orjPpMjMUQtpDEAo4w+lKOTVjBHPVyw86uPcCIggLcHDzs9gvhHSAMwbog/DjQC8SKzy4TYkdIF6Hc6w39b89dpRqBqGHBoZWX4ubPTphYYHfjRZW9WR1AeuPcoXHvlKmi53bp8ly5fcbhKT7z/1+An2Rdh58UMTL+xAzsvZmBz4zyT3++mO2AUQB6EMwA1o+L6AE5ldpvt9vZnKTqqEkalAqa5bauzQCvwMRD7MtBqNWH7+1nITe/+H4p/yUE4FyDq2H3SDIIbmZy94vL01JRr53dzATAMKA/CGYCaUXHVAEZdAK9g/YFddvp9yHS7oE0N7mmrNYj/b+90Jv4GSUywUhXhDMA4gnR6xI7lDlhvevNmX7dGA7npDLoACUE4DYDGoZ/9OfjQ3zxj2/b4Q/c49nvsyWfh7tXViccat8jIuNRiv2Sms5G5G9axNy5cZP4OqZX87bdfBAB7HsVnfvvRYSLQJB0AowDqIIUBYEWkoWmUWkOYxx4nopKdf3unA7npweOCUQB1EN4F6Hc60G40x5apRuLB6vwsoAgoD8IbACvkx5Lsg0PT6NjeQQ1GRbi6AGEP2UVyAVRhe6cD2k1vwIoSoKFVB2E1AMvnnKT+k28l1gdTlQc4yHVYGZQk1j1NZ9LQ7XSHnT83nQHw4AYgciDkL9rtdAFg8DD2O3TBy1KxR3GLAAAM0oNZ9pMB2nWMK/ZJ01DIbY8/9yXopvrQaQ18+NvvugEPFu4GAIApJRKlERLuBoA2ndd6+1g0Or2J3yO/j/jH6vwAAJf+ew46d9WgWJ6HbQ+RB4wCyINQIuA4pb/Wx6SUOOj2nIY2U5j11PkRuRDKAFiMvv0BAGZx/MmNTsP+Ln9lx/23wDCgPHB3AWjYYs43/z0qWiUpJ0DLZMCMKQ2almCUKczCVGZ3/gQaY7XgbgBIv31WL8NjTz7r2G9U8EqSrx9W57fu2aQUZdKw6sUCfOiz/+TYb3n5YChtQvjD1QDQwliHVlaGBTu0rAZm21QmbCcCXtKIjXqDWkB1fm4Op1UrgngaQGZX8ENfUkyw86uDcAYgn83xbgLiAq4+pA7CGQDZwYIjA9cNkQPuIiDArsJv1BtUhV+mHP+whsealrPV9ROFPQt7oWoYEyMx6LrJQ6wZNvOLS64xpJpR4Z6qG2UxD9kp6TqcXltzNco1oyLlcmtJA10ACtj5g4EugDygAYgRLSOExxU56ALIAxqAGIkrow9BWEEDgIQOugDywD0T8L6jR23bms0W+uCSgy6APHB3SscVsEDkBesByAN3F0DTMPNPNXAEIA/8DUAO/UUVkSl5K8lwNwAioHJ9AR7XpmU1nMEpCdw1AL94WRaLBZFqDIh8bbSiqmfX121vfLNt3vxctmV+Xr92BTMDBUO6EUASJttgGA2JC+kMQBJChCiiIXEhlQFISiotjgCQuIi1R9GEIXPb/W1nK0Bxc/+wRaaSrkOz2QIAgHQqFetUXE3LQbfXGy5dnt66BLWtSmjH37hwEY6sHh7eay2nhZ5/Qf4eGAWQg8hEmayWd0z9JcUj1mm3JV2HM+vnbNve9Yd3AgDAdsNpQPKpgU7Q7LG5C/lUFv7x2AXbtrimJZMCGgDAu37vEGz3DcinsszXMI7clA4vPPHDYX1FiyOrhyNNwqJdF4qA4hHZCIDlDRDYn2/mIDflTCTq3TQ9uakZpsNs97qODsLjDTbahtyUDr0+/RpSUy3o9dmuDeDm25m4HpaRF6I+UmkAYZKaag3/zqXaQghvtDa0+13HNi+dHwCH48h4pDUAqVawBSqsTtTrz0CvPxOJ8Ba2aGkZLa9gUg4yDiFldUv0azZbkO73QC+XHfsU83MAAFBv3oBefwZSUy0o5ufglsXXTDz2q9f+D+rNG8PP1nfT2Q4A4ZEErctHzv+35j14SX/OpQaNGlzbsuv+Fy9sOlwE2ghg8da9YFQqtm04EzN5CGcAaIJf7cwZeORjP2/b9rbXpW/+a8/Nvwvw7nd9jalW3fMv/CKxtQC9D+x2mHa/C3uKBfjuP9S9X8AEtJzmuLYP/dX98NN6A7JT6eG2BxdfC9lbrw/bBgDwwNF3w50Hft/1HP9z4Rh8fe1527bqwzqUDu0bfk5NteDkH3/Rca8GwiAagCQhrQsQJdmpNFQb8YQBq41t6IHd0OSXZkM9h7bXPh/Aq4aAqAsagATiV0tA1AMNwBjajUFCEA/SMy+Herxbpuaw0yNUpDQAtNCYTMd3o9u6LdTjvdq/gcN+hIpwIuA4SoXcUL3PQrCH+a333A8AAJnMQHgzqiZ868enh8fPTQHMmHW40JsLdB5WBpmLu2/o0r483LV0f2jHn9lzOxTzOVv0A0EAJDIAA9V/j+t+bszqZXjjGz4BALvx8Vm9DH/xxGtg7nW7b95WYw7OfacJURfy/pXVn4FK7QykYQ5mCgOD9MLnvwzPntwa7lMzKoGSeR5+0x5oNboAMDBoXbgBJwO0GVEHaQxAFEzqVDOFNGg5LbZJQVbnpxFGJp/9+HswOxABAEk1gLDJF52dL5PaH39DYgSzAxEANAAIkmjQAEwAZ8whqoMGAACadb5hPwThBRoABEkwaAAAhqW4SLq9XiznT0M8+QYIQpLoMKBFs9mCaW3asT2fn4lldlwXbsBojsPLr6g5I29+cclWxKFmVKBtNrFMGEdwBDABXiLgbbeqv/YBIgZSjQAG2WwDxiXOjMa3vSS7pGHOdvx0rRZbIlC2dhe04Nrw89f+9RLUjO1h+ydlAlr/5xbXH722bfPahD2RJBHZ8Isc7gEArBzY7+tYVpEQq2yX2TbhxMk3u37vrffcD3csPW7rPLSCIK1GFz7yu/9l22a2Td/tnQS5Vt/m5kuwZ2EvmG1zWBT0yY8/PFIQZACtIAjLPQAAW6EU6x7ese+2YXvclg4r6bqtgrC1OlNnpz2s7Dy6raTrcHptjak4C7oAfPE8AqCV+2aFtlCll3XrvBbutCb7eD1+lAtz0K7XOq/1d35pFjq96479woC8h27336g3KL9bg/Lv3W0qL7aqGr5cANXyyGcKaSjrBlQM3X1nxBWRFlpFJiOtCKgVwntLtxpdR+cXfXmuoO2LcpFVHAHIg7QGIEzStUXHNhHWCZiE6O1jQbWRpIz4jgK4qc5h/7jk+d6y+g4AAOh0Buq25e9bnwEAspl56rHe/gt2EfD6TzNgtk859stMZ8cmCbnhZdkt8tpWDr4B5vccBIDB9TSau1UJRlcPIgubWIzeg8F3v+Y4B4/y3zgDUTykiALQ2Lhw0df3akYFlpcPOraTfqtRb8DVrS3HfqwEuVbaunpBiCKa4QauDSgHiXMBxnUsVf1W0bUMhC+JMwDjUFW5VkErQKIDDQCCJBg0AAiSYGIVAWkq8N2rqw7/m2U4rmk56PZ61MU7aNN4LdXbSl31A014rBkVuHt1FTLTWUinUtDt9UJR2Mk4fT4/A82mc3GP0eu3rttqRzqVCjyXYePCRV/qPU1rQRFQPGKdDEQ+FEHCQtaD7bVsd5DOOWlSTmenHWoJcbKd46Yl087ZmfB/fsB4vbpwdwFUVd9VwKg3MIqgONwNgKrqO4LIAHcDgCAIP6QqCILED5lHQNNtUCOQF1/1AML+wdENEBO9WGD6bVhTl7EmoHhwdwGinJaKIMhkuBsABEH44csAkKGhIKEiHtNSEQQZEKv/Nb+41B+dzw4wPjswbs6ur7vuY2X8jdYI0Mtl+OcvftH3eZeXDwqjgbDcAxo0///vnvkcPPzwQ+jfC06sUQCy8wOEmx0YBFZhs7PTdmTlBRFFRen8AOGq+a++eiO0YyHREasGIPvUVMxaZOdH58/zbgLCAIqASCSY203eTUAYQAOARMK59R/wbgLCQKwaAG06KC2xiJx2a025RaJl78KCY5vfuohVw4BTp77St7SAW26ZQ1FQQLj/ICyZhWgA4oGmcQQpjEqC9QDEI7EuAGYgIkiCDQAmIMUL1hUQk8QaACReZA8Bq4oQ04HJ5B+aJlDS7Wv3eVl5B9l1eax6gfn8DFQNY7j0N3l/LWgaAEuyFk4RlgMhRRlaQVGSQysrOIxnhDWBiUXwswTZScfUiwXmKcIoDPIFXQAkEEFSmVEX4I+0BkCVt7+WEcIL8401EvBjCNIZaR8/ZZD2F1AljGd2wiwm7h8ek5Jo6xwg8SKN/0UrJ8WCm78KAFAxqnDHvtt8ty0O/E5EqhhVMNsm0/3ykmw12h69WICSrg87dGenDZqWAy1nH+KfWT9n+zyuTVgmLD6kHX+yCEysRqKsl4I1RmDKegmubm0xq/J+DQ0ZlTHNbddViWht4jUdPKlI6wIg4qCKO5ZE0AAggVFFkE0iyhsAVYp4iFQ5iARHAPIirQaAiIOXEcCkBVYBBrrAA/f+av/+B+6DRr0GAAA/Or8BT504jsJgBEhzU8kowMqB/WDUG9Q3oypv/SjQiwVb7N66h6z3zFL8q4YxfPOzGgBauvHptTXMGOSI9CMA7OzeGL1f1r+93EOj3vDc8S1w/oZ4KK8BIOGDop86oAFAkASDBgBBEow0wgopAtIKWCLsiBxWxKnE8SHtCEDkBxhBZEFaA4DqP4IER1oDgCBIcNAAJBB0nxALaROBbt+3ZCso0dlpQ2Y6a/u7pOtw6fIVjq2Mlvm5Odv1AoDjHoiCl/bc8+a3AABAPj8DzWYL8vkZRy0BgMGiMuQ2kWoJ0NrHQpzXIK0BAHAmpFifrb9VrzhDXu+4bSJAtmeSQbC2W8uwk8uxW4iytPwkvFZHjvsapHUBWDq3aJ0A2QV/GzGQ1gDk8zO8m4Ag0iOtAWAZAeA8dQSZjLQawGBlm8nDyHRKWvuGENB8YxlWH3Lz6clrmNXLcP1aM7oGEQijmLpBpgIfWT0c6vTSuBKLMAQXHhsXLrruUzMqsajqtKrVVpXlSc8W6/LrUaU94ysywci+KInoGPWG64uFd+QCn4AEI8qiJElDpFEgjgASgN83vQoiKk+dwOroerFg6/QizWPBEUAMWD8+rx/e75s+3e+ByGMEWYRBWu1KUYwAGoCbxDEs83MOTcu5rrATFaK7CLSlzFiEwbiZVHSVXLpOLxao10BLKx5EDIKJg+gCCE5YnR8Fv/ghi66OugTkPm7M6mXHnwfuPRq4jWgAEoLob3M3VNAjwh72G5VK4GOgAUCkwO/cARFLx5EjAp7guBBBQoAmSLotWjNuRMAqbupl5zavSGsAVJ/qi4TD1a0tapZe2NmB5PE+dfzT/T/4oz+17VMzKrC8fHDicYx6g7oPLWMw0S4AzgYMjgp+NRIMaQ2AuW3yboIUaFpu7P/hnPzoKM2WmPbjrQNIawAQNnjlECSdaq3KtB/vhCBpNYBur8e7CYlgdARhmtvDlYFFhRTQRMwMFAlpDUA6lRI6TTUIWiYjTNz+B+fP2z7vXVjgPmydBJkdaNQbzFNukwi6AAIiSuenUWvUeTcBuUkYYUBpDYCW03g3IRFoWft9ni0UObVETYKMphIdBkTiwWxjtMUPblGAMNyo2+94beBjSFsSjJYtRZsdhgSDnJlG0wDOrq+7HmdWL3P5zWgawLgqPHGVDiPP75YcBEBPBKJdxyOPvBeeOnGc+TqkFQFp6i7PqbNJh0Vtp+3DYwUjWjviLM01ev4g5w0jwqGUC4ChQSTJkHoNC0oZACwDjpCIHLIUAaV6DEYGEJnhYayUMgBI+PgZViL+CJoWnM6koGqwpSBbSCsC0sApwsGgPYBkGPDq1pZDkaaJUawLt8QhAK4c2G/7XNJ16nLjIkMrbBJGhqNSIwDUABAaOO15PEr1GJ5RACy6KS6qTnsmQ4jdTg9KOts0ZAulDABPos7fx7cY4kY6k4KdnR1P35HGALAkTPCy9HG8/b1cGxqL5NLyqINJM25tm82p0WWTs1q+T4pP47LKWLLNaAIYa1gmyNv/7Pq6Q0QjRSuvRG0IyfaRVYe6vR5WbOJAs9ny7AJIYwCCIJsPKHrRDRJa+rW4E5rVJfGZgKoQZjgTxUm1CDtZSCkDoEoYMMyKxyIXF0G8MylZqOxx+A+gmAFQJRUYE5oQv3jNBFTKAFy6fAWMemP4Z+PCxYllsUcZHVqNLudN/lEdsuSXltUcf5B4oT2bNK5ubSVbBKQVfvBSH4C8ubRUS5Vnl1nXOzoCCRqRYEGEIqiDSEzZVnQm6NLbYcGynBjAwHVM9AiABs+YOApwdMj7wrvzq4KfMKDyBoCnMIgPNh28L2x4HW1qWQ1HACRhzg+Is2wUgvjRnBKtAdAIMwloVi9DSdcd26uGASVdB3PbHEYims0WdfQhSqRC03Kg5bRhxh7WUkwmyhuAsCHnkVtLPocZIYgjc/Ha9euRnyMoUYmDVcOIbH49T8p6CV0AFcDJPAOSohX4jSyRc0j8hAHRAAiIbHMXZIM1NyQuwho94lwARaDpDEh4qFo+Pp1JgWl6m4WJBgBJHDxHWGFGkmjH0jRvowAUARNKxaiC2TaHw8bR4p+qhzs1LQcQcVr3p45/uv/hD/+OY7u1DNio38/iAmxuvsR03kRXBQ4TmjCzuflSKMsxuRHHZCCrw492fNZKvrIThwvwwd/6wBRZtGbUsHr1+1meu27H+3Up7wKgoo6QqCqypjPeu7PyBsDtx0YDES44/4EfzWbLc6KZ8gbArYOL+DaQubBJUmL3ouK1FiOa64DM6mWqQDNuzXdy3/uOHnXskwQ/nCeDl4K4tR30YoFJI/jkXz8B73nPu21Tlr/whb/3dC7lDUAcb3gvwiC5b7PZEnIUIhJhpwSLfr9ZBcJqzZviT0PesSaSGMJ2K0TTffymAu9t1wKfW3kDINqPTRLl20ikaxdJHBRtBOA3FfhqdjbwuZU3AKL92HEi0rWjOCgm4pjliGBZFWgcqtT/S0IxUxaMegP0YiESEXB+calPZlDevbpKbYNIKG8AkOjRtJzQBUWcRTWj6YS0rD/ROjyJ8i4AEj0id36ejOv85MiS50gTDQCCxAxpGHiOEpQ3ACIJYbLDK6ogUgRBNfDOIg6sjk4aT17GVIYIAm0KNWtGH+17JLRs0zNnzno+NgkaAGRI1TAcIpkqkZCwePR9v9H/0pdPObbTioz6HdpvXLjo2NY2m45Vip46cdzX8UdR3gVAkDB55crLvJsQKmgAkFBR3V/Xy2XeTQgVNABIqMjgrwfhZcVGAIHN9fziUp+llFRmOgv5/AwA0Ke7khl7bvufXV8HALvvRVvYIUgmYBDG1XC7581vgXx+Zlj2K462jZYyqxkVT7MXaX6syLpAmCG1h975S/1Ll6+AXixASddBL5fh699YG66YLHqSDwuBDUDNqDhWy4mDPQt7Yz+nF8Z1ss5OG6pGvAZptC1x1DRUBeu5tl4sVgFVFTq+hfIuAOYBqF/lNy5GqyirgrQGYLSaLYIg/pDWACCIisStr0QWswl72Dmrlx0Cltk2odaow2yhGOq5ZIa2rBir309+1xJQR1OALWGWhEcdw5KuD0uqWcudh+2fk8/x3jG1Hv0yqcPH4bp5MgDkQgfjqBkV6lxov2Sms3D9xg1qthXLd2XTAYLUwAsiyPr97gP3HuViAC5dvrL7IQJhbu/Cgq9njhW9WICz6+sOA3392hVH1l9UeHIBeCnIsnXgoKgeS5cFkcOdYSGFBhBkFlrSjAcPjErFdR+R6hOKggjhxNgMQJAUUezEYsOSHivSbxj0zR7myIB3XkZsBoDXsBbfPNHDMgIQiaBv3rDe3CK4GIGjAEdWD1O3k6JQSdfhzPo5m7JJEwotwQ+JlnG/mx9Or605to2mHluwCsNRD431YoE65dZK8Y2qHVZKthXN2tx8CU5+7rOO1X3iJLAB8LqyjduQJ+yhokhDT5EIW7Uf97t6HeJqWi4SRZ+FuHxy657M6mV4+uTTsZxzHIFdgCAdLI7hOboActHteV/jHvEP1ygAvp2TA2sOvfVMiOAfhw1tNMS7voAUYUAvkA/auMw1RGxECJGFDS2zj7eAKm35lqtbW47OThNxwvJ1vYYxR0W2OOb+W6ve0Fg5sN/mCoXdDmspdNr5rY5sFcikFcoc3UarmR/UGNQadeh2Bq6FlT7Ogpdz02pRkDzyyHuH/770k/+FZrMFh1ffBF/56r8xnSMKIjMALDcu6A9LzggkV6gJcxjpNYwZdWqsFVUZZdxDOOh4kTZneB63/6Pt41y5h+2YrFgGeNzncbCeWy8WmAzAUyeOO9T+b37rG0zniIpIXABewhsKSAjijUgMAC9xD/19hIR1uJ9UAhsADLMhCBv//s1v9Xm3gcSTBkBTMfP5GUeNu5Ku2/wnFUM6UZOZzkI6lZJm4c0wxDreTBIjLWj/n5nODrP7ZCu/5skA0FYnOb225lojgEUgiQKaUAZAX8XFr5HyUvvAqDcc94JWUZmcIx52fQUA+uoztLb85PLLDrGVjLYAhJsfH6YhmS0UmUW/0Xvi9syS/982m1PXrzUnfucdb38bUzviRLk8AB6ovBgGrfZilG6f7KMI2VDaAMRVpSZpBTwwg1MdlDYASDTIJPxiFGAyoYxdacIHyyyw+bk5328Tmo/G6uuJhLktX3lzkUYALNoN+VzIJtRFSWADQBMGB5RdQx4/3NgIenobnZ12qNEHUigLuqSWCojUea5ubfkWmMc/t8kCXYAxqNqBg8K7hBUSLkoZgCjyyKNGy0W/1FTFqEZ+DkROlDIACIJ4QykDIGvGoVFveB6teBEPw1xHsWZUpIoCkOB8ETtKCSGsKxcBDAqHeO0Y41ZsmV9c4pLj7WUFmTDb6OfexUWcq+qogFIjAC+I+gCzwlONl/3eIbsk1gAkCRFnoSFigAYAQRIMGoCEwMNlYK0EHNX3EQRBEARBEARBEARBEARBEs//A8f7emyBvbGWAAAAAElFTkSuQmCC", "h10": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAqEUlEQVR4nO2de5Qcd3Xnvz0zPTPd0/OUJY8eSH4BtsMrPA5ngwEbbC8Pg712QDHCx2t7iSUZH7HxIAVhE+A43owyJNGJmRkWZMeRJ7LWoBMHE+fABvNwTtYLhOAFvyLJltBII408z+6ufsxM7R+tX3XVr3717Hr3/ZwzZ7qqq6t+XV33/u69v/u7P4AgCIIgCIIgCIIgCIIwZXxsVB4fG5X5fQcmJmSjzxBElEiF3YC4wgu+mt6eXlQqFdx62210f4lIQw+oCwbOG7Ts4WfOTtG9JSJPS9gNSDJmVgJBRAFSAD7S29MbdhMIwhRSAAFwcN9eXbCQIKIAKQATGo3o9/XlcGBiQl7pPA9bt21PbEyAlFt8SexD6RWigN/FGzdZfu7I8WO6fUkNDI6Pjcpbt21P2QmO8iT1nsQFsgAIookhBWCBVCrbOm6xUPS5JQThPaQAPGCxUER3VzbsZgTGyPAeeWR4jwzU/f/Jf91PcYAYQv6XBZlcv5zp7NDsYzEAda/PK4Ajx49BKpWR6exQ/ifZ3z1z7Dn50ndc6/hz/D05MDEhzy/MJzpoGiXawm5AHLnnqnfq9m1/5Dua7TWrVmu2zykITS8ZR4UwMrxH/vmzP8P3f/JTzf5L33GtreAoQ2U1ae7JE9/5ezx26PHY3Ze4QgrAR5rJLZBKZUeuUDPdmyhDMQAfSWJgMNeTE+7PdHaQUMcQUgA+kgSBEE15vuT1r9cdZ3e0xIoTp6c9OQ9hD3IBLOADgCLOpiSM3nqTZt/2R76DM69pjxP4yDIvOA9940HcvGVLpHzg3fd9VUmI2n3fV5HNZIX+/q9fflm5X1KpjIfv/JTumK89/XPTa5UlCSPDe+ShXTsjdQ+SCikADzhPzuBsStJs24VXMFESfqMU31y2S3i8+rtkOjtwNiU5uhcMEv7gIBfAI9iD7uaBjypbt21P5Rfyrj+fpHuRVEgBWODEt6UHnogb5AJYYCcG4CVPfe8J+cMfvT4wE5hN5GGv+fcbsQC8aBPhL6QAQkQUSNty6522So55xaaN65XX+YU8Hvjzv9Adw7dzsVAUznbkA6FE9CEXoMmZm6v38EZj/E5RB0SdslgoUhpwgJACaIBGHvQkQ7GQ+EAKoAGS9KBTVZ/mhBQAATtlz5KY1kxQENASNpVXhDrR5djkWU+u52RGnRfcteMey+uzgB/LbHzPhT247Xff73vbCP8hC6ABkuQCEM0JKQAiUhSq5GoECSkAwjNoVCR+kAIgIgeNSAQHJVxYIKoJuOtqfQDs2y+/CqAeLU9CLQAjjEYEbvvdyzXbm9afpzuGnw7MZxR29XTht0eP0HMZEDQK4DFJFnwieZALQDjGTyXXlSYFGiSkAAjH+J0URDGA4CAXwAJREtAvKyshtCQ6qC0AdcyDvy/BpjQRbiAF4IIjrx4PuwmRQa0M/v03L2reu+HCNUE3h3AIuQANQPnxRNwhBdAAFPH3DzsTlIjGIQVggVf17gl7FKpF5BfykaqOnGToJnPw5bjWrFpNPb1LRC6SaBFVNZQIFCxkARCRQq7KNAwYIKQAiEiRSlPnHySkAGxA0X4iqZACsAHFAPyDD7J2pbPYkCOFGxRkb52DLUbhNggoqpPPE3S5ryiivk9SqYxjv/kxDv3jM8Jje3t6aTTAZ8gCIEKDT7Pu7elVXve3V0n4A4AUAGjySZicff5pZfmx+YV5ADXhn62kcWBiQqaEIH9pWg17YGJC/spX/8zyOJH5rw4K5osFFCV7Pms2k8Xa1avtN9IHFgtF221es6rWVi9jILyr9OIvvq9xAfrbqwCA2Uoa/e1VbL5jR9M+o0HQlJOBxsdG5fmFeZx5bVr3npGfvlgoKoIg+pwdilJRozzCCC46aTs7trsrmNhFb08v2HzCrXeQ+R8ETakAtm7bnnJq9lsJq50A35HjxzgBpCzD6slfAQAynVRiPQwoBuAAygfwnvS6t4bdhKamaRWAmxVoG+2ts5nm7u2N6O3pRXt7e9jNaEqa0s9i5v/u+76qe8/PsfrFQlHjAvg50cgoL8HN9+PP1Ugwk7ei+JjEmlWr8ZWd/w2zlbRmPy0Z7g9NawGwaDMRPWYraWVoML+Qp/iAjzSlAti6bXuK72GCIglugN1hz0bI9eSU/50rC75fr1lpylEAQJt1FhTdXdmmj/rbgf9tVlDL26DMQO9JpAVgNcRH2WXRZn5hHi2ls0pmYEvJm6XXCT2JswDGx0blDbmirrKPmrt23GP4eXXCTxDYmUTEYyeQ52UwM8hJTGx1YLWLNltJU2KQTyTSAjiRdy/AZ16bxpHjx5Q/GvsPh/72quIKsP9kuXlP4iwAADSfPOawyUCozKO/vYpSSw8O7tsrb6YYgOckUgE0YgEQ4cLWBmS9/gqAdgCbt9CkID9InAtACSPxplAtomfwgrCb0TQ0nbCoRwiCzgS0gygoGHabzHATxHSKVCpDys823bMaBIl0AYygwh/eEYTgE/6TOBeASB6iFZoJb0i0AhgZ3iOzXp96f4LQk2gXYGjXzhRQE/7enl709eUwN5dHX1/O92u78eWTmnOQzWRRlIq6eRC5bJduNqBUKlOPHyCJVgCM/EIemzaux5Zb77Q8lhfcINcG7O7K4sxr3pzr1PS0cNKOVwFFt+exUnKb1m/Aiy/9vxRA+f9BkGgXgJHryeEtA801oyyIGXt+Q8LvP02hAADguZmesJtA2CRKKb/jY6PywX175YP79spGcaQ4x5cS6QKMj43K+YW8EgMIY+ov4Z4ozP5TCzUrUc4nmR3ct1cutfRAKkm2lcCJV0+gb6BPeTbDJhKN8JrxsVFZlOTz9b1f05iVohmDfibduF0+TPS5bCaLXLZL2eZr/fsduzD6LlbXtVMSjMUAwuLAxITMpiKz4DGLH/FrGTL4wKXRcddfezWuvOYqANHIWk2kBWBEknzKolQ09fPDKjxy5rVpJZAZ5QxGEawXZ8LPvwbs5ySYHZdfyCsVj8KmaWIABGEFq0PoN1ERfqCJFICRSUYQDLVgqguRdq+c8uwal7z+9YqiGR8bNQwsBkUiFQBV/PUXuwlL6sIq7C+qjI+Nyps2rgdQ8/ulkqS8XmxZ69l1NlywQWcBjAzvCU0JJMYnVjMyvEe2E2UVBQHZgphqqJCnOUZl1NwIfJBBwIP79spAvfxYb08v3nfRCt78sc/rjvUqniG6J9vvuB0bLtgQSlAwkUHAqAyxNAtxVJAHJibkFeiHHMPIF7l/+IHQntdEKgAivgShTA5MTMgtpbOYraSR6ewBUDP3+Yh/M5DIGAARDdasWq38OcXP4NjNW7akSi21np75+owgJopFCbIAiEBgSoBP/BHx1PeekOfm8pqUYC9zOMbHRmWpJGkyRFtKZ7HSeZ5Xl4gNTa0AZs5OKQ/VyPAeOdeT05UJEy3lFUefNwjcTGeeOTuVUkfBv/XQfty4+b9qEmmufd97PWmfyKpQZ/kx4pbA1AjkApzDKDkjCbPq4kCuJ4dcT84X5aq2JPrbq+hvr1Lp+HOQArAgCYt5Rh1e+ap7fy8SuG7esiXFen9m5rOx/bm5YLL/ogopgHNs3bY9FYXJGc0Iu++iWZteVAdSWwDzC/OYraSViH+zBf14SAFYQC6Af6h7d1EevlQqe2YBGL3X7BZAUwcBRagDgwDwBzd+Qv7+T36qOUZUtosf6kpSoNBtrUJRxH9s+AtK5t25JcDkrdu2p4Z27UyNDO+Rf/Zvz+qE9b989Ar5sUOPu2qDCLb0mNeR/zjWdCQFQASKetVfQD8nXl0HkI3MrHQ2XtCFXWd8bFRWt6EZk3/UkAIgQmO2ksYjDz8st7e34+YtW1J8CncQKd3NXi2KYgA2oKnE/tG5shBqoZZKpRLWpSMBWQAWXH/TDQCAqemzWFqRUZYky1luhWoRKBi/H0R8wMofLbdI6FjJmB7TCPmiyQ04RxijLqzHZ6MBJ179D1dDvXb8/UK1qKx2XKgW0daREsaKdn/+j2zNXvUDUgAWzC/M48prrsLWbdtTbDjprh336I7jA14FgQZgP74fwSI7KbZ68q7y9AvVIgoL1gJuxSMPPyxLJSlQRSD67bzK/BP9BvxzsPvzf6jkPbBnavLEpCfXdwO5ABaw/IAolaoOG9arNQo/EacZmJuZAwAlEzHsOpVkAdhEnU1GeIO652f3trenF5VKBbfedlsik7L6Bvqwddv2FCsHxoZAw2oPKQCbsAd067btKVEloWbCjn9v+vlzST9sEhCfCpxU4QfqFgBTAuG2JqElwbxEJOyfOniv6Wfa2sR69Rsf/YJvC19+5qlhlItik3ppaUmzrW7f3970ZcfXuuBDb8frPvR202O6OzL4x21/rdvPj6g89I0HNWPxfscDvFoLQhQI/vrer2F+YV430UhdU/A3z/0mUguDkAXgA2YC5xfloqS5bltbm64dapaWlnxtV1EWX9tIAeYX8li/Yb1v7QmCyROTyPXkcCKf1aQ253rqCi5Kwg+QAnCFlXAZEeSy11bC7zfLFWeVmZkbcHDfXnm2ko7EqjlOyfXkYtduGgVwgV0BCqLnTxJsbB4It1R2M0FPqAVSqey65w6ip1XDFE7Q122E9etqZn+lUkHnygJmK2moF3aNE0GtLOQlpABcYtcNsLIC7KQZWy08yd73QvA/Mna3zn9ft2qV8pp977mZeRTlJY2pnzrjfHTg0osGUCgyH3kAK3P5WApSXCEF4BIrYfvV088BAFYN1FbwnVnUC/pHxu5G34B2MopasbS1taEjm8E3P7xLc8y7Pn+zZnuguwP/9qPnlG25uoRNb92kO7cd1ELd2p4W+vInfnUEP3nggOW5RFmGfLbcpe+4VrN97fvei8cOPR673j+uUAzABXZ9+1S6DTOLZUX4Rb290bmYIjAa2gNqgi5Xl5Tzs22vEAl/EO5FFMbH3RBHt4UUgI+ohdGpYDoZphMJvpven2g+yAVwgVkvyMcGnAg+/1mmBPhApJ1zzs3Me6oE1G3rfOaEZ+cV0dvTq9TxY0lCcRteiwukADyCCQgTkndco8+U+/lfictaqT/721NTuvf5ICCLK8hrupR9r1s7qLMY3JjrT93+V8L9mc4OxYXJdHY0sIiq+ezD7//kp+BLsBH+QQrAArtDgLywORE+ddCPp7U9rdunFny31zTC7Puy9/wslZ7NZKkQa4BQDMAFbW1tOmF1k/ST/612ZVqRAGdT9pSCGzqy/hUE8ZJsJhvbwGDUIQXgESLhZYrCSjmYvS/KqW907J1hNsJgRtA9NFkE/kEKwAI39QDVQq+OC/hFI0ogLvT29OLgvr2xsgLiYLVQZNWCTK5f5v3iK0e3WU52+cUX/k7Xc31k7G4sluu97nN/+hjmp82z3qRSGdeO36Ux+3+0fUx33JWj25TXy5UqXrd2UHg+dZCxtT2tO5f74J6/qKffSqUypPys62d3fGxU7u3pVarx8FOE7UwPFpV145OcLt64CZs33xTp/AAKAlog5WdT0jkZfep7T8gAMD77M8vP2TFbz8uswjzspb3anV3nZBae0xl7SSKoUlxRFn6AXABHfPij16e8XErqrCRYYshn1JaEV8HEuBFkTkHUZzWSAjDhyf0jyo/3yMMPK69b29PKn984mYlop0dfrlRjL/iZzg4cmJiQ4+BjkwUQY667ZSjFlIBUkjA+Niq3lOpDd26EyS/hMxsZ4EcZ2LGiIca40NeXQ397NfKBwahbAJHWTmFzYGJCvv3Oz7qqByCqG8hn+Z38ix/oasuJgnBvvO96zfaFr9ugvGYjDPuuv89VO+OwqOlioahrl6gmH7+wq13cBAFF8G1iQcAoVwoiC8AEv5eNaiQGEMTwYlSIolKyS66nZqmMj43KUbQGSAGY4PfCFUvlyD0PhA/wKyJHCVIAJmQ6vUmVDaI2YJAFRwnnRLXKESmAADAy1d2ur9cspn8QPP2jH8pSqQz25zX5BW2Js6i5AfENAweAkQsgCtRdPXqn4XnYdN/vb/26pqe2m3X30899S7MtCjDy+574zF8KFUwcgn52MFjUVCNcdoKCV135AeUYNqKwbdf/0B3XyAKiuZ6cogSiNixIFkBAUInw6LP5jh0pP/z1/EIeuZ6cbgm0KEAKwAS2lrwdzAScmezkp0cfflkvL4ii4DNIAVjgpdD64WMS3nIi769LFLXsRbJLPeLVX7yk2d7w1os1214G7vjagW1tbbrrE84ZGd4jO7H6ePi4xGKhiJ8/W5s4duTV4wCAzZtvAlsW3H1LvYMUgAtEgTO+Tr7VCsJm53KDnTr9Xl4vbETf40wDc6u8iM7zbVosFHX1DYd27UxFKX2ZXIAYIqo/SO5FYwzt2pnK9eTQvXLK92ttvmNHJHp/gBSAK0TFIHjslAIjwuX+L31F0xPnF/K+xwCiBj2hFogWB02KGd3sdHbpMz35UYBGFoc1Qh0IDDsWQArABLYohR34RJG/venLymtmnr/pDW9w1Q7+3H+3+X7dMW7PnST4IJxUKuvKuamTg+Zm5nDvrt1yZ0cHOrsyyPXkcN0teoE8VxHKkxmDPEwZhKUIyAUIgExnB+UAhIDZPVcH/UrlMjqnX0R+IY+R4T3KrL3xsdFAio6EaQWQAiCakqFdO1ODy/pVmNh7I8N75KhO4PESUgBE0zLVOqh7zefqh+2j+w3FAIim5/7hBzRCfu+u3fLczBz6Bvpw767dMv++l/S3h1uZmRSACfmFPP7yz/9UmcwB1H4wO7PFvAoSifDz3HYRDYXaGR0RlfJSYzDLz9a5+WOsEoMGl6eUnv/eXbs1vn5nRy1+0DfQZ3ldNzD3YmvIswNJAZggmroZpSwuojE+O/KQ8vveP/xASq0E+orHUOq61JeJPFFyK0gBOGB8bFSe9bdMIBEyLDA4l92EzpDbEgQUBHRAlDQ34T3M1y+tvlRJEkr6SAApAIeQEkguDw7dLk+1DqJz+kWUCv4WhI0K5AI4oNFpnHzgLK4pxYuFom4hzBraAJ7omCADmHbKhgH17EAWEJxqHQTKZdz71T9JvLInC8Ah6uXCiGTS2dHhW/Q/apACcACZ/8lmcHkKre3tmn1Rq+LrNaQAHDA+Nio323TRZqK0+lKslmqVe4Z27UzxuQFJhHo0F/BryQH2fNukxwB4nzvsGIAoWUnUJqvy4QcmJuS7dtyj2Wf39+av53b9Qr+gIKADGg0C6h8+e+sC8LjNwvMb/vtFIWPRClElJV7B37XjHlcKPg6QC+CAsPO2CX85MDGReJOfhxSAA6K8yCNBuIEUgANoFKBGFNwNr1AXDbl5y5am+30pBhAgfJAsX9Su3ZfLdgGw9iXPvDaNbEYrhEEKpVH7jGbyxQUnMR7RPcgXCyhKRWQzWRSlIq5933vxznffAgC4dF0LFlvWYvLEpAxEZ41AUgABop+uqg2aFaUiRIFBEbVjw6G7Kyucaht3y6BRC4/9JurfhtUVePHkCoBJPJM+hSuqaxtqp5eQC0A4Jo7RbjvwZcI9OaeqmEiuJxcp4QdIAXhGUoWC8I4oLhFOCsAj4m7+NivqPAA/Jv/cu2u3zAt8lNKLKQbgAoNsLsd140VBMzsZdkFjPPsv/mQ6O7Bp/ZstBdKphccUi6ieYJQsAFIACaEjk0FZao457HFAtCZBlASfQS5AQiDhjyZRn1BECoAgfITVFYhi7w+QC0AQvnHi9DQei6jgM0gBRAy7gUFCT5BDsaLfZPfn/whAvbd/5qx46bEoQS4AQXiIH+sI+AlZAIQl/JwFQkxU/XwzyAIgiCaGFABhSZgTj6KKqJJQHCEXIERE6cNRnFPAprc2M3zQT8rPpqQELBpEFgBhSbMLf5IhBUAQTQwpAIJoYpo6BvD8U3s1edq9fQOYn5sBAAwOnA9pRVsFONOS1uxj2+v/0y2xG/4h3JOUACDQ5ArghSe+Yvyeg/P809B58qf+puHmRIIjx4/p9tnNTvRz4RM/g6N2Mi2jtqCHV5ALQBAWJKnH52k6BXBw317Pp2cW8iten5IgAqGpXICD+/bK6fJJHBrdJReLJeDw/rCbRBCh0jQKYObZx+QfPLYbLISXBvDxz34ALb0Xa44r/PtD7i7w7YaaFzvsxQXCLWVWqBYhV60NvqT693ZIvAJgJr+0UkWbNKd5TyP8rV1BNosIgMKCvUlMj47skAHg00N7m04RJD4GsPmOHSmgNmRnynKh9kc0FdlMFnNTi5ibWgy7KaGQeAUAAOnySd2YPkEQCXYBntw/IgNAZXEaxWJJSfAhCDVFqYi+wW4ANVcgm+2sv1csAQDmphbx2ZGHEukeJFYBlP/lAeV1BsALh4EbvvgZzTGuA36EreQZO8cEvebBN3+/ot+pGg1Shwwzqv8PDt0uJ1EJNIULQBCEGFIABNHENJcCoKE+ogHYcGGSSGQM4NGRHTJl+RF+cGh0l6IEbtw+HPuYQCIVQDbbCZGqXpl5TrPdvto6AFWZ1geynvpht2b7/x4F1qyqWxdBrhTcaBDN7Sw7N9ctVOvXspOh5wW9q7Vluleveg0AUCy3Gn4m1XMJ1mdf1uz7+IcWcOSFZe8bGDKJVABGSK/8WLPd9bbbLT9TmdaPFGzbrxeaizd6E822Ezm3s/Kwl9fjj1mzarUrJdcNf2sg8u38yR9XANSGf9PpWmddrdb+D8B4AtclVywAGERrJqPs+4cHf6g55rLr/wTAI403OmQSGQNIgmlGNA4TegCoVmVUBVZHOp3SHGeX2ZkpjTsQVxKpAAjCLiKlYJeTR+O/ZFsiXYAHh26Xkf97zb6lTB+A5sz3JswRKYHWTAbLkqRxA9Ssaj+JV/7jp7jn+ovkC19/JQDEMlsw8g3+ztYB38ysq67W7zv5qvXn3vdn7bp9fFBM5CPz5bZEvryoJJfVtUTXM/Kt+eP469X8Zi3v+rKMTGeH6fXttsHqmHyx4LoMuajtdtj4RuOAICOzcaNm+x/GXtEdcyp3Q+yUALkAANo6WpU/Ir648eXdsCxJhu/FLVeg6RUACX20SAUkxESNRMYAoopUKmtMaZ4oLgsGwLTNXhNUfkAjGMUFGOrRgWKxFOlCI02tAES9f3282PhBdFsl1kqQuruyODapPbefwteRyei+Szrdovnu6XRKd0y+WEAu619atZP7m+nsUB3fonMD7Eb5l8q1JJ+2jlbltVM+effnhPvPfOIOpRFrNr0lUsogUo0B9EE/fgovAKzM/G/l9bIkoTI9jaXysqU5f+roiuaBeOmwuza+8ZLaf/awZdb04W13e1NNSB3ISqdTnp6bRyqV8bMvax+BdDqlExp+3xcOnod/eWXBlzaN3ZLF76yfc/VZ/vd802X672IV8FsqL6P33fpn7oWD3wRQ/81//YI7S+XxMx/EY4cej4zcRT4GsDJ/xPA99TCNWviNNHgjY75q1FZCtSpDOjPnyXl5vGpvo9cMox1OaTQAaLfXN0ooskuUhB+ImAKY/Nf9tu6sOgorisgGEdhzm0FGmNPb6tyyMPsd+PeMBJ09M80WFI6UAhCtsceX7VbTmsnoAjJu/bdGiEMP6SVvWLfk6/mdKlaz+8+/12wCbkWkFIBdzKKwQf7ASRb8uFk3nv4WPtaNODS6S2al6p/cPyKz2pVhEeqvzAf8unItuGbHHZpj/Kzbx4KC6iAXH0i65qP2FMrxl8wtD3YNs2sBwMe3XahLQT36o1cBmD/k6riEKJBnF7eBURFvukw7GccORqMwXmXrsQCuU/j7Yuc86XQKF115AYB6vErUppvGZ0KTw9AsAD/W6GsEv3s8tWBaXctqnFkNLzCNCL8fOA2aNRJkM8vQCxr+Nzb7TcOcVRiKAgjD7BHFBtiD1mhkV4SRkLsVUKPPqPf78T38wi+FGyUlYJel4mxo145lDMBNoE+U4OFnr88n04j2uzmX6JxRxUlwzivYLD4vcXOvnXy/tmy/4/N7RSgK4LpbhlJd7QYr9bR2mQZhmBAvlZeVP7uYZf75idrS8PqcXhHHYc25fI9mm5nZTlwoM+J4T5wSWipwoZIWXrzwi7/WbNsp26XODGSIgi1u4ANLACAdP67bZydIxfPSYb3yYgE/oC7kl23WZ6ZZYRU8ZZmTP/gea0PtWixwp1Ywbr4bANW563z4D3Jo6cxhpZRHS2dO8Kka7H31cex1ZXoaXW+7HV1AvbNYLijZemY4C3LW7wEf0BQFKy+5YhCAcwXEViAKg1AsgIP79srp8skwLh0punLi2x+ELx/2eLiZ8KvfVx/HXmuKuYawqKuRVcAE36kL0o7w4hahKICu9irau/VFJQp540KNRHDEIpAY0hoPvDunVgZsqM9pHOKTQ/+z+YYB+zv8zSaLK1EUPi+zK616ftsY9PpB+exG11mWJMcWQJjDgL7crSf3j8jF0y+jt1irwz+ffQsAoLf4HOZmz6Cvfw0AIH/yZd1n+QQL5lcxWnOX48gLXcguPaPsk87MIbOmT3Ncse0Ky3aqz2EHNuln07vPd/Q5xplXylhzYX167+FnpjTvz8yKn4M1b/u4Zvviy+oP/3L+ec17rbnLAQCLL9bKWOer/cilZ5XXC5PaISf+QV69XlaOZfTl7OXn8zMy+SAdAN31112gfd+uazKX70Gx7QrNb/j8L+aR7agpq2K5VWhRvuv97iLuC5Ozmt/n/DW1vtMsViL6/j/7sX7IL7fuDYpczM2eUfYzOQGA//yl/+OLrPoSBKwsTqP18LeRP7fdipqg589dMC/NGX6WD9JsfCNXeXX6x0idXIGE+s1/6TCAF7Q39oYvahWHiOpkXRiNikCKgomX3Pgxy3OLWIPv6s6vDiYN9KeEQarzTz6p2ZY6aw+fcAr0dG3tg3ptw1nUxXdWkOkoNgL7OpxPyuHbsvbyPt0xIgFQs+4C62ndAFMk34W6lYU8UMgzORG7k2sv7zMt9qlGfVyt3XUZPH+NubW2VF5GLj1rq8Zk/uTLilyoBVItJ4+O7JD9KCziuQsQdm6zE5i/5vXwkVPsmP0sMBhFF6ERgh5msxJ+tfluFtQzyvPwC7+qCnmuAK67ZSgVZmZTXGAPldMceQbr/Y3886SPXzeCmY/uthPg77fXoyx+xQl8sQDessldySynxDlRw+mDplYUatPfyYNmFGPwGqcJWkHidqjOKV5/f9GomRd4Ij2i2v18Ka/5Z79p62E9/tKyRqjtlF664YufqQ0LqSLDoqSQdRdYCwyf+PPSD7QxgHQ6JWwTP2vQbHag2XwAL2fj2eGGL33Ot3F09W/AvnOQ3+/j2y7U7RMlcVmxVF5GdkM9pmQ0q88OfDk5AFh7kbYfFiWf+TWLMJJFQf3yc8NOfmFEyo8PKIkmUt/ZIernxqs4kZ1ZoUEQ2clAjm+Ozw+ylbvhhckXhQciiXhh7ouqTzVKo0FdL+ICkVUAUegx1A+OnfZE1e9tdrwW3KhMOfYiLhCIAmCVfQMTEI/SREUPjkgR1BYe1UK9eXxw+lyGNVzsB77FAPjZaKJa66IZa3w2lWjGHB9gFAX83M5gM6Put3GFJqU5PK1MSGxEycm6TEhR0FE0Y88ufBCOv3d85qWIyrR4WWyrsmgi3JQNM8JOgLHrHXfXXqhcRjtl5/jgISvdpuZ7f6PN7OzKteD33q/tCDQTmQwI0sIIzgUIafKGl0Sp3FZU2uEFgX4Xj2cPhmkNXHfLUDJHAcJElAkWBmYuhJv6f40oLz+q7PDEUaGFnUHqBZEIAkYpccToR2UCGZRvbyUQTgW6EQFjwm/3QXdzj+IYM2H3JSpBQTcEogBEs6IYdtb0CxKjVYeCzMW3k+Eomo9udU63GGXPGSluFitxcs0gv49XGE0gCwov5t345gKoA0Lp9Jyu1Jf2GP6/OdXJ72rMUi8Dfun19Zl+Ne1oXWYKEC9EqTs3VxzUbrsvutKs3n3tmnbWLxAJKx84e+nwlO4Ya0S/m7tnky+3xSydi95pXUGIb/vRH70q+E30v+dln/qcZlv0rIqw0/OrM1urVRnpo6eV91jb+OeAyUUQSq5hBXBodJcsP6e/qX4GzKLqe5l9Z35NgCj0YH6jHq1wsqqu0T1kNQL5fU7P4xVWzx+rR8CXbo/SM9CwC2AnGSGOAR63GP2oXlUGjpO/qXaZnLhPIgHhhX9pUcLSomQ4JGn3Oul0qj4yEHBtQSus7ldl0f13ZzSsAMyGIpz6c1HQiH5jZRmZBUPD9DcbxUlMgL8/6XRKEX4m+Aw74+qWBDxEHaUOsWEFoF7iqyvXovwxrJZu5oU/yCm+amFTAlpsXQKL9Ql47PbwouP4NQ7U2+o2el3vPkiF6yaAahR4bevOKP/NLACrjkVzXtXvrf4d2H+vRqqc3Her47xIBfbkCXhy/4g8d/q3AIBsthMAIIoLeAU/zdPNFE9AvOaA29ry6jYtS5ImmGiEaD0D4fW4Kcmi69td9JL/LL8Yqdt7aRerBTyvulo7+44J+9KihLbujNL7s/2AcRyAz8wDxMFSPoPxjddony+R5SW6T6J1ELxCuuQWfHpob+rQ6C75xu3DnmluT0YB1G5A3Gv+G61Oa4X6IbHbU3tp0jea6BMl1EIvEnimCNg+0SIiSYN1rF4KP+BDHsDmO3YkypFXm2FGJhmbDOQ0QGckeGbnaYY4SUtnTuPnA1ploBZ+vwU+znEXO3iuAKK27LcRRv4cn5AiGpc2w4kSMDrW7IGLUgApLNTWAFBXAmdPpS0/68SPj9OIi1t8SwS66rZR0/ellSrm52YAAL19AwCA+bkZ9PYNINOShrRisHgogH/e/98121f+fq1+ulpw1Jqb1+LLkoR2AIcPfUtzHlayqivHhDyFjR+8D7lz7VN4YYeuTazGP1MQF33wiPaA5Vds+denjrpbHcnO+LoI9VqEAHDRB6+y/Ay/FkEj1+OZnkwBk6dNjwEK9TJaKkthYXIZC5O110aK+oz8MYBbiu+lw9/VbJ+YOmZx/XOt4NYdGHzvnVjVfhIrubdjdlFCf3cGszNTQLq3dkB1vv4awOmzs7h89RReq6xD/8AgZmem0D9Qm43Z2zeAV387icnjR7F+7Sqcnvdn1SzPFQBzAdTVSm7cPpzit9kx7PWjIzvkbLYTN243dyEeHLpdXmuyhJh6eSYG36OybaPeVP3D9vYN4Nlf/lrZrnas0920NlX9dsVKWG5scdIge3r1tVp6L7b3IQffT62A7Y6SNIrReX618HawGFW1Yx2uuvoq4J+1CsDtEnW//OVprBnsQFu2dv7TZ2vVsdu721Rj9tqK2c9PDwJYwen5c5+ZP6mRD7+XDfPNAuCDFaLghXqfF3XP1ZMz/PLb0uWTLpNc7cHn0futCIJQNE5nE/qZRdrVXkUB65Aun4ThEvUNUEEGbfAmWOd1wE9EJGYDeoFZjx8n+PkCScDpbEI/v3ehYh0naJQgBNcrElUPIM6Cz+BzxZOgBKL0u7Bev4B1OL9DQtuU+3iGCDZcFxdio6nUvPj4rXLNd6qRPbrPs6XFf+eD2gQe9XWqHesU//H83hasaj+pvO9n4hNPx3t2A6j1ZunySSUjjM8NZ/sLlTS62qv4vTdswNMPb9ccY5VAlE6ncNGVF2j2nXp+ztaCoaeOrlgqMD/XCRj8wE6cPjuL83vrhu7syipUFqdR7VgHoKYQKovTSjBOHaRDdR4AMHnqNaxfu6r2XnUep+dX6scDSoBuqTiLtmw/WQB+c+knHtHc4H8aOs+zblIt8GqKxRKyqCc4nZ5fwSvFPmSzwPnn9cPNJFq3uC0FNfPsY47uk1Ek3e5qwWHT353B6bOzOD2/ogg8n6dycN9eOY16MA6YVSmHNlx3y1Dq4L698okSgBKQLteCeIdLb1bOUe2ouRX+OxfeE0sFEAbZbGdNCQhMvP7uTKAKICiisniFFxglqIn2sxGr6+6o9eTqY1imK4slpMsnsfncKFecen4GKQAbFIsl3bZaEcwuJjNhpFHh5xVI0PGM2Rl3atlMkNXKQC30cRR+ICGjAPPLxiXHGqVYLKEdkmab/f/00N7UjduHU7Pl5OtRt1lxQS+jrYYl1fhFXIVeTey/AMOr5ZPVSRhALbBTgT6KXUtaGtb0BmbnZX4lUO9FDu7bK0dp7oRRdScvGfzATsyW29DfsQS14uzvWEJ/dwZHz1bR37Hk+LzsnAyWhAPUlXVjLU8mTX1TmAnHhFct0I+O7JCB+rAOM/vV7kASHyrRSs9eMviBnXjPJ/84sPv26MgOOYm/k1ckwgVwi1rgzcy5peKsTviJeEDCb07ynVeX8CY+m6tA5mRjNEO8JE40tQXAEPX+xWJJ59eTBUAkDerJbPK/Rv5QBqAEBMkKMObJ/SOyF+vWEf5DFoBN1CMBJPzmkPATBEEQBEEQBEEQBEFEi/8PcgDiE+eaRM8AAAAASUVORK5CYII=", "smile": "data:image/webp;base64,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"};
const icI = (u, x, y, w, h, px) => `<image ${u ? `href="${u}"` : 'data-hu="HSMILE"'} x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"${px ? ' style="image-rendering:pixelated"' : ''}/>`;
const icC = (x, h, o, c, w = 5) => `<path d="M${x + w / 2} ${o - 4}V${o + h + 3}" stroke="${c}" stroke-width="1.4"/><rect x="${x}" y="${o}" width="${w}" height="${h}" rx="1" fill="${c}"/>`;
const ICONS = {dexB:`<rect x="10" y="4" width="37" height="41" rx="4" fill="#0c6b52"/><path d="M14 40h33v3.2a1.8 1.8 0 0 1-1.8 1.8H14z" fill="#f6efdc"/><path d="M14 42.5h32" stroke="#cfc3a4" stroke-width=".8"/><path d="M10 7a4 4 0 0 1 4-4h31a2 2 0 0 1 2 2v35H14a4 4 0 0 0-4 3z" fill="#15936f"/><path d="M10 7a4 4 0 0 1 4-4h2v37h-2a4 4 0 0 0-4 3z" fill="#0c6b52"/><rect x="19" y="7" width="25" height="29" rx="3" fill="#fdf4dc" stroke="#f2c65a" stroke-width="1.4"/><clipPath id="nick0"><rect x="19.700" y="7.700" width="23.600" height="27.600" rx="2.400"/></clipPath><g clip-path="url(#nick0)">${icI(IC_IMG.h2,20.5,13,40,40,1)}</g><path d="M37 40h5v7l-2.5-2-2.5 2z" fill="#e6261f"/>`,
bragB:`<defs><clipPath id="nick1"><rect x="19.2" y="6.2" width="21.6" height="33.6" rx="1.6"/></clipPath><linearGradient id="nick2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#f0ab1d"/><stop offset="1" stop-color="#ffd566"/></linearGradient></defs><rect x="17" y="6" width="25" height="36" rx="3.5" fill="#2f9f86" stroke="#fff" stroke-width="1.2" transform="rotate(-17 29 46)"/><rect x="17" y="6" width="25" height="36" rx="3.5" fill="#d3487c" stroke="#fff" stroke-width="1.2" transform="rotate(17 30 46)"/><rect x="16" y="3" width="28" height="40" rx="4" fill="url(#nick2)" stroke="#fff" stroke-width="1"/><g clip-path="url(#nick1)"><rect x="19" y="6" width="22" height="34" fill="#8c4a2f"/><rect x="19" y="6" width="22" height="20" fill="#a35a3a"/>${icI(IC_IMG.smile,13,17,34,23,0)}</g><path d="M30 8l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="#ffe08a"/>`,
assetB:`<rect x="2" y="3" width="52" height="42" rx="6" fill="#eaf2ff" stroke="#7fa6e6" stroke-width="2"/><path d="M5 14h46M5 25h46" stroke="#cbdcf7" stroke-width="1"/>${icC(6,8,26,'#0a5cff')}${icC(38,8,20,'#e6261f')}${icC(45,10,11,'#e6261f')}${icI(IC_IMG.h10,6,7,36,36,1)}`,
fbB:`<path d="M10 4h36a6 6 0 0 1 6 6v23a6 6 0 0 1-6 6H27l-8 7v-7h-9a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6z" fill="#fff" stroke="#e0a100" stroke-width="2"/>${icI('',13,5,31,33,1)}`};
document.querySelectorAll('.nic[data-ic]').forEach(e => { e.innerHTML = `<svg viewBox="0 0 56 48" aria-hidden="true">${ICONS[e.dataset.ic]}</svg>`; });
function fillArt() { for (const el of document.querySelectorAll('img[data-hu]')) el.src = huSrc(el.dataset.hu); for (const el of document.querySelectorAll('image[data-hu]')) el.setAttribute('href', huSrc(el.dataset.hu)); }
const huCat = ret => ret > 0.03 ? 'win' : ret < -0.03 ? 'loss' : 'base';
function huPick(cat) { // 분류 안에서 랜덤, 12월엔 산타 후추가 두 배로 잘 나옴
  const pool = HU.filter(h => h.c === cat && !HU_OFF.includes(h.id)); const w = pool.map(h => h.id === 'H12' && new Date().getMonth() === 11 ? 2 : 1);
  let t = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < pool.length; i++) { t -= w[i]; if (t < 0) return pool[i].id; } return pool[0].id;
}
function huGive(ids) { prof.dex = prof.dex || {}; const fresh = []; for (const id of ids) { if (!prof.dex[id]) fresh.push(id); prof.dex[id] = (prof.dex[id] || 0) + 1; } return fresh; }
function huAward(r) { // 판이 끝날 때 후추 고르기
  prof.ng = (prof.ng ?? H.length - 1) + 1; prof.stk = r.ret > 0 ? (prof.stk || 0) + 1 : 0;
  if (!huOn()) { r.huoff = 1; return; } // 후추를 꺼 두면 카드는 안 나오고 판 수만 셈
  const ks = [];
  if (r.ret >= 0.5) ks.push('r50'); if (r.ret >= 0.2) ks.push('r20'); if (r.ret <= -0.2) ks.push('l20');
  if (r.bk && prof.bk === 1) ks.push('bk1'); if (r.ret > 0 && prof.stk % 5 === 0) ks.push('s5');
  if (prof.ng === 50) ks.push('g50'); if (prof.ng === 10) ks.push('g10');
  if (Math.random() < 0.08) ks.push('luck');
  const sp = HU_PRI.filter(k => ks.includes(k)).map(k => { const c = HU.filter(h => h.k === k && !HU_OFF.includes(h.id)); return c.length ? c[Math.floor(Math.random() * c.length)].id : null; }).filter(Boolean);
  // v28: 조건을 채운 새 카드. 처음이면 받고, 연승·+100%·연장 두 번은 할 때마다 한 장씩 더
  const add = dexDue(r); for (const k of [r.ret > 0 && prof.stk % 3 === 0 && 's3', r.ret > 0 && prof.stk % 10 === 0 && 's10', r.ret >= 1 && 'r100', G && G.ext >= 2 && 'ext2']) { const id = k && HU.find(h => h.k === k).id; if (id && !add.includes(id)) add.push(id); }
  if (!sp.length && add.length && !prof.dex?.[add[0]]) sp.push(add.shift()); sp.push(...add);
  const first = sp[0] && (add.length < sp.length) ? sp.shift() : null, main = first || huPick(huCat(r.ret));
  r.hu = main; r.hux = sp; r.hunew = huGive([main, ...r.hux]);
}
// 물건·간식·놀아주기로 받는 카드. 저장된 기록만 보고 정해서, 예전에 산 물건과 준 간식도 바로 받음. r = 방금 끝난 판(판 조건은 이때만 봄)
const SN_DAY = () => { const m = {}; let x = 0; for (const e of prof.sn || []) if (!e.ext && !/^o\d+$|^extfee$/.test(e.id)) { const d = new Date(e.t).toDateString(); m[d] = (m[d] || 0) + 1; x = Math.max(x, m[d]); } return x; };
function dexDue(r) { const sk = prof.snack || {}, n = Object.values(sk).reduce((a, b) => a + b, 0), ty = ownToyN(), p = prof.pn || {}, D = new Date(), h = D.getHours();
  const own = id => ownCnt(id) > 0, ok = { sn1: n >= 1, sn10: n >= 10, sn30: n >= 30, sn50: n >= 50, fat6: SN_DAY() >= 6, gold9: GOLD.every(g => sk[g.id]), smilk: sk.milk, spotato: sk.potato, sssashimi: sk.ssashimi, syukhoe: sk.yukhoe,
    toy30: ty >= 30, toy40: ty >= 40, toy50: ty >= 50, butt10: p.nb >= 10, hug10: p.nh >= 10, love7: p.lv === 127, pl6: OWN.every(x => x.kind !== 'place' || own(x.id)) };
  if (r) Object.assign(ok, { s3: prof.stk >= 3, s10: prof.stk >= 10, d5: H.filter(x => x.ret > 0 && new Date(x.at || x.id).toDateString() === D.toDateString()).length >= 5, x2: prof.cash >= prof.seed * 2, g100: prof.ng >= 100, r100: H.some(x => x.ret >= 1), night: h < 4, noon: h >= 12 && h < 15, ext2: G && G.ext >= 2, dec: D.getMonth() === 11 });
  return HU.slice(HU0).filter(x => x.k && !prof.dex?.[x.id] && (/^o\d+$/.test(x.k) ? own(+x.k.slice(1)) : ok[x.k])).map(x => x.id); }
// 새로 채운 것이 있으면 주고 알림. 한 장은 아래 한 줄, 여러 장(업데이트하고 처음 켰을 때)은 창으로
function dexCheck() { if (!prof || !huOn()) return; const ids = dexDue(); if (!ids.length) return; huGive(ids); save(); dexNum();
  if (ids.length === 1) return void setTimeout(() => toast('새 후추 카드를 모았어요: ' + huOf(ids[0]).n, 3000), 1600);
  const go = () => { if ([...document.querySelectorAll('.modal')].some(m => !m.hidden) || $('vHome').hidden || !IDX) return setTimeout(go, 1500);
    $('huPop').hidden = false; $('huPopBody').innerHTML = `<h2>후추 카드 ${ids.length}장이 왔어요</h2><p class="bnote">사 준 물건, 간식, 놀아주기로 모은 카드예요.</p><div class="hunew">${ids.map(id => `<figure><img src="${huSrc(id)}" alt=""><figcaption>${esc(huOf(id).n)}</figcaption></figure>`).join('')}</div>`; };
  setTimeout(go, 1200); }
function dexNum() { const L = HU.filter(h => !HU_OFF.includes(h.id) || prof.dex?.[h.id]); $('dexN').textContent = L.filter(h => prof.dex?.[h.id]).length + '장'; }
function huFor(r) { if (r.hu) return r.hu; const pool = HU.slice(0, HU0).filter(h => h.c === huCat(r.ret)); return pool[r.id % pool.length].id; } // 예전 기록용
// 발도장·할퀸 자국·응가 (작은 픽셀 그림)
const PAW = '<svg viewBox="0 0 12 12" class="pix" aria-hidden="true"><path fill="currentColor" d="M3 1h2v3H3zM7 1h2v3H7zM0 4h2v3H0zM10 4h2v3h-2zM3 6h6v1h1v3H9v1H3v-1H2V7h1z"/></svg>';
const POO = '<svg viewBox="0 0 12 12" class="pix" aria-hidden="true"><path fill="#7a4a24" d="M5 1h2v1h1v2H4V2h1zM3 4h6v1h1v2H2V5h1zM1 7h10v1h1v3H0V8h1z"/><path fill="#a8683a" d="M5 2h1v1H5zM4 5h2v1H4zM2 8h3v1H2z"/></svg>';
function huBox(r) {
  if (r.huoff) return '';
  const id = huFor(r), h = huOf(id) || HU[1], cat = h.c === 'sp' ? huCat(r.ret) : h.c, isNew = (r.hunew || []).includes(id);
  const stamp = cat === 'win' ? (ART.D_paw ? `<img class="stamp sti" src="${ART.D_paw}" alt="">` : '<span class="stamp paw">' + PAW + '</span>') : cat === 'loss' ? (ART.D_scratch ? `<img class="stamp sti" src="${ART.D_scratch}" alt="">` : '<span class="stamp scr"><i></i><i></i><i></i></span>') : '';
  const extra = (r.hux || []).length ? `<p class="hux">후추를 ${r.hux.length}마리 더 모았어요: ${r.hux.map(x => esc(huOf(x)?.n || x)).join(', ')}</p>` : '';
  return `<div class="hubox${isNew || (r.hux || []).some(x => (r.hunew || []).includes(x)) ? ' newc' : ''}"><div class="huimg"><img src="${huSrc(id)}" alt="${esc(h.n)}">${stamp}</div><div class="hutx">${isNew ? '<span class="newb">새로 모음</span>' : ''}<b>${esc(h.n)}</b>${h.k ? `<span class="spb">스페셜 · ${esc(HU_K[h.k])}</span>` : ''}<small>${id}</small></div></div>${extra}`;
}
// 7일 넘게 쉬었다 오면 먼지 후추
function huBack() { if (!prof) return; const now = Date.now(), last = prof.seen0 || 0; prof.seen0 = now; if (!huOn()) return save();
  if (last && now - last > 7 * DAY) { const id = (HU.find(h => h.k === 'back7') || {}).id; if (id) { const f = huGive([id]); save(); setTimeout(() => huPop(id, '오랜만이야!', f.includes(id)), 900); } } else save(); }
function huPop(id, msg, isNew) { const h = huOf(id); $('huPop').hidden = false; $('huPopBody').innerHTML = `<img src="${huSrc(id)}" alt=""><h2>${esc(msg)}</h2><p>${isNew ? '<span class="newb">새로 모음</span> ' : ''}<b>${esc(h.n)}</b>${h.k ? '<br><small>' + esc(HU_K[h.k]) + '</small>' : ''}</p>`; }
// 도감
function renderDex(all) {
  const dex = prof?.dex || {}, have = HU.filter(h => dex[h.id]).length, list = HU.filter(h => !HU_OFF.includes(h.id) || dex[h.id]);
  $('dexHead').textContent = `후추 카드 ${list.length}장 중 ${have}장 모았어요`;
  const HD = { base: '본전 근처로 끝난 판', win: '번 판', loss: '잃은 판', sp: '스페셜 (조건을 채우면 와요)' };
  $('dexList').innerHTML = ['base', 'win', 'loss', 'sp'].map(c => { const l = list.filter(h => h.c === c); return `<h3 class="dxh">${HD[c]} <small>${l.filter(h => dex[h.id]).length}/${l.length}</small></h3>` + l.map(h => { const n = dex[h.id] || 0;
    const hide = !n && (h.k === 'luck' || h.k === 'pat'); // 깜짝 스페셜은 모으기 전엔 그림자도 조건도 안 보여요
    return `<div class="dx ${n ? '' : 'no'} ${hide ? 'secret' : ''} ${n >= 5 ? 'shine' : ''}"><div class="dimg">${hide ? '<b class="q">???</b>' : `<img src="${huSrc(h.id)}" alt="">${n ? '' : '<b class="q">?</b>'}`}</div><div class="dn">${n ? esc(h.n) : '???'}</div>${n > 1 ? `<div class="dc">×${n}</div>` : ''}${h.k && !hide ? `<div class="dk">${esc(HU_K[h.k])}</div>` : ''}<small>${h.id}</small></div>`; }).join(''); }).join('');
  const sk = prof?.snack || {}; $('dexList').insertAdjacentHTML('beforeend', `<div class="dxsnack"><b>준 간식</b>${SNACK.map(s => `<span class="sni">${snackPic(s.id)}${s.n} <b>×${sk[s.id] || 0}</b></span>`).join('')}${GOLD.some(g => sk[g.id]) ? GOLD.filter(g => sk[g.id]).map(g => `<span class="sni">${snackPic(g.id)}${esc(g.n)} <b>×${sk[g.id]}</b></span>`).join('') : `<span class="sni">${snackPic('gold')}금빛육수컵 <b>×0</b></span>`}</div>`);
  { const L = toyList(); if (L.length) $('dexList').insertAdjacentHTML('beforeend', `<div class="dxsnack"><b>가진 장난감 ×${ownToyN()}</b>${L.map(t => `<span class="sni">${ART[t.art] ? `<img src="${ART[t.art]}" alt="">` : ''}${esc(t.n)} <b>×${ownCnt(t.id)}</b></span>`).join('')}</div>`); else if (prof && prof.own && Object.keys(prof.own.have || {}).length === 0) {} }
  $('dexAll').hidden = PFX === 'cg';
  if (all) $('dexList').insertAdjacentHTML('afterbegin', `<table class="hutab"><tr><th>번호</th><th>그림</th><th>분류</th><th>이름</th><th>조건</th><th>사용</th></tr>${HU.map(h => `<tr><td>${h.id}</td><td><img src="${huSrc(h.id)}" alt=""></td><td>${{ base: '기본', win: '수익', loss: '손실', sp: '스페셜' }[h.c]}</td><td>${esc(h.n)}</td><td>${h.k ? esc(HU_K[h.k]) : '-'}</td><td>${HU_OFF.includes(h.id) ? '뺌' : '씀'}</td></tr>`).join('')}</table>`);
}
$('dexB').onclick = () => { renderDex(); $('dex').hidden = false; };
$('bragB').onclick = openBrag; $('rBrag').onclick = openBrag;
$('dexX').onclick = () => { $('dex').hidden = true; };
$('dex').onclick = e => { if (e.target.id === 'dex') $('dex').hidden = true; };
$('dexAll').onclick = () => renderDex(true);
$('huPopX').onclick = () => { $('huPop').hidden = true; };
// 자산 기록: 실제로 게임한 날짜 기준. 시드가 새로 생긴 곳(리셋·파산)은 따로 줄로만 보여 줘요
let asTf = 'D', asOpen = {};
const sMan = v => { const a = Math.abs(v), s = v > 0 ? '+' : v < 0 ? '-' : ''; return s + (a >= 1e8 ? (a / 1e8).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + '억' : a >= 1e4 ? Math.round(a / 1e4).toLocaleString('ko-KR') + '만' : fmt(a)) + '<span class="w"> 원</span>'; };
function asKey(t, tf) { const d = new Date(t); if (tf === 'M') return d.getFullYear() + '-' + (d.getMonth() + 1);
  if (tf === 'W') { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return m.toDateString(); } return d.toDateString(); }
function asLabel(g, tf, dayNo) { const d = new Date(g.t0); if (tf === 'M') return `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  if (tf === 'W') { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return `${m.getMonth() + 1}월 ${m.getDate()}일 주`; }
  if (tf === 'X') return `<b>${d.getMonth() + 1}월 ${d.getDate()}일</b>`;
  return `<b>${dayNo[asKey(g.t0, 'D')]}일차</b><span class="asd"><i class="dot"> · </i>${d.getMonth() + 1}월 ${d.getDate()}일</span>`; }
function asRows(tf) { // 판과 간식을 시간순으로 따라가며 돈을 계산 (끝 자산 = 매매 증감 + 간식값까지 반영)
  const hs = H.filter(r => r.start != null && r.endV != null).slice().sort((a, b) => (a.at || a.id) - (b.at || b.id));
  const sn = (prof.sn || []).slice().sort((a, b) => a.t - b.t);
  const evs = [...hs.map(r => ({ t: r.at || r.id, r })), ...sn.map(e => ({ t: e.t, e }))].sort((a, b) => a.t - b.t);
  let cash = hs.length ? hs[0].start + sn.filter(e => e.t < (hs[0].at || hs[0].id)).reduce((a, e) => a + e.p, 0) : prof.cash + sn.reduce((a, e) => a + e.p, 0);
  const rows = []; let g = null, lastT = 0, lastG = null;
  const grp = (k, t) => { g = { k, t0: t, n: 0, gain: 0, mul: 1, snk: 0, sns: [], rs: [], end: cash }; rows.push(g); };
  for (const x of evs) {
    const k = asKey(x.t, tf);
    if (x.r) { const r = x.r;
      if (lastG && Math.abs(r.start - cash) > 1) { const ev = (prof.ev || []).find(e => e.t > lastT && e.t <= x.t); rows.push({ ev: ev ? ev.k : lastG.bk ? 'bk' : 'reset', seed: r.start, t: x.t }); g = null; }
      if (!g || g.k !== k) grp(k, x.t);
      g.n++; g.gain += r.endV - r.start; g.mul *= 1 + r.ret; g.rs.push(r); cash = r.endV - (r.snkIn ? r.snk : 0); lastG = r;
    } else { if (!g || g.k !== k) grp(k, x.t); g.snk += x.e.p; g.sns.push(x.e); if (!x.e.gid) cash -= x.e.p; } // 판 중 츄르는 판 끝 돈에 이미 들어 있음
    g.end = cash; lastT = x.t; }
  return rows; }
function drawAsset(rows) {
  const cv = $('asCv'), w = cv.clientWidth || 600, h = 180, dpr = window.devicePixelRatio || 1; cv.width = w * dpr; cv.height = h * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, w, h);
  const pts = []; for (const r of rows) { if (r.ev) pts.push({ ev: r.ev }); else { if (!pts.length || pts[pts.length - 1].ev) pts.push({ v: r.rs.length ? r.rs[0].start : r.end + r.snk, s: 1 }); pts.push({ v: r.end }); } }
  const vs = pts.filter(p => p.v != null).map(p => p.v); if (vs.length < 2) { x.fillStyle = getComputedStyle(cv).color; x.font = '15px sans-serif'; x.textAlign = 'center'; x.fillText('판을 더 하면 그래프가 그려져요', w / 2, h / 2); return; }
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1) { hi += 1; lo -= 1; } const pad = (hi - lo) * .12; lo -= pad; hi += pad;
  const L = 8, R = w - 64, Y = v => 10 + (h - 30) * (1 - (v - lo) / (hi - lo)), n = pts.length, X = i => L + (R - L) * (n === 1 ? .5 : i / (n - 1));
  const css = getComputedStyle(document.documentElement), sub = css.getPropertyValue('--sub').trim() || '#888', up = css.getPropertyValue('--up').trim(), dn = css.getPropertyValue('--dn').trim();
  x.strokeStyle = sub; x.globalAlpha = .35; x.lineWidth = 1; x.setLineDash([4, 4]); x.beginPath(); const base = vs[0]; x.moveTo(L, Y(base)); x.lineTo(R, Y(base)); x.stroke(); x.globalAlpha = 1;
  pts.forEach((p, i) => { if (p.ev) { x.strokeStyle = sub; x.beginPath(); x.moveTo(X(i), 8); x.lineTo(X(i), h - 18); x.stroke(); x.fillStyle = sub; x.font = '12px sans-serif'; x.textAlign = 'center'; x.fillText(p.ev === 'bk' ? '파산' : '리셋', X(i), h - 4); } });
  x.setLineDash([]); x.lineWidth = 2.5; x.lineJoin = 'round';
  for (let i = 1; i < n; i++) { const a = pts[i - 1], b = pts[i]; if (a.v == null || b.v == null) continue; x.strokeStyle = b.v >= a.v ? up : dn; x.beginPath(); x.moveTo(X(i - 1), Y(a.v)); x.lineTo(X(i), Y(b.v)); x.stroke(); }
  x.fillStyle = getComputedStyle(cv).color; x.font = '12px sans-serif'; x.textAlign = 'left'; x.fillText(won(hi - pad), R + 6, Y(hi - pad) + 4); x.fillText(won(lo + pad), R + 6, Y(lo + pad) + 4);
}
function renderAsset() {
  segs($('asTf'), [['D', '일별'], ['W', '주별'], ['M', '월별']], asTf, v => { asTf = v; asOpen = {}; renderAsset(); });
  const rows = asRows(asTf), days = []; for (const r of asRows('D')) if (!r.ev && !days.includes(r.k)) days.push(r.k);
  const dayNo = {}; days.forEach((k, i) => dayNo[k] = i + 1);
  drawAsset(rows);
  if (!rows.length) { $('asTab').innerHTML = '<p class="bnote">아직 끝낸 판이 없어요. 한 판 끝내면 여기에 쌓여요.</p>'; return; }
  const tm = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  const two = (v, sign) => `<span class="fl">${sign && v > 0 ? '+' : v < 0 ? '-' : ''}${fmt(Math.abs(v))}원</span><span class="sh">${sign ? sMan(v) : won(v)}</span>`;
  const body = rows.slice().reverse().map(r => {
    if (r.ev) return `<tr class="asev"><td colspan="5">${r.ev === 'bk' ? '파산' : '리셋'} · 새 시드 ${won(r.seed)} 원으로 다시 시작 <small>${new Date(r.t).toLocaleDateString('ko-KR')}</small></td></tr>`;
    const id = r.k + '|' + r.t0, op = asOpen[id], ret = r.mul - 1, cnt = {}, ext = r.sns.filter(e => e.ext).length;
    for (const e of r.sns) cnt[e.id] = (cnt[e.id] || 0) + 1;
    const what = Object.keys(cnt).filter(k => k !== 'extfee' && snName(k)).map(k => snName(k) + ' ' + cnt[k] + '개').join(', ') + (ext ? ` (30봉 연장 ${ext}번 포함)` : '');
    const snl = r.snk ? `<tr class="assn"><td colspan="5"><span class="snk">간식</span> <b>-${fmt(r.snk)}원</b> <span class="snw">${what}</span></td></tr>` : '';
    const lbl = r.n ? asLabel(r, asTf, dayNo) : asLabel(r, asTf === 'D' ? 'X' : asTf, dayNo);
    const head = `<tr class="asrow ${op ? 'open' : ''}" data-k="${esc(id)}"><td>${lbl.replace('</b>', `</b><i class="ar">${op ? '▴' : '▾'}</i>`)}</td><td>${r.n}판</td><td class="${cl(r.gain)}">${r.n ? two(r.gain, 1) : '-'}</td><td class="${cl(ret)}">${r.n ? pc(ret, 1) : '-'}</td><td>${two(r.end)}</td></tr>`;
    const det = op ? [...r.rs.map(g => ({ t: g.at || g.id, g })), ...r.sns.map(e => ({ t: e.t, e }))].sort((a, b) => b.t - a.t).map(x => x.g
      ? `<tr class="asg" data-id="${x.g.id}"><td>${esc(x.g.n || '')}${x.g.bk ? ' <small class="dn">파산</small>' : ''}</td><td><small>${tm(x.t)}</small></td><td class="${cl(x.g.endV - x.g.start)}">${two(x.g.endV - x.g.start, 1)}</td><td class="${cl(x.g.ret)}">${pc(x.g.ret, 1)}</td><td>${two(x.g.endV)}</td></tr>`
      : `<tr class="asgs"><td colspan="2">${esc(x.e.id === 'extfee' ? '30봉 연장비' : snName(x.e.id) || '간식')}${x.e.ext ? ' <small class="tag">30봉 연장</small>' : ''} <small class="tm">${tm(x.t)}</small></td><td colspan="3" class="dn">-${fmt(x.e.p)}원</td></tr>`).join('') : '';
    return head + snl + det;
  }).join('');
  $('asTab').innerHTML = `<div class="aswrap"><table class="astab"><thead><tr><th>${asTf === 'D' ? '날짜' : asTf === 'W' ? '주' : '달'}</th><th>판 수</th><th>증감</th><th>수익률</th><th>끝 자산</th></tr></thead><tbody>${body}</tbody></table></div><p class="bnote">끝 자산은 매매로 늘거나 준 돈에서 간식값까지 뺀 돈이에요. 증감과 수익률은 매매만 셌어요.</p>`;
}
$('asTab').onclick = e => { const g = e.target.closest('.asg'); if (g) { rFrom = { k: 'asset', y: $('asset').querySelector('.mbox').scrollTop, wy: scrollY }; $('asset').hidden = true; return review(+g.dataset.id); }
  const r = e.target.closest('.asrow'); if (r) { asOpen[r.dataset.k] = !asOpen[r.dataset.k]; renderAsset(); } };
$('assetB').onclick = () => { $('asset').hidden = false; renderAsset(); };
$('assetX').onclick = () => { $('asset').hidden = true; };
$('asset').onclick = e => { if (e.target.id === 'asset') $('asset').hidden = true; };
// 자랑 카드
function brag() {
  const hs = H.filter(x => x.at >= (prof.lastReset || 0) || x.id >= (prof.lastReset || 0)), win = hs.filter(x => x.ret > 0).length, tot = prof.cash / prof.seed - 1;
  const best = hs.slice().sort((a, b) => b.ret - a.ret)[0];
  const cat = huCat(tot), id = huPick(cat === 'base' ? 'base' : cat);
  const code = (() => { let x = 2166136261; for (const ch of [prof.seed, Math.round(prof.cash), hs.length, win, best ? best.c + best.ret.toFixed(4) : '', prof.lastReset].join('|')) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x.toString(36).toUpperCase().padStart(7, '0').slice(-7); })();
  return { nick: nickOf(), t0: prof.lastReset, n: hs.length, win, lose: hs.length - win, seed: prof.seed, cash: prof.cash, tot, best, id, cat, code };
}
async function drawBrag(d) {
  const W = 720, Hh = 1000, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const x = cv.getContext('2d');
  const xmas = new Date().getMonth() === 11, up = d.tot >= 0;
  const F = (w, s) => `${w} ${s}px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif`;
  const ld = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const [frm, stp] = await Promise.all([ld(xmas ? ART.D_frame_x : ART.D_frame), ld(up ? ART.D_paw : ART.D_scratch)]);
  x.fillStyle = up ? '#d4f4e7' : '#e4e8f2'; x.fillRect(0, 0, W, Hh);
  if (!frm) { x.fillStyle = xmas ? '#c8102e' : up ? '#2aa876' : '#5b6b8c'; x.fillRect(0, 0, W, 36); x.fillRect(0, Hh - 36, W, 36); x.fillRect(0, 0, 36, Hh); x.fillRect(W - 36, 0, 36, Hh); }
  x.fillStyle = '#16181c'; x.font = F(800, 30); x.textAlign = 'center'; x.fillText('말랑말랑 차트게임', W / 2, 128);
  x.font = F(600, 20); x.fillStyle = '#4a5560'; x.fillText(new Date(d.t0).toLocaleDateString('ko-KR') + ' 시작 · ', W / 2 - 50, 160);
  { const a = new Date(d.t0).toLocaleDateString('ko-KR') + ' 시작 · ', bTxt = `${d.n}판 ${d.win}승 ${d.lose}패`; x.font = F(600, 20); const wa = x.measureText(a).width; x.font = F(800, 20); const wb = x.measureText(bTxt).width; x.clearRect(0, 0, 0, 0);
    x.textAlign = 'left'; const x0 = W / 2 - (wa + wb) / 2; x.fillStyle = up ? '#d4f4e7' : '#e4e8f2'; x.fillRect(150, 140, W - 300, 30); x.font = F(600, 20); x.fillStyle = '#4a5560'; x.fillText(a, x0, 160); x.font = F(800, 20); x.fillStyle = '#16181c'; x.fillText(bTxt, x0 + wa, 160); }
  if (huNew(d.id) && !(await artNeed('dex'))) d.id = 'H2'; const img = new Image(); img.src = huSrc(d.id); await img.decode().catch(() => {});
  x.imageSmoothingEnabled = false; if (img.width) x.drawImage(img, (W - 320) / 2, 170, 320, 320);
  x.textAlign = 'center'; x.fillStyle = '#16181c'; x.font = F(800, 40); x.fillText(d.nick, W / 2, 540);
  x.font = F(600, 22); x.fillStyle = '#4a5560'; x.fillText(`시드 ${won(d.seed)} 원으로 시작`, W / 2, 576);
  x.font = F(900, 96); x.fillStyle = up ? '#e6261f' : '#0a5cff'; const pt = pc(d.tot, 1); x.fillText(pt, W / 2, 680);
  // 도장: 벌면 발도장, 잃으면 할퀸 자국
  const tw = x.measureText(pt).width; x.save(); x.translate(W / 2 + tw / 2 - 10, 640); x.rotate(-0.25); x.globalAlpha = .8;
  if (stp) { x.imageSmoothingEnabled = false; x.drawImage(stp, -60, -60, 120, 120); }
  else if (up) { x.fillStyle = '#e6261f'; const P = [[3, 1, 2, 3], [7, 1, 2, 3], [0, 4, 2, 3], [10, 4, 2, 3], [3, 6, 6, 1], [2, 7, 8, 3], [3, 10, 6, 1]]; for (const [a, b, c, e] of P) x.fillRect(a * 7 - 42, b * 7 - 42, c * 7, e * 7); }
  else { x.strokeStyle = '#3b2a6b'; x.lineWidth = 9; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-40 + i * 22, -50); x.quadraticCurveTo(-20 + i * 22, 0, -36 + i * 22, 50); x.stroke(); } }
  x.restore();
  const gain = d.cash - d.seed; x.fillStyle = '#16181c'; const gl = `${won(d.seed)} 원 → ${won(d.cash)} 원 (${won(Math.abs(gain))} 원 ${gain >= 0 ? '벌었어요' : '잃었어요'})`; let gs = 26; do { x.font = F(800, gs); } while (x.measureText(gl).width > W - 210 && --gs > 16);
  x.fillText(`${won(d.seed)} 원 → ${won(d.cash)} 원 (${won(Math.abs(gain))} 원 ${gain >= 0 ? '벌었어요' : '잃었어요'})`, W / 2, 730);
  if (d.best) { x.fillStyle = 'rgba(255,255,255,.75)'; x.strokeStyle = '#16181c'; x.lineWidth = 4; x.beginPath(); x.roundRect(96, 770, W - 192, 74, 18); x.fill(); x.stroke();
    x.textAlign = 'left'; x.fillStyle = '#16181c'; x.font = F(700, 22); x.fillText(up ? '최고 종목' : '그래도 최고 종목', 120, 816);
    x.textAlign = 'right'; x.font = F(900, 24); x.fillStyle = d.best.ret >= 0 ? '#e6261f' : '#0a5cff'; const bt = pc(d.best.ret, 1); x.fillText(bt, W - 120, 816); const bw = x.measureText(bt).width; x.fillStyle = '#16181c'; x.fillText(d.best.n, W - 132 - bw, 816); }
  x.textAlign = 'center'; x.font = F(600, 17); x.fillStyle = '#4a5560'; x.fillText(new Date().toLocaleDateString('ko-KR') + ' 기준', W / 2, 880);
  x.font = '600 18px ui-monospace,monospace'; x.fillText('확인 코드 ' + d.code, W / 2, 906);
  if (frm) { x.imageSmoothingEnabled = false; x.drawImage(frm, 0, 0, W, Hh); }
  bragBlob = null; cv.toBlob(b => { bragBlob = b; }, 'image/png');
  return cv.toDataURL('image/png');
}
// 카드첩: 맨 위 큰 카드 = 최고 수익률 카드(없으면 내 기록 카드), 아래 작은 카드 = 내 기록 + 받은 카드(최근 것 먼저)
let cbList = [], cbAt = 0;
function cbBest() { const cs = prof.cd || []; let b = null; for (const c of cs) if (c[0] === 'best' && (!b || c[3] >= b[3])) b = c; if (!b) for (const c of cs) if (c[0] !== 'mul' && (!b || c[3] > b[3])) b = c; return b; }
async function cbDraw(i) { const it = cbList[i]; return it === 'me' ? drawBrag(brag()) : drawCard(it); }
async function openBrag() { if (!prof) return; try { cardInit(); } catch (e) {} $('brag').hidden = false; $('bragNick').value = set.nick || '';
  const cs = (prof.cd || []).slice().reverse(), b = cbBest(); cbList = ['me', ...cs]; if (cs.some(c => c[5])) await artNeed('cards');
  $('cbN').textContent = cs.length ? `${cs.length}장` : '';
  $('cbTop').textContent = b ? '내 최고 카드' : '내 기록 카드'; $('bragImg').dataset.i = b ? cbList.indexOf(b) : 0; $('bragImg').src = await cbDraw(+$('bragImg').dataset.i);
  const th = it => { if (it === 'me') { const d = brag(); return `<button type="button" class="cbt me" data-i="0"><b>내 기록</b><span class="${d.tot >= 0 ? 'up' : 'dn'}">${pc(d.tot, 1)}</span><small>${d.n}판</small></button>`; }
    const d = cardInfo(it); return `<button type="button" class="cbt" data-i="${cbList.indexOf(it)}" style="background-image:url(${cardThumb(d.sc)})"><b>${esc(d.t)}</b><span class="${d.ret >= 0 ? 'up' : 'dn'}">${d.rich ? '장난감 ' + it[4] + '개' : d.mul ? mulT(d.mul) : pc(d.ret, 1)}</span><small>${new Date(d.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}</small></button>`; };
  $('cbGrid').innerHTML = cbList.map(th).join('') + (cs.length ? '' : '<p class="bnote cbempty">한 판에 +10% 넘게 벌거나, 최고 기록을 깨거나, 5판 연속 벌면 카드가 모여요.</p>');
}
async function cbOpen(i) { cbAt = (i + cbList.length) % cbList.length; $('cardV').hidden = false; $('cvN').textContent = `${cbAt + 1} / ${cbList.length}`; $('cvImg').src = ''; $('cvImg').src = await cbDraw(cbAt); }
$('cbGrid').onclick = e => { const b = e.target.closest('[data-i]'); if (b) cbOpen(+b.dataset.i); };
$('bragImg').onclick = () => cbOpen(+($('bragImg').dataset.i || 0));
$('cvPrev').onclick = () => cbOpen(cbAt - 1); $('cvNext').onclick = () => cbOpen(cbAt + 1); $('cvX').onclick = () => { $('cardV').hidden = true; };
$('cvSave').onclick = () => $('bragSave').onclick();
{ let sx = null; const im = $('cvImg'); im.addEventListener('pointerdown', e => { sx = e.clientX; }); im.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) cbOpen(cbAt + (dx < 0 ? 1 : -1)); }); }
document.addEventListener('keydown', e => { if ($('cardV').hidden) return; if (e.key === 'ArrowRight') cbOpen(cbAt + 1); else if (e.key === 'ArrowLeft') cbOpen(cbAt - 1); else if (e.key === 'Escape') $('cardV').hidden = true; });
$('bragX').onclick = () => { $('brag').hidden = true; };
$('bragNick').onchange = async () => { setNick($('bragNick').value); renderAcct(); openBrag(); };
// 닉네임: 처음 켤 때 한 번 묻고, 위쪽 줄 이름을 누르면 바꿔요
function nickOf() { return set.nick || '후추 집사'; }
function setNick(v) { v = String(v || '').trim().slice(0, 10); set.nick = v || ('후추 집사 ' + String(1000 + Math.floor(Math.random() * 9000))); save(); }
function openNick(first) {
  $('nick').hidden = false; $('nickIn').value = first ? '' : (set.nick || ''); $('nickX').hidden = first;
  $('nickT').textContent = first ? '닉네임을 정해 주세요' : '닉네임 바꾸기';
  if (!document.documentElement.classList.contains('touch')) setTimeout(() => $('nickIn').focus(), 50); // 휴대폰은 저절로 커서를 넣지 않음(아이폰 확대 방지)
}
$('nickGo').onclick = () => { setNick($('nickIn').value); $('nick').hidden = true; renderAcct(); toast(set.nick + ' 님, 반가워요'); nextStart(); };
$('nickIn').onkeydown = e => { if (e.key === 'Enter') $('nickGo').click(); };
$('nickX').onclick = () => { $('nick').hidden = true; };
// 자랑 카드 저장: 내려받기 → 공유 창 → 그림 복사 → 직접 저장 안내
let dlNs; (async () => { try { dlNs = window.claude?.use ? await window.claude.use('downloads') : null; } catch (e) { dlNs = null; } })();
let bragBlob = null;
function bragName() { const d = new Date(); return '말랑말랑차트_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.png'; }
function saveHelp() { modal('여기서는 바로 저장이 안 돼요.\n휴대폰은 카드 그림을 길게 눌러 "사진에 저장" 또는 "이미지 저장"을 눌러 주세요.\n컴퓨터는 카드 그림 위에서 오른쪽 클릭하고 "이미지를 다른 이름으로 저장"을 눌러 주세요.'); }
$('bragSave').onclick = async () => {
  const b = bragBlob; if (!b) return toast('카드를 만드는 중이에요. 잠깐 뒤에 다시 눌러 주세요');
  if (dlNs) {
    try { await dlNs.save({ filename: bragName(), data: b }); toast('저장했어요'); return; }
    catch (e) { if (e && e.code === 'declined') return; if (e && e.code === 'rate_limited') return toast('잠깐 뒤에 다시 눌러 주세요'); }
  }
  try {
    const f = new File([b], bragName(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    if (navigator.clipboard?.write && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); modal('카드 그림을 복사했어요.\n카카오톡 대화창이나 메모에 붙여 넣으면 돼요. 파일로 남기려면 붙여 넣은 그림을 저장해 주세요.'); return; }
  } catch (e) {}
  saveHelp();
};

/* ===== 화면 설명(튜토리얼) ===== */
const bold = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); // **굵게**
const TUT = {
  home: { t: '차트 고르는 화면', s: [
    ['h1.jpg', '마음에 드는 차트를 하나 누르면 시작이에요.'],
    ['h6.jpg', '이미 한 차트는 이렇게 **어둡게** 보여요.\n종목명을 봤으니 **다시 할 수는 없어요.**'],
    ['h2.jpg', '마음에 드는 게 없으면 **새로고침**을 눌러요.\n차트 5개가 새로 바뀌어요.'],
    ['h3.jpg', '어떤 차트를 받을지 고르는 칸이에요.\n**바꾸기**를 누르면 펼쳐지고, 차트를 받으면 저절로 접혀요. 처음엔 그냥 두셔도 돼요.'],
    ['h4.jpg', '끝낸 판은 **지난 판**에 쌓여요. 최근 한 판만 보이고 **더 보기**로 펼쳐요.\n누르면 다시 볼 수 있고, **← 뒤로**를 누르면 보던 자리로 와요.'],
    ['h5.jpg', '모르는 게 있으면 **사용법**을 눌러요.\n**?** 를 누르면 이 설명을 다시 볼 수 있어요.']] },
  game: { t: '사고파는 화면', s: [
    ['g1.jpg', '맨 위는 **내 돈**이에요.\n자산, 수익률, 매수 금액, 남은 현금, 가진 주식이 나와요.\n보유 옆 %는 **산 주식**이 얼마나 오르내렸는지예요.'],
    ['g2.jpg', '**빨간 봉**은 시작 가격보다 올라서 끝난 날, **파란 봉**은 내려서 끝난 날이에요.\n두 손가락으로 벌리면 커지고, 옆으로 밀거나 차트 밑 **회색 막대**를 끌면 예전 차트가 보여요.'],
    ['g3.jpg', '차트를 **한 번 누르면** 그날 가격이 떠요.\n윗줄을 끌면 옮겨지고, **×** 를 누르면 꺼져요.'],
    ['g11.jpg', '**연필**을 누르면 차트에 그릴 수 있어요.\n**구간 재기**로 두 곳을 이으면 몇 % 움직였는지 보여요.'],
    ['g4.jpg', '일봉·주봉·월봉·년봉을 눌러 차트를 바꿔 봐요.\n**수급**을 누르면 차트 밑에 계속 나와요. 그 사이 회색 손잡이를 끌면 높이가 바뀌어요.'],
    ['g5.jpg', '몇 %를 쓸지 고르고 **매수**를 누르면 사져요.\n팔 때는 **매도**를 눌러요.'],
    ['g6.jpg', '"+1봉"을 누르면 **1거래일**이 지나가요. 작은 숫자는 지금 **몇 봉째**인지예요.\n"+5봉"은 **5거래일**을 한 번에 넘겨요.'],
    ['g7.jpg', '화면을 **내리면** 예약, 손절·익절이 있어요.\n%를 **직접 입력**하는 칸도 여기 있어요.'],
    ['g10.jpg', '그만하고 싶으면 맨 위 **종료**를 눌러요. 사고팔기 전에는 같은 자리에 **뒤로**가 있어요.\n컴퓨터에서는 매수·매도 칸 아래, **+30봉** 옆에 늘 있어요.'],
    ['g8.jpg', '**⛶** 를 누르면 차트가 화면에 꽉 차요.\n같은 자리의 **✕** 를 누르면 원래대로 돌아와요.'],
    ['g9.jpg', '**← 목록**을 누르면 차트 고르는 화면으로 돌아가요.\n이미 샀다면 **이 판은 거기서 끝나요.** 안 샀다면 다시 골라서 **마지막으로 본 봉**부터 볼 수 있어요.']] },
  rev: { t: '판이 끝난 화면', s: [
    ['r1.jpg', '판이 끝나면 **어느 회사였는지** 알려 줘요.'],
    ['r2.jpg', '**진한 노란 칸**이 처음 산 날부터 마지막에 판 날까지예요. **연한 칸**은 지켜본 날이고요.\n"매수", "매도" 화살표가 산 곳과 판 곳이고요.'],
    ['r3.jpg', '큰 숫자는 **이번에 산 돈**으로 번 %예요. 매수 금액과 총 계좌 수익률도 나와요.\n그 밑은 언제 몇 주를 사고팔았는지예요.'],
    ['r4.jpg', '**차트 목록으로**를 누르면 아까 고르던 차트 5개로 돌아가요.\n이미 한 차트는 어둡게 보여요.']] }
};
let tutK = null, tutI = 0, tutWant = null;
function tutShow() {
  const T = TUT[tutK], n = T.s.length, [img, tx] = T.s[tutI];
  $('tutT').textContent = T.t; $('tutImg').src = 'data/tut/' + img; $('tutTx').innerHTML = bold(tx);
  $('tutDots').innerHTML = T.s.map((_, i) => `<i class="${i === tutI ? 'on' : ''}"></i>`).join('');
  $('tutP').disabled = tutI === 0; $('tutN').textContent = tutI === n - 1 ? '알겠어요' : '다음';
}
function openTut(k) { if (!TUT[k]) return; tutK = k; tutI = 0; tutWant = null; TUT[k].s.forEach(x => { const im = new Image(); im.src = 'data/tut/' + x[0]; }); tutShow(); $('tut').hidden = false; }
function closeTut() { if (tutK) LS.set(PFX + '.tut.' + tutK, 1); $('tut').hidden = true; tutK = null; nextStart(); }
function maybeTut(k) { if (LS.get(PFX + '.tut.' + k, 0) || tutK) return; if (!$('rules').hidden || !$('nick').hidden || !$('intro').hidden || !LS.get(PFX + '.rules', 0)) { tutWant = k; return; } setTimeout(() => { if (!tutK && !LS.get(PFX + '.tut.' + k, 0)) openTut(k); }, 400); }
const tutGo = d => { const n = TUT[tutK].s.length; if (tutI + d >= n) return closeTut(); tutI = clamp(tutI + d, 0, n - 1); tutShow(); };
$('tutN').onclick = () => tutGo(1); $('tutP').onclick = () => tutGo(-1); $('tutX').onclick = closeTut;
document.addEventListener('click', e => { const b = e.target.closest('.qbtn'); if (b) openTut(b.dataset.tut); });
document.addEventListener('keydown', e => { if (!tutK) return; if (e.key === 'Escape') closeTut(); else if (e.key === 'ArrowRight') tutGo(1); else if (e.key === 'ArrowLeft') tutGo(-1); e.stopImmediatePropagation(); }, true);
{ let sx = null; const im = $('tutImg').parentNode; im.addEventListener('pointerdown', e => { sx = e.clientX; }); im.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) tutGo(dx < 0 ? 1 : -1); }); }

// 사파리 두 손가락 확대(페이지 전체) 막기. 차트 안(.chartwrap)은 차트가 직접 확대해서 그대로 둠
// 이미 커져 버린 화면(zm)이면 막지 않아서 손가락으로 줄일 수 있게 함
const ZM = { on: false };
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => { if (ZM.on) return; if (!e.target.closest || !e.target.closest('.chartwrap')) e.preventDefault(); }, { passive: false });
{ const R0 = document.documentElement, vv = window.visualViewport;
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) R0.classList.add('touch');
  // 화면이 줄어 보이게 담긴 경우(창 너비 > 기기 너비)엔 16px도 작게 보여 확대됨 → 그만큼 입력 글자 키움
  const fs = () => { const sw = screen.width || innerWidth, k = R0.classList.contains('touch') && innerWidth > sw + 2 ? innerWidth / sw : 1; R0.style.setProperty('--inpfs', Math.min(28, Math.ceil(16 * k)) + 'px'); };
  const zm = () => { const on = !!vv && vv.scale > 1.02; if (on !== ZM.on) { ZM.on = on; R0.classList.toggle('zm', on); } };
  fs(); zm(); addEventListener('resize', fs); if (vv) { vv.addEventListener('resize', zm); vv.addEventListener('scroll', zm); }
  // 입력을 마치면 확대를 되돌림(사파리에서 화면 배율 설정을 한 번 바꿨다 돌려놓으면 1배로 돌아옴)
  const vm = document.querySelector('meta[name=viewport]'), base = vm && vm.content;
  document.addEventListener('focusout', e => { if (!vm || !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; vm.content = base.replace('maximum-scale=1', 'maximum-scale=1.01'); requestAnimationFrame(() => { vm.content = base; setTimeout(zm, 300); }); });
}
/* ===== 기록 백업 ===== */
const B64 = { to: u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }, from: t => Uint8Array.from(atob(t), c => c.charCodeAt(0)) };
async function zipStream(u8, how) { const cs = how === 'z' ? new CompressionStream('gzip') : new DecompressionStream('gzip'); return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer()); }
// 기록 글자: MLCG2:글자수:검사값:내용. 카톡·메모를 거치며 끼는 띄어쓰기·안 보이는 글자는 빼고 읽고, 빠지거나 바뀌면 정확히 알려 줌
const bakChk = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); };
// MLCG3: 지난 판의 매매 내역을 숫자 줄로 줄이고(종목 이름·시장·수익률은 빼고 새 기기에서 다시 채움), deflate로 압축한 뒤 한글 음절 한 글자에 13비트씩 담아요.
// 앞뒤에 잘려도 되는 여분(▒)과 시작·끝 표시가 있고, 표시마다 글자 수와 검사값이 있어서 어디가 빠졌는지 알 수 있어요.
const HB = 0xAC00, HN = 8192, HRX = /[\uAC00-\uCBFF]/g;
function bakPackH(r) { const o = Object.assign({}, r); delete o.n; delete o.m; delete o.ret; o._k = 1;
  if (o.start != null) o.start = Math.round(o.start * 100) / 100; if (o.endV != null) o.endV = Math.round(o.endV * 100) / 100;
  o.tr = (r.tr || []).map(t => { const x = [t.i - r.s0, t.s, t.p, t.q, t.w], e = {}; let k = 0; for (const key in t) if (!'ispqw'.includes(key) || key.length > 1) { e[key] = t[key]; k = 1; } return k ? x.concat([e]) : x; }); return o; }
function bakLiteUn(x) { const [, id, dt, c, start, endV, snk, fl] = x, L = IDX && IDX.list && IDX.list.find(y => y.c === c);
  return Object.assign({ id, at: id + dt, c, n: L ? L.n : c, m: L ? L.m : '', start, endV, ret: endV / start - 1, lite: 1, tr: [] }, snk ? { snk } : {}, fl & 1 ? { bk: true } : {}, fl & 2 ? { snkIn: 1 } : {}); }
function bakUnpackH(o) { if (!o || !o._k) return o; const r = Object.assign({}, o); delete r._k; const L = IDX && IDX.list && IDX.list.find(x => x.c === r.c);
  r.n = L ? L.n : r.c; r.m = L ? L.m : ''; r.ret = r.endV / r.start - 1;
  r.tr = (o.tr || []).map(x => Object.assign({ i: x[0] + r.s0, s: x[1], p: x[2], q: x[3], w: x[4] }, x[5] || {})); return r; }
const hanTo = u8 => { let out = '', acc = 0, nb = 0; for (const b of u8) { acc = (acc << 8) | b; nb += 8; while (nb >= 13) { nb -= 13; out += String.fromCharCode(HB + ((acc >> nb) & 8191)); } acc &= (1 << nb) - 1; } if (nb) out += String.fromCharCode(HB + ((acc << (13 - nb)) & 8191)); return out; };
const hanFrom = (t, nBytes) => { const u8 = new Uint8Array(nBytes); let acc = 0, nb = 0, k = 0; for (let i = 0; i < t.length && k < nBytes; i++) { acc = (acc << 13) | (t.charCodeAt(i) - HB); nb += 13; while (nb >= 8 && k < nBytes) { nb -= 8; u8[k++] = (acc >> nb) & 255; } acc &= (1 << nb) - 1; } return u8; };
const hanLen = nBytes => Math.ceil(nBytes * 8 / 13);
const csCnt = st => st && Array.isArray(st.csf) ? st.csf.filter(f => (f.list || []).length || (f.ex || []).length).length : 0; // 조건이 들어 있는 검색식 수
const csTxt = st => { const n = csCnt(st); return n ? `검색식 ${n}개` : '검색식 없음'; };
async function bakMake() {
  const g = G ? Object.assign({}, G, { log: (G.log || []).slice(-30) }) : null;
  const full = new Set(histFull()), r2 = v => Math.round(v * 100) / 100;
  const Hp = H.map(r => full.has(r) ? bakPackH(r) : ['L', r.id, (r.at || r.id) - r.id, r.c, r2(r.start), r2(r.endV), r.snk || 0, (r.bk ? 1 : 0) | (r.snkIn ? 2 : 0)]); // 나머지 옛 판은 결과만
  const pf = Object.assign({}, prof, { sn: (prof.sn || []).map(e => [e.t, e.id, e.p, e.gid || 0, e.ext || 0]) });
  const j = JSON.stringify({ app: 'mlcg', v: 3, at: Date.now(), prof: pf, G: g, H: Hp, set }), u8 = new TextEncoder().encode(j);
  try { const z = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()), d = hanTo(z), c = bakChk(d);
    return `▒▒▒▒ 말랑말랑 차트게임 기록 ▒▒▒▒\n《MLCG3 ${z.length} ${c}》${d}《${z.length} ${c} MLCG3》\n▒▒▒▒ 여기까지 복사 ▒▒▒▒`; } catch (e) {}
  // deflate-raw가 안 되는 브라우저: 예전 형식
  const j2 = JSON.stringify({ app: 'mlcg', v: 2, at: Date.now(), prof, G: g, H, set }), u2 = new TextEncoder().encode(j2);
  let b; try { if (window.CompressionStream) b = B64.to(await zipStream(u2, 'z')); } catch (e) {}
  if (!b) return 'MLCG0:' + B64.to(u2);
  return `MLCG2:${b.length}:${bakChk(b)}:${b}`;
}
function bakScan3(t) { // 새 형식 읽기. 해당 없으면 null
  t = t.normalize('NFC'); const A = /《?\s*MLCG3\s+(\d+)\s+([0-9a-z]+)\s*》?/.exec(t), Z = /《?\s*(\d+)\s+([0-9a-z]+)\s+MLCG3\s*》?/.exec(t);
  const zOk = Z && (!A || Z.index > A.index); if (!A && !zOk) return null;
  const nB = +(A ? A[1] : Z[1]), chk = A ? A[2] : Z[2], n = hanLen(nB);
  const from = A ? A.index + A[0].length : 0, to = zOk ? Z.index : t.length, body = (t.slice(from, to).match(HRX) || []).join('');
  if (!A) { if (body.length < n) return { code: 'head', n, got: body.length }; }
  else if (!zOk) { if (body.length < n) return { code: 'tail', n, got: body.length }; }
  else if (body.length < n) return { code: 'short', n, got: body.length };
  const d = A ? body.slice(0, n) : body.slice(body.length - n);
  return bakChk(d) === chk ? { ok: 1, v: '3', d, n, nB } : { code: 'bad', n };
}
function bakErr(code, a, b) { const e = new Error(code); e.a = a; e.b = b; return e; }
function bakScan(t) { // 붙여 넣은 글자 상태: {ok, n, got, code}
  t = String(t || ''); const s3 = bakScan3(t); if (s3) return s3; const m = /MLCG2:(\d+):([0-9a-z]+):/.exec(t);
  if (m) { const n = +m[1], body = t.slice(m.index + m[0].length).replace(/[^A-Za-z0-9+/=]/g, '');
    if (body.length < n) return { code: 'short', n, got: body.length };
    const d = body.slice(0, n); return bakChk(d) === m[2] ? { ok: 1, v: '1', d, n } : { code: 'bad', n }; }
  const o = /MLCG([01]):/.exec(t);
  if (!o) { // 머리표(MLCG…)가 없거나 깨졌을 때: 압축 글자 시작(H4sI)부터 읽어 봄. 그것도 없으면 앞부분이 빠진 것
    const k = t.indexOf('H4sI'); if (k >= 0) return { ok: 1, v: '1', d: t.slice(k).replace(/[^A-Za-z0-9+/=]/g, ''), old: 1, nohead: 1 };
    const b = t.replace(/[^A-Za-z0-9+/=]/g, ''); return { code: !t.trim() ? 'empty' : b.length > 200 ? 'head' : 'form' }; }
  const d = t.slice(o.index + o[0].length).replace(/[^A-Za-z0-9+/=]/g, ''); return { ok: 1, v: o[1], d, old: 1 };
}
async function bakRead(t) {
  const s = bakScan(t); if (!s.ok) throw bakErr(s.code, s.n, s.got);
  let d; try { let u8;
    if (s.v === '3') u8 = new Uint8Array(await new Response(new Blob([hanFrom(s.d, s.nB)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else { u8 = B64.from(s.d.replace(/=+(?=[^=])/g, '')); if (s.v === '1') u8 = await zipStream(u8, 'u'); }
    d = JSON.parse(new TextDecoder().decode(u8)); } catch (e) { throw bakErr(s.old ? 'old' : 'bad'); }
  if (Array.isArray(d.H)) d.H = d.H.map(x => Array.isArray(x) && x[0] === 'L' ? bakLiteUn(x) : bakUnpackH(x));
  if (d.prof && Array.isArray(d.prof.sn)) d.prof.sn = d.prof.sn.map(e => Array.isArray(e) ? Object.assign({ t: e[0], id: e[1], p: e[2] }, e[3] ? { gid: e[3] } : {}, e[4] ? { ext: 1 } : {}) : e);
  if (d.app !== 'mlcg' || !d.prof) throw bakErr('form'); return d;
}
// 붙여 넣는 방법: 손가락으로 쓰는 기기는 길게 누르기, 맥은 ⌘V, 다른 컴퓨터는 Ctrl+V
const isTouch = matchMedia('(hover:none) and (pointer:coarse)').matches, pasteHow = isTouch ? '길게 눌러' : /Mac/i.test(navigator.platform || navigator.userAgent) ? '누르고 ⌘V로' : '누르고 Ctrl+V로';
$('bakIn').placeholder = `여기를 ${pasteHow} 붙여 넣기`;
const bakMsg = e => ({ short: `글자 가운데가 빠졌어요.\n${fmt(e.a)}글자 중 ${fmt(e.b)}글자만 들어왔어요. 복사한 글자를 처음부터 끝까지 다 붙여 넣었는지 봐 주세요.`, bad: '글자 중간이 바뀌었어요.\n원래 기기에서 다시 복사해서 붙여 넣어 주세요.', old: '백업 글자가 아니거나 일부가 빠졌어요.\n복사한 글자를 처음부터 끝까지 다 붙여 넣었는지 봐 주세요.', empty: `붙여 넣은 글자가 없어요.\n빈칸을 ${pasteHow} 붙여 넣어 주세요.`, head: '글자 앞부분이 빠졌어요.\n맨 앞 ▒ 줄부터 같이 복사해서 붙여 넣어 주세요.', tail: '글자 뒷부분이 빠졌어요.\n맨 끝 ▒ 줄까지 같이 복사해서 붙여 넣어 주세요.' })[e.message] || '기록 글자를 못 찾았어요.\n▒ 줄부터 ▒ 줄까지 통째로 붙여 넣어 주세요.';
function bakLive() { const s = bakScan($('bakIn').value), el = $('bakSt');
  el.className = 'bakst ' + (s.ok ? 'ok' : s.code === 'empty' ? '' : 'no');
  el.textContent = s.ok ? (s.nohead ? '앞머리 없이 들어왔어요. 불러오기를 눌러 보세요' : s.old ? '예전 형식 기록이에요. 불러오기를 눌러 주세요' : `${fmt(s.n)}글자 다 들어왔어요. 불러오기를 눌러 주세요`) : s.code === 'short' ? `${fmt(s.n)}글자 중 ${fmt(s.got)}글자만 들어왔어요` : s.code === 'bad' ? '글자 중간이 바뀌었어요. 다시 복사해 주세요' : s.code === 'head' ? (e => e.n ? `앞부분이 빠졌어요 (${fmt(e.n)}글자 중 ${fmt(e.got)}글자)` : '글자 앞부분이 빠졌어요')(s) : s.code === 'tail' ? `뒷부분이 빠졌어요 (${fmt(s.n)}글자 중 ${fmt(s.got)}글자)` : s.code === 'form' ? '기록 글자가 아니에요' : ''; }
$('seedBak').onclick = () => { $('bak').hidden = false; $('bakIn').value = ''; bakLive(); $('bakOut').value = ''; $('bakCopy').disabled = true; $('bakInfo').textContent = '아직 이 기기에는 기록이 없어요.'; $('bakIn').focus(); };
$('bakB').onclick = async () => { $('bak').hidden = false; $('bakIn').value = ''; bakLive(); $('bakOut').value = ''; $('bakCopy').disabled = true; $('bakInfo').textContent = '만드는 중…';
  if (!prof) { $('bakInfo').textContent = '아직 이 기기에는 기록이 없어요.'; return; }
  const c = await bakMake(); $('bakOut').value = c; $('bakCopy').disabled = false; $('bakInfo').textContent = `지난 판 ${H.length}개${G ? ', 하던 판 1개' : ''}, ${csTxt(set)}, 후추 도감, 간식까지 담겼어요 (${fmt(c.length)}글자)`; };
$('bakX').onclick = () => { $('bak').hidden = true; };
$('bak').onclick = e => { if (e.target.id === 'bak') $('bak').hidden = true; };
$('bakCopy').onclick = async () => { const ta = $('bakOut'); if (!ta.value) return; try { await navigator.clipboard.writeText(ta.value); toast('복사했어요. 카톡이나 메모에 붙여 두세요', 3000); } catch (e) { ta.hidden = false; ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} if (ok) { ta.hidden = true; toast('복사했어요. 카톡이나 메모에 붙여 두세요', 3000); } else toast(isTouch ? '아래 글자를 길게 눌러 전체 선택 후 복사해 주세요' : `아래 글자가 골라져 있어요. ${pasteHow.includes('⌘') ? '⌘C' : 'Ctrl+C'}로 복사해 주세요`, 4000); } };
$('bakIn').addEventListener('input', bakLive);
// 아티팩트 틀은 클립보드 읽기를 막음(직접 붙여 넣기만 됨). 그래서 붙여넣기 버튼은 없애고, 창 어디서든 ⌘V(Ctrl+V)를 받게 함
document.addEventListener('paste', e => { if ($('bak').hidden || e.target === $('bakIn')) return; const t = e.clipboardData && e.clipboardData.getData('text'); if (!t) return; e.preventDefault(); $('bakIn').value = t; bakLive(); });
$('bakFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 5e6) return toast('파일이 너무 커요', 3000); $('bakIn').value = await f.text(); e.target.value = ''; $('bakLoad').click(); };
$('bakLoad').onclick = async () => { let d; try { d = await bakRead($('bakIn').value); } catch (e) { return modal(bakMsg(e)); }
  const when = new Date(d.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const mine = prof ? `\n\n지금 이 기기의 기록(지난 판 ${H.length}개${G ? ', 하던 판 1개' : ''}, ${csTxt(set)}, 도감, 간식)은 모두 가져온 기록으로 바뀌어요. 불러온 뒤 한 번은 되돌릴 수 있어요.` : '';
  modal(`${when}에 저장한 기록이에요.\n시드 ${won(d.prof.seed)}, 지난 판 ${(d.H || []).length}개${d.G ? ', 하던 판 1개' : ''}, ${csTxt(d.set)}.${mine}\n\n불러올까요?`, [{ t: '취소' }, { t: '불러오기', f: () => {
    // 가져온 기록만 남김: 게임 기록 칸은 모두 새로 쓰고, 중간에 실패하면 원래대로 되돌림
    const keys = ['.prof', '.game', '.hist', '.set', '.cands', '.seen', '.rules', '.intro'], old = {}; for (const k of keys) old[k] = localStorage.getItem(PFX + k);
    const W = (k, v) => localStorage.setItem(PFX + k, JSON.stringify(v)); // LS.set과 달리 실패하면 바로 알려 줌
    try { W('.prof', d.prof); W('.game', d.G || null); W('.hist', d.H || []); if (d.set) W('.set', d.set); else localStorage.removeItem(PFX + '.set');
      W('.cands', null); W('.seen', []); W('.rules', 1); W('.intro', 1); }
    catch (e) { for (const k of keys) { try { if (old[k] == null) localStorage.removeItem(PFX + k); else localStorage.setItem(PFX + k, old[k]); } catch (x) {} } return modal('불러오지 못했어요.\n이 기기 기록은 그대로예요. 저장 공간이 모자랄 수 있어요.'); }
    // 예전 기록은 "잘 들어왔나요?"에서 [네]를 누를 때까지 따로 보관(공간이 모자라면 보관 없이 진행)
    if (prof) { try { localStorage.setItem(PFX + '.undo', JSON.stringify({ t: Date.now(), n: H.length, old })); } catch (e) { try { localStorage.removeItem(PFX + '.undo'); } catch (x) {} } }
    location.reload(); } }]); };
function undoAsk() { let u; try { u = JSON.parse(localStorage.getItem(PFX + '.undo')); } catch (e) {} if (!u || !u.old) return;
  const drop = () => { try { localStorage.removeItem(PFX + '.undo'); } catch (e) {} };
  modal(`가져온 기록이 잘 들어왔나요?\n지금 기록: 지난 판 ${H.length}개${G ? ', 하던 판 1개' : ''}, ${csTxt(set)}.\n\n[네]를 누르면 이 기기에 있던 예전 기록(지난 판 ${u.n}개)을 지워요.\n[되돌리기]를 누르면 불러오기 전으로 돌아가요.`,
    [{ t: '되돌리기', f: () => { try { for (const [k, v] of Object.entries(u.old)) { if (v == null) localStorage.removeItem(PFX + k); else localStorage.setItem(PFX + k, v); } drop(); location.reload(); } catch (e) { modal('되돌리지 못했어요. 저장 공간이 모자랄 수 있어요.'); } } },
     { t: '네, 좋아요', f: () => { drop(); toast('예전 기록을 지웠어요'); } }]); }

/* ===== 사용법 ===== */
const HOWTO = [
  ['처음 시작', [['시드', '처음에 게임 돈을 정해요. 이 돈으로 계속 이어서 해요.'], ['처음부터 다시', '**일주일에 한 번** 할 수 있어요. 언제부터 되는지 위쪽 버튼에 떠요. 안 누르면 지금 돈으로 계속 이어서 해요. 다시 시작해도 지난 판, 장난감, 카드는 남아요.'], ['파산', '시드의 **1%** 아래로 떨어지면 파산이에요. **놀이방**에서 후추에게 간식을 **10만 원어치** 사 주면 그날 바로 다시 시작해요. 간식값은 새 시드에서 빠져요. 안 사 줘도 **다음 날 0시**부터 다시 시작해요. 첫 화면 **파산** 버튼을 누르면 안내가 다시 나와요. 일주일 한 번에는 안 들어가요.'], ['처음 켤 때', '인사 화면에서 **바로 시작**과 **설명 보기** 중에 골라요. 바로 시작은 닉네임과 시드만 정하면 되고, 설명 보기는 규칙과 그림 설명을 먼저 보여 줘요. **후추와 함께 하기**도 여기서 켜고 끌 수 있어요.', 28], ['화면 설명', '바로 시작을 골랐어도 화면 구석의 **?** 를 누르면 언제든 봐요.']]],
  ['의견 보내기', [['의견 보내기', '첫 화면 **의견 보내기**(PC는 자산 기록 옆 네모, 휴대폰은 후추 칸 아래 맨 오른쪽)를 누르면 설문지가 열려요. 로그인 없이 쓸 수 있고, 닉네임은 미리 채워져요. 안 열리면 주소를 복사해서 인터넷 창에 붙여 넣으면 돼요.', 28]]],
  ['1. 차트 고르기', [['이평선', '미리보기 차트에도 이평선 **5·10·20**일선이 얇게 보여요. 색은 매매 화면과 같아요. 60일선은 차트를 열면 보여요.'], ['고르기', '차트 **5개** 중 하나를 누르면 시작이에요.'], ['↻ 전체 새로고침', '5개가 새로 바뀌어요. 최근에 본 종목은 한동안 안 나와요. 아래로 내려 차트를 보는 중에도 **↻ 새로고침**이 따라와요. PC는 오른쪽 칸에 있고, 휴대폰은 오른쪽 위에 작은 동그라미로 떠 있어요.', 32], ['양봉 마감 시점', '마지막 봉이 빨간 봉인 차트만 나와요.'], ['완전 랜덤', '아무 차트나 나와요.'], ['시장·크기', '코스피·코스닥, 회사 크기(시가총액)를 고를 수 있어요.'], ['한 번 한 차트', '판이 끝나면 아까 5개로 돌아와요. 이미 한 차트는 어둡게 보이고 다시 못 해요. 5개를 다 하면 새로 나와요.']]],
  ['2. 차트 보기', [['일주일 눈금', '일봉 차트 바닥의 **짧은 눈금**은 한 주가 바뀌는 자리예요. 눈금과 눈금 사이가 일주일이에요. 차트를 많이 줄여 봉이 촘촘해지면 눈금은 숨겨져요.', 36], ['차트 선', '**차트 선** 버튼에서 평단선, 예약 주문선, 직전 고점·저점 선, 현재가 점선, 내 매수·매도 표시, 상한가·하한가 이름표를 하나씩 켜고 꺼요. 선을 꺼도 예약·손절·익절은 그대로 돼요.'], ['업종 보이기', '첫 화면에서 모드·시장·회사 크기를 고르는 칸 맨 아래 **업종 보이기**를 체크하면(휴대폰은 **바꾸기 ▼** 를 눌러 펴고 업종 줄에서 **보이기**) 첫 화면 차트 이름 옆과 매매 화면 차트 왼쪽 위에 업종이 나와요. 체크를 풀면 두 곳 모두 안 나와요. 켜 두면 상장폐지된 회사는 안 나와요. 2차전지나 로봇처럼 테마가 뚜렷한 회사는 업종 옆에 테마도 붙어요. 회사 이름은 그대로 숨겨져요.', 32], ['지표 끄기', '차트 아래 칸의 지표 이름 옆 **✕**를 누르면 그 지표만 꺼져요. 잠깐 나오는 **되돌리기**를 누르면 다시 켜지고, **보조지표** 메뉴에서도 켤 수 있어요.', 34], ['차트 늘리기', '차트 밑 **손잡이**를 아래로 끌면 차트와 보조지표가 길어지고, 아래 것들은 밀려 내려가요. 손잡이를 **두 번** 누르면 한 화면으로 돌아와요. 수급창 높이는 수급창 밑 손잡이로 따로 바꿔요.', 34], ['일·주·월·년봉', '버튼으로 바꿔요. 년봉은 **1년**이 봉 하나예요.'], ['크게·작게', '두 손가락으로 벌리거나 오므려요. 노트북 트랙패드도 같아요. 위아래로 밀면 화면이 내려가요. 마우스만 쓰면 차트 오른쪽 아래 **+ −** 버튼을 눌러요.'], ['예전 차트', '옆으로 밀거나, 차트 밑 **회색 막대**를 잡고 왼쪽으로 끌어요. 막대를 오른쪽 끝까지 끌면 오늘로 돌아와요. 위아래로 밀면 화면이 내려가요.'], ['십자선', '차트를 한 번 누르면 켜지고, 옆 **정보 칸**에 그 봉의 시가, 고가, 저가, 종가, 거래량이 나와요. 이평선, RSI 같은 숫자는 **지표 숫자**를 누르면 나와요. **⌃** 를 누르면 한 줄로 접히고, 윗줄을 잡고 끌면 옮겨져요. **×** 를 누르면 십자선과 정보 칸이 함께 꺼져요.', 31], ['차트 도구', '**연필** 버튼을 눌러요. PC는 차트 오른쪽 위, 휴대폰은 **지표 숨기기** 옆에 있어요. **구간 재기**, **가로선**, **추세선**, **네모**, **피보나치**, **평행선** 중에 골라 차트에 그려요. 구간 재기는 두 곳 사이가 몇 %이고 몇 봉인지 알려 줘요. **자석**을 켜면 점이 봉의 고가나 저가에 붙어요. 연필을 다시 누르면 도구가 접히고, 그린 것은 남아요.', 31], ['그린 것 지우기', '선을 누르면 나오는 **X**를 눌러요. 한꺼번에 지우려면 차트 위 **모두 지우기**를 눌러요. 바로 뒤에는 **되돌리기**로 살릴 수 있어요. 그린 것은 그 판의 결과 화면에도 그대로 나와요.', 31], ['고가·저가까지 %', '십자선으로 고른 봉의 고가·저가가 지금 가격에서 몇 % 떨어져 있는지 떠요.'], ['십자선 켠 채 넘기기', '차트 아래 띠나 오른쪽 가격 칸을 끌어요.'], ['보조지표', '이평선, 볼린저밴드, RSI, MACD, OBV, 윌리엄스 %R, CMO, 매물대, 수급, 보유 수량을 켜고 꺼요. **OBV**는 오른 봉의 거래량은 더하고 내린 봉은 빼서 쌓은 선이고, 회색은 20봉 평균이에요. **매물대 굵기**는 가격을 몇 칸으로 나눠 볼지예요. 굵게 12칸, 보통 20칸, 가늘게 28칸이고 거래량은 그대로예요. "전체 초기화"로 처음대로 돌아가요.', 33], ['CMO', '최근 20봉에서 오른 폭과 내린 폭을 견준 값이에요. 100에 가까울수록 오르기만, -100에 가까울수록 내리기만 한 거예요. 50 위는 많이 오른 자리, -50 아래는 많이 내린 자리로 봐요. 기간은 보조지표 창 아래 **CMO 설정**에서 바꿔요.', 33], ['보유 수량', '외국인·기관·개인이 600거래일 전보다 몇 주를 더 가졌는지 보여 줘요. 날마다 산 주식에서 판 주식을 빼서 쌓은 **어림값**이고, 그때보다 줄었으면 마이너스예요. 실제로 가진 전체 주식 수는 아니에요. 수급 자료가 없는 종목에는 안 나와요.', 33], ['지표 겹치기', '**보조지표** 창 맨 위에서 두 개를 차례로 누르면 한 칸에 겹쳐요. 차트에서 지표 이름을 위아래로 끌어 다른 칸에 놓아도 돼요. **모두 한 칸에 겹치기**는 켜 둔 것을 전부 합쳐요. 겹친 선은 저마다 제 눈금으로 그려서 선끼리 높이를 견주면 안 돼요. 오른쪽 숫자는 앞의 지표 것이에요. **풀기**를 누르면 다시 따로 나와요.', 33], ['선 색 바꾸기', '보조지표 창에서 이평선, 볼린저밴드, RSI, MACD, OBV, %R, 매물대 옆 **색 동그라미**를 누르고 원하는 색을 골라요. **기본 색**을 누르면 원래 색으로 돌아와요. 고른 색은 기억하고, 고르기 화면 미리보기 이평선에도 똑같이 나와요.'], ['지표 숨기기', '거래량만 남아요. 칸 사이 회색 손잡이를 끌면 높이가 바뀌어요. 휴대폰에서는 가운데 손잡이를 눌러야 잡히고, 다른 자리는 그냥 화면이 내려가요.'], ['직전 고점·저점', '지금 가격에서 몇 % 떨어져 있는지 늘 떠요.']]],
  ['3. 사고팔기', [['매수', '**3%부터 전부**까지 버튼으로 고르거나 **직접** 칸에 %를 넣고, 아니면 **금액** 칸에 살 돈을 원으로 적어요. 비율은 가진 **현금** 기준이에요. 금액을 적으면 그 금액으로, % 버튼을 누르면 다시 비율로 사요. 적은 금액이 현금보다 많으면 가진 만큼만 사요. 고른 비율과 적은 금액은 **다음 판에도 남아요**. 몇 주를 얼마에 사는지, **사고 남는 돈**이 얼마인지 누르기 전에 보여 줘요. 10만 원이 넘는 돈은 아랫줄에 한글로도 적어요. 휴대폰에서 매매 버튼을 **오른쪽**에 두면 옆의 **직접** 버튼을 눌러요. 화면이 내려가면서 비율과 금액 칸이 나와요.', 33], ['매도', '가진 **주식**의 몇 %를 팔지 고르고 눌러요. **3%부터 전부**까지 버튼으로 고르거나 **직접** 칸에 넣어요.', 33], ['가격', '지금 보이는 마지막 봉의 **종가**로, 1주 단위로 사고팔아요.'], ['상한가·하한가', '상한가로 끝난 날엔 못 사고(매수 버튼이 흐려져요), 하한가로 끝난 날엔 못 팔아요. 차트에 **상한가**, **하한가** 이름표가 붙어요. 전날 걸어 둔 예약 매수는 장중에 그 값에 닿았으면 체결돼요.'], ['거래정지', '정지된 날은 회색 가로줄로 보여요. 그동안은 사고팔기·예약·손절이 다 멈추고, 다음 봉을 누르면 정지 기간을 한 번에 건너뛰어요.'], ['상한가·하한가 다음 날', '주식을 들고 있는데 상한가나 하한가로 끝났다면, 다음 날로 넘길 때 **시가만** 먼저 보여 줘요. 몇 %로 시작하는지 보고 **시가에 매도**할지 **계속 들고 갈지** 골라요. 고르기 전엔 그날 고가·저가·종가가 안 보여요. 5봉 넘기는 중이어도 여기서 멈춰요. 시가가 하한가면 팔 수 없고, 하루 더 들고 가야 해요.'], ['화살표', '이번 판에 산 곳과 판 곳에 "매수", "매도" 화살표가 생겨요.'], ['총 수익률', '내 돈 전체(현금+주식)가 처음보다 얼마나 늘었는지예요.'], ['평가손익', '지금 들고 있는 주식만 산 값보다 얼마나 올랐는지예요. i 를 누르면 설명이 떠요.']]],
  ['4. 예약·손절·익절', [['예약', '정한 가격에 닿으면 사거나 팔아요. **체결되거나 직접 끌 때까지** 계속 걸려 있어요. 매수 예약과 매도 예약을 하나씩 걸 수 있어요. 차트에 점선으로 보여요.'], ['예약 끄기', '걸린 예약은 차트 왼쪽 위에 늘 떠 있어요. 옆의 **✕ 끄기**를 누르면 꺼져요. 예약 탭에서도 끌 수 있어요.'], ['예약 체결', '체결되면 알림이 뜨고 예약은 사라져요. 5봉 넘기는 중이면 그 봉에서 멈춰요. 같은 봉에 매수·매도 예약이 둘 다 닿으면 시가에 가까운 쪽만 체결되고 다른 하나는 남아요.'], ['손절·익절', '평단보다 몇 % 내리거나 오르면 알아서 팔아요. 몇 %만 팔지도 정할 수 있어요.'], ['둘 다 닿으면', '**예약만** 체결하고 손절·익절은 지워요. 팝업으로 알려 줘요.']]],
  ['5. 시간 넘기기', [['본전 알림', '창의 **차트 보기**를 누르면 창을 잠깐 내리고 차트를 볼 수 있어요. 고르기 전엔 다음 봉으로 못 넘어가요. 종가가 평단보다 **3% 넘게** 내려간 적이 있다가 값이 **평단**까지 올라오면 그 봉에서 멈추고 알려 줘요. 그 봉이 어떻게 끝나는지는 안 보여 주고, **본전에 팔지** 계속 들고 갈지 먼저 골라요. 같은 봉에 예약이나 손절·익절이 걸려 있으면 그쪽이 먼저라 알림이 안 떠요. 창에서 **이번 판만 안 보기**를 체크하면 그 판에서만 안 뜨고, 새 판부터 다시 떠요. 계속 끄고 싶으면 **차트 선** 메뉴에서 꺼요.'], ['+1봉 / +5봉', '**1거래일**, **5거래일**이 지나가요. +1봉(PC는 다음 1봉) 버튼 안의 **12/60**은 60봉 가운데 12봉째라는 뜻이에요. PC는 → 키로도 돼요.', 31], ['한 판', '**60거래일**이에요. 끝까지 가면 **1,000원**을 내고 **30거래일씩** 더 볼 수 있어요. 낸 돈은 총자산에서 바로 빠지고 판 수익률엔 안 들어가요. 현금이 모자라면 마이너스로 두었다가 다음에 팔 때 먼저 메워요. 첫 화면 **후추와 함께 하기**를 꺼 두면 연장은 **50,000원**이고, 현금이 그보다 적으면 연장할 수 없어요. 휴대폰에서는 +1봉·+5봉 자리에 **+30봉**과 **종료** 버튼이 나와요. PC는 두 버튼이 매수·매도 칸 아래에 늘 있고, **+30봉**은 60봉을 다 보면 켜져요.', 30], ['시간 알림', '처음 산 날부터 한 달마다 작게, 1년이 되면 크게 알려 줘요.'], ['수급', '개인·외국인·기관이 최근 **20거래일** 동안 사고판 양이에요. "전체 보기"로 그 전 날짜도 봐요. 차트 아래에 붙고, 한 번 켜면 끌 때까지 새 판에서도 켜져 있어요. 위쪽 회색 손잡이를 끌면 차트와 수급 칸 크기가 바뀌고, 그 크기로 계속 나와요. 휴대폰을 눕히면 차트 왼쪽에 겹쳐 나와요.', 20]]],
  ['6. 화면', [['매매 버튼 자리', '휴대폰을 세워서 볼 때 년봉 옆 **휴대폰 그림** 버튼을 누르면 매매 버튼이 아래나 오른쪽으로 옮겨져요. 그림 속 막대가 지금 자리예요. **아래**로 두면 비율 버튼과 **직접** %, **금액** 칸이 아래 줄에 나와요. 직접 넣은 %나 금액은 매수·매도 버튼에 적혀요.', 33], ['⛶ 전체화면', '차트 오른쪽 **⛶**(컴퓨터는 아래, 휴대폰은 위)를 누르면 차트가 화면을 꽉 채우고 **매수·매도·+1봉·+5봉·더보기·닫기**만 남아요. 매수·매도는 더보기에서 고른 비율로 바로 사고팔아요. 일·주·월봉, 보조지표, 예약, 손절·익절, 내 돈은 **더보기**에 있어요. **닫기**나 같은 자리의 **✕** 로 원래 화면으로 돌아와요. 판이 끝난 화면에서도 **⛶** 를 누르면 차트만 크게 봐요.'], ['버튼 옮기기', '컴퓨터에서는 버튼 묶음 왼쪽 **⠿** 손잡이를 끌어 원하는 곳에 둬요. 자리는 기억해요. 손잡이를 두 번 누르거나 더보기의 **버튼 처음 자리로**를 누르면 돌아가요. 휴대폰은 세우면 아래, 눕히면 오른쪽에 한 줄로 붙어요.'], ['낮은 화면', '휴대폰을 눕혔는데 화면이 아주 낮으면(사파리 위쪽 줄이 많을 때) 봉 차트와 얇은 거래량만 보여요. 다른 보조지표 칸은 **더보기 > 보조지표 칸 보기**로 켜요. 사파리 줄 없이 크게 보려면 **Claude 앱**에서 여는 게 가장 넓어요.'], ['화면 확대', '휴대폰에서 화면 전체는 커지지 않아요. 버튼을 빠르게 두 번 눌러도 그대로예요. 차트만 두 손가락으로 크게·작게 할 수 있어요. 혹시 화면이 커졌다면 두 손가락으로 오므려 줄이면 돼요.']]],
  ['7. 판 끝내기', [['종료', '휴대폰은 맨 위, 컴퓨터는 매수·매도 칸 아래에 있어요. 휴대폰에서 매매 버튼을 **오른쪽**에 두면 화면 맨 아래에 있어요. 들고 있던 주식은 그날 종가에 판 걸로 계산해요. 사고팔기 전에는 이 버튼이 **뒤로**예요. 누르면 결과 없이 바로 첫 화면으로 가고, 지난 판에도 안 남아요.'], ['결과', '몇 거래일 동안 얼마를 벌었는지(잃었는지) 한글로 알려 줘요. 회사 이름, 업종, 차트 날짜를 알려 주고 산 곳·판 곳을 보여 줘요. 큰 수익률은 **이번에 산 돈** 기준이고, 총 계좌 수익률은 작게 나와요. 여러 번 나눠 샀으면 주식에 가장 많이 들어가 있던 때의 금액으로 계산해요. 기간은 처음 산 날부터 마지막에 판 날까지예요. 안 팔고 끝내면 마지막 종가에 판 것으로 쳐요.', 30], ['같은 종목', '다른 판에서 산 곳·판 곳도 흐리게 보여요.'], ['지난 판', '**최근 20판**과 테두리 있는 판은 다시 볼 수 있어요(모두 30판까지). 줄마다 종목명 옆에 **업종**이 나오고(자료가 없는 회사는 빈칸), 팔 때마다 평균 산 가격보다 몇 % 올랐는지(내렸는지)가 세 번까지 나와요. 더 많이 팔았으면 **외 4번** 같은 글자를 눌러 나머지를 펼쳐요. 오른쪽 숫자는 그 판의 최종 수익률이에요. 차트 날짜와 플레이한 날은 제목 옆 **날짜 보기**를 누르면 나와요. 다 보고 **← 뒤로**를 누르면 아까 누른 줄로 돌아가요. 그 전 판은 자산 기록과 자랑 카드 숫자에만 남아요. 맨 위에는 지금까지 한 판 수와 차트 속에서 보낸 기간이 나와요. 한 번도 안 산 판은 빼고, 처음 산 날부터 판이 끝날 때까지를 더해요.', 28], ['자랑 카드', '한 판에 +10%·+20%·+50%를 넘기거나, 최고 수익률을 깨거나, 5판 연속 벌거나, 크게 물렸다가 본전을 넘기거나, 50·100판째가 되면 카드를 받아요. 첫 화면 **자랑 카드**에서 맨 위에 내 최고 카드, 아래에 모은 카드가 보여요. 누르면 크게 보고 옆으로 넘기며 저장해요. 장면은 **44가지**이고 카드 종류마다 달라요. 현재 자산이 시드의 **1.5배·2배·3배·4배·5배**가 되면 **시드 스페셜 카드**가 와요. 단계마다 한 번이고, 시드를 새로 정하면 다시 받을 수 있어요. 카드도 기록 옮기기에 같이 들어가요.', 28]]],
  ['첫 화면', [['차트 고르기', '**모드·시장·회사 크기**에서 원하는 걸 골라요. 고르면 차트 5개가 새로 나와요. 휴대폰에서는 접혀 있고, **바꾸기**를 누르면 펼쳐져요. 다 고른 뒤 맨 아래 검은 버튼을 누르면 차트를 새로 받고 저절로 접혀요. **새로고침**은 화면을 내려도 따라와요. PC는 오른쪽 칸, 휴대폰은 오른쪽 위에 있어요.', 32], ['주봉·월봉 미리보기', 'PC는 오른쪽 선택 메뉴 맨 밑의 **일봉·주봉·월봉**, 휴대폰은 새로고침 밑의 **일봉** 버튼(누를 때마다 일→주→월)으로 차트 5개가 한꺼번에 바뀌어요. 화면을 내려도 따라와요. 고른 봉은 다음에도 그대로예요. 상장한 지 얼마 안 된 회사는 월봉이 몇 개 없어서 왼쪽이 비어요. 가격과 등락률은 늘 하루 기준이에요.', 34], ['지난 판', '최근 한 판만 보이고, **더 보기**를 누르면 최근 20판이 펼쳐져요. 내려 보는 동안 제목 줄이 맨 위에 따라오고, 거기서 **접기**를 누르면 다시 접혀요. 총 수익률이 **10% 이상**이거나 한 번 판 매매가 **20% 이상**이면 금빛 테두리, 그만큼 잃었으면 짙은 남색 테두리, 한 판에 둘 다 있으면 초록색 테두리예요. 테두리 있는 판은 더 오래 남아서 모두 **30판**까지 볼 수 있어요. 판을 누르면 복기가 열려요.', 32], ['12월', '12월에는 맨 위 칸에 눈이 내려요. 1월이 되면 저절로 없어져요.']]],
  ['자산 기록', [['보기', '첫 화면 **자산 기록**을 누르면 내 돈이 어떻게 변했는지 그래프와 표로 나와요. 게임한 날짜 기준이고, 일별·주별·월별로 바꿔 볼 수 있어요.'], ['표 읽기', '번 날은 빨강, 잃은 날은 파랑이에요. **일차**는 게임한 날만 세요. 줄을 누르면 그날 한 판들이 펼쳐지고, 판을 누르면 그 판 결과로 가요. 리셋이나 파산으로 새 시드를 받은 건 번 돈으로 안 치고 따로 한 줄로 보여요.'], ['간식값', '30봉 연장이나 간식에 쓴 돈은 날짜 아래 **간식** 줄에 원 단위로 나와요. 증감과 수익률은 매매만 세고, 끝 자산에는 그 돈까지 빠져 있어요.']]],
  ['칭호', [['칭호', '이번 시드로 **번 돈**에 따라 바뀌어요. 새싹개미에서 시작해서 500만 원 알바개미, 3,000만 원 근로개미, 5,000만 원 종잣돈 부자, 1억 원 억대개미, 5억 원 슈퍼개미, 10억 원 경제적 자유, 50억 원 자본가, 100억 원 큰손, 500억 원 재벌, 1,000억 원 슈퍼리치, 1조 원 차트의 신까지 열두 단계예요. 돈을 잃으면 다시 내려가요.', 34], ['칭호 창', '첫 화면 맨 위 닉네임 옆 **칭호**를 누르면 다음 칭호까지 남은 돈이 보여요. 시드를 리셋하면 새싹개미부터 다시 하고, 전에 받은 칭호는 이 창에 남아요.', 31]]],
  ['닉네임', [['정하기', '처음 켤 때 닉네임을 적어요. 10자까지 돼요. 비워 두면 "후추 집사 4821"처럼 번호가 붙어요.'], ['바꾸기', '위쪽 줄 현재 자산 옆 이름을 누르면 바꿀 수 있어요. 자랑 카드에도 이 이름이 들어가요.']]],
  ['후추', [['후추 인사', '첫 화면에서 후추가 한마디 해요. 며칠째인지, 한 판 수, 후추 카드 수가 같이 나와요. 가만히 두면 가끔 걸어 나와 코를 핥거나, 뒹굴거나, 식빵 자세로 졸거나, 털을 고르거나, 머리를 비비거나, 벌러덩 누워 고개를 뒤집거나, 우리 앞까지 걸어와 올려다보며 야옹 하고 자리로 돌아가요. 칸 밖으로 나와 차트 사이 빈자리를 돌아다니거나 상자 테두리 위를 걷기도 해요. 버튼 위를 지나갈 때 누르면 냥 하고 다른 데로 가요.', 30], ['물건 옮기기', '첫 화면의 장난감, 밥그릇, 쉬는 자리를 **끌어서** 옮겨요. 장난감 무더기에서 하나씩 꺼낼 수 있고, 무더기 위에 놓으면 다시 쌓여요. 밥그릇은 후추 오른쪽에서만 움직여요. 옮긴 자리는 그대로 남아요. 컴퓨터에서 쉬는 자리는 선반에 정리돼 있어요. 끌어내면 바닥에 놓이고, 선반 위에 놓으면 다시 들어가요. 휴대폰에서는 장난감, 밥그릇, **후추**를 끌어서 옮기고, 쉬는 자리는 책장에서 눌러 골라요.', 32], ['장난감 바구니', '첫 화면의 바구니를 누르면 장난감이 한 칸씩 펼쳐져요. 누르면 꺼내고, 다시 누르면 넣어요. **놓는 모양**에서 **바구니에 담기**와 **쌓아 놓기** 중에 고를 수 있어요. 쌓아 둔 장난감을 눌러도 같은 칸이 열려요.', 32], ['까치와 물까치', '첫 화면에 가끔 날아와 후추 둘레를 종종걸음으로 돌아다녀요. 후추 머리 위나 장난감 무더기에도 앉고, 밥그릇의 밥을 뺏어 먹기도 해요. 차트를 가리지 않게 매매 화면에는 안 와요. 가끔 후추가 새를 노려보다 우다다 쫓아가기도 해요.', 23], ['후추 산책', '판 중에 후추가 가끔 차트 아래를 지나가다 멈춰서 우리나 차트를 보고, 우다다 뛰거나 데굴데굴 구르거나 공을 쫓아 놀고, 가끔 차트 위에 엎드리거나 차트 상자 위에 앞발을 걸치고 들여다봐요. PC에서는 상자 옆에 기대거나, 왼쪽 여백에 크게 앉아 같이 차트를 보거나, 상자 밖까지 걸어 다니고, 상자 위쪽 테두리를 난간처럼 밟고 걸어요. 골라 둔 쉬는 자리도 차트 옆에 놓여서 거기 올라앉아요. PC에서는 여백에 맞춰 크게 나오고 끌어서 옮길 수 있고, 휴대폰은 구석에 작게 나와요. 휴대폰에서는 후추나 쉬는 자리를 **손가락으로 끌어서** 차트 안 빈 곳으로 옮길 수 있어요. 다음에도 그 자리에 앉아요. 하루에 7% 넘게 움직이면 벌떡 서서 차트를 보기도 해요. 한 판이 40봉쯤 지나면 구석에서 잠들기도 해요. 누르면 **쓰다듬기**와 **츄르** 가운데 고를 수 있어요. 쓰다듬으면 공짜로 10봉 동안, 츄르를 주면 70봉 동안 얌전히 앉아 같이 차트를 봐요. 한 판에서 두 번째로 쓰다듬을 때는 격하게 쓰다듬어요. PC에서 버튼 위를 지나갈 때 누르면 냥 하고 비켜요.', 33], ['후추와 함께 하기', '첫 화면의 **동그란 후추**를 누르면 켜지고 꺼져요. PC는 제목 오른쪽, 휴대폰은 후추 칸 아래 맨 왼쪽에 있고, 켜면 **후추와 함께**, 끄면 **후추 쉬는 중**이라고 나와요. 매매 화면은 차트 위 **동그란 후추** 버튼에서 바꿔요. 켜 두면 발라당 누운 후추에 초록 테두리, 꺼 두면 웅크려 자는 후추에 회색 테두리예요. 끄면 후추 인사 칸, 간식 주기, 돌아다니는 후추가 모두 안 나와요. 꺼 둔 동안은 판이 끝나도 후추 카드가 오지 않아요. 도감, 자랑 카드, 모은 것은 그대로 남아요. 다시 켜면 처음처럼 나와요.', 23], ['츄르', '차트 안을 걷는 후추를 누르거나 차트 위 **동그란 후추** 버튼에서 츄르(1,000원)를 주면 **70봉 동안** 구석에 앉아 있어요. 그 뒤에는 다시 돌아다녀요. PC는 차트 상자 왼쪽 여백에 앉아서 차트를 안 가려요. 30봉 더 볼 때 낸 돈도 츄르로 치지만, 얌전히 있는 동안이면 70봉을 다시 세지 않아요.', 33], ['간식 가게', '첫 화면 **간식 주기**에서 게임 돈으로 간식을 사 줘요. 창을 닫으면 후추가 밥그릇까지 걸어가서 먹고 돌아와요. 츄르와 챠오츄르는 그릇이 필요 없어서 제자리에 있어요. 효과는 없고 도감 맨 아래에 쌓여요.', 20], ['놀이방', '첫 화면 **놀이방**을 눌러요. **애정 표현**의 쓰다듬기, 안아주기, 사랑한다 말해주기, 격하게 쓰다듬기는 돈이 안 들어요. 누를 때마다 다른 말을 해요. **장난감으로 놀아주기**는 사 준 장난감이 있으면 돼요. **궁디팡팡**을 누르면 손이 토닥여 주고, 멈추면 더 해 달라고 해요. **격하게 쓰다듬기**를 누르면 머리부터 등까지 천천히 쓸어 줘요. 사랑한다 말해주기를 누르면 후추가 머리를 비비거나 앞발로 꾹꾹이를 해요. 말은 일곱 가지가 섞여서 나오고, 다 나온 뒤에 다시 섞여요. **장난감**, **쉬는 자리**, **꾸미기**는 게임 돈으로 사 주고, 한 번 사면 계속 내 것이에요. 판 중에는 살 수 없어요.', 30], ['골라 두기', '놀이방 창 위쪽 후추에게 바로 보여요. 장난감은 같은 것도 여러 개 살 수 있고, 사 줄 때마다 후추 옆 무더기에 얹혀요. 하나를 골라 두면 매매 화면에서 그걸 물고 다녀요. 안 고르면 가진 것 중에서 돌아가며 물어요. 쉬는 자리를 사 주면 후추가 바로 그리로 가고, 첫 화면에서 다른 자리를 누르면 그리로 옮겨 가요. 꾸민 채로 앉는 건 방석에서만 돼요. 방석이나 캣타워에는 장난감이 하나씩 올라가 있어요. 골라 둔 꾸미기는 매매 화면에서 걷는 후추도 하고 다녀요. 산 물건은 기록 옮기기에도 같이 가요.', 22], ['밥시간', '첫 화면의 **밥그릇**을 누르면 사료가 나와요. 후추가 하던 걸 멈추고 달려와서 먹고 돌아가요. 누를 때마다 와서 먹고, 돈은 안 들어요. 누르지 않아도 2시간에 한 번쯤은 저절로 나와요. 놀이방 **쉬는 자리**에서 **자동 급식기**를 사면 밥그릇 옆에 늘 서 있어요. 안 사도 밥은 똑같이 줄 수 있어요.', 26], ['후추가 와요', '판이 끝나면 후추가 한 마리 와요. 그 판에서 **3% 넘게 벌면** 신난 후추, **3% 넘게 잃으면** 시무룩한 후추, 그 사이면 평소 후추예요.'], ['스페셜 후추', '10판, 50판, 한 판 +20%·+50%, 5판 연속으로 벌기, 첫 파산, 한 판 -20%, 7일 쉬었다 오기를 하면 와요. 간식 주기, 물건 사 주기, 놀아주기, 3판 연속으로 벌기, 밤 12시 넘어 한 판 끝내기처럼 조건을 채우면 와요. 모두 **55장**이고, 가끔 깜짝으로도 와요.', 28], ['후추 도감', '첫 화면 **후추 도감**에서 모은 후추를 봐요. 모두 **101장**이고, 못 본 후추는 그림자로 나와요. 스페셜 후추는 오는 조건도 같이 보여요. 깜짝 후추는 나오기 전까지 그림자도 없어요. 같은 후추를 **5번** 모으면 반짝여요.', 28], ['자랑 카드', '첫 화면이나 판 끝난 화면의 **자랑 카드**를 눌러요. **그림 저장** 버튼으로 저장해요. 안 되면 휴대폰은 그림을 길게 눌러서, 컴퓨터는 오른쪽 클릭으로 저장해요. 카드 숫자는 처음 시작하거나 리셋한 뒤로 한 모든 판을 모은 거예요. 카드를 받을 때 가진 장난감이 같이 나오고, 쉬는 자리를 골라 뒀으면 그림 한쪽에 놓이거나 가끔 그 자리 장면이 배경이 돼요. 아래 확인 코드는 카드 숫자로 만든 거예요.']]],
  ['인터넷', [['다시 받기', '인터넷이 느리거나 끊겨 차트, 수급, 차트 목록, 조건 검색 자료가 제때 안 오면 **⟳ 다시 받기** 버튼이 떠요. 누르면 그 자료만 다시 받아요. 하던 판, 가진 주식, 예약, 고른 조건은 그대로예요. 수급 자료가 원래 없는 종목은 "수급 자료가 없어요"라고 따로 나와요.']]],
  ['기록', [['저장', '지금 쓰는 휴대폰·컴퓨터 브라우저에 남아요. 업데이트해도 그대로예요.'], ['다른 기기', '기록이 따로예요. 후추 도감도 같이 옮겨져요. Claude 앱과 사파리·크롬도 서로 따로예요. 브라우저 기록을 지우면 같이 지워져요.'], ['기록 옮기기', '위쪽 **기록 옮기기**에서 **내 기록 복사**를 눌러 카톡 나와의 채팅이나 메모에 붙여 둬요. 지난 판, 하던 판, 검색식(저장 안 한 것까지), 후추 도감, 간식이 다 들어가요. 복사할 때와 불러올 때 검색식이 몇 개인지 보여 줘요. 차트 고르기 5개는 안 들어가고 새 기기에서 새로 받아요. 글자는 한글 덩어리로 짧게 만들어지고, 앞뒤에 ▒ 줄이 붙어요.'], ['기록 불러오기', '다른 곳에서 **기록 옮기기**를 열고 그 글자를 칸에 붙여 넣거나(휴대폰은 칸을 **길게 눌러서**, 맥은 **⌘V**, 다른 컴퓨터는 **Ctrl+V**) **파일 고르기**로 고른 뒤 **불러오기**. 칸 아래에 글자가 다 들어왔는지, 몇 글자가 빠졌는지 바로 떠요. ▒ 줄부터 ▒ 줄까지 통째로 붙여 넣으면 돼요. 카톡에서 복사할 때 끼는 줄바꿈이나 이름·시간은 알아서 빼고 읽어요. 앞이나 뒤가 잘렸으면 어느 쪽이 빠졌는지 알려 줘요. 예전에 복사해 둔 글자도 그대로 돼요. 그 기기의 기록이 복사해 둔 기록으로 **바뀌어요**. 불러온 뒤 **잘 들어왔나요?** 창에서 **네, 좋아요**를 누르면 예전 기록이 지워지고, **되돌리기**를 누르면 불러오기 전으로 돌아가요. 처음 시드 정하는 화면의 **다른 곳에서 하던 기록이 있어요**로도 돼요.', 21]]],
  ['조건 검색', [['휴대폰에서 찾기', '**바꾸기**를 누르고 **조건 검색**을 고르면 바로 아래에 전략 이름이 나와요. 이름을 누르면 전략 목록이 펼쳐지고, 맨 끝에 **새로 만들기**가 있어요. **고치기**를 누르면 조건과 조건식을 고치는 큰 화면이 열려요. 거기서 조건의 파란 글자(A, B, C)를 누르면 조건식에 들어가요. **닫기**를 누르고 **이 조건으로 차트 찾기**를 눌러요.', 32], ['찾는 법', '모드에서 **조건 검색**을 고르면 아래에 상자가 열려요. **+ 조건 추가**로 조건을 넣고 **이 조건으로 차트 찾기**를 눌러요. 맞는 과거 시점을 최대 5개 보여 줘요. 적게 나오면 나온 것만, 하나도 없으면 못 찾았다고 알려 줘요. 검색식 목록은 **말랑이의 검색식**, **아빠의 검색식**(게임에 들어 있는 것)과 **내 검색식**(내가 저장한 것)으로 나뉘어요. 들어 있는 검색식은 지우거나 덮어쓸 수 없고, 고치면 **내 검색식으로 저장**돼요. 기록 옮기기에는 내 검색식만 들어가요. 저장한 검색식은 **조건 N개 펼쳐 보기**로 접혀 있어서 조건식 한 줄만 보여요. 눌러서 펼치고, **조건 접기**로 다시 접어요.'], ['조건 설정', '왼쪽 목록에서 재료(주가 비교, 이평 돌파, 수급 연속 등)를 누르면 오른쪽에 설정이 나와요. 거기서 숫자를 정해요. **주기**는 일·주·월, **N봉전 기준**은 며칠 전 봉으로 볼지예요. **검색 구간**을 켜면 "N봉 안에 M번 이상"으로 봐요. **결과 제외**는 그 조건에 맞는 걸 빼요.'], ['더 있는 재료', '**종가와 이평**, **MACD** 0선 위·아래, **일목 기준선** 위·아래, **OBV** 평균 위·아래, **시가총액**, **거래대금 순위**(상위 50·100·200위 안)도 있어요. 시가총액은 지금 시가총액에 그날 주가 비율을 곱한 어림값이고, 거래대금 순위는 그날 이 게임에 든 종목 가운데 순위라서 실제 시장 순위와 조금 다를 수 있어요.'], ['어림한 재료', '**체결강도 (어림)** 는 진짜 자료가 없어서 그날 종가 위치와 개인 순매수로 어림해요. 진짜 값과 다를 수 있어요. **거래량회전율 순위 (어림)** 는 지금 상장주식수로 회전율을 구하고, 그해 실제 상장회사 수에 맞춰 순위를 매겨요. **최고가 근접**은 어림이 아니라 그대로 계산해요. 세 가지 다 아빠의 검색식 **맥점 돌파 검색식 (어림)** 에 들어 있어요.', 33], ['조건식', '조건마다 A, B, C 글자가 붙어요. 아래 버튼으로 and, or, 괄호를 넣어요. 식 안의 **and·or를 누르면 서로 바뀌어요.** 글자나 괄호를 누르면 그 뒤로 파란 커서가 가고, 버튼은 커서 자리에 들어가요. **◀ ▶** 로 커서를 옮기고 **⌫ 지우기**는 커서 바로 앞을 지워요. 컴퓨터에선 화살표·백스페이스·글자 키도 돼요. and를 or보다 먼저 계산해요. 헷갈리면 괄호로 묶어요. 괄호가 안 맞으면 빨간 글씨로 알려 줘요. 체크를 끈 조건은 식에서 빠져요.'], ['전략 저장', '**저장**을 누르면 지금 조건과 조건식이 저장돼요. 처음 저장할 땐 이름을 물어요. **다른 이름으로 저장**은 복사본을 새로 만들어요. 바꾸고 저장 안 했으면 주황색 **● 저장 안 됨**이 떠요. 그 상태로 다른 전략을 고르면 저장할지 물어요. 저장 안 해도 새로고침이나 차트 찾기로 하던 게 지워지진 않아요. 마지막에 쓴 전략을 기억하고, 기록 옮기기에도 같이 들어가요.'], ['재료 몇 가지', '**이평 배열**은 두 부등호를 따로 골라요(5 < 20 > 60 같은 것도 돼요). 이평 네 개를 한꺼번에 보려면 **이평 배열 (4개)** 를 써요. **등락률**은 몇 봉 전 종가와 비교할지 고르고, 이하는 같은 쪽으로 0%부터 그만큼까지예요. **캔들 모양**은 양봉·음봉·상관없음, 몸통 % 이상·이하, 윗꼬리·아래꼬리가 몸통의 몇 배인지로 찾아요. 도지는 상관없음 + 몸통 0.3% 이하로 찾으면 돼요.'], ['주봉·월봉', '시작 시점까지의 날만 써요. 아직 안 끝난 이번 주·이번 달 봉은 그날까지의 가격으로 만들어 0봉전으로 봐요.'], ['알아 둘 점', '수급 금액은 하루 순매수 금액을 더한 값(백만 원)이고, 거래대금은 종가×거래량으로 어림한 값이에요. 모드·시장·회사 크기 중 양봉 마감은 안 쓰고 시장·회사 크기는 그대로 써요. 오래 걸리면 **그만 찾기**로 멈춰요. 찾는 대로 하나씩 목록에 뜨고, 매매를 시작하면 찾기는 멈춰요. 같은 조건으로 **전체 새로고침**을 누르면 멈춘 자리부터 이어 찾고, 미리 찾아 둔 다음 5개가 바로 나와요. 다 돌았으면 찾아 둔 것들에서 다시 섞어요. 같은 날 함께 나올 수 없는 조건(예: 0봉전 정배열과 0봉전 역배열)은 찾기 전에 알려 줘요.']]],
];
function renderHelp() { $('helpList').innerHTML = `<p class="hwhen">v${NEWS[0].v} · ${esc(NEWS[0].d)} 업데이트<br>바뀐 설명에는 바뀐 날짜와 시각을 붙여 뒀어요.</p>` + HOWTO.map(([h, l]) => `<h3>${esc(h)}</h3><ul>${l.map(([b, x, v]) => `<li><b class="lb">${esc(b)}${v ? `<small class="hchg">${esc((NEWS.find(n => n.v === v) || NEWS[0]).d.replace(/^\d+년 /, ''))} 바뀜</small>` : ''}</b><span>${bold(x)}</span></li>`).join('')}</ul>`).join('') + '<h3>화면 설명 다시 보기</h3><div class="tutpick"><button class="btn ghost" type="button" data-t="home">차트 고르는 화면</button><button class="btn ghost" type="button" data-t="game">사고파는 화면</button><button class="btn ghost" type="button" data-t="rev">판이 끝난 화면</button></div><p><button id="rulesAgain" class="btn ghost" type="button">규칙 다시 보기</button></p>';
  $('helpList').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { $('help').hidden = true; openTut(b.dataset.t); });
  $('rulesAgain').onclick = () => { $('help').hidden = true; rulesOpen(false); }; }
$('helpB').onclick = () => { renderHelp(); $('help').hidden = false; };
$('helpX').onclick = () => { $('help').hidden = true; };
$('help').onclick = e => { if (e.target.id === 'help') $('help').hidden = true; };

/* 전체화면 휴대폰: 더보기 = 자세한 매매 칸 열기 */
$('mMore').onclick = () => document.body.classList.toggle('tcopen');
$('mFsX').onclick = () => { fsOff(); fsPlace(); setTimeout(() => { fitChart(); chart && chart.draw && chart.draw(); }, 60); };
// PC 전체 화면: 버튼 묶음을 손잡이로 끌어 옮기고 자리를 기억(화면 비율로). 화면 밖으로는 안 나감
const fsPC = () => document.body.classList.contains('fs') && matchMedia('(min-width:900px) and (min-height:501px)').matches;
function fsLow() { const b = document.body, was = b.classList.contains('fslow'), on = b.classList.contains('fs') && innerHeight <= 330 && innerWidth > innerHeight;
  b.classList.toggle('fslow', on); if ($('fsSub')) $('fsSub').textContent = set.fsSub ? '보조지표 칸 숨기기' : '보조지표 칸 보기';
  if (was !== on && chart && chart.draw) chart.draw(); }
function fsPlace() { fsLow(); const m = $('mbar'); if (!m) return; if (!fsPC() || !set.fsPos) { m.style.left = m.style.top = m.style.bottom = ''; return; }
  const w = m.offsetWidth, h = m.offsetHeight, x = Math.min(Math.max(4, set.fsPos.x * innerWidth), innerWidth - w - 4), y = Math.min(Math.max(4, set.fsPos.y * innerHeight), innerHeight - h - 4);
  m.style.left = x + 'px'; m.style.top = y + 'px'; m.style.bottom = 'auto'; }
{ const g = $('mGrip'), m = $('mbar'); let d = null;
  g.addEventListener('pointerdown', e => { if (!fsPC()) return; e.preventDefault(); e.stopPropagation(); const r = m.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top }; try { g.setPointerCapture(e.pointerId); } catch (x) {} });
  g.addEventListener('pointermove', e => { if (!d) return; const w = m.offsetWidth, h = m.offsetHeight; const x = Math.min(Math.max(4, e.clientX - d.dx), innerWidth - w - 4), y = Math.min(Math.max(4, e.clientY - d.dy), innerHeight - h - 4);
    m.style.left = x + 'px'; m.style.top = y + 'px'; m.style.bottom = 'auto'; });
  const up = () => { if (!d) return; d = null; const r = m.getBoundingClientRect(); set.fsPos = { x: r.left / innerWidth, y: r.top / innerHeight }; save(); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
  g.addEventListener('dblclick', () => { delete set.fsPos; save(); fsPlace(); });
  $('fsSub').onclick = () => { set.fsSub = set.fsSub ? 0 : 1; save(); fsLow(); chart && chart.draw && chart.draw(); };
  $('fsReset').onclick = () => { delete set.fsPos; save(); fsPlace(); toast('버튼을 처음 자리로 옮겼어요'); };
  addEventListener('resize', () => fsPlace()); }
$('tcX').onclick = () => document.body.classList.remove('tcopen');

/* ===== 업데이트 소식 ===== */
const NEWS = [
  { v: 36, d: '@UPTIME@', t: ['일봉 차트 바닥의 **짧은 눈금**으로 일주일이 어디서 끊기는지 볼 수 있어요. 차트를 많이 줄여 봉이 촘촘해지면 숨겨져요'] },
  { v: 35, d: '2026년 12월 27일 오후 10:13', t: ['첫 화면이 **더 빨리** 떠요. 차트가 먼저 나오고 후추는 조금 뒤에 나타나요', '차트를 길게 늘렸을 때 끌기와 확대가 **더 부드러워졌어요**', '여러 판을 이어서 해도 메모리를 덜 써요'] },
  { v: 34, d: '2026년 12월 27일 오후 9:16', t: ['차트 아래 지표 이름 옆에 **✕**가 생겼어요. 누르면 그 지표만 꺼지고, **되돌리기**로 다시 켜요', '차트 밑 **손잡이**를 끌면 차트를 **길게** 늘릴 수 있어요. 두 번 누르면 한 화면으로 돌아와요', '**칭호**가 열두 단계가 됐어요. 큰손, 재벌, 슈퍼리치, 차트의 신이 더해지고, 단계마다 다른 후추와 테두리가 붙어요', '첫 화면 미리보기의 **일봉·주봉·월봉** 버튼을 옮겼어요. PC는 오른쪽 메뉴 맨 밑, 휴대폰은 새로고침 밑에서 따라와요'] },
  { v: 33, d: '2026년 12월 27일 오후 3:59', t: ['컴퓨터 첫 화면에도 **물건 선반**과 **장난감 바구니**가 생겼어요. 선반에서 끌어내 원하는 곳에 둘 수 있어요', '매수·매도에 **3%, 5%** 버튼이 생겼고, **직접** %와 **금액**으로 사는 칸이 생겼어요. 넣어 둔 값은 다음 판에도 남아요', '큰 돈 아랫줄에 **한글 금액**을 같이 적어요', '후추가 하는 **말**이 많이 늘었어요. 한 번씩 다 나온 뒤에 다시 섞여요', '후추가 **데굴데굴** 구르고, 두 발로 서서 두리번거리고, **눈을 천천히 끔뻑**여요. 동작이 골고루 나오고 **우다다**가 늘었어요', '츄르를 주면 판 끝까지가 아니라 **70봉 동안** 얌전히 있어요', '첫 화면 차트 5개를 **일봉·주봉·월봉**으로 미리 볼 수 있어요. 이평선 글자 옆 버튼을 누르면 다섯 개가 한꺼번에 바뀌어요', '조건 검색 **아빠의 검색식**에 **맥점 돌파 검색식 (어림)** 이 들어왔어요. 새 재료 **최고가 근접**, **거래량회전율 순위 (어림)**, **체결강도 (어림)** 도 내 검색식에 쓸 수 있어요', '보조지표에 **CMO**와 **외국인·기관·개인 보유 수량**이 생겼어요', '차트 아래 지표를 한 칸에 **겹쳐** 볼 수 있어요. **보조지표** 창에서 두 개를 차례로 누르거나, 차트에서 지표 이름을 다른 칸으로 끌어다 놓으세요. **모두 한 칸에 겹치기**도 있어요'] },
  { v: 32, d: '2026년 12월 25일 오전 7:15', t: ['휴대폰 첫 화면 **후추 칸**을 정돈했어요. 쉬는 자리는 오른쪽 **작은 책장**에 있고, 누르면 후추가 그 자리로 옮겨 앉아요. 후추는 왼쪽에 있고, 잡고 끌면 옆으로 옮겨져요', '휴대폰에 **장난감 바구니**가 생겼어요. 누르면 장난감을 하나씩 꺼내고 넣을 수 있어요. 바구니 대신 바닥에 **쌓아 놓기**로 바꿀 수도 있어요', '휴대폰 **바꾸기** 칸을 다시 만들었어요. 모드마다 짧은 설명이 붙었고, 조건 검색 전략도 여기서 바로 골라요. 차트를 찾으면 저절로 접혀요', '휴대폰에서 조건은 **고치기**를 누르면 나오는 큰 화면에서 바꿔요', '휴대폰 **새로고침** 버튼이 작아졌어요. 화면을 내리면 옅은 동그라미로 오른쪽 위에서 따라와요', '**지난 판**을 펼쳐 보는 동안 제목 줄이 따라와서, 어디서든 **접기**를 누를 수 있어요'] },
  { v: 31, d: '2026년 12월 25일 오전 5:40', t: ['차트에 직접 그릴 수 있는 **도구**가 생겼어요. **연필** 버튼을 누르면 구간 재기, 가로선, 추세선, 네모, 피보나치, 평행선이 나와요. **구간 재기**로 두 곳을 이으면 몇 % 움직였는지와 봉 수가 보여요', '그린 선은 누르면 나오는 **X**로 지워요. 차트 위 **모두 지우기**를 잘못 눌렀으면 바로 옆 **되돌리기**를 누르세요. **자석**을 켜면 점이 봉의 고가나 저가에 붙어요', '십자선 옆 **정보 칸**을 다섯 줄로 줄였어요. 이평선 같은 숫자는 **지표 숫자**를 눌러야 나와요. 한 줄로 접을 수 있고, 윗줄을 잡고 끌면 옮겨져요', '번 돈에 따라 바뀌는 **칭호** 여덟 단계가 생겼어요. 새싹개미에서 시작해요. 첫 화면 맨 위 칭호를 누르면 다음 칭호까지 얼마 남았는지 보여요', '휴대폰 매매 화면 맨 위를 정돈했어요. **자산**이 크게 보이고, 매매 버튼 자리를 바꾸는 버튼은 휴대폰 그림이 됐어요', '지금 몇 봉째인지는 **+1봉**(PC는 다음 1봉) 버튼 안에 작게 나와요', '휴대폰 첫 화면 맨 위도 줄을 줄여 정돈했어요', '**지난 판**은 최근 한 판만 보여요. 나머지는 **더 보기**를 누르면 펼쳐져요'] },
  { v: 30, d: '2026년 12월 25일 오전 4:20', t: ['놀이방에서 **사랑한다 말해주기**를 누르면 후추가 머리를 비비고, 다음에 누르면 앞발로 **꾹꾹이**를 해요', '놀이방 놀아주기 칸이 **애정 표현**으로 바뀌고 **격하게 쓰다듬기**가 생겼어요', '후추가 상자 테두리 위를 **난간처럼** 걷고, 누워서 고개를 뒤집고, 걸어와 앉아 **야옹** 해요. 꿀벌 인형이 있으면 옆으로 엎드려 안고 있기도 해요', 'PC 매매 화면에서 놀러 온 후추와 **쉬는 자리**가 훨씬 커졌어요. 후추가 차트를 가릴 때 눌러서 츄르를 주면 여백으로 가서 판 끝까지 안 가려요', '휴대폰 매매 화면에서 후추를 **손가락으로 끌어** 옮길 수 있어요. 쉬는 자리도 돼요', '**파산**해도 그날 바로 다시 할 수 있어요. 놀이방에서 후추에게 간식을 10만 원어치 사 주면 되고, 간식값은 새 시드에서 빠져요. 다음 날 0시에 다시 시작하는 것도 그대로예요', '도감, 자산 기록, 사용법 같은 창을 아래로 내려도 **닫기** 버튼이 위에 그대로 있어요', '**지난 판** 종목명 옆에 **업종**이 나와요. 날짜는 숨겨 두었고 **날짜 보기**를 누르면 나와요. 매도 수익률은 세 번까지 나오고, **외 4번** 같은 글자를 누르면 나머지가 펼쳐져요', '매매 화면에서 후추를 누르면 공짜로 **쓰다듬을** 수 있어요. 10봉 동안 얌전히 같이 차트를 봐요. 츄르는 그대로 판 끝까지예요', '판이 끝난 화면의 수익률이 **이번에 산 돈** 기준으로 크게 나와요. 매수 금액도 같이 나오고, 총 계좌 수익률은 작게 붙어요', '**기간**은 처음 산 날부터 마지막에 판 날까지로 세요. 차트에서 그 사이는 진한 노란색, 사지 않고 지켜본 날은 연한 노란색이에요', '안 팔고 판을 끝내면 마지막 종가에 **판 것으로** 계산하고 매매 기록에도 나와요', '**평단**이 지금 가격과 멀어도 차트가 납작해지지 않아요. 평단이 화면 밖이면 위나 아래에 "평단 ▲", "평단 ▼"로 알려 줘요', '차트 위 글자가 **캔들을 가리지 않게** 위쪽에 자리를 따로 뒀어요. 수급 칸 글자 줄도 얇아졌어요', 'PC에서 **+30봉과 종료** 버튼이 늘 같은 자리에 있어요. +30봉은 60봉을 다 보면 켜져요', '매수 금액 옆에 **총자산의 몇 %**를 샀는지 나와요', '첫 화면 맨 위 시드 밑에 지금까지 한 **판 수와 기간**이 나와요. 지난 판에는 번 금액이 한글로 나와요', '제약, 바이오처럼 비슷한 업종을 하나로 모았어요', '첫 화면에서 물건을 끌면 **잡은 것만** 움직여요', '까치 카드는 **번 판**만 다섯 판을 세요. 이미 받은 카드는 그대로예요', '새로 받은 후추 카드는 테두리가 빛나요', '후추가 **캣타워**와 함께 커졌고, 돌아다닐 때도 크게 나와요. 돌아다니는 후추를 누르면 냥 하고 다른 데로 가요', '방석에서 놀라면 두 발로 벌떡 서고, 누워서 **뒷발 팡팡**도 해요', '차트를 좌우로 끄는 막대가 **얇아지고**, 오른쪽 가격 칸도 숫자 길이에 맞춰 **좁아졌어요**. 컴퓨터에서는 작게, 크게, 전체 화면 버튼이 막대 오른쪽 바깥에 세로로 있고, 휴대폰은 전체 화면 버튼이 차트 오른쪽 위로 갔어요', '조건 검색의 **조건 설정** 창에서 조건 22가지가 왼쪽에 목록으로 다 보여요. 누르면 오른쪽에 설정이 나와요', '시드를 **리셋**하면 맨 위 판 수와 게임 속 기간도 0판부터 다시 세요. 지난 판, 카드, 도감은 그대로예요', '사고팔기 전에는 종료 버튼이 **뒤로**로 나와요. 누르면 결과 화면 없이 첫 화면으로 가고, 판 수와 지난 판에도 안 들어가요. 그 차트를 다시 고르면 마지막으로 본 봉부터 이어져요', '보조지표 창에서 **매물대 굵기**를 굵게, 보통, 가늘게 중에 고를 수 있어요. 처음은 굵게예요', '보조지표와 조건 검색에 **OBV**가 생겼어요'] },
  { v: 29, d: '2026년 12월 24일 오후 7:10', t: ['휴대폰 매매 화면을 정돈했어요. 차트 위 버튼이 세 줄에서 **두 줄**로 줄어 차트가 커졌고, 좌우로 끄는 막대도 얇아졌어요', '휴대폰에서 매매 버튼을 아래에 두면 화면을 내려도 매수, 다음 봉 버튼이 **두 번 나오지 않아요**. **종료**는 맨 위로 옮겼어요', '**직접 입력**한 %가 아래 매수·매도 버튼에도 바로 적용돼요. 35를 넣으면 **매수 35%**로 바뀌어요', '아이폰에서 매매 화면 **맨 밑이 잘리던 것**을 고쳤어요', '첫 화면의 **후추 도감, 자랑 카드, 자산 기록, 의견 보내기** 아이콘을 새로 그렸어요'] },
  { v: 28, d: '2026년 12월 24일 오전 3:59', t: ['**자랑 카드** 장면이 8가지에서 **44가지**로 늘었어요. 카드 종류마다 어울리는 장면이 따로 있고, 최근에 나온 장면은 잘 안 나와요. 골라 둔 쉬는 자리와 장난감도 그림에 같이 나와요. 이미 받은 카드는 그대로예요', '**후추 도감** 카드가 **101장**이 됐어요. 간식을 주거나, 물건을 사 주거나, 놀아 주거나, 밤늦게 한 판 해도 와요. 전에 산 물건과 준 간식 카드는 바로 받아요', '휴대폰 첫 화면에서 **후추 도감, 자랑 카드, 자산 기록, 의견 보내기**가 배너 바로 밑으로 올라왔어요. 동그란 후추 버튼과 한 줄이고, 그 밑에 **소개 보기**도 있어요', '**업종 보이기**가 모드·시장·회사 크기와 같은 칸에 들어갔어요. 휴대폰에서 접으면 같이 접혀요', '현재 자산이 시드의 **1.5배, 2배, 3배, 4배, 5배**가 되면 **시드 스페셜 카드**를 받아요. 판이 끝난 뒤 화면 가득 보여 드려요. 시드를 새로 정하면 다시 받을 수 있어요', '**시드 스페셜 카드**에 몇 판 만에, 게임 속 얼마 만에 넘었는지가 적혀요. **지난 판** 맨 위에는 지금까지 한 판 수와 차트 속에서 보낸 기간이 나와요. 한 번도 안 산 판은 빼고, 처음 산 날부터 판이 끝날 때까지를 더해요', '처음 켤 때 나오는 **시작 화면**을 새로 꾸몄어요. 바로 시작하거나 설명을 먼저 볼 수 있어요. 시드 정하는 화면에서 **다른 곳에서 하던 기록**을 넣는 단추도 크게 보여요', '쉬는 자리와 자동 급식기가 다 있으면 휴대폰에서 후추가 까치를 쫓아가지 않던 것을 고쳤어요'] },
  { v: 27, d: '2026년 12월 24일 오전 12:19', t: ['**지난 판**에 테두리가 생겼어요. 총 수익률이 10% 이상이거나 한 번 판 매매가 20% 이상이면 금빛, 그만큼 잃었으면 남색, 한 판에 둘 다 있으면 초록색이에요. 테두리 있는 판은 20판이 넘어도 더 남겨서 모두 30판까지 볼 수 있어요', '후추가 놀러 온 **까치와 물까치를 사냥**하려고 해요. 납작 엎드려 노려보다 엉덩이를 씰룩이고 우다다 덮쳐요. 새는 늘 코앞에서 날아가요', '업종 옆에 **2차전지, 로봇** 같은 큰 테마도 나와요. 테마가 뚜렷한 회사 84곳만 붙였어요', '장난감이 **10개** 넘게 쌓이면 후추가 가끔 **더미 속으로 파고들어요**. 머리만 빼꼼 내밀거나, 엉덩이나 꼬리만 보여요'] },
  { v: 26, d: '2026년 12월 24일 오전 12:16', t: ['첫 화면 차트 A, B 옆에도 **업종**이 나와요. 모드·시장·회사 크기 아래 **업종 보이기**를 체크하면 매매 화면 차트에도 같이 나오고, 풀면 두 곳 모두 안 나와요. 켜 둔 동안에는 상장폐지된 회사가 안 나와요', '골라 둔 **쉬는 자리**(캣타워, 방석, 숨숨집, 곰돌이 등)가 매매 화면 차트 옆에도 놓여요. 후추가 올라앉아 차트와 우리를 번갈아 봐요. PC에서는 끌어서 옮길 수 있어요', '놀이방에 **장난감으로 놀아주기**가 생겼어요. 사 준 장난감을 눈을 반짝이며 노리다가 앞발로 톡 쳐요', '차트를 볼 때 **꼬리를 살랑살랑** 흔들어요. 매매 화면에서도 식빵을 굽거나 꿀벌 인형을 안고 있어요', 'PC 매매 화면에서 후추가 가끔 **여백으로 걸어와** 앉아서 우리를 올려다봐요', '숨숨집 안에도 장난감이 들어가 있어요', '**밥그릇을 누르면** 방금 밥을 먹었어도 바로 달려와서 먹어요. 누를 때 손이 조금 밀려도 괜찮아요. 산 **자동 급식기**는 늘 밥그릇 옆에 서 있고, 급식기를 눌러도 와요'] },
  { v: 25.1, d: '2026년 12월 23일 오후 11:44', t: ['매매 화면 차트 왼쪽 위에 **업종**을 띄울 수 있어요'] },
  { v: 25, d: '2026년 12월 23일 오후 10:46', t: ['PC에서 후추가 차트 상자 안이 아니라 **왼쪽 여백에 크게 앉아** 같이 차트를 봐요. 츄르를 안 줘도 가끔 와서 앉아 있어요', '첫 화면의 **장난감과 밥그릇을 끌어서** 원하는 자리로 옮길 수 있어요. 쉬는 자리도 돼요', '후추가 첫 화면 칸 밖으로 나와서 **화면 곳곳을 돌아다녀요**. 차트 사이 빈자리를 걷다가 앉아서 쉬기도 해요', 'PC 매매 화면에서도 차트 상자 밖까지 걸어 다녀요'] },
  { v: 24, d: '2026년 12월 23일 오후 10:34', t: ['매매 화면에서 후추가 **차트 상자 위에 앞발을 걸치고** 바깥에서 들여다봐요. 전보다 크고, 더 자주 나와요', 'PC에서 차트 왼쪽이 넉넉하면 후추가 **상자 옆에 삐딱하게 기대서** 하품도 해요', '첫 화면에서 후추가 가끔 **멀리서 걸어와** 우리를 올려다봐요. 다리를 번쩍 들고 털을 고르는 모습도 세 가지 늘었어요', '**머리 비비기**가 생겼어요. 첫 화면에서도 하고, 놀이방에서 쓰다듬어 주면 끝에 비벼 줘요', '츄르 달라고 할 때 **야옹** 하고 혀를 낼름거려요', '놀이방 꾸미기에 **꽃 넥카라**가 생겼어요', '후추가 걸을 때 발이 미끄러지던 것을 고쳤어요'] },
  { v: 23, d: '2026년 12월 23일 오후 1:44', t: ['첫 화면의 **밥그릇**을 누르면 사료가 와르르 나와요. 후추가 하던 걸 멈추고 호다닥 달려와서 먹어요', '놀이방 쉬는 자리에 **자동 급식기**가 생겼어요. 사면 밥그릇 옆에 늘 서 있어요', '놀이방에 **궁디팡팡**이 생겼어요. 토닥여 주다가 멈추면 후추가 한쪽 눈을 뜨고 더 해 달라고 해요', '첫 화면에 **까치와 물까치**가 놀러 와요. 후추 둘레를 돌아다니고, 후추 머리 위나 장난감 무더기에 앉고, 밥도 뺏어 먹어요', '첫 화면에서 후추가 가끔 **식빵 자세로 졸거나**, 누워서 털을 핥다가 깜짝 놀라거나, 발가락을 쫙 펴고 그루밍해요', '후추 켜고 끄기가 PC와 휴대폰 모두 **동그란 후추**로 바뀌었어요. 켜면 발라당 눕고, 끄면 식빵 자세로 자요', '매매 화면의 **후추** 글자 버튼이 **동그란 후추**로 바뀌었어요. 꺼 둔 동안에도 회색으로 남아 있어서 판 중에 다시 켤 수 있어요', '**사랑한다 말해주기**에 새 대답을 넣고, 일곱 가지가 섞여서 나오게 했어요'] },
  { v: 22, d: '2026년 12월 23일 오후 12:31', t: ['PC 첫 화면을 정돈했어요. **후추와 함께 하기**는 제목 옆 **동그란 후추**로 바뀌었고, 누르면 켜지고 꺼져요. **의견 보내기**는 도감 옆 네모로 옮겼어요. 상자들의 양 끝도 차트와 오른쪽 칸에 맞췄어요', '휴대폰을 눕혀서 **놀이방**을 열면 왼쪽에 후추, 오른쪽에 목록이 나와요. 전에는 목록이 거의 안 보였어요', '작은 휴대폰에서 놀이방 메뉴 네 개가 한 줄에 들어가요', '버튼 글자가 낱말 가운데서 끊기던 것과, 차트 선 메뉴의 **본전 알림** 체크 칸이 혼자 크던 것을 고쳤어요', '의견 보내기 창의 **주소 복사**가 막힌 브라우저에서도 되게 했어요',
    '후추 걷는 모습이 새 그림으로 바뀌었어요. 걷다가 멈춰서 우리나 차트를 쳐다봐요. 장난감을 문 모습도 15가지 모두 새로 그렸어요', '후추가 가끔 **우다다** 뛰어가요', '첫 화면에서 후추가 가끔 자리에서 나와 코를 핥거나, 기웃거리거나, 배를 보이고 눕거나, 꿀벌 인형을 안고 있다가 돌아가요', '사 준 장난감이 **한 무더기**로 쌓여요. 사 줄 때마다 바로 얹히고, 많이 모으면 수북해져요', '자랑 카드에 코타츠 장면이 두 장 늘었어요. 새로 받는 카드부터 나와요', '꾸민 후추는 아직 예전 걷기 그림이에요'] },
  { v: 21, d: '2026년 12월 23일 오후 12:03', t: ['**기록 옮기기**에서 안 되던 붙여넣기 버튼을 뺐어요. 휴대폰은 칸을 길게 눌러서, 컴퓨터는 창을 연 채로 **⌘V**(윈도우는 **Ctrl+V**)를 누르면 글자가 들어가요'] },
  { v: 20, d: '2026년 12월 23일 오전 11:51', t: ['간식을 사 주고 창을 닫으면 후추가 **밥그릇까지 걸어가서** 먹고, 다시 자리로 돌아와요', '밥시간에 나오는 **자동 급식기**가 밥그릇 바로 옆에 놓여요. 후추가 거기까지 가서 먹어요', '접시에 담긴 간식(육회, 연어회, 연어 트릿, 우삼겹)도 그릇에서 먹는 모습이 나와요', 'PC 첫 화면에서 **후추와 함께 하기**, 후추 도감, 자랑 카드, 자산 기록이 제목 오른쪽으로 올라왔어요. 그만큼 차트가 위로 올라와요', '**의견 보내기**와 소개도 자산 기록 오른쪽 빈자리로 옮겼어요', '사용법 맨 위에 업데이트한 날짜와 시각이 나오고, 바뀐 설명마다 언제 바뀌었는지 적혀 있어요', '**사랑한다 말해주기**를 누르면 하트와 말이 바로 같이 나와요. 놀아주다 보면 가끔 하트가 우르르 쏟아져요', '놀이방과 간식 가게에서 가격과 버튼 줄을 가지런히 맞췄어요', '놀이방 창에서 장난감이 후추 바로 양옆에 놓여요', '캣타워에 올라간 후추가 맨 위 둥근 쿠션 안에 앉아요', '휴대폰을 눕혀서 수급을 켜면 차트 왼쪽에 나와요. 이제 매수·매도 버튼을 안 가려서 켜 둔 채로 넘길 수 있어요'] },
  { v: 19, d: '2026년 12월 23일 오전 11:02', t: ['**남은 현금**이 잘 보여요. 내 돈 칸에 민트색 바탕으로 나오고, 매수 칸에서는 사고 나면 얼마가 남는지 미리 알려 줘요', '차트 밑에 **미는 막대**가 생겼어요. 잡고 왼쪽으로 밀면 예전 차트가 나와요. PC, 휴대폰, 전체 화면 모두 돼요', '차트와 수급 칸 사이 회색 손잡이를 위아래로 끌면 두 칸의 높이가 바뀌어요. 휴대폰도 돼요. 고른 높이는 다음 판에도 그대로예요', '놀아주기에서 후추가 누를 때마다 다른 말을 해요. 한참 있다가 누르거나 새로고침해도 다음 말부터 이어져요', '안아 줄 때도 한마디 해요. 비어 있던 말풍선은 없앴어요', '매매 화면에서 후추를 누르면 멈춰서 한마디 하고, 구석에 가서 앉거나 냥 하고 사라져요', '리셋하거나 파산한 뒤 다시 시작해도 사 준 장난감, 쉬는 자리, 꾸미기, 간식, 자랑 카드가 그대로 남아요', '쉬는 자리를 사 주면 후추가 바로 그리로 가요. 방석에는 올라앉고, 숨숨집에는 들어가고, 캣타워에는 올라가요. 첫 화면에서 다른 자리를 누르면 그리로 옮겨 가요. 방석에는 모자나 리본을 하고도 앉아요', '방석에 앉은 후추와 엎드린 후추를 새로 그렸어요', '방석이나 캣타워가 있으면 장난감이 하나씩 그 위에 올라가 있어요. 볼 때마다 다른 장난감이에요', '휴대폰 첫 화면의 **간식 주기**와 **놀이방**이 후추 그림 오른쪽 위로 들어갔어요.', 'PC 첫 화면도 후추 그림 오른쪽 위에 **간식 주기**와 **놀이방**이 있어요. 후추와 함께 하기, 후추 도감, 자랑 카드, 자산 기록은 그림 바로 밑 한 줄로 모았어요', '장난감이나 간식을 사 주면 후추가 그때그때 다른 말을 해요', '본전 알림 창의 체크가 **이번 판만 안 보기**로 바뀌었어요. 새 판을 시작하면 다시 떠요. 꺼 두셨던 분도 이번에 한 번 다시 켜 뒀어요. 계속 끄려면 차트 선 메뉴에서 꺼 주세요', '빨간 공이 털이 보송보송한 작은 공이 됐어요. 먼지 쓴 후추 그림의 깨진 곳도 고쳤어요', '뼈다귀 쿠션과 고기 쿠션이 5,000원이 됐어요. 첫 화면 그릇은 핑크 하나, 민트 하나예요', '수급을 한 번 켜 두면 새 판에서도 차트 밑에 켜져 있어요. 휴대폰도 돼요. 끄면 꺼진 채로 있어요', '지난 판을 자세히 보다가 **← 뒤로**를 누르면 아까 누른 줄로 돌아와요', '현재 자산을 크게 했고, 산 뒤에는 매수 금액에 노란 바탕이 생겨요', '매수는 빨강, 매도는 파랑으로 고른 버튼이 보여요', '크게·작게·전체 화면 버튼을 차트 오른쪽 맨 아래 한 줄로 옮기고 색을 옅게 했어요. 봉도 숫자도 가리지 않아요. 판이 끝난 화면에서도 **⛶** 로 차트를 크게 볼 수 있고, 같은 자리의 **✕** 로 닫아요', '매매 기록에 매수가와 매도가를 원 단위로 적어요', '매물대 색을 고를 수 있어요', '리셋은 안 해도 돼요. 버튼에 선택이라고 적었어요', '조건 검색의 황금선 주도주를 원본과 똑같이 (C or A)로 맞췄어요. 재료에 **이평 배열 (4개)** 가 생겼어요'] },
  { v: 18, d: '2026년 12월 23일 오전 7:04', t: ['첫 화면 배치를 바꿨어요. PC는 왼쪽에 차트, 오른쪽에 새로고침과 고르기 버튼이 있어요. 휴대폰은 고르기를 한 줄로 접고, 새로고침이 차트 오른쪽에서 따라와요', '"시점"을 "모드"로 이름을 바꿨어요', '시드 정하는 화면 순서를 바꿨어요. 금액 버튼을 누르고 아래 시작을 누르면 돼요', '첫 화면 후추 칸에 **놀이방**이 생겼어요. 쓰다듬기, 안아주기, 사랑한다 말해주기를 할 수 있어요', '놀이방에서 장난감, 쉬는 자리(방석, 숨숨집, 캣타워, 곰돌이 쿠션, 뼈다귀 쿠션, 고기 쿠션), 꾸미기(모자, 머리끈, 토끼 머리띠, 리본, 빨간 목줄)를 사 줄 수 있어요. 장난감에 악어와 상어 인형도 있어요. 한 번 사면 계속 내 것이에요', '사 준 장난감을 매매 화면에서 가끔 물고 다녀요. 하나를 골라 두면 그걸, 안 고르면 가진 것 중에서 돌아가며 물어요', '꾸미기(모자, 머리끈, 토끼 머리띠, 리본, 목줄)를 골라 두면 매매 화면에서 걷는 후추도 하고 다녀요', '첫 화면 후추가 바닥에 서고, 사 준 장난감과 그릇, 쿠션이 발치에 쌓여요', '장난감을 모두 20개 사 주면 **장난감 부자 후추** 카드를 받아요', '장난감은 같은 것도 여러 개 사 줄 수 있어요. 놀이방과 후추 도감에 가진 개수가 나와요', '놀아주기, 장난감, 쉬는 자리, 꾸미기는 놀이방 창 위쪽 후추에게 바로 보여요. 창을 닫지 않아도 돼요', '첫 화면에 있으면 2시간에 한 번쯤 밥시간이 와요', '첫 화면 후추가 가끔 기지개를 켜요. 낮에는 햇살에 뒹굴기도 해요', '간식 가게에 **펫밀크**(2,000원)와 **고구마 말랭이**(1,500원)가 생겼어요. 연어회는 10,000원이 됐어요. 간식을 사 주면 먹는 모습이 나와요', '하루에 간식을 아주 많이 준 날은 첫 화면 후추가 볼이 빵빵해져요. 다음 날이면 돌아와요', '매매 화면에서 후추가 가끔 차트 오른쪽 위 귀퉁이에 매달려 빼꼼 내다봐요', 'PC에서 화면을 아래로 내리면 매매 칸의 % 버튼이 매수 버튼에 가려지던 것을 고쳤어요', '자랑 카드에 사 준 장난감이 같이 나와요. 쉬는 자리를 골라 두면 카드 배경도 그 자리(방석, 숨숨집, 캣타워, 곰돌이, 고기 쿠션) 장면이 돼요. 이미 받은 카드는 그대로예요', '인터넷이 느리거나 끊겨 자료가 안 오면 **⟳ 다시 받기** 버튼이 떠요. 하던 판과 고른 조건은 그대로예요'] },
  { v: 17, d: '2026년 12월 23일 오전 5:19', t: ['후추를 끌 수 있어요. 첫 화면 후추 칸 아래 **후추와 함께 하기**를 끄면 후추 인사 칸, 간식 주기, 매매 화면 후추가 모두 숨어요. 처음 켤 때 창에서도 고를 수 있어요', '예전에 후추 산책을 꺼 둔 분은 꺼진 채로 이어져요', '꺼 둔 동안은 판이 끝나도 후추 카드가 오지 않아요. 도감과 자랑 카드는 그대로예요', '첫 화면이 조금 더 빨리 떠요. 그림을 필요할 때 나눠 받아요'] },
  { v: 16, d: '2026년 12월 23일 오전 4:43', t: ['전체 화면이 진짜 꽉 차요. 차트만 크게 보이고 매수·매도·다음 봉·더보기·닫기 버튼만 남아요. 나머지 칸은 더보기에 있어요', '컴퓨터 전체 화면에선 버튼 묶음 왼쪽 ⠿ 손잡이를 끌어 원하는 곳에 둬요. 자리는 기억하고, 더보기의 버튼 처음 자리로나 손잡이 두 번 누르기로 되돌려요', '휴대폰 전체 화면은 세우면 아래, 눕히면 오른쪽에 버튼이 한 줄로 붙어요', '차트 고르기에서 아래로 내려도 오른쪽 위에 새로고침 버튼이 따라와요. 조건 검색이면 같은 조건으로 다시 찾아요', '조건 검색 재료가 늘었어요. 종가와 이평, MACD 0선, 일목 기준선, 시가총액, 거래대금 순위', '검색식 목록을 말랑이의 검색식, 아빠의 검색식, 내 검색식으로 나눴어요. 새하루만 더 일찍, 정배열 전환, 황금선이 들어 있어요. 들어 있는 건 고치면 내 검색식으로 저장돼요', '조건 검색 상자를 접을 수 있어요. 저장한 검색식은 접힌 채로 조건식 한 줄만 보여요', '기록 옮기기 글자가 예전의 5분의 1쯤으로 짧아졌어요. 앞뒤 ▒ 줄 사이를 통째로 복사하면 되고, 카톡에서 끼는 이름·시간은 빼고 읽어요. 빠진 곳이 있으면 어느 쪽인지 알려 줘요', '기록 옮길 때 검색식도 같이 가요. 복사·불러오기 창에 검색식 개수가 나와요', '불러온 뒤 잘 들어왔나요? 창이 떠요. 네를 눌러야 예전 기록이 지워지고, 되돌리기를 누르면 불러오기 전으로 돌아가요', '지난 판은 최근 20판까지 다시 볼 수 있어요. 그 전 판은 결과만 남겨서 자산 기록과 자랑 카드는 그대로예요', '지난 판 목록에 플레이한 날짜와 팔 때마다의 수익률이 나와요', '자랑 카드를 모아요. 맨 위에 내 최고 카드가 크게, 아래에 모은 카드가 작게 나오고 누르면 크게 넘겨 봐요. 겨울 장면으로 나와요', '휴대폰에서 입력 칸을 누르거나 버튼을 빠르게 두 번 눌러도 화면 전체가 커지지 않아요. 혹시 커지면 두 손가락으로 줄이면 돼요', '컴퓨터 화면에서 매매 칸 버튼 사이 빈 곳을 줄였어요. 낮은 노트북 화면에서도 버튼이 잘리지 않아요', '처음 켤 때 소개글, 닉네임 다음에 설명을 볼지 바로 할지 골라요. 사용법 창 오른쪽 위에 어느 버전 기준인지 적었어요', '후추를 꺼 두면 30봉 연장은 50,000원이에요. 현금이 모자라면 연장할 수 없어요', '한 판이 길어지면 후추가 가끔 잠들어요. 츄르를 주면 깨서 먹고 그루밍한 뒤 같이 차트를 봐요', '실타래 공이 갑자기 빨라지지 않아요. 천천히 굴러가 멈추면 후추가 톡 치고 공을 몰고 같이 나가요', '휴대폰을 눕혀 전체 화면으로 볼 때 화면이 아주 낮으면(아이폰 사파리처럼 위쪽 줄이 많을 때) 봉 차트에 높이를 몰아줘요. 거래량은 얇게, 다른 보조지표 칸은 더보기에서 켜요. 버튼은 두 줄로 놓여요'] },
  { v: 15, d: '2026년 12월 22일 오후 12:05', t: ['조건 검색이 생겼어요. 시점에서 조건 검색을 고르고, 조건을 넣어 그 조건에 맞는 과거 시점을 찾아요', '조건은 A, B처럼 글자로 묶고 and, or, 괄호로 이어요', '전략을 저장하고, 다른 이름으로 저장하고, 골라 쓸 수 있어요. 저장 안 한 건 표시돼요', '소개 창에 만든 날짜를 적었어요', '간식 가게에 금빛육수컵이 생겼어요. 맛 9가지 중에 골라요', '휴대폰에서 간식 가게 같은 창이 잘리던 걸 고쳤어요. 길면 창 안에서 끌어 내려요', '조건 검색이 빨라졌어요. 찾는 대로 하나씩 바로 뜨고, 새로고침하면 미리 찾아 둔 다음 5개가 바로 나와요', '같은 날 함께 나올 수 없는 조건이면 찾기 전에 알려 줘요. 봉전은 0봉전(오늘)처럼 보여요', '조건식에서 and·or를 누르면 바뀌고, 중간에서도 넣고 지울 수 있어요', '휴대폰에서 60봉을 다 보면 +1봉·+5봉 자리에 +30봉 연장과 종료 버튼이 나와요', '차트와 거래량 칸 사이 높이 조절은 휴대폰에서 가운데 손잡이를 눌렀을 때만 돼요. 다른 자리는 화면이 내려가요', '차트 고르기에서 시점·시장·회사 크기나 새로고침을 눌러도 화면이 맨 위로 올라가지 않아요', '휴대폰에서 잠깐 뜨는 알림 글이 아래 버튼을 가려 안 눌리던 걸 고쳤어요', '버튼: 오른쪽 배치에서 맨 아래 버튼이 화면 밖으로 조금 잘리던 걸 고쳤어요. 차트와 오른쪽 버튼이 한 화면에 들어와요'] },
  { v: 14, d: '2026년 12월 22일 오전 11:06', t: ['보조지표 선 색을 고를 수 있어요. 보조지표 창에서 선 옆 색 동그라미를 누르고 골라요. 기본 색으로 되돌리기도 돼요', '자랑 카드 창이 위아래로 잘리지 않고 한 화면에 다 들어와요'] },
  { v: 13, d: '2026년 12월 22일 오전 9:28', t: ['상한가·하한가로 끝난 날 캔들에 이름표가 붙어요. 차트 선 메뉴에서 끌 수 있어요', '상한가로 끝난 날엔 살 수 없어요. 매수 버튼이 흐려지고, 누르면 이유가 나와요. 전날 걸어 둔 예약 매수는 그대로 체결될 수 있어요', '상한가 다음 날: 들고 있으면 그날 시가만 먼저 보여 주고, 시가에 팔지 들고 갈지 골라요. 고르기 전엔 고가·저가·종가가 안 보여요', '하한가 다음 날도 똑같이 시가만 먼저 보여 줘요. 시가가 또 하한가면 팔 수 없어요', '후추가 걷다가 가끔 폴짝 뛰어요', '민트색 실타래 공이 굴러오면 후추가 쫓아가서 갖고 놀아요', '거래정지 날이 0원부터 솟은 빨간 막대로 보이던 문제를 고쳤어요. 이제 종가 높이의 회색 가로줄로 보이고, 정지 중인 차트는 고르기 목록에 안 나와요. 판 중에 정지를 만나면 한 번에 건너뛰어요'] },
  { v: 12, d: '2026년 12월 22일', t: ['첫 화면 차트 5개 미리보기에 이평선 5·10·20', '차트 확대·축소는 두 손가락 벌리기·오므리기로만(트랙패드 위아래 밀기는 화면 이동), 구석에 + − 버튼', '맨 위 집 버튼: 어디서든 첫 화면으로', '매매 화면 내 돈 칸: 매수 금액(보유 수량×평단)과 평가손익 금액을 넣고 글씨를 키움', '첫 화면에 의견 보내기 버튼: 불편한 점이나 바라는 기능을 설문지로 보내요', '후추 새 그림: 고롱고롱, 식빵 굽기, 궁디 팡팡 카드', '후추 산책: 판 중에 후추가 가끔 지나가거나 차트 위에 엎드려요. 츄르를 주면 그 판 끝까지 얌전히 같이 차트를 봐요. 후추 버튼에서 끌 수 있어요', '예약 주문이 다음 봉에서 꺼지지 않고, 체결되거나 직접 끌 때까지 계속 걸려 있어요. 매수 예약과 매도 예약을 하나씩 걸 수 있고, 차트 왼쪽 위 ✕ 끄기로 바로 꺼요', '본전 알림: 종가가 평단보다 3% 넘게 내려갔다가 값이 평단까지 오면 멈추고 본전에 팔 기회를 줘요. 차트 선 메뉴에서 끌 수 있어요', '차트 선 메뉴: 평단선, 예약 주문선, 직전 고점·저점 선, 현재가 점선, 내 매수·매도 표시를 하나씩 켜고 꺼요. 꺼도 기능은 그대로예요', '판 결과와 자랑 카드의 발도장, 할퀸 자국을 새 그림으로 바꿨어요. 자랑 카드 테두리도 새로 생겼어요(12월엔 크리스마스 테두리)', '첫 화면에서 후추가 한마디 해요. 며칠째인지, 몇 판 했는지, 후추 카드를 몇 장 모았는지 보여요', '후추 간식 가게: 츄르, 챠오츄르, 연어 트릿, 연어회, 우삼겹, 육회. 효과는 없고 도감에 쌓여요', '30봉 더 보려면 이제 후추에게 츄르(1,000원)를 줘야 해요. 누르는 순간 총자산에서 빠지고, 판 수익률엔 안 들어가요', '차트 고르기 줄마다 시점·시장·회사 크기 이름을 붙였어요', '12월에는 맨 위 칸에 눈이 내려요', '만든 사람 소개 글을 넣었어요', '처음 켤 때 닉네임을 정해요. 위쪽 줄 현재 자산 옆에 이름이 나오고, 누르면 바꿀 수 있어요', '자산 기록: 첫 화면에서 내 돈이 날마다, 주마다, 달마다 어떻게 변했는지 그래프와 표로 봐요. 날짜를 누르면 그날 한 판들이 펼쳐져요', '후추 도감에서 깜짝 후추는 나오기 전까지 그림자 없이 ???로만 보여요', '자랑 카드에 그림 저장 버튼이 생겼어요. 바로 저장이 안 되는 곳에서는 공유 창이나 그림 복사로 넘어가고, 그것도 안 되면 길게 눌러 저장하는 방법을 알려 줘요'] },
  { v: 11, d: '2026년 12월 22일', t: ['후추가 왔어요! 판이 끝날 때마다 후추가 한 마리씩 와요. 벌면 신난 후추, 잃으면 시무룩한 후추, 본전 근처면 평소 후추', '스페셜 후추: 10판, 50판, 한 판 +20%·+50%, 5판 연속 수익, 첫 파산, 한 판 -20%, 7일 쉬었다 오기, 가끔 깜짝 등장', '후추 도감: 못 본 후추는 그림자로, 같은 후추 5번이면 반짝', '자랑 카드: 닉네임, 판 수, 총 수익률, 최고 종목, 확인 코드. 12월엔 크리스마스 테두리', '위쪽 줄 "현재 자산", 벌면 빨강 발도장, 잃으면 파랑과 응가'] },
  { v: 10, d: '2026년 12월 22일', t: ['화면마다 처음 들어가면 그림 설명이 떠요. 화면 구석 ? 를 누르면 다시 볼 수 있어요', '년봉 추가', '십자선으로 고른 봉의 고가·저가가 지금 가격에서 몇 % 차이인지 차트에 표시', '처음부터 다시 하기 버튼에 남은 시간 표시', '끝난 판 화면에 업종과 차트 날짜, 플레이한 날 표시', '기록 옮기기: 내 기록을 글자로 복사해 두고 다른 기기나 브라우저에서 불러오기', '판이 끝나면 "○거래일 동안 ○만 원 벌었어요"처럼 한글로 알려 줌', '판이 끝나면 아까 고르던 차트 5개로 돌아가요. 이미 한 차트는 어둡게', '규칙, 사용법, 알림 문구를 쉬운 말로 다시 씀'] },
  { v: 9, d: '2026년 12월 22일 오전 3:50', t: ['종목을 1,122개로 늘림(코스피 476, 코스닥 646)', '처음 들어오면 규칙 안내, 위쪽 "사용법" 버튼으로 기능 설명', '전체화면 배치를 새로: PC와 눕힌 휴대폰은 오른쪽 버튼 칸, 세운 휴대폰은 위 한 줄 + 아래 버튼 줄(더보기)', 'PC에서 수급 표가 차트 아래에 붙고, 위 손잡이를 끌어 높이 조절. 최근 **20거래일** + 전체 보기', '보조지표 "전체 초기화" 버튼', '"수익률"을 "총 수익률"로, i 버튼으로 총 수익률·평가손익 설명', '한 봉에서 예약과 손절·익절이 둘 다 닿으면 **예약만** 체결하고 손절·익절은 지운 뒤 알려 줌', '십자선 끄는 × 를 크게, 십자선이 켜진 동안 아래 띠를 끌면 차트 넘기기', '테스트판 기록을 친구용과 분리'] },
  { v: 8, d: '2026년 12월 22일', t: ['종목 수를 크게 늘림(상장한 지 짧은 종목 포함, 240이평은 데이터가 있을 때만 그려짐)', '최근에 나온 종목은 한동안 목록에 다시 안 나오게 섞기 강화', '차트를 한 번 누르면 십자선이 켜지고, 끌면 따라가며 정보가 바뀜. × 로 끔', '이번 판 내 매수·매도 지점을 꽉 찬 화살표와 "매수/매도" 글자로 표시', '"수급" 버튼: 최근 **20거래일** 개인·외국인·기관 순매수 수량 표(전체 보기 가능), 행을 누르면 그 봉 표시', '"수익률"을 "총 수익률"로 바꾸고, 총자산·총 수익률·평단·평가손익 옆 i 버튼으로 설명', '전체 새로고침에 ↻ 아이콘, 전체화면은 차트 구석 ⛶ 버튼으로', '데이터를 압축하고 여러 종목을 한 파일로 묶어 받는 양을 약 3분의 1로 줄임', '차트 그리기를 화면 주사율에 맞춰 묶어서 끌 때 더 부드럽게', '외부 글꼴을 빼서 첫 화면이 더 빨리 뜸', '데이터 절약 모드에서는 미리 받기를 하지 않음', '화면 위에 버전 표시, 옛 버전이 떠 있으면 새로고침 안내'] },
  { v: 7, d: '2026년 12월 22일', t: ['휴대폰에서 차트를 잡고 위아래로 끌면 화면이 스크롤됨', '평단선을 옅은 점선으로, 평단 가격은 오른쪽 가격 칸에 표시', '보조지표 옆에 "지표 숨기기" 버튼(거래량만 남김)', '휴대폰 매매 화면을 한 화면에: 위에 자산 요약, 아래 고정 버튼 바', '"버튼: 아래 / 오른쪽" 버튼으로 매매 버튼 위치 바꾸기(기억됨)'] },
  { v: 6, d: '2026년 12월 22일', t: ['화면 위쪽에 "업데이트 소식" 버튼 추가', '수급 데이터는 수급을 켤 때만 따로 받아서 차트가 더 빨리 열림'] },
  { v: 5, d: '2026년 12월 22일 오전 2:23', t: ['처음 받는 데이터를 460KB에서 14KB로 줄임', '응답이 없으면 끊고 다시 시도, 안 되면 "다시 시도" 버튼', '조건에 맞는 차트가 없으면 바로 알려 줌', '예전 아이폰 Safari에서도 색이 제대로 나오게 함'] },
  { v: 4, d: '2026년 12월 22일 오전 2:18', t: ['손절·익절을 보유 수량 %로 나눠 팔기', '파산 기록: 총자산이 시드의 1% 아래면 판 종료, 다음 날 다시 시작'] },
  { v: 3, d: '2026년 12월 22일 오전 2:14', t: ['예약 주문 가격에 점선 표시', '직전 고점·저점 꼭대기에 % 표시', '게임 이름을 "말랑말랑 차트게임"으로 바꿈'] },
  { v: 2, d: '2026년 12월 22일 오전 2:13', t: ['양봉 마감 모드 수정(종가 > 시가)', '시총 "3천억 이상 전부" 추가', '매물대, 윌리엄스 %R과 신호 화살표 추가', '첫 매수부터 1개월마다 알림, 1년이면 큰 팝업', '달마다 차트 배경 톤 번갈아 표시', '시드 입력 옆 한글 금액', '종목 고르기를 큰 세로 목록으로', '← 목록 버튼, 정보창 닫기(X), 굵은 평단선', '칸 경계를 끌어 높이 조절, 전체화면 모드', '확대·축소 감도 낮춤, 목록 로딩 빠르게'] },
  { v: 1, d: '2026년 12월 22일 오전 1:17', t: ['첫 버전: 시드, 블라인드 차트, 일·주·월봉, 이평 5~240', '% 매수·매도, 예약 주문, 손절·익절, 상·하한가 규칙', '종목 5개 목록, 캔들 정보창, 직전 고점·저점', '복기 화면, 주 1회 리셋, 수급, 시가총액 필터'] }
];
function renderNews() { $('newsList').innerHTML = NEWS.map(n => `<h3>v${n.v}<small>${esc(n.d)}</small></h3><ul>${n.t.map(x => `<li>${esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')}</li>`).join('')}</ul>${n.nx ? `<p class="nxh">다음에 올 것</p><ul class="nx">${n.nx.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join(''); }
const seenNews = () => +(LS.get(PFX + '.news', 0));
$('newsB').classList.toggle('dot', seenNews() < NEWS[0].v);
$('newsB').onclick = () => { renderNews(); $('news').hidden = false; LS.set(PFX + '.news', NEWS[0].v); $('newsB').classList.remove('dot'); };
$('newsX').onclick = () => { $('news').hidden = true; };
$('news').onclick = e => { if (e.target.id === 'news') $('news').hidden = true; };

// 휴대폰 세로(버튼 아래 고정)에서 차트 높이를 남는 공간에 딱 맞춤: 차트 아래가 버튼 줄에 안 가리게(주소창 보일 때·접힐 때 모두)
// PC 매매 칸 높이 = 화면에서 지금 칸 윗변부터 아래 끝까지. 내리면 칸이 위에 붙으니(sticky) 그만큼 길어져야 함 → 스크롤할 때마다 다시 잼
function tcFit() { const tc = $('tradecol'); if (!tc) return; if (!$('vGame').hidden && innerWidth >= 900 && !document.body.classList.contains('fs')) { const t = tc.getBoundingClientRect().top; tc.style.maxHeight = Math.max(320, innerHeight - Math.max(76, t) - 10) + 'px'; } else tc.style.maxHeight = '';
  // 칸이 모자라면(노트북·수급 켠 채 등) 설명 글을 접고 간격을 줄여 %·매수·다음 봉·종료가 다 보이게. 매수 버튼이 % 버튼을 덮지 않게 함
  const tb = $('tabBody'); if (!tb) return; tc.classList.remove('tight', 'tight2'); if (!tc.style.maxHeight) return;
  if (tb.scrollHeight > tb.clientHeight + 2) { tc.classList.add('tight'); if (tb.scrollHeight > tb.clientHeight + 2) tc.classList.add('tight2'); } }
{ let q = 0; addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(() => { q = 0; tcFit(); }); }, { passive: true }); }
renderTab = (f => function () { const r = f.apply(this, arguments); tcFit(); return r; })(renderTab); // 탭 내용이 바뀌면 다시 잼
// 차트와 수급 칸이 나눠 쓸 높이(tot)에서 수급 칸 높이를 정함. 고른 높이가 없으면 PC는 38%, 휴대폰은 세 줄쯤. 차트는 cm보다 작아지지 않음
function dockFit(tot, cm) { const d = $('supDock'); if (d.hidden) return 0; const pc = wide(), gap = pc ? 8 : 6, h = Math.round(clamp((pc ? set.dockH : set.dockM) || (pc ? tot * .38 : 118), pc ? 110 : 66, set[pc ? 'chH' : 'chM'] && $('chGrip').offsetHeight ? 1600 : Math.max(pc ? 110 : 66, tot - gap - cm))); if (d.style.height !== h + 'px') d.style.height = h + 'px'; return h + gap; }
/* ===== 차트 도구 모음 =====
   PC는 차트 오른쪽 버튼 칸 위쪽, 휴대폰은 "지표 숨기기" 옆 연필(누르면 이름 적힌 한 줄). 그리는 일은 makeChart 안에서 */
const DTS = (() => { const I = (d, x = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${x}</svg>`, o = (x, y) => `<circle cx="${x}" cy="${y}" r="2.1" fill="currentColor" stroke="none"/>`;
  return { pen: I('<path d="M4 20l1-4.2L15.8 5a1.8 1.8 0 0 1 2.6 0l.6.6a1.8 1.8 0 0 1 0 2.6L8.2 19z"/><path d="M14 7l3 3"/>'), L: [
    ['rng', '구간 재기', I('<path d="M4 4v16M20 4v16M7.5 12h9M10 9l-3 3 3 3M14 9l3 3-3 3"/>'), '두 곳을 누르거나 끌어서 재요'],
    ['hz', '가로선', I('<path d="M3 12h18"/>', o(12, 12)), '선을 놓을 가격을 누르세요'],
    ['tr', '추세선', I('<path d="M5 18 19 6"/>', o(5, 18) + o(19, 6)), '두 곳을 누르거나 끌어서 이어요'],
    ['bx', '네모', I('<rect x="4.5" y="6" width="15" height="12" rx="1"/>'), '두 모서리를 누르거나 끌어요'],
    ['fb', '피보나치', I('<path d="M3 4.5h18M3 11h18M3 15h18M3 19.5h18" stroke-width="1.6"/><path d="M5 19 19 5" stroke-dasharray="2 2.6" stroke-width="1.4"/>'), '시작한 곳에서 끝난 곳까지 이어요'],
    ['pl', '평행선', I('<path d="M3 14 16 4M8 20 21 10"/>'), '두 곳을 이으면 나란한 선이 하나 더 생겨요'],
    ['mg', '자석', I('<path d="M6 4v8a6 6 0 0 0 12 0V4M6 8h4M14 8h4M10 4v8a2 2 0 0 0 4 0V4M6 4h4M14 4h4"/>')]] }; })();
function drawTools() { // 매매 차트가 처음 만들어질 때 한 번
  const mk = (c, tag = 'div') => { const e = document.createElement(tag); e.className = c; return e; }, btns = DTS.L.map(([k, t, s]) => `<button type="button" data-t="${k}" aria-label="${t}">${s}<span>${t}</span></button>`).join('');
  const pen = c => { const b = mk(c, 'button'); b.type = 'button'; b.innerHTML = DTS.pen; b.setAttribute('aria-label', '차트 도구'); b.title = '차트 도구'; return b; };
  const dt = mk('dt'), p1 = pen('pn'), l1 = mk('dl'); l1.innerHTML = btns; dt.append(p1, l1); $('cw').appendChild(dt);
  const p2 = pen('btn ghost penb'), l2 = mk('dtm'); l2.innerHTML = btns; $('hideB').after(p2); document.querySelector('#vGame .tfrow').after(l2);
  const sync = () => { const o = !!set.dtO; for (const b of [p1, p2]) { b.classList.toggle('op', o); b.setAttribute('aria-expanded', o); } l1.hidden = l2.hidden = !o; for (const l of [l1, l2]) for (const b of l.children) { const k = b.dataset.t, on = k === 'mg' ? !!set.dtM : chart.tool === k; b.classList.toggle(k === 'mg' ? 'mg' : 'on', on); b.setAttribute('aria-pressed', on); } };
  p1.onclick = p2.onclick = () => { set.dtO = set.dtO ? 0 : 1; if (chart.tool) chart.setTool(null); save(); sync(); fitChart(); };
  l1.onclick = l2.onclick = e => { const k = e.target.closest('button')?.dataset.t; if (!k) return; if (k === 'mg') { set.dtM = set.dtM ? 0 : 1; save(); sync(); toast(set.dtM ? '자석을 켰어요. 점이 봉의 고가나 저가에 붙어요' : '자석을 껐어요', 1800); return; }
    const on = chart.tool !== k; chart.setTool(on ? k : null); if (on && !(set.dth || {})[k]) toast(DTS.L.find(x => x[0] === k)[3], 3200); };
  chart.onTool = sync; chart.onDr = save; sync();
}
document.addEventListener('keydown', e => { if ((e.key !== 'Escape' && e.key !== 'Delete') || !chart || $('vGame').hidden || tutK || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || [...document.querySelectorAll('.modal')].some(m => !m.hidden)) return; chart.drKey(e.key); });

function fitChart() { const cw = $('cw'), m = $('mbar'); if (!cw) return;
  tcFit();
  const bc = document.body.classList, port = matchMedia('(max-width:899px) and (orientation:portrait)').matches;
  const on = !$('vGame').hidden && !bc.contains('fs') && m && m.offsetWidth && (bc.contains('layA') ? getComputedStyle(m).position === 'fixed' : bc.contains('layB') && port);
  // 끌어서 늘린 높이(set.chH PC, set.chM 휴대폰 세로). 늘렸으면 그 높이를 쓰고 수급 칸은 안 줄어듦
  const grip = $('chGrip'), gh = grip.offsetHeight ? grip.offsetHeight + (wide() ? 0 : 2) : 0, tall = gh ? +set[wide() ? 'chH' : 'chM'] || 0 : 0;
  bc.toggle('tall', !!tall);
  const fitH = h => { if (tall > h) { document.body.style.setProperty('--chbase', Math.round(h) + 'px'); h = tall; } if (Math.abs((parseFloat(cw.style.height) || 0) - h) > 1) { cw.style.height = h + 'px'; chart && chart.draw && chart.draw(); } };
  if (!on && wide() && !$('vGame').hidden && !bc.contains('fs')) { // PC: 수급을 켜도 한 화면. 끄면 예전 높이(화면의 68%, 640까지)에서 화면을 넘는 만큼만 줄임
    const top = cw.getBoundingClientRect().top + scrollY, tot = Math.floor(innerHeight - top - 14) - gh, dk = dockFit(tot, 200), h = dk ? Math.max(200, tot - dk) : Math.min(Math.round(innerHeight * .68), 640, Math.max(300, tot));
    cw.style.minHeight = '0'; fitH(h); return; }
  cw.style.minHeight = ''; if (bc.contains('fs') && wide() && !$('supDock').hidden) $('supDock').style.height = (set.dockH || 260) + 'px';
  if (!on) { if (tall) { fitH(0); return; } if (cw.style.height) { cw.style.height = ''; chart && chart.draw && chart.draw(); } return; }
  document.body.style.setProperty('--mbh', m.offsetHeight + 'px'); // 아래 줄의 진짜 높이(아이폰 아래 여백 포함)만큼 맨 밑을 비움
  const vh = window.visualViewport ? visualViewport.height : innerHeight, top = cw.getBoundingClientRect().top + scrollY;
  const tot = Math.floor(vh - top - 6 - (bc.contains('layA') ? m.offsetHeight : 0)) - gh, dk = dockFit(tot, 130); // 차트 밑 수급 칸 몫
  // 버튼: 아래 = 화면 - 아래 버튼 줄, 버튼: 오른쪽 = 화면 끝까지(오른쪽 버튼 줄은 차트 높이에 맞춰 줄어듦)
  const h = Math.max(dk ? 120 : bc.contains('layA') ? 170 : 260, tot - dk);
  fitH(h); }
window.addEventListener('resize', fitChart); window.visualViewport && visualViewport.addEventListener('resize', fitChart);
{ const ro = new ResizeObserver(fitChart); ro.observe(document.body); ro.observe($('msum')); } setInterval(fitChart, 1500);
/* ===== 조건 검색 ===== */
// 계산식은 키움 조건검색 도움말 기준. 재료를 늘리려면 CS_KIND에 한 칸만 더하면 화면·검색에 다 붙어요.
// V: 한 시점에서 본 봉 묶음(일·주·월). j는 봉 번호, V.j0가 "0봉전". 주·월봉의 0봉전은 그날까지 나온 날로만 만든 봉.
const CS_FLD = [['C', '종가'], ['O', '시가'], ['H', '고가'], ['L', '저가']];
const CS_OP = ['>', '≥', '<', '≤', '='];
const csOp = (x, op, y) => op === 0 ? x > y : op === 1 ? x >= y : op === 2 ? x < y : op === 3 ? x <= y : Math.abs(x - y) < 1e-9;
const CS_WHO = ['외국인', '기관', '개인'];
const csMA = (V, n, j) => V.MA(n, j);
const RT_RK = [100, 200, 300, 500, 1000];
const CS_KIND = {
  cmp: { t: '주가 비교', px: 1, f: [['pa', '봉전', 0, 'n'], ['fa', '', CS_FLD.map(x => x[1])], ['op', '', CS_OP], ['pb', '봉전', 0, 'n'], ['fb', '', CS_FLD.map(x => x[1])]],
    def: { pa: 0, fa: 0, op: 0, pb: 0, fb: 1 }, rows: [['pa', 'fa'], ['op'], ['pb', 'fb']],
    txt: a => `${a.pa}봉전 ${CS_FLD[a.fa][1]} ${CS_OP[a.op]} ${a.pb}봉전 ${CS_FLD[a.fb][1]}`,
    ev: (V, j, a) => { const ja = j - a.pa, jb = j - a.pb; if (ja < 0 || jb < 0) return false; return csOp(V[CS_FLD[a.fa][0]](ja), a.op, V[CS_FLD[a.fb][0]](jb)); } },
  run: { t: '캔들 연속', px: 1, f: [['n', '봉 연속', 2, 'n'], ['d', '', ['양봉', '음봉']]], def: { n: 2, d: 0 },
    txt: a => `${a.n}봉 연속 ${a.d ? '음봉' : '양봉'}`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; for (let k = j - a.n + 1; k <= j; k++) { if (V.HT(k)) return false; if (a.d ? !(V.C(k) < V.O(k)) : !(V.C(k) > V.O(k))) return false; } return true; } },
  shape: { t: '캔들 모양', px: 1, f: [['d', '', ['양봉', '음봉', '양·음 상관없음']], ['p', '몸통|%', 3, 'p'], ['po', '', ['이상', '이하']], ['u', '윗꼬리|배', 1, 'p'], ['uo', '', ['상관없음', '이상', '이하']], ['l', '아래꼬리|배', 1, 'p'], ['lo', '', ['상관없음', '이상', '이하']]],
    rows: [['d'], ['p', 'po'], ['u', 'uo'], ['l', 'lo']], hint: '몸통은 시가 대비 %예요. 꼬리는 몸통 길이의 몇 배인지로 봐요. 몸통이 0인 도지는 꼬리가 조금만 있어도 "이상"에 맞아요. 도지 찾기: 상관없음, 몸통 0.3% 이하.',
    def: { d: 0, p: 3, po: 0, u: 1, uo: 0, l: 1, lo: 0 },
    up: a => { a.po = a.po | 0; a.u = a.u ?? 1; a.uo = a.uo | 0; a.l = a.l ?? 1; a.lo = a.lo | 0; },
    txt: a => `${['양봉', '음봉', '양·음 상관없이'][a.d | 0]}, 몸통 ${a.p}% ${a.po ? '이하' : '이상'}${a.uo ? `, 윗꼬리 몸통의 ${a.u}배 ${a.uo === 2 ? '이하' : '이상'}` : ''}${a.lo ? `, 아래꼬리 몸통의 ${a.l}배 ${a.lo === 2 ? '이하' : '이상'}` : ''}`,
    // 꼬리 배수 = 꼬리 길이 ÷ 몸통 길이. 몸통이 0(도지)이면 꼬리가 있으면 끝없이 큰 배수로, 꼬리도 0이면 0배로 봐요.
    ev: (V, j, a) => { const o = V.O(j), c = V.C(j), h = V.H(j), l = V.L(j); if (!(o > 0)) return false; const d = a.d | 0;
      if (d === 0 && !(c > o)) return false; if (d === 1 && !(c < o)) return false;
      const body = Math.abs(c - o), bp = body / o * 100; if (a.po ? bp > a.p + 1e-9 : bp < a.p - 1e-9) return false;
      const rt = t => body > 0 ? t / body : (t > 0 ? Infinity : 0);
      const ur = rt(h - Math.max(o, c)), lr = rt(Math.min(o, c) - l);
      if (a.uo === 1 && !(ur >= a.u)) return false; if (a.uo === 2 && !(ur <= a.u)) return false;
      if (a.lo === 1 && !(lr >= a.l)) return false; if (a.lo === 2 && !(lr <= a.l)) return false; return true; } },
  chg: { t: '등락률', px: 1, f: [['b', '|봉전 종가보다', 1, 'n'], ['p', '|%', 5, 'p'], ['op', '', ['이상', '이하']], ['d', '', ['오름', '내림']]], def: { b: 1, p: 5, op: 0, d: 0 },
    rows: [['b'], ['p', 'op', 'd']], hint: '이하는 같은 쪽으로 0%부터 그만큼까지예요. 예: 5% 이하 오름 = 0~5% 오름.',
    up: a => { a.b = a.b || 1; a.op = a.op | 0; },
    txt: a => `${a.b || 1}봉전 종가보다 ${a.op ? `0~${a.p}%` : `${a.p}% 이상`} ${a.d ? '내림' : '오름'}`,
    // 이하는 같은 쪽으로 0~N% 움직인 것(오름 5% 이하 = 0% ~ +5%)
    ev: (V, j, a) => { const b = a.b || 1; if (j - b < 0) return false; const r = (V.C(j) / V.C(j - b) - 1) * 100, x = a.d ? -r : r; return a.op ? x >= 0 && x <= a.p : x >= a.p; } },
  maord: { t: '이평 배열', f: [['a', '|이평', 5, 'n'], ['o1', '', ['>', '<']], ['b', '|이평', 20, 'n'], ['o2', '', ['>', '<']], ['c', '|이평', 60, 'n']], def: { a: 5, o1: 0, b: 20, o2: 0, c: 60 },
    rows: [['a', 'o1'], ['b', 'o2'], ['c']], hint: '> 는 왼쪽이 위, < 는 왼쪽이 아래예요. 둘 다 > 면 정배열, 둘 다 < 면 역배열.',
    up: a => { if (a.o1 == null) { a.o1 = a.d | 0; a.o2 = a.d | 0; } delete a.d; },
    txt: a => { const o1 = a.o1 ?? (a.d | 0), o2 = a.o2 ?? (a.d | 0); return `${a.a}이평 ${o1 ? '<' : '>'} ${a.b}이평 ${o2 ? '<' : '>'} ${a.c}이평${o1 === o2 && ((a.a < a.b && a.b < a.c) || (a.a > a.b && a.b > a.c)) ? ((a.a < a.b) === !o1 ? ' (정배열)' : ' (역배열)') : ''}`; },
    ev: (V, j, a) => { const o1 = a.o1 ?? (a.d | 0), o2 = a.o2 ?? (a.d | 0); const A = csMA(V, a.a, j), B = csMA(V, a.b, j), C = csMA(V, a.c, j); if (A == null || B == null || C == null) return false; return (o1 ? A < B : A > B) && (o2 ? B < C : B > C); } },
  maord4: { t: '이평 배열 (4개)', f: [['a', '|이평', 5, 'n'], ['b', '|이평', 20, 'n'], ['c', '|이평', 60, 'n'], ['e', '|이평', 120, 'n'], ['d', '', ['정배열 (앞이 위)', '역배열 (앞이 아래)']]], def: { a: 5, b: 20, c: 60, e: 120, d: 0 },
    rows: [['a', 'b'], ['c', 'e'], ['d']], txt: a => [a.a, a.b, a.c, a.e].map(n => n + '이평').join(a.d ? ' < ' : ' > ') + (a.d ? ' (역배열)' : ' (정배열)'),
    ev: (V, j, a) => { const m = [a.a, a.b, a.c, a.e].map(n => csMA(V, n, j)); if (m.some(x => x == null)) return false; return m.every((x, k) => !k || (a.d ? m[k - 1] < x : m[k - 1] > x)); } },
  macross: { t: '이평 돌파', f: [['a', '짧은 이평', 5, 'n'], ['b', '긴 이평', 20, 'n'], ['d', '', ['골든크로스 (위로 뚫음)', '데드크로스 (아래로 뚫음)']]], def: { a: 5, b: 20, d: 0 },
    txt: a => `${a.a}이평이 ${a.b}이평을 ${a.d ? '하향 돌파 (데드크로스)' : '상향 돌파 (골든크로스)'}`,
    ev: (V, j, a) => { if (j < 1) return false; const A1 = csMA(V, a.a, j - 1), B1 = csMA(V, a.b, j - 1), A0 = csMA(V, a.a, j), B0 = csMA(V, a.b, j); if (A1 == null || B1 == null) return false; return a.d ? A1 > B1 && A0 < B0 : A1 < B1 && A0 > B0; } },
  matrend: { t: '이평 추세', f: [['a', '이평', 5, 'n'], ['d', '', ['상승', '하락']], ['n', '회 이상 추세 유지', 2, 'n']], def: { a: 5, d: 0, n: 2 },
    txt: a => `${a.a}이평이 ${a.d ? '하락' : '상승'} 추세, ${a.n}회 이상 유지`,
    ev: (V, j, a) => { if (j - a.n < 0) return false; for (let k = j - a.n; k < j; k++) { const x = csMA(V, a.a, k), y = csMA(V, a.a, k + 1); if (x == null || y == null) return false; if (a.d ? !(x > y) : !(x < y)) return false; } return true; } },
  marev: { t: '이평 반전', f: [['a', '이평', 18, 'n'], ['d', '', ['상승 반전', '하락 반전']], ['n', '회 이상 추세 유지 후', 1, 'n']], def: { a: 18, d: 0, n: 1 },
    txt: a => `${a.a}이평이 ${a.n}회 이상 ${a.d ? '상승' : '하락'} 추세 유지 후 ${a.d ? '하락 반전' : '상승 반전'}`,
    ev: (V, j, a) => { if (j - a.n - 1 < 0) return false; for (let k = j - a.n - 1; k < j - 1; k++) { const x = csMA(V, a.a, k), y = csMA(V, a.a, k + 1); if (x == null || y == null) return false; if (a.d ? !(x < y) : !(x > y)) return false; } const p = csMA(V, a.a, j - 1), q = csMA(V, a.a, j); return a.d ? p > q : p < q; } },
  suprun: { t: '수급 연속', sup: 1, f: [['n', '봉 연속', 3, 'n'], ['w', '', CS_WHO], ['d', '', ['순매수', '순매도']]], def: { n: 3, w: 0, d: 0 }, rows: [['n'], ['w', 'd']],
    txt: a => `${a.n}봉 연속 ${CS_WHO[a.w]} ${a.d ? '순매도' : '순매수'}`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; for (let k = j - a.n + 1; k <= j; k++) { const x = V.SUP(a.w, k); if (a.d ? !(x < 0) : !(x > 0)) return false; } return true; } },
  supsum: { t: '수급 누적 금액', sup: 1, f: [['n', '봉 누적', 5, 'n'], ['w', '', CS_WHO], ['x', '|백만 원', 2100, 'm'], ['op', '', ['이상', '이하']]], def: { n: 5, w: 0, x: 2100, op: 0 }, rows: [['n', 'w'], ['x', 'op']], hint: '순매도 금액을 찾을 땐 숫자 앞에 − 를 붙여요.',
    txt: a => `${a.n}봉 ${CS_WHO[a.w]} 누적 순매수 ${fmt(a.x)}백만 원 ${a.op ? '이하' : '이상'}`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; let s = 0; for (let k = j - a.n + 1; k <= j; k++) s += V.SUP(a.w, k); s /= 1e6; return a.op ? s <= a.x : s >= a.x; } },
  amt: { t: '거래대금', px: 1, f: [['x', '백만 원', 10000, 'm'], ['op', '', ['이상', '이하']]], def: { x: 10000, op: 0 },
    txt: a => `거래대금 ${fmt(a.x)}백만 원 ${a.op ? '이하' : '이상'}`,
    ev: (V, j, a) => { const x = V.AMT(j) / 1e6; return a.op ? x <= a.x : x >= a.x; } },
  volx: { t: '거래량 배수', px: 1, f: [['n', '봉 평균의', 20, 'n'], ['k', '배 이상', 2, 'p']], def: { n: 20, k: 2 },
    txt: a => a.n == 1 ? `거래량이 전봉의 ${a.k}배 이상` : `거래량이 앞 ${a.n}봉 평균의 ${a.k}배 이상`,
    ev: (V, j, a) => { if (j < a.n) return false; let s = 0; for (let k = j - a.n; k < j; k++) s += V.VOL(k); return s > 0 && V.VOL(j) >= a.k * s / a.n; } },
  nhl: { t: '신고가·신저가', px: 1, f: [['n', '봉 중', 60, 'n'], ['d', '', ['신고가 (고가가 가장 높음)', '신저가 (저가가 가장 낮음)']]], def: { n: 60, d: 0 },
    txt: a => `최근 ${a.n}봉 중 ${a.d ? '신저가' : '신고가'}`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; for (let k = j - a.n + 1; k < j; k++) { if (a.d ? V.L(k) <= V.L(j) : V.H(k) >= V.H(j)) return false; } return true; } },
  rsi: { t: 'RSI', f: [['n', '|봉 RSI', 14, 'n'], ['p', 'RSI|', 30, 'p'], ['d', '', ['이하', '이상']]], def: { n: 14, p: 30, d: 0 }, rows: [['n'], ['p', 'd']],
    txt: a => `RSI(${a.n}) ${a.p} ${a.d ? '이상' : '이하'}`,
    ev: (V, j, a) => { const r = V.RSI(a.n, j); if (r == null) return false; return a.d ? r >= a.p : r <= a.p; } },
  bb: { t: '볼린저 밴드', f: [['n', '기간', 20, 'n'], ['k', '폭(배)', 2, 'p'], ['d', '', ['종가가 상단 위', '종가가 하단 아래']]], def: { n: 20, k: 2, d: 0 }, rows: [['n'], ['k', 'd']],
    txt: a => `종가가 볼린저(${a.n}, ${a.k}) ${a.d ? '하단 아래' : '상단 위'}`,
    ev: (V, j, a) => { const m = csMA(V, a.n, j), sd = V.SD(a.n, j); if (m == null || sd == null) return false; return a.d ? V.C(j) < m - a.k * sd : V.C(j) > m + a.k * sd; } },
  pxma: { t: '종가와 이평', f: [['a', '이평', 20, 'n'], ['d', '', ['종가가 이평 위', '종가가 이평 아래']]], def: { a: 20, d: 0 },
    txt: a => `종가가 ${a.a}이평 ${a.d ? '아래' : '위'}`,
    ev: (V, j, a) => { const m = csMA(V, a.a, j); if (m == null) return false; return a.d ? V.C(j) < m : V.C(j) > m; } },
  macd: { t: 'MACD', f: [['s', '짧은 EMA', 12, 'n'], ['l', '긴 EMA', 26, 'n'], ['d', '', ['0선 이상', '0선 이하']]], def: { s: 12, l: 26, d: 0 }, rows: [['s', 'l'], ['d']],
    hint: 'MACD = 짧은 지수이평 − 긴 지수이평. 0선 이상이면 짧은 쪽이 위에 있어요.',
    txt: a => `MACD(${a.s},${a.l}) 0선 ${a.d ? '이하' : '이상'}`,
    ev: (V, j, a) => { if (j < Math.max(a.s, a.l) - 1) return false; const x = V.EMA(a.s, j) - V.EMA(a.l, j); return a.d ? x <= 0 : x >= 0; } },
  obv: { t: 'OBV', f: [['n', '|봉 평균', 20, 'n'], ['d', '', ['OBV가 평균 위', 'OBV가 평균 아래']]], def: { n: 20, d: 0 }, rows: [['n'], ['d']],
    hint: '오른 날 거래량은 더하고 내린 날은 빼서 쌓은 값이에요. 평균보다 위면 요즘 사는 힘이 더 세다는 뜻으로 봐요.',
    txt: a => `OBV가 ${a.n}봉 평균 ${a.d ? '아래' : '위'}`,
    ev: (V, j, a) => { const m = V.OBM(a.n, j); if (m == null) return false; const x = V.OBV(j); return a.d ? x < m : x > m; } },
  ichi: { t: '일목 기준선', f: [['n', '기준선 기간', 26, 'n'], ['d', '', ['종가가 기준선 위', '종가가 기준선 아래']]], def: { n: 26, d: 0 },
    hint: '기준선 = 최근 N봉의 (최고가 + 최저가) ÷ 2. 보통 26봉이에요.',
    txt: a => `종가가 일목 기준선(${a.n}) ${a.d ? '아래' : '위'}`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; let h = -Infinity, l = Infinity; for (let k = j - a.n + 1; k <= j; k++) { h = Math.max(h, V.H(k)); l = Math.min(l, V.L(k)); } const b = (h + l) / 2; return a.d ? V.C(j) < b : V.C(j) > b; } },
  mcap: { t: '시가총액', f: [['x', '억 원', 3000, 'm'], ['op', '', ['이상', '이하']]], def: { x: 3000, op: 0 },
    hint: '그날 시가총액은 지금 시가총액에 그날 주가 비율을 곱해 어림한 값이에요.',
    txt: a => `시가총액 ${fmt(a.x)}억 원 ${a.op ? '이하' : '이상'}`,
    ev: (V, j, a) => { const c = V.CAP(j); if (c == null) return false; return a.op ? c <= a.x : c >= a.x; } },
  arank: { t: '거래대금 순위', px: 1, f: [['r', '', ['상위 50위 안', '상위 100위 안', '상위 200위 안']]], def: { r: 1 },
    hint: '그날 이 게임에 든 전 종목 가운데 거래대금 순위예요. 실제 시장 순위와 조금 다를 수 있어요. 일봉에서만 맞는지 봐요.',
    txt: a => `거래대금 ${['상위 50위', '상위 100위', '상위 200위'][a.r | 0]} 안`,
    ev: (V, j, a) => { if (!V.T || !R100) return false; const x = R100.get(V.T(j)); if (!x) return false; return V.AMT(j) / 1e6 >= x[a.r | 0]; } },
  near: { t: '최고가 근접', px: 1, f: [['n', '봉 중', 20, 'n'], ['w', '', ['최고종가', '신고가']], ['p', '% 이내', 2, 'p']], def: { n: 20, w: 0, p: 2 }, rows: [['n', 'w'], ['p']],
    hint: '지금 봉도 함께 세요. 예: 2% 이내 = 종가가 그 값의 98% 이상.',
    txt: a => `종가가 ${a.n}봉 중 ${a.w ? '신고가' : '최고종가'}에서 -${a.p}% 이내`,
    ev: (V, j, a) => { if (j - a.n + 1 < 0) return false; let m = 0; for (let k = j - a.n + 1; k <= j; k++) m = Math.max(m, a.w ? V.H(k) : V.C(k)); return V.C(j) >= m * (1 - a.p / 100) - 1e-9; } },
  trank: { t: '거래량회전율 순위 (어림)', px: 1, f: [['r', '', RT_RK.map(n => `상위 ${n}위 안`)]], def: { r: 3 },
    hint: '거래량회전율 = 거래량 ÷ 상장주식수. 지금 상장주식수로 어림하고, 순위는 그해 실제 상장회사 수에 맞춰 어림해요. 상장폐지된 회사는 자료가 없어 빠져요. 일봉에서만 맞는지 봐요.',
    txt: a => `거래량회전율 순위 상위 ${RT_RK[a.r | 0]}위 안 (어림)`,
    ev: (V, j, a) => { if (!V.T || !RT) return false; const x = RT.get(V.T(j)), c = V.CAP(j); if (!x || !x[a.r | 0] || !(c > 0)) return false; return V.AMT(j) / (c * 1e8) * 100 >= x[a.r | 0]; } },
  str: { t: '체결강도 (어림)', px: 1, sup: 1, f: [['x', '% 이상', 150, 'p'], ['y', '% 이하', 1000, 'p']], def: { x: 150, y: 1000 },
    hint: '진짜 체결강도 자료가 없어서 그날 종가 위치와 개인 순매수로 어림해요. 진짜 값과 다를 수 있어요. 일봉에서만 맞는지 봐요.',
    txt: a => `체결강도 ${a.x}% 이상 ${a.y}% 이하 (어림)`,
    ev: (V, j, a) => { const s = csStr(V, j); return s != null && s >= a.x && s <= a.y; } },
};
// 체결강도 어림: 키움 0178의 진짜 값 330일(6종목, 2026년)에 맞춘 식. 확인한 방법과 결과는 docs/할일.md, 값은 tools/check/strength6.json
function csStr(V, j) { const am = V.AMT(j); if (!V.T || !(am > 0)) return null; const h = V.H(j), l = V.L(j), pos = h > l ? (V.C(j) - l) / (h - l) : .5;
  return Math.exp(4.3144 + .382 * pos - 1.614 * clamp(V.SUP(2, j) / am, -.5, .5)); }
// 거래대금 순위 흉내: 날짜마다 50·100·200등 거래대금(백만 원). data/r100.json, 쓸 때만 받음
let R100 = null;
async function csR100() { if (R100) return; const d = await (await cfetch('data/r100.json')).json(); const m = new Map(); let day = d.d0;
  for (let i = 0; i < d.dd.length; i++) { day += d.dd[i]; const dt = new Date(day * DAY); m.set(dt.getUTCFullYear() * 1e4 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate(), [d.r50[i], d.r100[i], d.r200[i]]); }
  R100 = m; }
// 거래량회전율 순위 어림: 날짜마다 그 순위 자리의 회전율(백만분의 1 %). data/rt.json, 쓸 때만 받음. 만들기 tools/data/mk_rt.js
let RT = null;
async function csRT() { if (RT) return; const d = await (await cfetch('data/rt.json')).json(); const m = new Map(); let day = d.d0;
  for (let i = 0; i < d.dd.length; i++) { day += d.dd[i]; const dt = new Date(day * DAY); m.set(dt.getUTCFullYear() * 1e4 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate(), d.r.map(r => r[i] / 1e6)); }
  RT = m; }
async function csNeed(F) { const has = k => F.list.some(c => c.on && c.k === k && F.ex.includes(c.id)); if (has('arank')) await csR100(); if (has('trank')) await csRT(); }
function csEmaArr(C, p) { const m = C.length, e = new Float64Array(m), k = 2 / (p + 1); if (!m) return e; e[0] = C[0]; for (let i = 1; i < m; i++) e[i] = e[i - 1] + k * (C[i] - e[i - 1]); return e; }
const CS_TF = { D: '일', W: '주', M: '월' };
function csDef(k) { return JSON.parse(JSON.stringify(CS_KIND[k].def)); }
function csAgoName(tf, n) { // 0봉전이 언제인지 말로
  n = n | 0; if (tf === 'W') return n === 0 ? '이번 주' : n === 1 ? '지난주' : `${n}주 전`;
  if (tf === 'M') return n === 0 ? '이번 달' : n === 1 ? '지난달' : `${n}달 전`;
  return n === 0 ? '오늘' : n === 1 ? '어제' : `${n}거래일 전`; }
function csWhen(c) { const tf = c.tf || 'D', b = `${CS_TF[tf]}봉 ${c.ago | 0}봉전(${csAgoName(tf, c.ago)}) 기준`; return (c.win > 1 || c.cnt > 1) ? `${b}, ${c.win}봉 안에 ${c.cnt}번 이상` : b; }
// 찾기 전에: and로 꼭 함께 맞아야 하는 조건 둘이 같은 봉에서 절대 같이 맞을 수 없으면 알려 줌(확실한 것만)
function csConflict(F) {
  let e; try { e = csParse(F.ex, F); } catch (er) { return ''; }
  const req = n => n.c ? [n.c] : n.and ? [...req(n.and[0]), ...req(n.and[1])] : [];
  const L = req(e).filter(c => !c.not && !((c.win || 1) > 1 || (c.cnt || 1) > 1));
  const opp = (x, y) => { // 주가 비교 부호: >0 ≥1 <2 ≤3 =4
    const g = o => o === 0 || o === 1 ? 'g' : o === 2 || o === 3 ? 'l' : 'e';
    if (g(x) === 'g' && g(y) === 'l') return x === 1 && y === 3 ? false : true; if (g(x) === 'l' && g(y) === 'g') return opp(y, x);
    if (g(x) === 'e') return y === 0 || y === 2; if (g(y) === 'e') return x === 0 || x === 2; return false; };
  const dir = c => c.k === 'shape' ? ((c.a.d | 0) === 2 ? null : c.a.d | 0) : c.k === 'run' ? (c.a.d | 0) : null; // 0 양봉, 1 음봉
  const bad = (A, B) => {
    if ((A.tf || 'D') !== (B.tf || 'D') || (A.ago | 0) !== (B.ago | 0)) return false; const a = A.a, b = B.a;
    if (A.k === 'maord' && B.k === 'maord' && a.a === b.a && a.b === b.b && a.c === b.c) { const o = x => [x.o1 ?? (x.d | 0), x.o2 ?? (x.d | 0)]; const [p1, p2] = o(a), [q1, q2] = o(b); return p1 !== q1 || p2 !== q2; }
    if (A.k === 'chg' && B.k === 'chg' && (a.b || 1) === (b.b || 1) && (a.d | 0) !== (b.d | 0) && !(a.op | 0) && !(b.op | 0) && a.p > 0 && b.p > 0) return true;
    if (A.k === 'macross' && B.k === 'macross' && a.a === b.a && a.b === b.b && (a.d | 0) !== (b.d | 0)) return true;
    if (A.k === 'cmp' && B.k === 'cmp') { if (a.pa === b.pa && a.fa === b.fa && a.pb === b.pb && a.fb === b.fb) return opp(a.op, b.op); if (a.pa === b.pb && a.fa === b.fb && a.pb === b.pa && a.fb === b.fa) return opp(a.op, [2, 3, 0, 1, 4][b.op]); }
    if (A.k === 'obv' && B.k === 'obv' && a.n === b.n && (a.d | 0) !== (b.d | 0)) return true;
    const da = dir(A), db = dir(B); if (da != null && db != null && da !== db) return true;
    return false; };
  for (let x = 0; x < L.length; x++) for (let y = x + 1; y < L.length; y++) if (bad(L[x], L[y])) { const tf = L[x].tf || 'D', u = tf === 'W' ? '주' : tf === 'M' ? '달' : '날';
    return `${L[x].id}와 ${L[y].id}는 같은 ${u}에 함께 나올 수 없어요. 한쪽을 1봉전으로 바꿔 보세요.`; }
  return ''; }
function csText(c) { const K = CS_KIND[c.k]; if (!K) return '(없는 재료)'; return `${K.txt(c.a)}${c.not ? ' → 결과 제외' : ''}`; }

// 봉 묶음 만들기. 일봉은 그대로, 주·월봉은 완성된 봉 + 그날까지의 진행 중 봉
function csBase(S) {
  const n = S.n, amt = new Float64Array(n); for (let i = 0; i < n; i++) amt[i] = S.c[i] * S.v[i]; // 거래대금 ≈ 종가 × 거래량
  const B = { S, amt, tf: {} };
  const P = new Float64Array(n + 1), Q = new Float64Array(n + 1); for (let i = 0; i < n; i++) { P[i + 1] = P[i] + S.c[i]; Q[i + 1] = Q[i] + S.c[i] * S.c[i]; }
  B.D = { P, Q, rsi: {} };
  return B;
}
function csGroup(B, tf) { // 주·월봉: 완성 봉 배열 + 날짜별 진행 중 값
  if (B.tf[tf]) return B.tf[tf]; const S = B.S, n = S.n;
  const key = tf === 'W' ? S.t.map(weekKey) : S.t.map(t => Math.floor(t / 100));
  const gi = new Int32Array(n), O = [], H = [], L = [], C = [], V = [], A = [], F = [[], [], []], st = [];
  const rH = new Float64Array(n), rL = new Float64Array(n), rV = new Float64Array(n), rA = new Float64Array(n), rF = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  let g = -1, kk = null; const sup = [S.fr, S.in, S.pe];
  for (let i = 0; i < n; i++) {
    if (key[i] !== kk) { kk = key[i]; g++; st.push(i); O.push(S.o[i]); H.push(S.h[i]); L.push(S.l[i]); C.push(S.c[i]); V.push(S.v[i]); A.push(B.amt[i]); for (let w = 0; w < 3; w++) F[w].push(sup[w] ? (sup[w][i] || 0) : 0); }
    else { H[g] = Math.max(H[g], S.h[i]); L[g] = Math.min(L[g], S.l[i]); C[g] = S.c[i]; V[g] += S.v[i]; A[g] += B.amt[i]; for (let w = 0; w < 3; w++) F[w][g] += sup[w] ? (sup[w][i] || 0) : 0; }
    gi[i] = g; rH[i] = H[g]; rL[i] = L[g]; rV[i] = V[g]; rA[i] = A[g]; for (let w = 0; w < 3; w++) rF[w][i] = F[w][g];
  }
  const m = C.length, P = new Float64Array(m + 1), Q = new Float64Array(m + 1); for (let k = 0; k < m; k++) { P[k + 1] = P[k] + C[k]; Q[k + 1] = Q[k] + C[k] * C[k]; }
  return (B.tf[tf] = { gi, O, H, L, C, V, A, F, st, rH, rL, rV, rA, rF, P, Q, rsi: {} });
}
function csRsiArr(C, n) { // 와일더 RSI의 평균 상승·하락(봉마다)
  const m = C.length, ag = new Float64Array(m).fill(NaN), al = new Float64Array(m).fill(NaN); let g = 0, l = 0;
  for (let k = 1; k < m; k++) { const d = C[k] - C[k - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (k <= n) { g += up / n; l += dn / n; if (k === n) { ag[k] = g; al[k] = l; } } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; ag[k] = g; al[k] = l; } }
  return { ag, al };
}
const csRsiV = (g, l) => l === 0 ? 100 : 100 - 100 / (1 + g / l);
function csObv(C, V) { const o = Float64Array.from(obvArr(C, V)), P = new Float64Array(o.length + 1); for (let k = 0; k < o.length; k++) P[k + 1] = P[k] + o[k]; return { o, P }; }
function csView(B, tf, i) { // i일(마지막으로 보이는 날)에서 본 봉 묶음
  const S = B.S;
  if (tf === 'D') {
    const D = B.D, sup = [S.fr, S.in, S.pe];
    return { j0: i, O: j => S.o[j], H: j => S.h[j], L: j => S.l[j], C: j => S.c[j], VOL: j => S.v[j], AMT: j => B.amt[j], HT: j => !!(S.ht && S.ht[j]),
      SUP: (w, j) => sup[w] ? (sup[w][j] || 0) : 0,
      MA: (p, j) => j >= p - 1 && j >= 0 ? (D.P[j + 1] - D.P[j + 1 - p]) / p : null,
      SD: (p, j) => { if (j < p - 1 || j < 0) return null; const s = D.P[j + 1] - D.P[j + 1 - p], q = D.Q[j + 1] - D.Q[j + 1 - p], m = s / p; return Math.sqrt(Math.max(0, q / p - m * m)); },
      RSI: (p, j) => { const R = D.rsi[p] || (D.rsi[p] = csRsiArr(S.c, p)); return isNaN(R.ag[j]) ? null : csRsiV(R.ag[j], R.al[j]); },
      EMA: (p, j) => (D.ema || (D.ema = {}))[p] ? D.ema[p][j] : (D.ema[p] = csEmaArr(S.c, p))[j],
      OBV: j => (D.ob || (D.ob = csObv(S.c, S.v))).o[j], OBM: (p, j) => { if (j < p - 1 || j < 0) return null; const { P } = D.ob || (D.ob = csObv(S.c, S.v)); return (P[j + 1] - P[j + 1 - p]) / p; },
      CAP: j => { const m = meta(S.code); return m && m.cz != null ? m.cz * S.c[j] / S.c[S.n - 1] : null; }, T: j => S.t[j] };
  }
  const G = csGroup(B, tf), w0 = G.gi[i];
  const pick = (arr, run) => j => j === w0 ? run[i] : arr[j];
  const C = j => j === w0 ? S.c[i] : G.C[j];
  const sumC = (a, b) => G.P[b + 1] - G.P[a]; // a..b 완성 봉 종가 합
  const ob = () => G.ob || (G.ob = csObv(G.C, G.V)), OBV = j => j < w0 ? ob().o[j] : j < 1 ? 0 : ob().o[j - 1] + Math.sign(S.c[i] - G.C[j - 1]) * G.rV[i]; // 진행 중인 봉은 그날까지의 거래량만
  return { OBV, OBM: (p, j) => { if (j < p - 1 || j < 0) return null; const { P } = ob(); return j < w0 ? (P[j + 1] - P[j + 1 - p]) / p : (P[j] - P[j + 1 - p] + OBV(j)) / p; }, j0: w0, O: j => G.O[j], H: pick(G.H, G.rH), L: pick(G.L, G.rL), C, VOL: pick(G.V, G.rV), AMT: pick(G.A, G.rA), HT: () => false,
    SUP: (w, j) => j === w0 ? G.rF[w][i] : G.F[w][j],
    MA: (p, j) => { if (j < p - 1 || j < 0) return null; if (j < w0) return sumC(j - p + 1, j) / p; return ((j - p + 1 <= j - 1 ? sumC(j - p + 1, j - 1) : 0) + S.c[i]) / p; },
    SD: (p, j) => { if (j < p - 1 || j < 0) return null; let s = 0, q = 0; for (let k = j - p + 1; k <= j; k++) { const x = C(k); s += x; q += x * x; } const m = s / p; return Math.sqrt(Math.max(0, q / p - m * m)); },
    EMA: (p, j) => { const E = (G.ema || (G.ema = {}))[p] || (G.ema[p] = csEmaArr(G.C, p)); if (j < w0) return E[j]; if (j < 1) return S.c[i]; return E[j - 1] + 2 / (p + 1) * (S.c[i] - E[j - 1]); },
    CAP: j => { const m = meta(S.code); return m && m.cz != null ? m.cz * C(j) / S.c[S.n - 1] : null; },
    RSI: (p, j) => { const R = G.rsi[p] || (G.rsi[p] = csRsiArr(G.C, p)); if (j < w0) return isNaN(R.ag[j]) ? null : csRsiV(R.ag[j], R.al[j]);
      if (j - 1 < p || isNaN(R.ag[j - 1])) return null; const d = S.c[i] - G.C[j - 1]; const g = (R.ag[j - 1] * (p - 1) + Math.max(d, 0)) / p, l = (R.al[j - 1] * (p - 1) + Math.max(-d, 0)) / p; return csRsiV(g, l); } };
}
// 조건 하나: 기준 봉(0봉전에서 ago만큼 앞)부터 win봉 이내에 cnt회 이상 맞으면 참. 결과 제외면 뒤집음
function csOne(B, i, c, vc) {
  const K = CS_KIND[c.k]; if (!K) return false; const tf = c.tf || 'D'; const V = vc[tf] || (vc[tf] = csView(B, tf, i));
  const j0 = V.j0 - (c.ago | 0), win = Math.max(1, c.win | 0), need = Math.max(1, c.cnt | 0); let hit = 0;
  for (let k = 0; k < win && j0 - k >= 0; k++) { const j = j0 - k; if (K.px && V.HT(j)) continue; if (K.ev(V, j, c.a)) { if (++hit >= need) break; } }
  const r = hit >= need; return c.not ? !r : r;
}
// 조건식: 글자(A, B…), and, or, 괄호. and가 or보다 먼저 묶여요(괄호를 쓰면 확실)
function csParse(tokens, F) {
  let p = 0; const on = new Map(F.list.filter(c => c.on).map(c => [c.id, c]));
  const fail = m => { throw new Error(m); };
  const factor = () => { const t = tokens[p];
    if (t === '(') { p++; const e = expr(); if (tokens[p] !== ')') fail('괄호가 맞지 않아요'); p++; return e; }
    if (t && /^[A-Z]$/.test(t)) { p++; const c = on.get(t); if (!c) fail(`${t} 조건이 없거나 꺼져 있어요`); return { c }; }
    fail(t == null ? '조건식이 덜 끝났어요' : t === ')' ? '괄호가 맞지 않아요' : `"${t}" 자리에 조건 글자가 와야 해요`); };
  const term = () => { let a = factor(); while (tokens[p] === 'and') { p++; a = { and: [a, factor()] }; } return a; };
  const expr = () => { let a = term(); while (tokens[p] === 'or') { p++; a = { or: [a, term()] }; } return a; };
  if (!tokens.length) fail('조건식이 비어 있어요');
  const e = expr(); if (p < tokens.length) fail(tokens[p] === ')' ? '괄호가 맞지 않아요' : `"${tokens[p]}" 앞에 and나 or가 필요해요`); return e;
}
function csEval(e, B, i, vc, memo) { if (e.c) { const id = e.c.id; if (memo[id] === undefined) memo[id] = csOne(B, i, e.c, vc); return memo[id]; }
  if (e.and) return csEval(e.and[0], B, i, vc, memo) && csEval(e.and[1], B, i, vc, memo); return csEval(e.or[0], B, i, vc, memo) || csEval(e.or[1], B, i, vc, memo); }
function csEval3(e, B, i, vc, memo) { // 수급 조건은 "아직 모름"(null)으로 두고 계산: false면 수급 없이도 확실히 안 맞음
  if (e.c) { const id = e.c.id; if (memo[id] === undefined) memo[id] = CS_KIND[e.c.k]?.sup ? null : csOne(B, i, e.c, vc); return memo[id]; }
  if (e.and) { const a = csEval3(e.and[0], B, i, vc, memo); if (a === false) return false; const b = csEval3(e.and[1], B, i, vc, memo); if (b === false) return false; return a === true && b === true ? true : null; }
  const a = csEval3(e.or[0], B, i, vc, memo); if (a === true) return true; const b = csEval3(e.or[1], B, i, vc, memo); if (b === true) return true; return a === false && b === false ? false : null; }
async function csHitsFast(j, e, needSup, capOk) { // 주가 조건으로 먼저 거르고, 남는 날이 있을 때만 수급을 받아 다시 확인
  const S = decodeStock(j); const [lo, hi] = csRange(S, j); if (hi <= lo) return { S, hits: [] };
  let B = csBase(S); const cand = [];
  for (let i = lo; i <= hi; i++) { if (S.ht && S.ht[i]) continue; if (capOk && !capOk(S, i)) continue; const v = needSup ? csEval3(e, B, i, {}, {}) : csEval(e, B, i, {}, {}); if (v !== false) cand.push(i); }
  if (!needSup || !cand.length) return { S, hits: cand };
  try { await ensureSup(S); } catch (er) {} if (S.supErr) throw new Error('불러오기 실패 수급'); if (!S.fr) return { S, hits: [] };
  B = csBase(S); return { S, hits: cand.filter(i => csEval(e, B, i, {}, {})) };
}
function csRange(S, j) { return [250, j.dl ? ((j.nl ?? S.n) - 2) : S.n - 61]; }
function csStockHits(j, F, e, needSup) { // 한 종목에서 맞는 시작 시점들
  const S = decodeStock(j); const [lo, hi] = csRange(S, j); if (hi <= lo) return { S, hits: [] };
  const B = csBase(S), hits = [];
  for (let i = lo; i <= hi; i++) { if (S.ht && S.ht[i]) continue; if (csEval(e, B, i, {}, {})) hits.push(i); }
  return { S, hits };
}
let csRunning = null;
// 이어 찾기 상태: 같은 조건·시장·크기면 멈춘 자리부터. 다 돌면 찾아 둔 것들에서 다시 섞음
let csSt = null;
const csKey = F => JSON.stringify([F.ex, F.list.filter(c => c.on).map(c => [c.id, c.k, c.a, c.tf || 'D', c.ago | 0, c.win || 1, c.cnt || 1, !!c.not]), set.mkt, set.cap]) + (secOnly() ? '|sec' : '');
function csNewSt(F) { const NP = Math.max(...IDX.list.map(x => x.p)) + 1; return { key: csKey(F), NP, order: [...Array(NP).keys()].sort(() => Math.random() - .5), pos: 0, q: [], pre: {}, seen: new Set(), found: [], buf: [], done: false }; }
async function csSearch(F, prog, want = 5, onHit) {
  const e = csParse(F.ex, F); await csNeed(F); const needSup = F.list.some(c => c.on && CS_KIND[c.k]?.sup && F.ex.includes(c.id));
  if (!csSt || csSt.key !== csKey(F)) csSt = csNewSt(F); const st = csSt;
  const [cmin, cmax] = CAPS[set.cap] || CAPS.all, out = [], stop = { v: false }; csRunning = stop;
  const get = k => st.pre[k] || (st.pre[k] = cfetch('data/p/' + k + '.json').then(r => r.json()));
  let t = performance.now();
  try {
    while (out.length < want && !stop.v) {
      if (!st.q.length) {
        if (st.pos >= st.order.length) { st.done = true; break; }
        const k = st.order[st.pos]; for (let a = 1; a <= 1; a++) { const kk = st.order[st.pos + a]; if (kk != null) get(kk).catch(() => { delete st.pre[kk]; }); } // 다음 묶음 하나는 미리 받기
        let P; try { P = await get(k); } catch (er) { delete st.pre[k]; throw er; } delete st.pre[k];
        if (stop.v) break; st.q = P.slice().sort(() => Math.random() - .5); st.pos++; if (prog) prog(st.pos, st.NP, out.length);
        await new Promise(res => setTimeout(res, 0)); t = performance.now(); continue;
      }
      const j = st.q.shift(); if (st.seen.has(j.c)) continue; st.seen.add(j.c);
      const m = meta(j.c); if (!m) continue;
      if (set.mkt !== 'all' && j.m !== set.mkt) continue;
      if (IDX.supply && m.q == null) continue; // 수급 자료가 없는 종목은 빼요
      if (set.cap !== 'all' && m.cz == null) continue;
      const capOk = set.cap === 'all' ? null : (S, i) => { const cap = m.cz * S.c[i] / S.c[S.n - 1]; return cap >= cmin && cap < cmax; };
      const r = await csHitsFast(j, e, needSup, capOk);
      if (performance.now() - t > 30) { await new Promise(res => setTimeout(res, 0)); t = performance.now(); } // 화면이 버벅이지 않게 틈틈이 쉬기
      if (!r.hits.length || stop.v) continue;
      const i = r.hits[rnd(r.hits.length)], a = i - 49, S = r.S, cap = m.cz != null ? Math.round(m.cz * S.c[i] / S.c[S.n - 1]) : null;
      const cd = { c: j.c, i, m: j.m, cap, o: S.o.slice(a, i + 1), h: S.h.slice(a, i + 1), l: S.l.slice(a, i + 1), x: S.c.slice(a, i + 1), cs: 1 };
      st.found.push(cd); out.push(cd); if (onHit) onHit(cd);
    }
  } finally { if (csRunning === stop) csRunning = null; }
  return { out, all: st.done, seen: st.pos, NP: st.NP, stopped: stop.v };
}
function csStockHitsSup(j, F, e) { // 수급이 필요한 조건이면 받아 둔 수급을 붙여서 계산
  if (!j._sup) return csStockHits(j, F, e);
  const S = j._sup; const [lo, hi] = csRange(S, j); if (hi <= lo) return { S, hits: [] };
  const B = csBase(S), hits = []; for (let i = lo; i <= hi; i++) { if (S.ht && S.ht[i]) continue; if (csEval(e, B, i, {}, {})) hits.push(i); } return { S, hits };
}
async function csCountAll(F) { // 점검용: 전체에서 맞는 날·종목 수
  const e = csParse(F.ex, F); await csNeed(F); const needSup = F.list.some(c => c.on && CS_KIND[c.k]?.sup); const NP = Math.max(...IDX.list.map(x => x.p)) + 1; let hits = 0, stocks = 0, days = 0;
  for (let k = 0; k < NP; k++) { const P = await (await cfetch('data/p/' + k + '.json')).json();
    for (const j of P) { const m = meta(j.c); if (!m || (IDX.supply && m.q == null && needSup)) continue; if (secOnly() && m.s == null) continue; let jj = j; if (needSup) { const S0 = decodeStock(j); await ensureSup(S0); if (S0.supErr) throw new Error('불러오기 실패 수급'); if (!S0.fr) continue; jj = { ...j, _sup: S0 }; }
      const r = csStockHitsSup(jj, F, e); hits += r.hits.length; if (r.hits.length) stocks++; } }
  return { hits, stocks };
}
// ---- 화면 ----
const CS_L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// 게임에 들어 있는 기본 검색식. 폴더 이름·검색식 이름은 여기서만 바꾸면 돼요. 기록 옮기기엔 안 들어가고(게임에 있으니까), 고치면 내 검색식으로 저장
const CS_MY = '내 검색식';
const csC = (id, k, a, x = {}) => Object.assign({ id, k, a, tf: 'D', ago: 0, win: 1, cnt: 1, not: false, on: true }, x);
const CS_BASE = [
  { g: '말랑이의 검색식', items: [
    { id: 'b1', name: '새하루만 더 일찍', list: [
      csC('A', 'supsum', { n: 5, w: 0, x: 2070, op: 0 }), csC('B', 'suprun', { n: 6, w: 1, d: 0 }), csC('C', 'suprun', { n: 5, w: 0, d: 0 }), csC('D', 'suprun', { n: 3, w: 2, d: 1 }),
      csC('E', 'cmp', { pa: 2, fa: 0, op: 0, pb: 2, fb: 1 }), csC('F', 'cmp', { pa: 1, fa: 0, op: 0, pb: 1, fb: 1 }), csC('G', 'cmp', { pa: 0, fa: 0, op: 0, pb: 0, fb: 1 }),
      csC('H', 'cmp', { pa: 0, fa: 0, op: 0, pb: 0, fb: 1 }, { tf: 'W' }), csC('I', 'cmp', { pa: 0, fa: 0, op: 0, pb: 0, fb: 1 }, { tf: 'M' }),
      csC('J', 'matrend', { a: 5, d: 0, n: 2 }), csC('K', 'marev', { a: 18, d: 0, n: 1 }), csC('L', 'macross', { a: 5, b: 20, d: 0 })],
      ex: ['A', 'and', '(', 'B', 'or', 'C', ')', 'and', 'D', 'and', 'E', 'and', 'F', 'and', 'G', 'and', 'H', 'and', 'I', 'and', '(', 'J', 'or', 'K', 'or', 'L', ')'] }] },
  { g: '아빠의 검색식', items: [
    { id: 'b2', name: '정배열 전환', list: [
      csC('A', 'maord', { a: 5, o1: 0, b: 20, o2: 0, c: 60 }), csC('B', 'maord', { a: 5, o1: 1, b: 20, o2: 1, c: 60 }, { ago: 1 }), csC('C', 'chg', { b: 1, p: 5, op: 0, d: 0 })],
      ex: ['A', 'and', 'B', 'and', 'C'] },
    { id: 'b3', name: '황금선 주도주', list: [ // 원본 검색식과 글자까지 같음
      csC('A', 'maord4', { a: 5, b: 20, c: 60, e: 120, d: 0 }), csC('B', 'mcap', { x: 3000, op: 0 }), csC('C', 'maord', { a: 5, o1: 0, b: 20, o2: 0, c: 60 }),
      csC('D', 'pxma', { a: 20, d: 0 }), csC('E', 'volx', { n: 1, k: 3 }, { win: 20, cnt: 1 }), csC('F', 'amt', { x: 50000, op: 0 }, { win: 20, cnt: 1 }),
      csC('G', 'macd', { s: 12, l: 26, d: 0 }), csC('H', 'ichi', { n: 26, d: 0 }), csC('I', 'arank', { r: 1 })],
      ex: ['(', 'C', 'or', 'A', ')', 'and', 'B', 'and', 'D', 'and', 'E', 'and', 'F', 'and', 'G', 'and', 'H', 'and', 'I'] },
    { id: 'b4', name: '맥점 돌파 검색식 (어림)', list: [ // 원본: (A or B) and C and D and E and !F. D 체결강도와 E 회전율 순위는 어림
      csC('A', 'near', { n: 20, w: 0, p: 2 }), csC('B', 'near', { n: 20, w: 1, p: 2 }), csC('C', 'volx', { n: 1, k: 5 }, { ago: 1, win: 19, cnt: 1 }),
      csC('D', 'str', { x: 150, y: 1000 }), csC('E', 'trank', { r: 3 }), csC('F', 'maord', { a: 120, o1: 0, b: 60, o2: 0, c: 20 }, { not: true })],
      ex: ['(', 'A', 'or', 'B', ')', 'and', 'C', 'and', 'D', 'and', 'E', 'and', 'F'] }] }];
const csBaseW = {}; // 기본 검색식을 고친 것(이 화면에서만, 저장하면 내 검색식으로)
function csBaseGet(id) { if (csBaseW[id]) return csBaseW[id]; for (const g of CS_BASE) for (const b of g.items) if (b.id === id) { const f = JSON.parse(JSON.stringify(b)); f.ro = 1; f.sv = csSnap(f); return csBaseW[id] = f; } return null; }
function csForms() {
  if (!Array.isArray(set.csf) || !set.csf.length) { set.csf = [{ id: Date.now(), name: '내 전략 1', list: [], ex: [] }]; set.csi = set.csf[0].id; }
  for (const x of set.csf) if (x.sv === undefined && !x.nw) x.sv = csSnap(x); // 예전에 만든 전략은 저장된 것으로
  if (typeof set.csi === 'string') { const b = csBaseGet(set.csi); if (b) return b; }
  let f = set.csf.find(x => x.id === set.csi); if (!f) { f = set.csf[0]; set.csi = f.id; } if (!Array.isArray(f.ex)) f.ex = []; return f;
}
const csSnap = F => JSON.stringify({ list: F.list, ex: F.ex });
const csDirty = F => F.sv === undefined ? F.list.length > 0 : F.sv !== csSnap(F);
function csRevert(F) { if (F.sv === undefined) return; const o = JSON.parse(F.sv); F.list = o.list; F.ex = o.ex; }
function csSave(F, then) { // 저장. 처음 저장하는 전략이면 이름부터 물어요
  if (F.ro) return csSaveMine(F, then);
  const done = () => { F.sv = csSnap(F); delete F.nw; save(); renderCS(); toast(`"${F.name}" 저장했어요`); then && then(); };
  if (F.sv === undefined) return csAsk('전략 이름을 정해 주세요', F.name, v => { F.name = v.slice(0, 24); done(); });
  done();
}
function csSaveMine(F, then) { // 기본 검색식을 고친 것 → 내 검색식으로 새로 저장, 기본 검색식은 원래대로
  csAsk('내 검색식으로 저장', F.name + ' (내 것)', v => { const nf = { id: Date.now(), name: v.slice(0, 24), list: JSON.parse(JSON.stringify(F.list)), ex: F.ex.slice() }; nf.sv = csSnap(nf); csRevert(F); set.csf.push(nf); set.csi = nf.id; save(); renderCS(); toast(`"${nf.name}" 내 검색식에 저장했어요`); then && then(); }); }
function csGuard(F, next) { // 바꾼 뒤 저장 안 한 채로 다른 전략으로 갈 때
  if (!csDirty(F)) return next();
  modal(`"${F.name}"을(를) 바꾸고 저장하지 않았어요.\n저장할까요?`, [{ t: '취소', f: renderCS },
    { t: '저장 안 함', f: () => { if (F.ro) csRevert(F); else if (F.sv === undefined && set.csf.length > 1) set.csf = set.csf.filter(x => x !== F); else csRevert(F); next(); } },
    { t: '저장', f: () => csSave(F, next) }]);
}
function csNextId(F) { for (const L of CS_L) if (!F.list.some(c => c.id === L)) return L; return null; }
function csExErr(F) { try { csParse(F.ex, F); return ''; } catch (e) { return e.message; } }
function csDropFromEx(F, id) { // 조건식에서 글자 하나 빼고 남은 and/or·빈 괄호 정리
  let t = F.ex.slice(), i = t.indexOf(id);
  while (i >= 0) { if (t[i - 1] === 'and' || t[i - 1] === 'or') t.splice(i - 1, 2); else if (t[i + 1] === 'and' || t[i + 1] === 'or') t.splice(i, 2); else t.splice(i, 1); i = t.indexOf(id); }
  for (let k = 0; k < t.length - 1; k++) if (t[k] === '(' && t[k + 1] === ')') { t.splice(k, 2); k = -1; }
  for (let k = 0; k < t.length; k++) if (t[k] === '(' && t[k + 2] === ')' && /^[A-Z]$/.test(t[k + 1])) { t.splice(k + 2, 1); t.splice(k, 1); }
  F.ex = t;
}
function csAddToEx(F, id) { F.ex = F.ex.length ? [...F.ex, 'and', id] : [id]; }
let csEd = null; // 조건 설정 창에서 고치는 중인 조건
let csCur = { id: null, pos: 0, len: -1 }; // 조건식 커서(이 자리에 넣고, 이 앞을 지움)
function csCurOf(F) { if (csCur.id !== F.id || csCur.len !== F.ex.length) csCur = { id: F.id, pos: F.ex.length, len: F.ex.length }; return csCur.pos = clamp(csCur.pos, 0, F.ex.length); }
function csTokHtml(t, pos) { // 토큰마다 버튼, 사이사이에 커서 자리
  const gap = k => `<span class="csgap${k === pos ? ' cur' : ''}" data-gp="${k}" aria-hidden="true"></span>`;
  return t.map((x, k) => gap(k) + (/^[A-Z]$/.test(x) ? `<button type="button" class="tk cl" data-ti="${k}">${x}</button>` : x === 'and' || x === 'or' ? `<button type="button" class="tk co" data-ti="${k}" title="누르면 and↔or">${x}</button>` : `<button type="button" class="tk cp" data-ti="${k}">${x}</button>`)).join('') + gap(t.length); }
function csExEdit(F, act, tk) { // 커서 자리에서 넣기·지우기·옮기기
  let p = csCurOf(F);
  if (act === 'ins') { F.ex.splice(p, 0, tk); p++; } else if (act === 'back') { if (p > 0) { F.ex.splice(p - 1, 1); p--; } } else if (act === 'del') { if (p < F.ex.length) F.ex.splice(p, 1); }
  else if (act === 'left') p--; else if (act === 'right') p++; else if (act === 'home') p = 0; else if (act === 'end') p = F.ex.length; else if (act === 'to') p = tk;
  csCur = { id: F.id, pos: clamp(p, 0, F.ex.length), len: F.ex.length }; }
const csFold = {}; // 전략별 접힘(true)/펼침(false). 없으면: 조건이 있고 저장돼 있으면 접힘
const csIsFold = (F, dirty) => csFold[F.id] !== undefined ? csFold[F.id] : !!F.list.length && !dirty;
function renderCS() {
  const box = $('csBox'); if (!box) return; const pc = PICK_PC.matches, home0 = pc ? $('pMain') : $('csWinB'); if (box.parentNode !== home0) home0.prepend(box); // PC는 차트 위에 그대로, 휴대폰은 [조건 보기·고치기] 창 안에
  box.hidden = set.mode !== 'cs'; box.classList.toggle('win', !pc); $('csMini').hidden = pc || box.hidden; if (box.hidden || pc) $('csWin').hidden = true; if (box.hidden) return;
  const F = csForms(), err = csExErr(F) || csConflict(F), dirty = csDirty(F);
  const opt = f => `<option value="${f.id}" ${f.id === F.id ? 'selected' : ''}>${esc(f.name)}${csDirty(f) ? ' (저장 안 됨)' : !f.list.length ? ' (비어 있음)' : ''}</option>`;
  let h = `<div class="csrow csst"><select id="csSel" aria-label="검색식 고르기">${CS_BASE.map(g => `<optgroup label="${esc(g.g)} (${g.items.length}개)">${g.items.map(b => opt(csBaseGet(b.id))).join('')}</optgroup>`).join('')}<optgroup label="${esc(CS_MY)} (${csCnt(set)}개)">${set.csf.map(opt).join('')}</optgroup></select>
    <button class="btn ghost" type="button" data-cs="new">새로 만들기</button></div>
    ${F.ro ? `<div class="csrow cssv"><span class="csbase">기본 검색식이라 지우거나 덮어쓸 수 없어요. 고친 건 내 검색식으로 저장돼요.</span><button class="btn${dirty ? ' main' : ' ghost'}" type="button" data-cs="save">내 검색식으로 저장</button>` : `<div class="csrow cssv"><button class="btn${dirty ? ' main' : ' ghost'}" type="button" data-cs="save">저장</button><button class="btn ghost" type="button" data-cs="saveas">다른 이름으로 저장</button><button class="btn ghost" type="button" data-cs="ren">이름</button><button class="btn ghost" type="button" data-cs="del">지우기</button>`}
    <span class="${dirty ? 'csdirty' : 'cssaved'}">${dirty ? '● 저장 안 됨' : F.ro ? '' : F.sv !== undefined ? '저장됨' : ''}</span></div>`;
  const top = box.querySelector('.cwb')?.scrollTop || 0; if (!pc) h = csWinHtml(F, err, dirty);
  const fold = pc && csIsFold(F, dirty); if (pc && !fold) csFold[F.id] = false; // 한 번 펼쳐 보이면 저장해도 그대로 펼쳐 둠
  const nOn = F.list.filter(c => c.on).length;
  const fb = !pc || !F.list.length ? '' : `<button class="btn ghost csfoldb" type="button" data-cs="fold" aria-expanded="${!fold}">${fold ? `▼ 조건 ${F.list.length}개 펼쳐 보기` : '▲ 조건 접기'}</button>`;
  if (!fold) h += fb;
  if (!pc) { csMiniDraw(F, err, dirty); fSumUpd(); }
  else if (fold) { const ex = F.ex.join(' ');
    h += `<div class="csfsum"><span>${nOn < F.list.length ? `조건 ${F.list.length}개 중 ${nOn}개 사용` : `조건 ${F.list.length}개`}</span><b>${esc(ex.length > 90 ? ex.slice(0, 88) + '…' : ex)}</b>${err ? `<span class="cserr">${esc(err)}</span>` : ''}</div>${fb}
    <button class="btn main csgo" type="button" data-cs="go">이 조건으로 차트 찾기</button>`; }
  else {
  h += `<div class="cslist">${F.list.length ? F.list.map(c => `<div class="csi${c.on ? '' : ' off'}"><label class="csck"><input type="checkbox" data-on="${c.id}" ${c.on ? 'checked' : ''}><b class="cl">${c.id}</b></label><div class="cstx" data-ed="${c.id}"><span>${esc(csText(c))}</span><small class="cswhen">${esc(csWhen(c))}</small></div><span class="csbt"><button class="btn ghost" type="button" data-ed="${c.id}">수정</button><button class="btn ghost" type="button" data-rm="${c.id}">삭제</button></span></div>`).join('') : '<p class="note">아직 조건이 없어요. "조건 추가"를 눌러 하나씩 쌓아 주세요.</p>'}</div>
    <button class="btn ghost csadd" type="button" data-cs="add">+ 조건 추가</button>`;
  h += `<div class="csex"><div class="csexh"><b>조건식</b>${err && F.list.length ? `<span class="cserr">${esc(err)}</span>` : F.list.length ? '<span class="csok">맞게 쓰였어요</span>' : ''}</div>
    <div class="csexv" tabindex="0" aria-label="조건식">${F.ex.length ? csTokHtml(F.ex, csCurOf(F)) : '<span class="note">조건을 추가하면 여기에 쌓여요</span>'}</div>
    <p class="cshint2">and·or를 누르면 서로 바뀌어요. 글자를 누르면 그 뒤로 커서(파란 줄)가 가고, 아래 버튼은 커서 자리에 들어가요.</p>
    <div class="csexb">${F.list.filter(c => c.on).map(c => `<button type="button" class="cl" data-tk="${c.id}">${c.id}</button>`).join('')}<button type="button" data-tk="and">and</button><button type="button" data-tk="or">or</button><button type="button" data-tk="(">(</button><button type="button" data-tk=")">)</button><button type="button" data-tk="left" aria-label="커서 왼쪽">◀</button><button type="button" data-tk="right" aria-label="커서 오른쪽">▶</button><button type="button" data-tk="back">⌫ 지우기</button><button type="button" data-tk="reset">모두 and</button></div></div>
    <button class="btn main csgo" type="button" data-cs="go">이 조건으로 차트 찾기</button>`; }
  box.innerHTML = h; if (top) box.querySelector('.cwb').scrollTop = top;
  const upd = foc => { save(); renderCS(); if (foc === 'k' || (foc && matchMedia('(hover:hover)').matches)) box.querySelector('.csexv')?.focus({ preventScroll: true }); };
  if (box.querySelector('.csexv')) box.querySelector('.csexv').onkeydown = e => { const k = e.key, m = { ArrowLeft: 'left', ArrowRight: 'right', Backspace: 'back', Delete: 'del', Home: 'home', End: 'end' }[k];
    if (m) { e.preventDefault(); csExEdit(F, m); return upd('k'); }
    const L = k.toUpperCase(); if (/^[A-Z]$/.test(L) && F.list.some(c => c.on && c.id === L)) { e.preventDefault(); csExEdit(F, 'ins', L); return upd('k'); }
    if (k === '(' || k === ')') { e.preventDefault(); csExEdit(F, 'ins', k); return upd('k'); } };
  if (pc) $('csMini').innerHTML = ''; // 고르기 칸은 PC면 상자 안, 휴대폰이면 바꾸기 안
  if (pc) $('csSel').onchange = e => { const v = /^b/.test(e.target.value) ? e.target.value : +e.target.value; csGuard(F, () => { set.csi = v; delete csFold[v]; upd(); }); };
  box.onchange = e => { const id = e.target.dataset.on; if (!id) return; const c = F.list.find(x => x.id === id); c.on = e.target.checked; if (c.on) { if (!F.ex.includes(id)) csAddToEx(F, id); } else csDropFromEx(F, id); upd(); };
  $('csMini').onclick = $('csGo').onclick = box.onclick = e => {
    const ti = e.target.closest('[data-ti]'), gp = e.target.closest('[data-gp]');
    if (ti) { const k = +ti.dataset.ti, x = F.ex[k]; if (x === 'and' || x === 'or') { F.ex[k] = x === 'and' ? 'or' : 'and'; } else csExEdit(F, 'to', k + 1); return upd(true); }
    if (gp) { csExEdit(F, 'to', +gp.dataset.gp); return upd(true); }
    if (e.target.closest('.csexv')) { csExEdit(F, 'end'); return upd(true); }
    const b = e.target.closest('[data-cs],[data-ed],[data-rm],[data-tk]'); if (!b) return;
    if (b.dataset.ed) return csOpenEd(F, F.list.find(c => c.id === b.dataset.ed));
    if (b.dataset.rm) { const id = b.dataset.rm; return modal(`${id} 조건을 지울까요?`, [{ t: '취소' }, { t: '지우기', f: () => { F.list = F.list.filter(c => c.id !== id); csDropFromEx(F, id); upd(); } }]); }
    const tk = b.dataset.tk;
    if (tk) { if (tk === 'reset') F.ex = F.list.filter(c => c.on).flatMap((c, k) => k ? ['and', c.id] : [c.id]); else if (['back', 'left', 'right'].includes(tk)) csExEdit(F, tk); else csExEdit(F, 'ins', tk); return upd(true); }
    const a = b.dataset.cs;
    if (a === 'lst') { csLst = !csLst; return renderCS(); }
    if (a === 'pk') { const v = /^b/.test(b.dataset.v) ? b.dataset.v : +b.dataset.v; csLst = false; return v === F.id ? renderCS() : csGuard(F, () => { set.csi = v; upd(); }); }
    if (a === 'new') csLst = false;
    if (a === 'open') { $('csWin').hidden = false; return; }
    if (a === 'x') { $('csWin').hidden = true; return; }
    if (a === 'fold') { csFold[F.id] = !csIsFold(F, dirty); return renderCS(); }
    if (a === 'add') { if (!csNextId(F)) return toast('조건은 26개까지 만들 수 있어요'); return csOpenEd(F, null); }
    if (a === 'new') return csGuard(F, () => { const f = { id: Date.now(), name: '내 전략 ' + (set.csf.length + 1), list: [], ex: [], nw: 1 }; set.csf.push(f); set.csi = f.id; upd(); if (!pc) $('csWin').hidden = false; });
    if (a === 'save') return csSave(F);
    if (a === 'saveas' && F.ro) return csSaveMine(F);
    if (a === 'saveas') return csAsk('새 이름으로 저장', F.name + ' 복사', v => { const nf = { id: Date.now(), name: v.slice(0, 24), list: JSON.parse(JSON.stringify(F.list)), ex: F.ex.slice() }; nf.sv = csSnap(nf); if (F.sv !== undefined) csRevert(F); /* 원래 전략은 저장해 둔 모습으로 */ set.csf.push(nf); set.csi = nf.id; upd(); toast(`"${nf.name}" 저장했어요`); });
    if (F.ro && (a === 'ren' || a === 'del')) return;
    if (a === 'ren') return csAsk('전략 이름', F.name, v => { F.name = v.slice(0, 24); upd(); });
    if (a === 'del') { if (set.csf.length <= 1) return modal('전략이 하나뿐이라 지울 수 없어요. 조건을 하나씩 지워 주세요.'); return modal(`"${F.name}" 전략을 지울까요?`, [{ t: '취소' }, { t: '지우기', f: () => { set.csf = set.csf.filter(x => x !== F); set.csi = set.csf[0].id; delete csFold[set.csi]; upd(); } }]); }
    if (a === 'go') { if (!F.list.some(c => c.on)) return toast('조건을 하나 이상 추가해 주세요'); const er = csExErr(F); if (er) return modal('조건식을 확인해 주세요.\n' + er); const cf = csConflict(F); if (cf) return modal('이대로는 찾을 수 없어요.\n' + cf); if (!pc) { $('pFilt').classList.remove('open'); fSumUpd(); } return csRun(); }
  };
}
// 휴대폰(12-25 06:09 정 님): 바꾸기를 펼친 칸 안에는 검색식 고르기와 버튼만, 조건과 조건식은 [조건 보기·고치기] 창에
const csRowHtml = (F, c) => `<div class="csi${c.on ? '' : ' off'}"><label class="csck"><input type="checkbox" data-on="${c.id}" ${c.on ? 'checked' : ''} aria-label="${c.id} 조건 쓰기"></label><button type="button" class="cl" data-tk="${c.id}" ${c.on ? '' : 'disabled'} aria-label="${c.id}를 조건식에 넣기">${c.id}</button><div class="cstx" data-ed="${c.id}"><span>${esc(csText(c))}</span><small class="cswhen">${esc(csWhen(c))}</small></div><span class="csbt"><button class="btn ghost" type="button" data-ed="${c.id}">수정</button><button class="btn ghost" type="button" data-rm="${c.id}">삭제</button></span></div>`;
let csLst = false; // 전략 목록을 펼쳤는지
function csMiniDraw(F, err, dirty) { const n = F.list.length, on = F.list.filter(c => c.on).length;
  const it = (f, who) => `<button type="button" data-cs="pk" data-v="${f.id}" class="${f.id === F.id ? 'on' : ''}" aria-pressed="${f.id === F.id}"><b>${esc(f.name)}</b><small>${csDirty(f) ? '저장 안 됨' : !f.list.length ? '비어 있음' : esc(who || '')}</small></button>`;
  $('csMini').innerHTML = `<div class="csst"><button type="button" class="cspk" data-cs="lst" aria-expanded="${csLst}" aria-label="전략 고르기, 지금 ${esc(F.name)}"><b>${esc(F.name)}</b><small${dirty ? ' class="csdirty"' : ''}>${dirty ? '저장 안 됨' : !n ? '조건 없음' : on < n ? `조건 ${n}개 중 ${on}개` : `조건 ${n}개`}</small><i>${csLst ? '▲' : '▼'}</i></button><button class="btn ghost" type="button" data-cs="open">${n ? '고치기' : '조건 넣기'}</button></div>${n && err ? `<p class="cserr">${esc(err)}</p>` : ''}
    ${csLst ? `<div class="cslst">${set.csf.length ? '<em>내 전략</em>' + set.csf.map(f => it(f)).join('') : ''}<em>기본 전략</em>${CS_BASE.map(g => g.items.map(b => it(csBaseGet(b.id), g.g)).join('')).join('')}<button type="button" class="nw" data-cs="new"><b>+ 새로 만들기</b></button></div>` : ''}`; }
function csWinHtml(F, err, dirty) { return `<div class="cwh"><b>${esc(F.name)}</b><small class="${dirty ? 'csdirty' : 'cssaved'}">${dirty ? '저장 안 됨' : F.ro ? '기본' : F.sv !== undefined ? '저장됨' : ''}</small><button class="btn ghost" type="button" data-cs="x">닫기</button></div>
  <div class="cwb"><div class="csex"><div class="csexh"><b>조건식</b>${err && F.list.length ? `<span class="cserr">${esc(err)}</span>` : F.list.length ? '<span class="csok">맞게 쓰였어요</span>' : ''}</div><div class="csexv" tabindex="0" aria-label="조건식">${F.ex.length ? csTokHtml(F.ex, csCurOf(F)) : '<span class="note">조건을 추가하면 여기에 쌓여요</span>'}</div>
    <div class="csexb">${[['and', 'and'], ['or', 'or'], ['(', '('], [')', ')'], ['left', '◀', '커서 왼쪽'], ['right', '▶', '커서 오른쪽'], ['back', '⌫', '커서 앞 지우기'], ['reset', '모두 and']].map(([k, t, l]) => `<button type="button" data-tk="${k}"${l ? ` aria-label="${l}"` : ''}>${t}</button>`).join('')}</div></div>
    <button class="btn ghost csadd" type="button" data-cs="add">+ 조건 추가</button><div class="cslist">${F.list.map(c => csRowHtml(F, c)).join('')}</div></div>
  <div class="cwf">${F.ro ? `<button class="btn${dirty ? ' main' : ' ghost'}" type="button" data-cs="save">내 검색식으로 저장</button>` : `<button class="btn${dirty ? ' main' : ' ghost'}" type="button" data-cs="save">저장</button><button class="btn ghost" type="button" data-cs="saveas">다른 이름으로 저장</button><button class="btn ghost" type="button" data-cs="ren">이름</button><button class="btn ghost" type="button" data-cs="del">지우기</button>`}</div>`; }
function csAsk(title, val, done) { // 이름 입력 창
  modal(title, [{ t: '취소' }, { t: '확인', f: () => { const v = ($('csAskIn')?.value || '').trim(); if (v) done(v); } }]);
  const p = $('mText'); const inp = document.createElement('input'); inp.id = 'csAskIn'; inp.type = 'text'; inp.maxLength = 24; inp.value = val; inp.className = 'csask'; p.appendChild(inp); if (!document.documentElement.classList.contains('touch')) setTimeout(() => inp.focus(), 50);
}
// 조건 설정 창(증권앱의 "조건설정"처럼)
function csOpenEd(F, c) {
  csEd = c ? { F, id: c.id, k: c.k, a: { ...c.a }, tf: c.tf || 'D', ago: c.ago | 0, win: c.win || 1, cnt: c.cnt || 1, not: !!c.not, sw: (c.win || 1) > 1 || (c.cnt || 1) > 1 }
    : { F, id: null, k: 'cmp', a: csDef('cmp'), tf: 'D', ago: 0, win: 1, cnt: 1, not: false, sw: false };
  if (c && CS_KIND[c.k]?.up) CS_KIND[c.k].up(csEd.a); // 옛 전략도 새 칸에 맞게
  $('csEdBox').innerHTML = ''; $('csEdM').hidden = false; renderCsEd();
}
function csStep(key, val, min, max) { return `<span class="cstep"><button type="button" data-st="${key}" data-dd="-1" aria-label="빼기">−</button><input type="number" inputmode="numeric" data-sv="${key}" value="${val}" min="${min}" max="${max}"><button type="button" data-st="${key}" data-dd="1" aria-label="더하기">+</button></span>`; }
function renderCsEd() {
  const E = csEd, K = CS_KIND[E.k], el = $('csEdBox');
  const fld = ([key, nm, d, ty]) => { const [pre, post] = (nm || '').includes('|') ? nm.split('|') : ['', nm || '']; const P = pre ? `<span>${pre}</span>` : '', Q = post ? `<span>${post}</span>` : '';
    return Array.isArray(d) ? `<label class="csfl">${P}<select data-fa="${key}">${d.map((t, v) => `<option value="${v}" ${+E.a[key] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${Q}</label>`
    : ty === 'n' ? `<label class="csfl">${P}${csStep('a.' + key, E.a[key], key.startsWith('p') && key.length === 2 ? 0 : 1, 999)}${Q}</label>`
    : `<label class="csfl">${P}<input type="number" inputmode="decimal" class="csnum" data-fn="${key}" value="${E.a[key]}">${Q}</label>`; };
  const ls = el.querySelector('.cskl')?.scrollTop, rs = E.k === E.k0 ? el.querySelector('.csedr')?.scrollTop : 0; E.k0 = E.k; // 다시 그려도 보던 자리 그대로
  el.innerHTML = `<div class="csedh"><b>조건 설정</b><button type="button" class="btn ghost" data-ce="x">닫기</button></div>
    <div class="cskl" role="group" aria-label="조건 고르기">${Object.entries(CS_KIND).map(([k, v]) => `<button type="button" data-kd="${k}" class="${k === E.k ? 'on' : ''}" aria-pressed="${k === E.k}">${v.t}</button>`).join('')}</div>
    <div class="csedr">
    <div class="cssum"><b>${esc(K.t)}</b><p>${esc(csWhen(E))}, ${esc(csText(E))}</p></div>
    <div class="csedrow"><span class="csl">주기</span><div class="seg" id="csTf">${Object.entries(CS_TF).map(([k, t]) => `<button type="button" data-v="${k}" class="${E.tf === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
    <div class="csedrow">${csStep('ago', E.ago, 0, 250)}<span>봉전 기준 <b class="csagon">${csAgoName(E.tf, E.ago)}</b></span><label class="csck2"><input type="checkbox" id="csSw" ${E.sw ? 'checked' : ''}> 검색 구간</label></div>
    ${E.sw ? `<div class="csedrow">${csStep('win', E.win, 1, 250)}<span>봉 이내</span>${csStep('cnt', E.cnt, 1, 250)}<span>회 이상</span></div>` : ''}
    ${K.rows ? K.rows.map(r => `<div class="csedf">${r.map(k => fld(K.f.find(x => x[0] === k))).join('')}</div>`).join('') : `<div class="csedf">${K.f.map(fld).join('')}</div>`}${K.hint ? `<p class="cshint">${K.hint}</p>` : ''}
    ${K.sup ? '<p class="note">수급 금액은 수량 × 그날 종가로 잡아서 증권앱과 조금 달라요.</p>' : E.k === 'amt' ? '<p class="note">거래대금은 거래량 × 종가로 잡아서 증권앱과 조금 달라요.</p>' : ''}
    <label class="csck2 csnot"><input type="checkbox" id="csNot" ${E.not ? 'checked' : ''}> 결과 제외 (이 조건에 맞는 건 빼기)</label>
    <button type="button" class="btn main csok2" data-ce="ok">${E.id ? '수정 완료' : '추가'}</button></div>`;
  const L = el.querySelector('.cskl'); if (ls != null) L.scrollTop = ls; else { const on = L.querySelector('.on'); if (on.offsetTop + on.offsetHeight > L.offsetTop + L.clientHeight) L.scrollTop = on.offsetTop - L.offsetTop - 60; } if (rs) el.querySelector('.csedr').scrollTop = rs;
}
function csEdSetup() {
  const el = $('csEdBox'); if (!el || el._on) return; el._on = 1;
  const re = () => renderCsEd();
  el.addEventListener('change', e => { const t = e.target, E = csEd; if (!E) return;
    if (t.id === 'csSw') { E.sw = t.checked; if (!E.sw) { E.win = 1; E.cnt = 1; } else if (E.win < 2) E.win = 5; return re(); }
    if (t.id === 'csNot') { E.not = t.checked; return re(); }
    if (t.dataset.fa) { E.a[t.dataset.fa] = +t.value; return re(); }
    if (t.dataset.fn) { const v = +t.value; if (isFinite(v)) E.a[t.dataset.fn] = v; return re(); }
    if (t.dataset.sv) { const k = t.dataset.sv, v = Math.round(+t.value); if (!isFinite(v)) return re(); const mn = +t.min, mx = +t.max; const vv = clamp(v, mn, mx); if (k.startsWith('a.')) E.a[k.slice(2)] = vv; else E[k] = vv; if (E.cnt > E.win) E.cnt = E.win; return re(); } });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !csEd) return; const E = csEd;
    if (b.dataset.kd) { const k = b.dataset.kd; if (k === E.k) return; (E.mem = E.mem || {})[E.k] = E.a; E.k = k; E.a = E.mem[k] || csDef(k); return re(); } // 다른 조건을 구경하고 돌아와도 넣던 숫자는 그대로
    if (b.dataset.st) { const k = b.dataset.st, inp = el.querySelector(`[data-sv="${k}"]`); const v = clamp((+inp.value || 0) + (+b.dataset.dd), +inp.min, +inp.max); if (k.startsWith('a.')) E.a[k.slice(2)] = v; else E[k] = v; if (E.cnt > E.win) E.cnt = E.win; return re(); }
    if (b.closest('#csTf') && b.dataset.v) { E.tf = b.dataset.v; return re(); }
    if (b.dataset.ce === 'x') { $('csEdM').hidden = true; csEd = null; return; }
    if (b.dataset.ce === 'ok') { const F = E.F; const c = { id: E.id || csNextId(F), k: E.k, a: E.a, tf: E.tf, ago: E.ago, win: E.sw ? E.win : 1, cnt: E.sw ? E.cnt : 1, not: E.not, on: true };
      const old = F.list.findIndex(x => x.id === c.id); if (old >= 0) { c.on = F.list[old].on; F.list[old] = c; } else { F.list.push(c); csAddToEx(F, c.id); }
      F.list.sort((x, y) => x.id.localeCompare(y.id)); save(); $('csEdM').hidden = true; csEd = null; renderCS(); } });
}
async function csStopNow() { if (!csRunning) return; csRunning.v = true; for (let k = 0; k < 100 && csRunning; k++) await new Promise(r => setTimeout(r, 30)); }
async function csRun() {
  const F = csForms(); set.csi = F.id; save(); await csStopNow();
  if (csSt && csSt.key !== csKey(F)) csSt = null;
  let list = [];
  if (csSt && csSt.buf.length) list = csSt.buf.splice(0, 5); // 미리 찾아 둔 다음 5개
  else if (csSt && csSt.done && csSt.found.length) { // 끝까지 다 봤으면 찾아 둔 것들에서 다시 섞기
    const last = new Set(cands.map(c => c.c + ':' + c.i)); const pool = csSt.found.filter(c => !last.has(c.c + ':' + c.i)); list = (pool.length ? pool : csSt.found).slice().sort(() => Math.random() - .5).slice(0, 5); }
  const showList = () => { cands = list.filter(cd => !secOnly() || !noSec(cd.c)); save(); if (list.length) renderCands(); };
  showList(); if (!list.length) $('cands').innerHTML = '';
  const pr = $('csProg');
  let r = null;
  if (list.length < 5 && !(csSt && csSt.done)) {
    pr.hidden = false; pr.innerHTML = `<div class="card csprog"><p id="csPr">차트 찾는 중이에요… 찾은 차트 ${list.length}개</p><div class="csbar"><i id="csBarI"></i></div><button class="btn ghost" type="button" id="csStop">그만 찾기</button></div>`;
    $('csStop').onclick = () => { if (csRunning) csRunning.v = true; $('csPr').textContent = '멈추는 중…'; };
    pr.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    try { r = await csSearch(F, (s, N) => { const p = Math.round(s / N * 100); if ($('csPr')) $('csPr').textContent = `차트 찾는 중이에요… ${p}% · 찾은 차트 ${list.length}개`; if ($('csBarI')) $('csBarI').style.width = p + '%'; },
      5 - list.length, cd => { list.push(cd); showList(); if ($('csPr')) $('csPr').textContent = $('csPr').textContent.replace(/찾은 차트 \d+개/, `찾은 차트 ${list.length}개`); }); }
    catch (e) { pr.hidden = true; $('cands').innerHTML = `<div class="card"><p>${/괄호|조건/.test(e.message) ? esc(e.message) : '차트를 못 받았어요. 인터넷을 확인하고 다시 받아 주세요. 찾던 곳부터 이어서 찾아요.'}</p>${/괄호|조건/.test(e.message) ? '' : '<button class="btn main" type="button" id="csRe">⟳ 다시 받기</button>'}</div>`; if ($('csRe')) $('csRe').onclick = () => csRun(); return; }
    pr.hidden = true; pr.innerHTML = '';
  }
  if (!$('vGame').hidden) return; // 그새 매매를 시작했으면 조용히 끝
  const all = csSt ? csSt.done : false, pct = csSt ? Math.round(csSt.pos / csSt.NP * 100) : 100;
  if (!list.length) { cands = []; save(); $('cands').innerHTML = `<p class="note csnone">${all ? '못 찾았어요. 전체를 다 찾아봤는데 이 조건에 맞는 시점이 없어요. 조건을 바꿔 보세요.' : `전체의 ${pct}%까지 찾아보고 멈췄어요. 아직 못 찾았어요.`}</p>`; return; }
  if (list.length < 5) toast(all ? `전체를 다 찾아봤는데 ${list.length}개만 있어요` : `전체의 ${pct}%까지 찾고 멈췄어요. ${list.length}개 찾았어요`, 4000);
  if (r && r.stopped) return;
  csPrefetch(F);
}
async function csPrefetch(F) { // 이번 5개를 보는 동안 다음 5개를 미리(그 이상은 안 받음)
  if (!csSt || csSt.done || csSt.buf.length >= 5 || csRunning || set.mode !== 'cs') return;
  try { await csSearch(F, null, 5 - csSt.buf.length, cd => csSt.buf.push(cd)); } catch (e) {}
}
async function csCountFast(F) { // 점검용: 빠른 길로 센 맞는 날·종목 수(csCountAll과 같아야 함)
  const e = csParse(F.ex, F); await csNeed(F); const needSup = F.list.some(c => c.on && CS_KIND[c.k]?.sup && F.ex.includes(c.id)); const NP = Math.max(...IDX.list.map(x => x.p)) + 1; let hits = 0, stocks = 0;
  for (let k = 0; k < NP; k++) { const P = await (await cfetch('data/p/' + k + '.json')).json();
    for (const j of P) { const m = meta(j.c); if (!m || (IDX.supply && m.q == null && needSup)) continue; if (secOnly() && m.s == null) continue; const r = await csHitsFast(j, e, needSup, null); hits += r.hits.length; if (r.hits.length) stocks++; } }
  return { hits, stocks };
}

window.__carry = () => carryMake(); window.__brag = () => brag(); window.__asRows = tf => asRows(tf); window.__hw = hw; window.__rm = RM; window.__ART = () => ART; // 점검용
window.__cg = { bakMake: () => bakMake(), bakRead: t => bakRead(t), histFull: () => histFull(), get chart() { return chart; }, get G() { return G; }, get S() { return S; }, hw: () => hw, advance: n => advance(n), get IDX() { return IDX; }, load: c => load(c), csCountAll: F => csCountAll(F), csCountFast: F => csCountFast(F), csConflict: F => csConflict(F), csSearch: (F, w) => csSearch(F, null, w), csParse: (t, F) => csParse(t, F) }; // 자동 점검용
/* ===== 시작 ===== */
async function start(hot) {
  if (hot && !prof && hot.prof) { prof = hot.prof; G = hot.G; H = hot.H || []; set = hot.set || set; }
  window.claude?.hot?.snapshot?.(() => ({ prof, G, H, set }));
  set.ind = set.ind || {}; tf = set.tf || 'D';
  try {
    ttArt(); IDX = await (await (window.CGP || fetch('data/index.json', { cache: 'no-cache' }))).clone().json(); // CGP: index.html에서 미리 받기 시작한 data/index.json
    // 첫 화면은 후추 그림을 안 기다림(i128). 그림이 오면 후추·말풍선·바구니가 스르르 나타나고, 그다음에 나머지를 미리 받음(순서를 바꾸면 느린 인터넷에서 후추가 아주 늦음)
    huApply(); document.body.classList.add('artw'); fetch('data/art.json').then(r => r.ok ? r.json() : null).catch(() => null).then(o => { try { if (o) Object.assign(ART, o); fillArt(); huApply(); if (prof && !$('vHome').hidden && !$('pick').hidden) renderHero(); } finally { requestAnimationFrame(() => document.body.classList.remove('artw')); artGo(); } });
  } catch (e) { $('loadMsg').textContent = '데이터를 불러오지 못했어요. 새로고침해 주세요.'; return; }
  APP_VER = Math.max(APP_VER, NEWS[0]?.v || 0); $('verL').textContent = 'v' + APP_VER; document.querySelectorAll('[data-ver]').forEach(e => e.textContent = 'v' + APP_VER + ' 기준');
  if (IDX.ver && IDX.ver > APP_VER) modal('새 버전(v' + IDX.ver + ')이 나왔는데 화면은 아직 예전 거예요.\n새로고침해 주세요. 카카오톡 안에서 열었다면 오른쪽 아래 메뉴에서 "다른 브라우저로 열기"를 눌러 주세요.', [{ t: '나중에' }, { t: '새로고침', f: () => location.reload() }]);
  renderAcct();
  if (prof && !prof.hb) { try { hbInit(); save(); } catch (e) {} }
  if (prof && !prof.cd) { try { cardInit(); save(); } catch (e) {} } // 카드첩 처음 채우기(한 번만) // 습관 합계 처음 만들기(한 번만)
  nextStart();
  if (!prof) return seedScreen();
  setTimeout(undoAsk, 700);
  huBack();
  if (G) { try { await openGame(); return; } catch (e) { G = null; save(); } }
  home();
}
window.CGPHONE ? start({}) : window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}

