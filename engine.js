/* BP 教練的建議引擎。
   核心：把職業賽每一手當成一次「看到這個局面 → 選了誰」，算出現在這個局面下每隻角色被選的機率。
   機率 = 該角色在這個階段、還能選的時候被選的比率
          × 看到對面某隻時會不會更常拿出來（回應）
          × 自己已有某隻時會不會更常搭（搭配）
   場數少的關係會自動往「沒關係」收，不會因為一兩場就衝到最前面。 */
(function (root) {
  'use strict';
  const LANES = ['slayer', 'jungle', 'mid', 'dragon', 'support'];
  const LANE_ZH = { slayer: '凱撒路', jungle: '打野', mid: '中路', dragon: '魔龍路', support: '輔助' };
  const S = (s, t) => ({ side: s, type: t });
  const b = 'blue', r = 'red';
  const PICKS = [[b], [r, r], [b, b], [r], [r], [b, b], [r]];
  const pickSteps = (from, to) => PICKS.slice(from, to).flat().map(s => S(s, 'pick'));
  const five = s => Array.from({ length: 5 }, () => S(s, 'ban'));
  const FORMATS = {
    /* 排位賽：前 10 格是兩邊同時禁，沒有先後；第 11 格起照順序選 */
    ranked: { name: '排位賽', label: '排位賽（每人禁一隻，禁角沒有先後）', freeBans: 10, steps: [...five(b), ...five(r), ...pickSteps(0, 7)] },
    pro: { name: '世界賽順序', label: '世界賽順序（禁 2 選 3，再禁 2 選 2）', steps: [S(b, 'ban'), S(r, 'ban'), S(b, 'ban'), S(r, 'ban'), ...pickSteps(0, 4), S(r, 'ban'), S(b, 'ban'), S(r, 'ban'), S(b, 'ban'), ...pickSteps(4, 7)] },
    /* 遊戲裡偶爾週末開放的冠軍賽：2026-09 台服實際畫面：一邊一隻輪流禁，順序跟職業賽一樣 */
    champ: { name: '冠軍賽', label: '冠軍賽（先禁的那隊算藍方；各禁 2 選 3，再各禁 2 選 2）', steps: null },
    banfirst: { name: '先禁再選', label: '先禁完再選', steps: [S(b, 'ban'), S(r, 'ban'), S(b, 'ban'), S(r, 'ban'), S(b, 'ban'), S(r, 'ban'), S(b, 'ban'), S(r, 'ban'), ...pickSteps(0, 7)] }
  };
  FORMATS.champ.steps = FORMATS.pro.steps;
  const other = s => (s === 'blue' ? 'red' : 'blue');
  const P = { m0: 12, mPair: 5, lamResp: 0.9, lamSyn: 0.7, lamBan: 0.6, open: 1.35, cGood: 1.3, cBad: 0.6, high: 2, cGone: 1.3, lgBase: 0.05, lgBan: 0.1, lgSyn: 0.3, lgResp: 0.3, lgRec: 1, hiRec: 0.85, hiCap: 6, lvK: 30, duoOver: 1, duoSay: 1, duoMin: 8, chainMin: 15, duoLv1: 0.03, duoLv2: 0.06, duoLift: 1.4, duoCap: 1, firstAt: 0.035, firstShare: 0.25, lv1: 0.04, lv2: 0.08, ageDrop: 0.4, coldG: 15, sayG: 30, foeBig: 1, badMate: 1, topPt: 1, ambush: 2, mateFree: 1, fewG: 20, negG: 30, posG: 30, winPt: 0, g1: 4, g2: 3, g3: 2, oldRec: 0.4, extra: 2, tierUp: 0.5, tierDown: 2.5, lgWin: 0.25, lgLane: 0.25 };
  let X = null;

  /* 把一場的順序攤成一筆一筆的「事件」。同一手連選兩隻時，兩隻都只看得到這手之前的東西。 */
  function events(d) {
    const out = [], seen = { blue: [], red: [] }, bans = { blue: [], red: [] };
    let pn = 0, bn = 0, i = 0;
    while (i < d.seq.length) {
      let j = i; const a = d.seq[i];
      while (j < d.seq.length && d.seq[j].side === a.side && d.seq[j].type === a.type) j++;
      const group = d.seq.slice(i, j);
      const before = { own: seen[a.side].slice(), opp: seen[other(a.side)].slice(), ownBans: bans[a.side].slice(), oppBans: bans[other(a.side)].slice() };
      group.forEach((e, k) => {
        if (!e.hero) { if (e.type === 'pick') pn++; else bn++; return; }
        const mates = group.filter((_, q) => q !== k).map(x => x.hero).filter(Boolean);
        out.push({ d, side: e.side, type: e.type, hero: e.hero, n: e.type === 'pick' ? pn++ : bn++, ...before, mates });
        /* 排位的禁角兩邊同時進行：每一隻都當成第一輪、看不到對面禁什麼 */
        if (d.high && e.type === 'ban') Object.assign(out[out.length - 1], { n: 0, ownBans: [], oppBans: [] });
      });
      group.forEach(e => { if (e.hero) (e.type === 'pick' ? seen : bans)[e.side].push(e.hero); });
      i = j;
    }
    return out;
  }
  /* 各國職業聯賽（台灣、泰國、越南）：只有名單和勝負、沒有選角先後，所以只補「常不常選、誰搭誰、誰打得贏誰、走哪路」，份量比世界賽輕 */
  function leagueGames(data) {
    const g = data.leagues; if (!g) return []; if (g.list) return g.list; const h = a => a.map(i => g.heroes[i]);
    return (g.list = g.games.map(([lg, date, blue, b5, r5, bb, rb]) => ({ league: g.names[lg], date, winner: blue ? 'blue' : 'red', team: { blue: h(b5), red: h(r5) }, bans: { blue: h(bb), red: h(rb) } })));
  }
  /* 資料的新舊：越舊越輕（兩個月內全算，半年降到六成）；角色改動過的，改動前的場次照 tools/changes.py 算出來的成數留 */
  const DAY = {}, MON = 'JanFebMarAprMayJunJulAugSepOctNovDec', iso = s => DAY[s] || (DAY[s] = /^\d{4}-/.test(s) ? s.slice(0, 10) : (m => `${m[3]}-${String(MON.indexOf(m[1].slice(0, 3)) / 3 + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`)(/^(\w+) (\d+), (\d+)/.exec(s)));
  function fresh(data, date) { const now = Date.parse(iso((data.changes && data.changes.now) || '2026-12-31')), days = (now - Date.parse(date)) / 864e5; return 1 - P.ageDrop * Math.max(0, Math.min(1, (days - 60) / 120)); }
  const KEEP = new Map();
  function kept(data, h, date) { const k = h + date; if (!KEEP.has(k)) KEEP.set(k, ((data.changes && data.changes.heroes[h]) || []).reduce((v, [d, f]) => (d > date ? v * f : v), 1)); return KEEP.get(k); }
  /* 同隊、對打的勝敗。g、w 是打過折、拿來算分的；rg、rw 是實際場數，顯示用。v(角色, 隊)＝這一場這隻另外打幾折，bias(隊)＝這一隊本來就比較會贏多少 */
  function tally(data, games, v, bias) {
    const o = { h: {}, duo: {}, foe: {} }, add = (c, k, w, x, b) => { const r = x > 0 && (c[k] || (c[k] = { g: 0, w: 0, rg: 0, rw: 0 })); if (x <= 0) return; r.g += x; r.w += (w - b) * x; r.rg++; r.rw += w; };
    for (const d of games) { const date = iso(d.date), f = fresh(data, date), q = s => d.t[s].map(h => f * kept(data, h, date) * (v ? v(d, h, s) : 1)), vs = { blue: q('blue'), red: q('red') };
      for (const s of ['blue', 'red']) { const w = d.winner === s ? 1 : 0, b = bias ? bias(d, s) : 0, e = other(s);
        d.t[s].forEach((x, i) => { add(o.h, x, w, vs[s][i], b); d.t[s].forEach((y, j) => { if (j !== i) add(o.duo, x + '+' + y, w, Math.min(vs[s][i], vs[s][j]), b); }); d.t[e].forEach((y, j) => add(o.foe, x + '+' + y, w, Math.min(vs[s][i], vs[e][j]), b)); }); } }
    return o;
  }
  /* 聯賽統計只算一次，開關高端玩家重算時沿用。duo／foe 的 'x+y'＝x 跟 y 同隊／對打時，x 那邊的場數和勝場 */
  function leagueCounts(data, lgs) {
    if (data.leagues && data.leagues.counts) return data.leagues.counts;
    const o = { n: {}, w: {}, ban: {}, duo: {}, foe: {}, lane: {} }, up = (c, k) => { c[k] = (c[k] || 0) + 1; }, add = (c, k, w) => { const r = c[k] || (c[k] = { g: 0, w: 0 }); r.g++; r.w += w; };
    for (const d of lgs) for (const s of ['blue', 'red']) {
      const w = d.winner === s ? 1 : 0;
      d.team[s].forEach((h, k) => { up(o.n, h); if (w) up(o.w, h); (o.lane[h] || (o.lane[h] = [0, 0, 0, 0, 0]))[k]++; for (const y of d.team[s]) if (y !== h) add(o.duo, h + '+' + y, w); for (const y of d.team[other(s)]) add(o.foe, h + '+' + y, w); });
      d.bans[s].forEach(h => up(o.ban, h));
    }
    o.rec = tally(data, lgs.map(d => ({ date: d.date, winner: d.winner, t: d.team }))); if (data.leagues) data.leagues.counts = o; return o;
  }
  /* 高端場：主播自己一直玩同一隻的，超過 hiCap 場就打折，免得一個人的強弱變成角色的強弱；主播那隊本來就贏得比較多（約六成），算分時扣掉 */
  function highCounts(data, list) {
    const own = {}, won = list.filter(d => d.winner), edge = won.length ? won.filter(d => d.winner === d.me).length / won.length - 0.5 : 0, team = (d, s) => d.seq.filter(e => e.type === 'pick' && e.side === s && e.hero).map(e => e.hero);
    for (const d of won) if (d.hero) { const k = d.player + '|' + d.hero; own[k] = (own[k] || 0) + 1; }
    return tally(data, won.map(d => ({ date: d.date, winner: d.winner, me: d.me, hero: d.hero, player: d.player, t: { blue: team(d, 'blue'), red: team(d, 'red') } })),
      (d, h, s) => (s === d.me && h === d.hero ? Math.min(1, P.hiCap / own[d.player + '|' + h]) : 1), (d, s) => (s === d.me ? edge : -edge));
  }
  const phaseOf = (type, n) => type === 'ban' ? (n < 4 ? 'ban1' : 'ban2') : (n === 0 ? 'p1' : n < 3 ? 'p2' : n < 6 ? 'p3' : n < 7 ? 'p4' : 'p5');

  function build(data, opt) {
    const skip = opt && opt.skipMatch, high = opt && opt.high && data.high ? data.high.drafts.filter(d => d.match !== skip) : [];
    const drafts = data.drafts.filter(d => d.match !== skip);
    const ix = { drafts, rate: {}, all: {}, resp: {}, syn: {}, banOpp: {}, banOwn: {}, use: {}, lane: {}, ev: [], high, hu: {} };
    data.heroes.forEach(h => { ix.lane[h.id] = {}; ix.use[h.id] = { games: 0, wins: 0, bans: 0 }; });
    const inc = (o, k, f, v) => { const c = o[k] || (o[k] = { hit: 0, opp: 0, exp: 0, wins: 0, games: 0, lh: 0, le: 0 }); c[f] += v; };
    for (const d of drafts) {
      for (const s of ['blue', 'red']) for (const l of LANES) {
        const h = d.lanes[s][l]; if (!h) continue;
        ix.lane[h][l] = (ix.lane[h][l] || 0) + 1; ix.use[h].games++; if (d.winner === s) ix.use[h].wins++;
      }
      d.seq.forEach(e => { if (e.type === 'ban' && e.hero) ix.use[e.hero].bans++; });
      if (d.ordered) ix.ev.push(...events(d));
    }
    /* 高端玩家的排位：只影響「會不會選、會不會禁」，不混進世界賽的上場數和勝率 */
    for (const d of high) {
      ix.ev.push(...events(d)); const seen = {};
      d.seq.forEach(e => { if (!e.hero || seen[e.type + e.hero]) return; seen[e.type + e.hero] = 1; const u = ix.hu[e.hero] || (ix.hu[e.hero] = { pick: 0, ban: 0 }); u[e.type]++; });
    }
    /* 世界賽沒出場的角色，用排位實際走的路補分路 */
    /* 這屆沒出場的，用分路表補（只用來判斷哪條路被佔走，不會因此被推薦） */
    for (const x of data.heroes) if (x.routes && !Object.keys(ix.lane[x.id] || {}).length) ix.lane[x.id] = Object.fromEntries(x.routes.map((l, k) => [l, k ? 1 : 3]));
    for (const h in ix.hu) if (!Object.keys(ix.lane[h] || {}).length && data.high.lanes && data.high.lanes[h]) ix.lane[h] = { ...data.high.lanes[h] };
    const ids = data.heroes.map(h => h.id);
    const taken = e => { const t = new Set([...e.own, ...e.opp, ...e.ownBans, ...e.oppBans]); (e.d.locked[e.side] || []).forEach(h => t.add(h)); return t; };
    const lgs = leagueGames(data), LC = leagueCounts(data, lgs); ix.leagues = lgs; ix.LC = LC;
    for (const h in LC.lane) LC.lane[h].forEach((n, k) => { if (n) ix.lane[h][LANES[k]] = (ix.lane[h][LANES[k]] || 0) + P.lgLane * n; });
    ix.useL = h => ({ games: LC.n[h] || 0, wins: LC.w[h] || 0, bans: LC.ban[h] || 0 });
    const tot = {}, at = Object.fromEntries(ids.map((h, k) => [h, k])); // 先當每隻每手都能選，再扣掉已經拿不到的，比逐隻加快很多
    for (const e of ix.ev) {
      e.phase = phaseOf(e.type, e.n); e.w = e.d.high ? P.high : e.d.game === 1 || e.d.game === 7 ? P.open : 1;
      const t = e.type === 'pick' ? taken(e) : (() => { const q = new Set([...e.own, ...e.opp, ...e.ownBans, ...e.oppBans]); (e.d.locked[other(e.side)] || []).forEach(h => q.add(h)); return q; })();
      e.t = t;
      const T = tot[e.phase] || (tot[e.phase] = { type: e.type, w: 0, off: new Float64Array(ids.length) }); T.w += e.w; for (const h of t) if (at[h] !== undefined) T.off[at[h]] += e.w;
      inc(ix.rate, e.phase + '|' + e.hero, 'hit', e.w); inc(ix.all, e.type + '|' + e.hero, 'hit', e.w);
    }
    for (const ph in tot) ids.forEach((h, k) => { const T = tot[ph], v = T.w - T.off[k]; if (v > 1e-9) { inc(ix.rate, ph + '|' + h, 'opp', v); inc(ix.all, T.type + '|' + h, 'opp', v); } });
    if (lgs.length) for (const h of ids) { const n = LC.n[h] || 0, b = LC.ban[h] || 0; // 一場有 10 次選、8 次禁，被禁掉的場次不算能選
      inc(ix.all, 'pick|' + h, 'hit', P.lgBase * n); inc(ix.all, 'pick|' + h, 'opp', P.lgBase * Math.max(n, (lgs.length - b) * 10 - n * 4.5)); inc(ix.all, 'ban|' + h, 'hit', P.lgBan * b); inc(ix.all, 'ban|' + h, 'opp', P.lgBan * (lgs.length * 8 - b * 3.5)); }
    ix.base = (type, phase, h) => {
      const a = ix.all[type + '|' + h] || { hit: 0, opp: 0 }, p = ix.rate[phase + '|' + h] || { hit: 0, opp: 0 };
      const g = (a.hit + 0.02) / (a.opp + 4);
      return (p.hit + P.m0 * g) / (p.opp + P.m0);
    };
    /* 期望值：不看對面、只看階段時本來就會被選幾次。實際次數比期望多＝真的是在回應。 */
    const bases = {}, rows = new Map();
    for (const e of ix.ev) {
      const q = bases[e.phase] || (bases[e.phase] = Float64Array.from(ids, h => ix.base(e.type, e.phase, h))), cand = []; let z = 0;
      for (let k = 0; k < ids.length; k++) if (!e.t.has(ids[k])) { cand.push(k); z += q[k]; }
      const own = e.type === 'pick' ? [...e.own, ...e.mates] : e.own;
      const A = e.type === 'pick' ? [[ix.resp, e.opp], [ix.syn, own]] : [[ix.banOpp, e.opp], [ix.banOwn, e.own]];
      for (const [tab, seen] of A) for (const s of seen) {
        let R = rows.get(tab); if (!R) rows.set(tab, R = {}); const row = R[s] || (R[s] = new Float64Array(ids.length)), m = (e.d.high ? P.high : 1) / z;
        for (const k of cand) if (q[k] / z > 0.002) row[k] += m * q[k];
        inc(tab, s + '>' + e.hero, 'hit', e.d.high ? P.high : 1);
        const c = tab[s + '>' + e.hero]; if (e.d.high) { c.hn = (c.hn || 0) + 1; continue; } c.games++; if (e.d.winner === e.side) c.wins++;
        (c.src || (c.src = [])).push(e.d.id);
      }
    }
    for (const [tab, R] of rows) for (const s in R) R[s].forEach((v, k) => { if (v) inc(tab, s + '>' + ids[k], 'exp', v); });
    /* 聯賽同隊一起上場的次數，跟「各選各的」該有的次數比 */
    const heard = Object.keys(LC.n);
    if (lgs.length) for (const [tab, src, w, k] of [[ix.syn, LC.duo, P.lgSyn, 4], [ix.resp, LC.foe, P.lgResp, 5]]) if (w) for (const a of heard) for (const h of heard) if (a !== h) {
      const e = LC.n[a] * LC.n[h] * k / 5 / (lgs.length * 2), c = src[h + '+' + a]; if (e < 0.3 && !c) continue;
      const q = a + '>' + h, r = tab[q] || (tab[q] = { hit: 0, opp: 0, exp: 0, wins: 0, games: 0, lh: 0, le: 0 }); r.lh += w * (c ? c.g : 0); r.le += w * e;
    }
    ix.lift = (tab, s, h) => { const c = tab[s + '>' + h]; return c ? (c.hit + c.lh + P.mPair) / (c.exp + c.le + P.mPair) : 1; };
    /* 實際對戰（不管先後）：同場敵對的勝負 */
    ix.vs = {};
    for (const d of drafts) for (const s of ['blue', 'red']) for (const x of Object.values(d.lanes[s])) for (const y of Object.values(d.lanes[other(s)])) {
      const c = ix.vs[x + '>' + y] || (ix.vs[x + '>' + y] = { g: 0, w: 0 }); c.g++; if (d.winner === s) c.w++;
    }
    return ix;
  }

  /* 已選的角色各佔哪一路：找最合理的分法，回傳每一路「還空著的程度」0~1 */
  function openLanes(ix, own) {
    const share = own.map(h => { const l = ix.lane[h] || {}, t = LANES.reduce((a, x) => a + (l[x] || 0), 0); return LANES.map(x => t ? ((l[x] || 0) + 0.05) / (t + 0.25) : 0.2); });
    const need = LANES.map(() => 0); let z = 0;
    (function go(i, used, p) {
      if (i === own.length) { z += p; LANES.forEach((_, k) => { if (!(used & (1 << k))) need[k] += p; }); return; }
      for (let k = 0; k < 5; k++) if (!(used & (1 << k))) go(i + 1, used | (1 << k), p * share[i][k]);
    })(0, 0, 1);
    return need.map(v => (z ? v / z : 1));
  }
  function fit(ix, h, need) {
    const l = ix.lane[h] || {}, t = LANES.reduce((a, x) => a + (l[x] || 0), 0);
    if (!t) { const r = (X.route = X.route || Object.fromEntries(X.data.heroes.map(z => [z.id, z.routes || []])))[h] || []; return { f: 0.15, lane: r.find(x => need[LANES.indexOf(x)] > 0.5) || null }; } // 比賽沒人玩過的，照網路分路表猜走哪路
    let f = 0, best = null, bv = -1;
    LANES.forEach((x, k) => { const v = Math.max((l[x] || 0) / t, coldRoute(h, x) ? 0.1 : 0) * need[k]; f += v; if (v > bv) { bv = v; best = x; } });
    return { f: Math.max(f, 0.005), lane: best };
  }

  function coldRoute(h, lane) { return !!X && (X.data.cold || []).includes(h) && ((X.data.heroes.find(x => x.id === h) || {}).routes || []).includes(lane); }
  function score(ix, st) {
    const { type, n, own, opp, used } = st, phase = phaseOf(type, n);
    const need = openLanes(ix, type === 'pick' ? own : opp), out = []; let z = 0;
    for (const h of Object.keys(ix.lane)) {
      if (used.has(h)) continue;
      let v = Math.log(ix.base(type, phase, h));
      if (type === 'pick') {
        for (const e of opp) v += P.lamResp * Math.log(ix.lift(ix.resp, e, h));
        for (const a of own) v += P.lamSyn * Math.log(ix.lift(ix.syn, a, h));
      } else {
        for (const e of opp) v += P.lamBan * Math.log(ix.lift(ix.banOpp, e, h));
        for (const a of own) v += P.lamBan * Math.log(ix.lift(ix.banOwn, a, h));
      }
      /* 有指定分路：只留真的走過那一路的（至少一成場次），機率只在那一路裡比 */
      const only = st.lane, lh = ix.lane[h] || {}, share = only ? (lh[only] || 0) / (LANES.reduce((a, x) => a + (lh[x] || 0), 0) || 1) : 0;
      const route = only && share < 0.1 && coldRoute(h, only); // 冷門角比賽太少，改看分路表能不能走這一路
      if (only && share < 0.1 && !route) continue;
      const f = only ? { f: route ? 0.1 : share, lane: only } : fit(ix, h, need);
      /* 有可信來源的克制：對面已選的它剋得到就加分、會被剋就扣分 */
      if (type === 'pick' && X) for (const e of opp) { if (known(h, e, f.lane).length) v += Math.log(P.cGood); if (known(e, h, null, f.lane).length) v += Math.log(P.cBad); }
      if (type === 'pick' && X && P.cGone !== 1) v += Math.log(P.cGone) * threats(ix, h, st, f.lane).share;
      v += (type === 'pick' ? 1 : 0.6) * Math.log(f.f);
      const p = Math.exp(v); z += p; out.push({ hero: h, p, lane: f.lane });
    }
    out.forEach(o => { o.p /= z || 1; }); return out.sort((x, y) => y.p - x.p);
  }

  const zh = id => X.name[id] || id;
  function known(good, bad, lg, lb) { return (X.data.matchups || []).filter(m => m.type === 'counter' && m.good === good && m.bad === bad && m.confidence !== '低' && (!m.lane || (plays(good, m.lane, lg) && plays(bad, m.lane, lb)))); }
  /* 分路的克制表只在兩隻都走那一路時才算。lane＝這次建議它走的路；沒給就看這屆有沒有三成以上走那路 */
  function plays(h, l, lane) { if (lane) return lane === l; const c = X.ix.lane[h] || {}, t = LANES.reduce((a, x) => a + (c[x] || 0), 0); return !t || (c[l] || 0) / t >= 0.3; }
  /* 剋它的角色還剩多少：gone＝已經被禁或被自己拿走（對面拿不到）、left＝對面還拿得到。只算常出現的，按出現次數加權 */
  function threats(ix, h, st, lane) {
    if (!X.fear) { X.fear = {}; (X.data.matchups || []).forEach(m => { if (m.type === 'counter' && m.confidence !== '低') (X.fear[m.bad] = X.fear[m.bad] || new Set()).add(m.good); }); }
    const gone = [], left = []; let g = 0, t = 0;
    for (const e of X.fear[h] || []) {
      const u = ix.use[e], w = u ? u.games + u.bans : 0; if (w < 10 || !known(e, h, null, lane).length) continue;
      t += w; if (st.opp.includes(e)) { left.push(e); continue; }
      if (st.used.has(e)) { gone.push(e); g += w; } else left.push(e);
    }
    return { gone, left, share: t ? g / t : 0 };
  }
  function pairs(a, c) { return (X.data.matchups || []).filter(m => m.type === 'synergy' && m.confidence !== '低' && ((m.good === a && m.with === c) || (m.good === c && m.with === a))); }

  function explain(o, st) {
    const ix = X.ix; records(ix); const h = o.hero, rs = [], targets = [], tags = [];
    const tag = (k, hero) => { if (!tags.some(t => t.k === k && t.hero === hero)) tags.push({ k, hero }); }; let hl = null, warn = null, safe = false;
    if (st.type === 'pick') {
      for (const e of st.opp) {
        for (const m of known(h, e, o.lane)) { rs.push({ kind: 'counter', w: 9, text: `克制${zh(e)}：${m.why_zh}`, url: m.source_url, source: `${m.source_type}・${m.date}` }); hl = 'counter'; targets.push(e); tag('counter', e); }
        const c = ix.resp[e + '>' + h];
        if (c && c.games >= 3 && c.hit / Math.max(c.exp, 0.01) >= 1.6) rs.push({ kind: 'data', w: 6 + c.games / 10, text: `職業隊看到${zh(e)}後接這隻 ${c.games} 次，比平常多（${c.wins} 勝）` });
        const bad = known(e, h, null, o.lane);
        if (bad.length) { tag('danger', e); warn = `會被${zh(e)}克制`; rs.push({ kind: 'counter', w: 8, text: `小心${zh(e)}：${bad[0].why_zh}`, url: bad[0].source_url, source: `${bad[0].source_type}・${bad[0].date}` }); }
        const v = ix.vs[h + '>' + e];
        if (v && v.g >= 5) rs.push({ kind: 'data', w: 2, text: `對上${zh(e)}：${v.w} 勝 ${v.g - v.w} 敗` });
      }
      const th = threats(ix, h, st, o.lane);
      if (th.gone.length && !warn) {
        safe = !th.left.length; if (safe) tag('safe');
        rs.push({ kind: 'counter', w: safe ? 7.5 : 3, text: safe ? `剋它的${th.gone.map(zh).join('、')}${th.gone.length > 1 ? '都' : ''}拿不到了，選它比較安全` : `剋它的${th.gone.map(zh).join('、')}拿不到了，還剩${th.left.map(zh).join('、')}要小心` });
      }
      for (const a of st.own) {
        for (const m of pairs(h, a)) { rs.push({ kind: 'synergy', w: 7, text: `搭${zh(a)}：${m.why_zh}`, url: m.source_url, source: `${m.source_type}・${m.date}` }); tag('link', a); if (!hl) { hl = 'synergy'; targets.push(a); } }
        const c = ix.syn[a + '>' + h];
        if (c && c.games >= 3 && c.hit / Math.max(c.exp, 0.01) >= 1.6) { rs.push({ kind: 'data', w: 5 + c.games / 10, text: `職業隊有${zh(a)}時常搭這隻：${c.games} 次（${c.wins} 勝）` }); tag('link', a); if (!hl) { hl = 'synergy'; targets.push(a); } }
        /* 照平常該一起出現好幾次，職業隊卻幾乎不這樣搭 */
        if (c && c.exp >= 5 && c.hit <= c.exp * 0.3 && c.hit + c.lh <= (c.exp + c.le) * 0.3 && !pairs(h, a).length && duoOf(ix, h, a).q <= 0) { tag('unlink', a); rs.push({ kind: 'data', w: 6.5, text: `跟${zh(a)}不太搭：照平常會一起選 ${Math.round(c.exp)} 次，職業隊只選過 ${c.games} 次` }); }
      }
    } else {
      for (const a of st.own) for (const m of known(h, a)) { rs.push({ kind: 'counter', w: 9, text: `它克制我們的${zh(a)}：${m.why_zh}`, url: m.source_url, source: `${m.source_type}・${m.date}` }); hl = 'counter'; targets.push(a); tag('counter', a); }
      for (const [tab, seen, who] of [[ix.banOwn, st.own, '自己有'], [ix.banOpp, st.opp, '對面有']]) for (const a of seen) {
        const c = tab[a + '>' + h]; if (c && c.games >= 3 && c.hit / Math.max(c.exp, 0.01) >= 1.6) rs.push({ kind: 'data', w: 6, text: `${who}${zh(a)}時，職業隊常禁這隻：${c.games} 次` });
      }
    }
    const seen0 = seenOf(ix, h);
    const sk = X.data.skill && X.data.skill[h]; if (sk && st.type === 'pick') rs.push({ kind: 'data', w: 4.5, text: `吃熟練度：職業賽勝率 ${sk[0]}%，泰服高段位排位只有 ${Math.round(sk[1])}%，練過再拿` });
    if (ix.high.length) {
      const k = seen0.high[st.type], NH = seen0.NH, who = '高端玩家排位';
      const near = st.type === 'pick' ? st.opp.map(e => [e, (ix.resp[e + '>' + h] || {}).hn || 0]).sort((a, c) => c[1] - a[1])[0] : null;
      if (near && near[1] >= 2) rs.push({ kind: 'high', w: 5.5, text: `${who}：看到${zh(near[0])}後拿這隻 ${near[1]} 次` });
      else if (k >= 2) rs.push({ kind: 'high', w: k / (NH || 1) >= 0.2 ? 5 : 1.5, text: `${who} ${NH} 場裡${st.type === 'ban' ? '被禁' : '被選'} ${k} 場` });
    }
    const u = ix.use[h], ul = ix.useL(h), rc = recOf(h), { N, bans } = seen0; // 職業賽＝世界賽＋各國聯賽
    if (st.type === 'ban') rs.push({ kind: 'data', w: 3, text: `職業賽 ${N} 場裡被禁 ${bans} 場、上場 ${rc.pg} 次` });
    else {
      if (rc.pg >= 20 && rc.pw / rc.pg >= 0.55 && tag('win') === undefined) rs.push({ kind: 'data', w: 4, text: `職業賽勝率高：${rc.pw} 勝 ${rc.pg - rc.pw} 敗` });
      rs.push({ kind: 'data', w: 1, text: `職業賽 ${N} 場裡上場 ${rc.pg} 次、${rc.pw} 勝，被禁 ${bans} 場` });
      if (rc.hg) rs.push({ kind: 'high', w: 1, text: `高端玩家排位 ${rc.hw} 勝 ${rc.hg - rc.hw} 敗（兩邊都算）` });
    }
    (X.data.matchups || []).filter(m => m.type === 'draft_tip' && m.good === h && m.confidence !== '低').slice(0, 2).forEach(m => rs.push({ kind: 'caster', w: 3.5, text: m.why_zh, url: m.source_url, source: `${m.source_type}・${m.date}` }));
    rs.sort((x, y) => y.w - x.w);
    const gr = st.type === 'ban' ? null : gradeOf(h, st, o.lane), grade = gr && gr.grade;
    /* 標籤要跟加減分一致：扣分的對象不能又寫「搭」或「克制」 */
    if (gr) { const minus = new Set(gr.points.filter(q => q.v < 0).flatMap(q => [q.hero, ...(q.also || [])])), plus = new Set(gr.points.filter(q => q.v > 0).map(q => q.hero)), ok = targets.filter(t => plus.has(t)); targets.splice(0, targets.length, ...ok); if (!ok.length) hl = null; for (let k = tags.length; k--;) if (tags[k].k === 'link' && minus.has(tags[k].hero)) tags.splice(k, 1); }
    return { highlight: hl, highlightTargets: [...new Set(targets)], warn, safe, tags, grade, score: gr ? gr.score : 0, points: gr ? gr.points : [], reasons: rs.map(({ w, ...k }) => k) };
  }

  function basis(st) { const o = basis0(st); if (X.ix.leagues.length) o.text += `，加上各國聯賽 ${X.ix.leagues.length} 場`; if (X.on) o.text += `${X.ix.leagues.length ? '、' : '，加上'}高端玩家排位 ${X.ix.high.length} 場`; return o; }
  function basis0(st) {
    const evs = X.ix.ev.filter(e => e.type === st.type && e.side === st.side && e.n === st.n);
    const eq = (a, c) => a.length === c.length && a.every(x => c.includes(x));
    const revealed = st.own.length + st.opp.length;
    if (st.free) return { level: 'general', games: X.ix.drafts.length, text: `看世界賽 ${X.ix.drafts.length} 場的第一輪禁角` };
    if (!revealed) { const g = new Set(evs.map(e => e.d.id)).size; return { level: 'general', games: g, text: `還沒人選角，看整屆同一手的 ${g} 場` }; }
    const ex = new Set(evs.filter(e => eq(e.own, st.own) && eq(e.opp, st.opp)).map(e => e.d.id));
    if (ex.size) return { level: 'exact', games: ex.size, text: `有 ${ex.size} 場前面選的角色一模一樣，再加類似局面一起算` };
    const need = Math.max(1, Math.ceil(revealed / 2));
    const near = new Set(X.ix.ev.filter(e => e.type === st.type && st.own.filter(x => e.own.includes(x)).length + st.opp.filter(x => e.opp.includes(x)).length >= need).map(e => e.d.id));
    if (near.size) return { level: 'similar', games: near.size, text: `類似局面 ${near.size} 場（已出現的角色有一半以上相同）` };
    return { level: 'general', games: X.ix.drafts.length, text: '這個組合比賽沒出現過，用個別角色的關係推算' };
  }

  function stateAt(format, picks) {
    const steps = FORMATS[format].steps; let i = 0; while (i < steps.length && picks[i] !== undefined && picks[i] !== null && picks[i] !== '') i++;
    /* 中間跳過的（null）視為沒禁：以最後一個有填的下一格為準 */
    let last = -1; picks.forEach((p, k) => { if (p !== undefined) last = k; }); i = Math.max(i, last + 1);
    return i;
  }
  function records(ix) {
    if (ix.REC) return; const D = X.data;
    ix.REC = { w: tally(D, ix.drafts.map(d => ({ date: d.date, winner: d.winner, t: { blue: LANES.map(l => d.lanes.blue[l]).filter(Boolean), red: LANES.map(l => d.lanes.red[l]).filter(Boolean) } }))), l: ix.LC.rec, h: highCounts(D, ix.high) };
  }
  /* 戰績只分兩類：職業賽（世界賽＋各國聯賽，同樣份量）和高端場（排位，少一點點）。g、w 拿來算分；pg/pw、hg/hw 是兩類的實際場數，顯示用。
     給了 lw 就是預估勝率用的：只看職業賽，聯賽打 lw 折 */
  function rel(ix, kind, k, lw) {
    const R = ix.REC, a = R.w[kind][k], b = R.l[kind][k], c = lw === undefined ? R.h[kind][k] : null, o = lw === undefined && X.data.old && (X.data.old[kind] || {})[k]; if (!a && !b && !c && !o) return null;
    const l = lw === undefined ? P.lgRec : lw, z = { g: 0, w: 0, rg: 0, rw: 0 }, A = a || z, B = b || z, C = c || z, O = o || [0, 0, 0, 0]; // O＝冷門角再往前看到 2025 年的職業賽，比半年內最舊的再輕
    return { pg: A.rg + B.rg, pw: A.rw + B.rw, hg: C.rg, hw: C.rw, og: O[2], ow: O[3], g: A.g + l * B.g + P.hiRec * C.g + P.oldRec * O[0], w: A.w + l * B.w + P.hiRec * C.w + P.oldRec * O[1] };
  }
  /* 這隻在各種比賽裡出現幾場（改版後全部重算的角色，只算改版後的場次）。每隻只數一次 */
  function seenOf(ix, h) {
    const M = ix.SEEN || (ix.SEEN = {}); if (M[h]) return M[h]; const live = list => list.filter(d => kept(X.data, h, iso(d.date)) > 0), w = live(ix.drafts), l = live(ix.leagues), g = live(ix.high), by = (list, t) => list.filter(d => d.seq.some(e => e.type === t && e.hero === h)).length;
    return (M[h] = { N: w.length + l.length, NH: g.length, bans: by(w, 'ban') + l.filter(d => d.bans.blue.includes(h) || d.bans.red.includes(h)).length, high: { ban: by(g, 'ban'), pick: by(g, 'pick') } });
  }
  const soloOf = (ix, h) => rel(ix, 'h', h) || { pg: 0, pw: 0, hg: 0, hw: 0, g: 0, w: 0 };
  const recOf = h => { records(X.ix); const c = soloOf(X.ix, h); return { pg: c.pg, pw: c.pw, hg: c.hg, hw: c.hw }; };
  const recText = c => c && (c.pg || c.hg || c.og) ? `（${[c.pg && `職業賽 ${c.pw} 勝 ${c.pg - c.pw} 敗`, c.hg && `高端場 ${c.hw} 勝 ${c.hg - c.hw} 敗`, c.og && `之前賽季 ${c.ow} 勝 ${c.og - c.ow} 敗`].filter(Boolean).join('、')}${c.pg + c.hg + (c.og || 0) < P.fewG ? '，場數少' : ''}）` : '';
  /* 一起上場的戰績好不好：至少 3 場，場數少的往五成拉。2 很好、1 不錯、0 普通、負的就是反過來 */
  const rawOf = c => ({ g: c.pg + c.hg + (c.og || 0), w: c.pw + c.hw + (c.ow || 0) });
  function level(c) { if (!c || c.g < 3 || rawOf(c).g < 4) return 0; const t = rawOf(c), e = (c.w - c.g / 2) / (c.g + P.lvK), z = Math.abs(e); if (e * (t.w - t.g / 2) <= 0) return 0; return Math.sign(e) * (z >= P.lv2 ? (c.g < 5 ? 1 : 2) : z >= P.lv1 ? 1 : 0); } // 不到 5 場最多算一級；跟看得到的勝敗方向相反（打折造成的）就不算
  /* 隊伍是不是故意排在一起：實際一起出現的次數，是照各自熱門程度剛好碰到的幾倍 */
  const together = (ix, h, a) => { const x = ix.syn[a + '>' + h] || {}, y = ix.syn[h + '>' + a] || {}, k = f => (x[f] || 0) + (y[f] || 0); return (k('hit') + k('lh') + P.mPair) / (k('exp') + k('le') + P.mPair); };
  /* 隊友搭不搭：不是一起贏得多就算，要比「兩隻各自平常的勝率」還更會贏。兩隻都熱門、本來就常贏的不算搭；反過來也一樣 */
  function duoOf(ix, h, a) {
    const c = rel(ix, 'duo', h + '+' + a), no = { c, q: 0, up: 0 }; if (!c) return no; const t = rawOf(c);
    if (!P.duoOver) return { c, q: level(c), up: 1 };
    const solo = x => { const s = soloOf(ix, x), g = Math.max(0, s.g - c.g), w = Math.max(0, s.w - c.w); return (w + P.lvK / 2) / (g + P.lvK); }; // 各自平常＝扣掉一起上場的那幾場
    const p = solo(h), r = solo(a), e = Math.max(0.3, Math.min(0.7, p + r - 0.5)), z = (c.w - e * c.g) / (c.g + P.lvK), v = t.g ? t.w / t.g : 0.5, up = v - Math.max(p, r, e);
    if (t.g < P.duoMin || (z > 0 ? up <= 0 || v <= 0.5 : v >= Math.min(p, r, e) || v >= 0.5)) return { ...no, up };
    let q = Math.sign(z) * (Math.abs(z) >= P.duoLv2 ? 2 : Math.abs(z) >= P.duoLv1 ? 1 : 0); const lift = together(ix, h, a);
    if (P.duoCap && q > 1 && lift < P.duoLift && !pairs(h, a).length) q = 1; // 隊伍沒有特別把它們排在一起，可能只是剛好贏得多，最多算一級
    return { c, up, q, lift, base: Math.round(e * 100) };
  }
  /* 加分扣分（使用者定的規則；加幾分由 tests/tune_tiers.js 試算 108 種挑的，各色勝率用 tests/engine_tiers.js 驗）：
     一隻角色的價值有兩條路：靠隊友搭配打對面，或靠自己就好打對面，走得通一條就該推薦（使用者定的）。
     對面每一隻：好打或選手說剋 +1／很好打 +3，難打 -1／-2；每個隊友：搭 +1／很搭 +2；不搭的隊友全部加起來最多扣 1。這一手最多人選的 +1，而且固定留一格。
     不到 30 場的最多扣 1、加 1。自己的總勝率不加不扣，只在同分時排先後；同分先排好打對面的
     顏色只看分數，才不會高分排在低分後面：1 紅＝4 分以上；2 橘＝3 分；3 黃＝2 分（都要好打到對面或搭到隊友）；4 綠＝有加到分；0 灰＝沒加到分 */
  const soft = (q, c) => q < -1 && rawOf(c).g < P.negG ? -1 : q > 1 && rawOf(c).g < P.posG ? 1 : q; // 場數不到 30 場，最多扣一分、加一分（使用者定的：十幾場說明不了什麼）
  const fewOf = (c, told) => !told && !!c && rawOf(c).g < P.fewG; // 純看戰績、場數又少的，畫面直接標出來
  function gradeOf(h, st, lane) {
    const ix = X.ix; records(ix);
    const list = [], c0 = soloOf(ix, h), cold = X.data.cold ? X.data.cold.includes(h) : c0.g < P.coldG, t0 = rawOf(c0); let up = 0, um = 0;
    for (const e of st.opp) {
      const c = rel(ix, 'foe', h + '+' + e); let q = soft(level(c), c), told = '';
      const say = known(h, e, lane); if (say.length) { const t = cold && say.some(m => /★★★|超好打|天剋|非常好打/.test(m.why_zh)) ? 2 : 1; if (q < t) { const no = q < 0 && rawOf(c).g >= P.sayG; q = no ? 0 : t; told = '（選手說的）'; } } // 冷門角：選手說非常好打的算兩分；實戰要 sayG 場以上都相反才推翻：場數少又是整隊輸贏，對線吃虧看不出來（使用者定的）
      if (known(e, h, null, lane).length) { if (q >= 0) { q = q > 0 && rawOf(c).g >= P.sayG ? 0 : -1; told = '（選手說的）'; } }
      if (q) list.push({ v: q > 1 ? q + P.foeBig : q, text: `${q > 0 ? (q > 1 ? '很好打' : '好打') : (q < -1 ? '很難打' : '難打')}${zh(e)}`, hero: e, more: told + recText(c), few: fewOf(c, told) }); if (q > 0) up++;
    }
    for (const a of st.own) {
      const d = duoOf(ix, h, a), c = d.c; let q = soft(d.q, c), told = ''; if (P.duoSay && q < 1 && pairs(h, a).length) { q = c && rawOf(c).g >= P.sayG && rawOf(c).w < rawOf(c).g / 2 ? 0 : 1; if (q) told = '（選手說的）'; }
      if (q) list.push({ v: q, text: `跟${zh(a)}${q > 1 ? '很搭' : q > 0 ? '搭' : q < -1 ? '很不搭' : '不搭'}`, hero: a, more: told + recText(c) + (d.base && q && !told ? `，照兩隻各自平常的勝率大約 ${d.base}%` : ''), few: fewOf(c, told) }); if (q > 0) um++;
    }
    /* 不搭的隊友全部加起來最多扣 badMate 分：有一兩個搭得起來、圍著他們打就好（使用者定的） */
    const good = list.reduce((x, y) => x + (st.opp.includes(y.hero) ? y.v : 0), 0);
    if (P.mateFree && good >= P.mateFree) list.filter(x => x.v < 0 && st.own.includes(x.hero)).forEach(x => list.splice(list.indexOf(x), 1)); // 好打對面的，不因為隊友不搭就往後排（使用者定的）
    else if (P.badMate) { const bad = list.filter(x => x.v < 0 && st.own.includes(x.hero)).sort((x, y) => x.v - y.v); if (bad.length) { bad.slice(1).forEach(x => list.splice(list.indexOf(x), 1)); Object.assign(bad[0], { v: Math.max(bad[0].v, -P.badMate), text: `跟${bad.map(x => zh(x.hero)).join('、')}不搭`, also: bad.slice(1).map(x => x.hero), more: bad[0].more + bad.slice(1).map(x => `；跟${zh(x.hero)}${x.more}`).join('') }); } }
    /* 奇兵：冷門角剋到對面兩隻以上、自己沒有怕的；剋到三隻以上就算怕一隻也可以（使用者定的）。不用搭得到隊友。怕不怕只看選手說的、或 20 場以上的戰績，只有幾場的不算。5648 場職業賽和高端場裡 59 場贏約七成，只剋一隻的只有 49%（tests/ambush_study.js） */
    const hit = cold ? st.opp.filter(e => known(h, e, lane).length && list.some(x => x.hero === e && x.v > 0)) : [], afraid = list.filter(x => x.v < 0 && !x.few && st.opp.includes(x.hero)).length, ambush = hit.length >= 2 && afraid <= (hit.length >= 3 ? 1 : 0);
    if (ambush) list.push({ v: P.ambush, text: `奇兵：剋對面 ${hit.length} 隻`, more: `（冷門角，${hit.map(zh).join('、')}都怕它；平常很少人選，會玩再拿）`, cold: 1 });
    else if (cold) list.push({ v: -1, text: '冷門角', more: '（場數太少，不看它的勝率；要很剋對面又很搭隊友才會排前面）', cold: 1 }); // 使用者定的：冷門角不因勝率扣分，但起步低一分
    else if (P.winPt) { const r = c0.g >= 8 ? c0.w / c0.g : 0.5; if (r >= 0.52 && t0.w > t0.g / 2) list.push({ v: 1, text: '勝率高', more: recText(c0) }); else if (r < 0.46 && t0.w < t0.g / 2) list.push({ v: -1, text: '勝率低', more: recText(c0) }); }
    /* 強度榜：至少兩個人排過，公認強的加一分、弱的扣一分，同分時也讓強的排前面 */
    const ts = (X.data.tiers || {})[h] || {}, tr = lane ? ts[lane] : Object.values(ts).sort((x, y) => x[0] - y[0])[0], tier = tr ? tr[0] : 1.5; if (tr && tr[1] >= 2 && (tier <= P.tierUp || tier >= P.tierDown)) list.push({ v: tier <= P.tierUp ? 1 : -1, text: tier <= P.tierUp ? '版本強' : '版本弱', more: `（${tr[1]} 位台服高端玩家的強度榜平均 T${Math.round(tier * 2) / 2}）` });
    /* 這一手職業隊和高端玩家最多人選的那隻＝泛用性高：沒看過的比賽裡，就算別的分數是負的也贏五成二到五成四 */
    if (P.topPt && st.top === h) list.push({ v: P.topPt, text: '這一手最多人選', more: '（看到類似的陣容時最常選的）' });
    const score = list.reduce((x, y) => x + y.v, 0), n = up + um, foe = list.reduce((x, y) => x + (st.opp.includes(y.hero) ? y.v : 0), 0);
    return { score, foe, up, um, cold, ambush, tier, rate: cold ? 0.5 : (c0.w + P.lvK / 2) / (c0.g + P.lvK), points: list.sort((x, y) => y.v - x.v), grade: n && score >= P.g1 ? 1 : n && score >= P.g2 ? 2 : n && score >= P.g3 ? 3 : score >= 1 || (score === 0 && n) ? 4 : 0 };
  }
  /* 這隻最值得搭誰：同隊一起上場夠多、勝率又高，而且那隻現在還拿得到、走的是還空著的路 */
  function partner(h, lane, st, when) {
    const ix = X.ix;
    records(ix);
    const need = openLanes(ix, [...st.own, h]); let best = null;
    for (const y of Object.keys(ix.lane)) {
      if (y === h || st.used.has(y)) continue; const d = duoOf(ix, h, y), c = d.c; if (d.q < 1 || (!pairs(h, y).length && (d.lift < P.duoLift || rawOf(c).g < P.chainMin)) || c.g < 5 || c.w / c.g < 0.55 || rawOf(c).w / rawOf(c).g < 0.55) continue;
      const f = fit(ix, y, need); if (f.f < 0.3 || f.lane === lane || st.opp.some(e => known(e, y, null, f.lane).length)) continue;
      const v = (c.w - d.base / 100 * c.g) / (c.g + P.lvK); if (!best || v > best.v) best = { v, hero: y, when, games: rawOf(c).g, wins: rawOf(c).w, pg: c.pg, pw: c.pw };
    }
    return best && { hero: best.hero, when: best.when, games: best.games, wins: best.wins, pg: best.pg, pw: best.pw };
  }
  /* 連鎖：我方已選的角色（最近選的優先）最搭、現在還拿得到、對上對面也不吃虧的那一隻 */
  /* 比這一手最高分少 3 分以上就不跳，免得最亮的反而不是好選擇 */
  function chainOf(own, opp, used, lane) {
    const ix = X.ix; let best = null, top = '';
    for (const a of own.slice().reverse()) {
      const la = LANES.reduce((m, l) => ((ix.lane[a] || {})[l] || 0) > ((ix.lane[a] || {})[m] || 0) ? l : m, LANES[0]), st = { type: 'pick', own, opp, used, lane: '' };
      const c = partner(a, la, { ...st, own: own.filter(h => h !== a) }); if (!c) continue;
      if (best === null) { const t = { type: 'pick', n: own.length + opp.length, own, opp, used, lane }; best = Math.max(...mineTop(t, score(ix, t)).map(q => q.g.score)); top = t.top; }
      st.top = top; const l = fit(ix, c.hero, openLanes(ix, own)).lane, o = { hero: c.hero, lane: l }, x = explain(o, st), u = ix.use[c.hero];
      if (x.score < 1 || (lane && l !== lane) || missing([...own, c.hero], true).length > 4 - own.length) continue;
      if (best - x.score >= 3) continue;
      return { ...o, prob: 0, games: u.games, wins: u.wins, rec: recOf(c.hero), ...x, chain: { hero: a, games: c.games, wins: c.wins, pg: c.pg, pw: c.pw } };
    }
    return null;
  }
  /* 我方這一手最好的六隻。選了以後五路要排得滿：先看常走的路，隊友已經重疊時放寬到偶爾走的 */
  /* 常見的首選：藍方第一手、紅方第二三手裡常出現，而且它被選的時候有不少次就是搶在前三手（世界賽＋高端場的實際先後） */
  function firstSet(ix) {
    if (ix.FIRST) return ix.FIRST; const n = {}, D = X.data, out = new Map();
    const cnt = ds => { const c = {}; for (const h of D.heroes) c[h.id] = [0, 0, 0]; for (const d of ds) { const date = iso(d.date), pk = d.seq.filter(e => e.type === 'pick').map(e => e.hero); for (const h of D.heroes) { if (kept(D, h.id, date) <= 0) continue; const i = pk.indexOf(h.id), r = c[h.id]; r[2]++; if (i >= 0) { r[1]++; if (i < 3) r[0]++; } } } return c; };
    const a = cnt(ix.drafts), b = ix.high.length ? cnt(ix.high) : null;
    for (const { id } of D.heroes) { const x = a[id], y = b ? b[id] : [0, 0, 0], r = (x[0] / (x[2] || 1)) * (b ? 0.55 : 1) + (b ? 0.45 * y[0] / (y[2] || 1) : 0), s = (x[0] + y[0]) / (x[1] + y[1] || 1); if ((r >= P.firstAt && s >= P.firstShare) || (r >= 0.02 && s >= 0.5)) out.set(id, r); }
    return (ix.FIRST = out);
  }
  function mineTop(st, all) {
    const first = st.n < 3 && st.opp.length + st.own.length < 3 ? firstSet(X.ix) : null; if (first) all = [...all.filter(o => first.has(o.hero)), ...all.filter(o => !first.has(o.hero))];
    const fits = (h, strict) => missing([...st.own, h], strict).length <= 4 - st.own.length;
    const pool = [all.filter(o => fits(o.hero, true)), all.filter(o => fits(o.hero, false)), all].find(l => l.length) || all;
    st.top = st.own.length + st.opp.length >= 3 && pool[0] ? pool[0].hero : '';
    const weak = x => x.g.cold && !x.g.ambush && !(x.g.up && x.g.um), late = x => +!!(first && !first.has(x.o.hero)), by = (x, y) => late(x) - late(y) || weak(x) - weak(y) || (x.g.grade || 9) - (y.g.grade || 9) || y.g.score - x.g.score || y.g.foe - x.g.foe || x.g.tier - y.g.tier || (P.winPt ? 0 : y.g.rate - x.g.rate) || x.k - y.k, main = pool.slice(0, 20).filter((o, k) => k < 6 || o.p >= 0.004), seen = new Set(main.map(o => o.hero));
    /* 平常不會上榜的角色：好打對面又搭我方、或好打對面兩隻以上，而且沒有被剋，才拿進來比，最多 extra 隻；冷門角只有一邊優點的一律排最後。
       被剋看的是算完的分數：選手說會被剋的一律擋，除非實戰場數夠多又都打贏 */
    const more = st.own.length && st.opp.length ? pool.filter(o => !seen.has(o.hero) && o.lane && !st.used.has(o.hero)).map(o => ({ o, k: 99, g: gradeOf(o.hero, st, o.lane) })).filter(x => (x.g.ambush || (x.g.up && x.g.um) || ((x.g.up >= 2 || x.g.um >= 2) && !x.g.cold)) && x.g.grade && (x.g.ambush || !x.g.points.some(q => q.v < 0 && st.opp.includes(q.hero)))).sort(by).slice(0, P.extra) : [];
    const all6 = [...main.map((o, k) => ({ o, k, g: gradeOf(o.hero, st, o.lane) })), ...more].sort(by).filter((x, i, L) => !x.g.ambush || L.findIndex(y => y.g.ambush) === i), six = all6.slice(0, 6), t = st.top && all6.find(x => x.o.hero === st.top);
    return t && !six.includes(t) ? [...six.slice(0, 5), t] : six; // 這一手最多人選的固定看得到，分數照算
  }
  function recommend({ format, picks, stepIndex, lane, mine, mySide }) {
    format = FORMATS[format] ? format : 'ranked'; const steps = FORMATS[format].steps, i = stepIndex === undefined ? stateAt(format, picks) : stepIndex;
    if (i >= steps.length) return { done: true, summary: summary(format, picks), win: winRate(format, picks) };
    const s = steps[i], own = [], opp = [], used = new Set(picks.filter((h, k) => h && k !== i)); let n = 0;
    let g = i; while (g > 0 && steps[g - 1].side === s.side && steps[g - 1].type === s.type) g--;
    steps.forEach((t, k) => { if (k === i) return; if (k < i && t.type === s.type) n++; if (t.type === 'pick' && picks[k]) (t.side === s.side ? own : opp).push(picks[k]); });
    if (steps !== FORMATS.pro.steps && s.type === 'ban') n = Math.min(n, 3);
    const free = !!FORMATS[format].freeBans && s.type === 'ban'; if (free) n = 0;
    const st = { type: s.type, side: s.side, n, own, opp, used, free, lane: LANES.includes(lane) ? lane : '' }, all = score(X.ix, st);
    let top = all.slice(0, 6);
    /* 有來源的克制關係，就算機率沒進前六也換掉第六名，讓它看得到 */
    if (s.type === 'pick') {
      const extra = all.slice(6, 30).find(o => o.p >= 0.004 && opp.some(e => known(o.hero, e, o.lane).length) && !opp.some(e => known(e, o.hero, null, o.lane).length));
      if (extra && !top.some(o => opp.some(e => known(o.hero, e, o.lane).length))) top = [...top.slice(0, 5), extra];
    }
    /* 我方選角：從職業隊會選的前 20 隻裡，挑加分最多的六隻 */
    if (mine && s.type === 'pick') top = mineTop(st, all).map(x => x.o);
    const items = top.map(o => { const u = X.ix.use[o.hero]; return { hero: o.hero, prob: o.p, games: u.games, wins: u.wins, rec: recOf(o.hero), lane: o.lane, ...explain(o, st) }; });
    if (s.type === 'pick') {
      const nxt = steps[i + 1], now = nxt && nxt.type === 'pick' && nxt.side === s.side && !picks[i + 1], later = steps.some((t, k) => k > i && t.type === 'pick' && t.side === s.side && !picks[k]);
      if (later) items.forEach(x => { if (x.grade === 0) return; const c = chainOf([...st.own, x.hero], st.opp, new Set([...st.used, x.hero]), ''); if (c && c.chain.hero === x.hero) x.combo = { hero: c.hero, when: now ? 'now' : 'later', games: c.chain.games, wins: c.chain.wins, pg: c.chain.pg, pw: c.chain.pw }; });
    }
    /* 我選完一隻，最搭的下一隻先跳出來；輪到對面時也先給我看，好準備預選 */
    let chain = null; const left = mySide && steps.some((t, k) => k >= i && t.type === 'pick' && t.side === mySide && !picks[k]);
    if (left) { const of = w => steps.map((t, k) => k !== i && t.type === 'pick' && t.side === w ? picks[k] : null).filter(Boolean); chain = chainOf(of(mySide), of(other(mySide)), used, mine && s.type === 'pick' ? st.lane : ''); }
    if (chain && mine && s.type === 'pick') { const k = items.findIndex(x => x.hero === chain.hero); if (k >= 0) { chain = { ...items[k], chain: chain.chain }; items.splice(k, 1); } }
    return { stepIndex: i, side: s.side, type: s.type, basis: basis(st), chain, items, laneTaken: !!st.lane && s.type === 'pick' && own.length > 0 && openLanes(X.ix, own)[LANES.indexOf(st.lane)] < 0.25 };
  }
  /* 五隻能不能排滿五路：回傳排不滿時缺的路（世界賽走過或分路表有寫的都算能走） */
  /* strict＝推薦用：只算常走的路（世界賽佔 15% 以上；沒出場的看分路表） */
  function missing(team, strict) {
    const can = team.map(h => { const x = X.data.heroes.find(y => y.id === h), w = x.lanes || {}, t = LANES.reduce((a, l) => a + (w[l] || 0), 0); return LANES.filter(l => strict && t && !coldRoute(h, l) ? (w[l] || 0) / t >= 0.15 : w[l] || (x.routes || []).includes(l)); }), at = {};
    const seat = (i, seen) => can[i].some(l => { if (seen.has(l)) return false; seen.add(l); if (at[l] === undefined || seat(at[l], seen)) { at[l] = i; return true; } return false; });
    can.forEach((_, i) => seat(i, new Set())); return LANES.filter(l => at[l] === undefined);
  }
  /* 一隊怎麼分五路最合理：每隻走自己常走的路，合起來最順的分法。排不進去的那隻就寫它最常走的路 */
  function seats(team) {
    const hs = team.map(h => X.data.heroes.find(y => y.id === h)), w = hs.map(x => { const l = x.lanes || {}, t = LANES.reduce((a, k) => a + (l[k] || 0), 0); return LANES.map(k => t && l[k] ? l[k] / t : (x.routes || []).includes(k) ? (t ? 0.02 : 1 / x.routes.length) : 0); });
    let best = -1e9, out = [];
    (function go(i, seen, v, at) {
      if (i === team.length) { if (v > best) { best = v; out = at; } return; }
      LANES.forEach((_, k) => { if (!seen.includes(k)) go(i + 1, [...seen, k], v + (w[i][k] ? Math.log(w[i][k]) : -100), [...at, k]); });
    })(0, [], 0, []);
    return out.map((k, i) => LANES[w[i][k] ? k : w[i].indexOf(Math.max(...w[i]))]);
  }
  /* 預估勝率：兩邊隊友搭不搭的差距。試過加角色勝率和對位，沒看過的比賽反而猜得更差（tests/winrate_study.js），所以只用搭配；
     猜對約六成，七成以上不準，封頂在 70% */
  function winRate(format, picks) {
    const ix = X.pro, t = { blue: [], red: [] }; records(ix);
    FORMATS[format].steps.forEach((s, k) => { if (s.type === 'pick' && picks[k]) t[s.side].push(picks[k]); });
    if (t.blue.length !== 5 || t.red.length !== 5) return null;
    const side = s => { const ps = []; t[s].forEach((a, i) => t[s].slice(i + 1).forEach(b => { const c = rel(ix, 'duo', a + '+' + b, P.lgWin); if (c) ps.push({ pair: [a, b], games: c.pg, wins: c.pw, v: (c.w - c.g / 2) / (c.g + 8) }); })); ps.sort((a, b) => b.v - a.v);
      return { sum: ps.reduce((x, p) => x + p.v, 0), known: ps.length, best: ps.find(p => p.games >= 3 && p.v >= 0.06 && p.wins * 2 > p.games) || null, worst: ps.slice().reverse().find(p => p.games >= 3 && p.v <= -0.06 && p.wins * 2 < p.games) || null }; };
    const b = side('blue'), r = side('red'), p = Math.min(0.7, Math.max(0.3, 1 / (1 + Math.exp(r.sum - b.sum))));
    return { blue: p, red: 1 - p, few: Math.min(b.known, r.known) < 5, missing: { blue: missing(t.blue), red: missing(t.red) }, sides: { blue: b, red: r } };
  }
  function summary(format, picks) {
    const steps = FORMATS[format].steps, t = { blue: [], red: [] }; steps.forEach((s, k) => { if (s.type === 'pick' && picks[k]) t[s.side].push(picks[k]); });
    const out = [];
    for (const s of ['blue', 'red']) {
      const hard = t[s].length === 5 ? missing(t[s]) : [], me = s === 'blue' ? '藍方' : '紅方';
      const adv = []; for (const a of t[s]) for (const e of t[other(s)]) if (known(a, e).length) adv.push(`${zh(a)}克制${zh(e)}`);
      if (adv.length) out.push(`${me}優勢：${adv.join('、')}`);
      if (hard.length) out.push(`${me}分路重疊，排不滿五路，可能缺${hard.map(l => LANE_ZH[l]).join('、')}`);
    }
    if (!out.length) out.push('沒有找到有來源的明顯克制，兩邊看操作。');
    return out;
  }
  function init(data) { X = { data, name: Object.fromEntries(data.heroes.map(h => [h.id, h.zh])) }; X.pro = X.ix = build(data); }
  /* 要不要把高端玩家的排位算進來；算過一次就留著，切換不用重算 */
  function useHigh(on) { on = !!on && !!(X.data.high && X.data.high.drafts.length); if (on && !X.mix) X.mix = build(X.data, { high: true }); X.ix = on ? X.mix : X.pro; X.on = on; return on; }
  root.Engine = { FORMATS, LANES, LANE_ZH, recommend, init, useHigh, seats, _build: build, _score: score,  _events: events, _P: P };
  if (root.DATA) init(root.DATA);
})(typeof window !== 'undefined' ? window : globalThis);
