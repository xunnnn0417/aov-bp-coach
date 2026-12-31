(async function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = q => document.querySelectorAll(q);

  /* ---------- 載入資料（正式版載不到才用示範資料） ---------- */
  const load = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error(src)); document.head.append(s); });
  try {
    if (!window.DATA) { await load('mock_data.js'); await load('mock_engine.js'); }
    else if (!window.Engine) await load('mock_engine.js');
  } catch (e) { /* 下面會顯示 */ }
  if (!window.DATA || !window.Engine) { $('demo').textContent = '資料載不到，重新整理看看'; $('demo').hidden = false; return; }
  if (DATA.mock || Engine.mock) { $('demo').textContent = '示範資料：建議和數字都是假的'; $('demo').hidden = false; }

  const { heroes, meta = {} } = DATA;
  const HERO = new Map(heroes.map(h => [h.id, h]));
  const FORMATS = Engine.FORMATS;
  const LANES = [['slayer', '凱撒路'], ['jungle', '打野'], ['mid', '中路'], ['dragon', '魔龍路'], ['support', '輔助']];
  const LANE = Object.fromEntries(LANES);
  const SIDE = { blue: '藍方', red: '紅方' }, TYPE = { ban: '禁', pick: '選' };
  const other = s => s === 'blue' ? 'red' : 'blue';
  const both = () => state.mySide === 'red' ? ['red', 'blue'] : ['blue', 'red']; // 我方永遠在左邊（手機在上面）
  const zh = id => HERO.get(id)?.zh || id;

  /* 這屆出場次數＝上場＋被禁；主要路線＝最常走的那一路 */
  const laneCount = (h, l) => h?.lanes?.[l] || 0;
  const USES = new Map(heroes.map(h => [h.id, LANES.reduce((a, [l]) => a + laneCount(h, l), 0)]));
  for (const d of DATA.drafts || []) for (const e of d.seq || []) if (e.type === 'ban' && USES.has(e.hero)) USES.set(e.hero, USES.get(e.hero) + 1);
  const goes = (h, l) => laneCount(h, l) > 0 || !!h.routes?.includes(l);
  const mainLane = h => LANES.map(x => x[0]).reduce((a, b) => laneCount(h, b) > laneCount(h, a) ? b : a, '');
  const byUse = (a, b) => USES.get(b.id) - USES.get(a.id);
  /* 禁用率＝被禁幾場／總場數；有勾高端玩家就把他們的排位一起算 */
  const banRate = withHigh => { const g = [...(DATA.drafts || []), ...(withHigh ? DATA.high?.drafts || [] : [])], n = {}; for (const d of g) for (const h of new Set((d.seq || []).filter(e => e.type === 'ban').map(e => e.hero))) n[h] = (n[h] || 0) + 1; return h => (n[h] || 0) / (g.length || 1); };
  const BANS = [banRate(false), banRate(true)];

  /* ---------- 狀態 ---------- */
  const KEY = 'aov-bp-v2';
  // picks[i]：角色 id；null＝空格或沒禁。
  // 照順序的賽制：長度就是輪到第幾手。排位賽：前 freeBans 格是沒有先後的禁角，banDone 之後才照順序選。
  const free = f => FORMATS[f].freeBans || 0;
  const blank = f => ({ format: f, picks: Array(free(f)).fill(null), banDone: false });
  let state = { ...blank(Object.keys(FORMATS)[0]), mySide: null, banSide: 'blue' };
  let history = [], voiceUsed = false, lane = '', high = true;
  let edit = null, openRec = null, showBans = false;

  const valid = s => !!s && !!FORMATS[s.format] && (s.mySide === null || !!SIDE[s.mySide]) && !!SIDE[s.banSide] && typeof s.banDone === 'boolean' &&
    (s.skip === undefined || (Array.isArray(s.skip) && s.skip.every(Number.isInteger))) && Array.isArray(s.picks) && s.picks.length <= FORMATS[s.format].steps.length && s.picks.every(p => p === null || HERO.has(p)) &&
    (!free(s.format) || (s.banDone ? s.picks.length >= free(s.format) : s.picks.length === free(s.format)));
  try {
    localStorage.removeItem('aov-bp-v1'); // 舊版存檔格式不同，直接丟掉
    const old = JSON.parse(localStorage.getItem(KEY));
    if (valid(old?.state)) {
      state = old.state;
      history = Array.isArray(old.history) ? old.history.filter(valid) : [];
      if (LANE[old.lane]) lane = old.lane;
    }
    voiceUsed = !!old?.voiceUsed; high = old?.high !== false;
  } catch (e) { /* 存檔壞了就從頭開始 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ state, history, voiceUsed, lane, high })); } catch (e) { /* 無痕模式可能不給存 */ } };

  const HIGH = window.DATA?.high?.drafts?.length || 0;
  const canHigh = () => HIGH > 0 && state.format === 'ranked', useHigh = () => canHigh() && high;
  const steps = () => FORMATS[state.format].steps;
  const freeN = () => free(state.format);
  const banning = () => freeN() > 0 && !state.banDone;
  const label = s => SIDE[s.side] + TYPE[s.type];
  /* 排位賽的禁角沒有先後，也不分哪一方：十格一起填 */
  const emptyBan = (picks = state.picks) => { const e = steps().map((s, i) => i).filter(i => i < freeN() && !picks[i]); return e.find(i => !state.skip?.includes(i)) ?? e[0] ?? -1; };
  const nameOf = i => i < freeN() ? '禁角' : label(steps()[i]);
  /* 選角被拿掉的空格要先補，才輪到下一手 */
  /* skip＝右鍵清空的格子：先不跳過去，其他手都選完才回來補 */
  const hole = late => state.picks.findIndex((p, i) => !p && steps()[i]?.type === 'pick' && (late || !state.skip?.includes(i)));
  const target = () => edit ?? (banning() ? emptyBan() : hole() >= 0 ? hole() : state.picks.length < steps().length || hole(true) < 0 ? state.picks.length : hole(true));
  const untouched = () => !state.picks.some(Boolean) && state.picks.length <= freeN() && !state.banDone;

  function change(patch, keepHistory) {
    if (!keepHistory) history = [...history, state].slice(-60);
    state = { ...state, ...patch };
    edit = null; openRec = null; showBans = false; hideToast(); // 舊提示的「復原」會變成復原別步
    save(); render(); $('recs').scrollTop = 0;
    if (!banning()) $('flow').scrollTop = 0; // 填禁角時留在原位，才能一隻接一隻點
  }
  function undo() {
    if (!history.length) return toast('沒有上一步了');
    state = history[history.length - 1]; history = history.slice(0, -1);
    edit = null; openRec = null; showBans = false; closeAsk();
    save(); render(); toast('退回上一步了');
  }
  /* 重來＝下一場：清空並回到選藍紅方的主畫面 */
  function reset() {
    closeAsk();
    if (untouched() && !state.mySide) return toast('已經是空的了');
    lane = ''; clearSearch(); openKb(false);
    change({ ...blank(state.format), skip: [], banSide: 'blue', mySide: null });
    $('flow').scrollTop = 0; scrollTo(0, 0); toast('已經清空，選你是哪一方', true);
  }
  function setSide(side) {
    if (state.mySide === side) return toast(`你是${SIDE[side]}`);
    const first = !state.mySide; if (first) { history = []; hideToast(); } // 新的一場，上一步不要退回上一場
    change({ mySide: side }, first);
    if (!first) toast(`換成：我是${SIDE[side]}`, true);
  }
  function setFormat(f) {
    if (!FORMATS[f] || f === state.format) return;
    const had = !untouched();
    closeAsk(); change({ ...blank(f), skip: [], banSide: state.mySide || 'blue' }, !state.mySide);
    if (state.mySide) toast(had ? '賽制換了，禁選已清空' : '賽制換了', true);
  }
  function bansDone() {
    if (!banning()) return toast('現在不是禁角階段');
    closeAsk(); change({ banDone: true });
  }
  /* 把角色放進第 i 格 */
  function put(id, i, keepHistory) {
    if (i < 0 || i >= steps().length) return;
    const picks = state.picks.slice(); picks[i] = id;
    while (picks.length > freeN() && !picks[picks.length - 1] && steps()[picks.length - 1].type === 'pick') picks.pop(); // 拿掉最後一手＝回到那一手
    const patch = { picks, skip: (state.skip || []).filter(k => k !== i && k < picks.length) };
    if (banning() && emptyBan(picks) < 0) patch.banDone = true; // 十格都禁滿就開始選
    change(patch, keepHistory);
  }
  /* 點角色：不管從建議還是全部角色點，都放進目前亮著的那一格 */
  function tap(id) {
    if (state.picks.includes(id)) return;
    const i = target(); closeAsk(); put(id, i); clearSearch();
    if (kbOpen && (!steps()[target()] || (narrow.matches && !banning()))) openKb(false); // 手機選角時收起來，才看得到下一手建議；禁角可以連續打
  }
  /* 右鍵：只清空那一格，輪到誰不變。中鍵：清空並跳到那一格，直接點新的角色就換好 */
  function clearSlot(i, jump) {
    const id = state.picks[i], now = target(), was = edit;
    if (!jump && !id) return;
    if (!id) { if (i < state.picks.length && i !== now) { edit = null; startEdit(i); } return; }
    closeAsk(); put(null, i);
    if (jump) { if (target() !== i) { edit = i; render(); } }
    else {
      if (i < state.picks.length && (banning() || steps()[i].type === 'pick') && now !== i) state = { ...state, skip: [...state.skip, i] };
      if (was !== null && was !== i && was < steps().length) edit = was; // 正在改別格就繼續改那格
      save(); render();
    }
    toast(jump ? `${zh(id)}清空了，直接選新的` : `清空${zh(id)}了`, true);
  }
  { const slotOf = e => { const n = e.target.closest?.('[data-slot]'); return n ? +n.dataset.slot : -1; };
    $('board').addEventListener('contextmenu', e => { if (e.pointerType === 'touch') return; e.preventDefault(); const i = slotOf(e); if (i >= 0) clearSlot(i, false); }); // 手機長按不算，免得誤清
    $('board').addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); // 不要跳出捲動圖示
    $('board').addEventListener('auxclick', e => { if (e.button !== 1) return; e.preventDefault(); const i = slotOf(e); if (i >= 0) clearSlot(i, true); }); }
  function startEdit(i) {
    closeAsk(); openRec = null;
    edit = edit === i || (!state.picks[i] && i === target()) ? null : i;
    render(); if (edit !== null) $('flow').scrollTop = 0;
  }

  /* 正在操作時，先別讓頁面自動重新整理 */
  Object.defineProperty(window, 'BP_BUSY', { configurable: true, get: () => !!(voice?.on || kbOpen || $('q').value || $('settings').open || !$('ask').hidden || edit !== null) });

  /* ---------- 小工具 ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'on') n.addEventListener('click', v);
      else if (k in n) n[k] = v;
      else n.setAttribute(k, v);
    }
    n.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
    return n;
  }
  const btn = (props, ...kids) => el('button', { type: 'button', ...props }, ...kids);
  function face(id) {
    const h = HERO.get(id), box = el('span', { className: 'face' }), at = window.FACES?.[id];
    if (at) { const i = el('i', { className: 'sp' }); i.style.backgroundPosition = `${at[0]}% ${at[1]}%`; box.append(i); return box; } // 130 張併成一張，一次載完
    const img = el('img', { src: h?.img || '', alt: '', loading: 'lazy', decoding: 'async', draggable: false });
    img.onerror = () => { box.textContent = zh(id).slice(0, 1); };
    box.append(img);
    return box;
  }
  let toastTimer = 0;
  const hideToast = () => { $('toast').hidden = true; };
  function toast(msg, canUndo) {
    const t = $('toast'); clearTimeout(toastTimer);
    t.firstElementChild.textContent = msg; t.lastElementChild.hidden = !canUndo; t.hidden = false;
    toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
  }

  /* ---------- 畫面 ---------- */
  function render() {
    const focus = document.activeElement?.dataset?.k;
    $('start').hidden = !!state.mySide; $('app').hidden = !state.mySide;
    $('rankedRow').hidden = !FORMATS.ranked; $('ranked').checked = state.format === 'ranked';
    // 高端玩家的資料是排位賽，只在排位賽模式用
    $('highRow').hidden = $('highRow2').hidden = !canHigh(); Engine.useHigh(useHigh());
    for (const c of all('.js-high')) c.checked = high;
    if (state.mySide) {
      for (const b of all('.js-undo')) b.disabled = !history.length;
      renderBoard(); renderTurn(); renderRecs(); renderGrid();
    }
    if (focus) document.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }

  function renderBoard() {
    const now = target(), step = steps()[now], inBan = step?.type === 'ban';
    const anyPick = steps().some((s, i) => s.type === 'pick' && i < state.picks.length);
    $('board').className = 'board' + (inBan && !anyPick ? ' no-picks' : '') + (inBan || showBans ? '' : ' mini-bans') + (freeN() ? ' pooled' : '');
    /* 連選兩隻：兩格一起亮，兩隻都選完才換下一組 */
    const group = k => { let g = k; while (g > freeN() && steps()[g - 1].type === 'pick' && steps()[g - 1].side === steps()[k].side) g--; return g; };
    const lit = i => i !== now && step?.type === 'pick' && edit === null && steps()[i].type === 'pick' && group(i) === group(now);
    $('sideBtn').title = `你現在是${SIDE[state.mySide]}，按一下換邊`;
    if ($('board').firstElementChild.id !== both()[0]) $('board').prepend($(both()[0]));
    const pool = [], slot = (s, i) => {
      const isFree = i < freeN(), id = state.picks[i], filled = i < state.picks.length;
      const where = isFree ? '禁角' : `第 ${i + 1 - freeN()} 手 ${label(s)}`;
      const say = where + (id ? ` ${zh(id)}，點一下可以改；右鍵清空，中鍵更換` : i === now ? ' 現在填這裡' : isFree ? ' 空的' : filled ? (s.type === 'ban' ? ' 沒禁，點一下可以改' : ' 還沒選') : ' 還沒到');
      return btn({
        className: `slot ${s.type}${i === now ? ' now' : lit(i) ? ' now2' : ''}${id ? ' has' : ''}`, disabled: !filled, 'aria-label': say, title: say, 'data-k': 'slot' + i, 'data-slot': String(i), on: () => startEdit(i),
      }, id ? face(id) : el('span', { className: 'num' }, isFree ? '' : filled && s.type === 'ban' ? '沒禁' : String(i + 1 - freeN())), s.type === 'pick' && el('span', { className: 'nm' }, id ? zh(id) : ''));
    };
    for (const side of both()) {
      $(side).classList.toggle('foe', side !== state.mySide);
      const slots = { ban: [], pick: [] };
      steps().forEach((s, i) => {
        if (s.side !== side) return;
        if (i < freeN()) return void pool.push(slot(s, i));
        slots[s.type].push(slot(s, i));
      });
      $(side).replaceChildren(
        el('h2', {}, el('span', {}, SIDE[side][0], el('span', { className: 'fang' }, '方')), side === state.mySide && el('b', {}, '我')),
        el('div', { className: 'picks' }, slots.pick),
        slots.ban.length > 0 && el('div', { className: 'bans', role: 'group', 'aria-label': SIDE[side] + '禁角' }, slots.ban) || '');
    }
    $('pool').replaceChildren(...pool.sort((a, b) => a.dataset.slot - b.dataset.slot));
    $('minis').replaceChildren(...(freeN() ? ['all'] : both()).map(side => {
      const at = steps().map((s, i) => (side === 'all' || s.side === side) && s.type === 'ban' && state.picks[i] ? i : -1).filter(i => i >= 0), ids = at.map(i => state.picks[i]);
      return btn({ className: side, 'aria-expanded': String(showBans), 'aria-label': `${SIDE[side] || ''}禁角：${ids.map(zh).join('、') || '沒有'}，點一下可以改`, on: () => { showBans = !showBans; render(); } },
        el('span', {}, '禁'), ids.length ? at.map(i => { const f = face(state.picks[i]); f.dataset.slot = i; return f; }) : el('small', {}, '沒有'));
    }));
  }

  function renderTurn() {
    const i = target(), s = steps()[i], box = $('turn');
    if (edit !== null) {
      const id = state.picks[edit], bansLeft = banning();
      box.className = 'turn editing ' + (edit < freeN() ? '' : s.side);
      return box.replaceChildren(
        el('div', { className: 'turn-text', role: 'status' }, el('small', {}, edit < freeN() ? '改禁角' : `改${label(s)}角`), el('strong', {}, id ? zh(id) : '選一隻')),
        ...(id ? [btn({ on: () => { put(null, edit); if (!bansLeft) toast(`拿掉${zh(id)}了`, true); } }, '拿掉')] : []),
        btn({ on: () => { edit = null; render(); } }, '不改了'));
    }
    if (banning()) {
      box.className = 'turn banning';
      const n = state.picks.filter(Boolean).length;
      return box.replaceChildren(el('div', { className: 'turn-text', role: 'status' }, el('small', {}, `禁角 ${n}／${freeN()}，不用分哪一方`), el('strong', {}, '點被禁的角色')),
        btn({ className: 'go', 'data-k': 'go', on: bansDone }, el('b', {}, '禁完了'), el('small', {}, '開始選角')));
    }
    box.className = 'turn ' + (s ? s.side : 'done');
    if (!s) return box.replaceChildren(el('div', { className: 'turn-text', role: 'status' }, el('strong', {}, '選完了')));
    let a = i, b = i; const same = k => k >= freeN() && steps()[k]?.side === s.side && steps()[k]?.type === s.type;
    while (same(a - 1)) a--; while (same(b + 1)) b++;
    box.replaceChildren(el('div', { className: 'turn-text', role: 'status' },
      el('small', {}, `第 ${i + 1 - freeN()}／${steps().length - freeN()} 手` + (b > a ? `，連${TYPE[s.type]} ${i - a + 1}／${b - a + 1}` : '')),
      el('strong', {}, '輪到', el('em', {}, SIDE[s.side] + (s.side === state.mySide ? '（我）' : '（對面）')), s.type === 'ban' ? '禁角' : '選角')));
  }

  const recIndex = () => target();
  /* 禁角不分邊，建議一律用「我方要禁誰」來算：已禁的先排到其他格，空出我方的一格 */
  function poolAsMine(i) {
    const picks = state.picks.slice(), done = picks.slice(0, freeN()).filter((h, k) => h && k !== i), slots = steps().map((s, k) => k).filter(k => k < freeN());
    slots.sort((a, b) => (steps()[a].side === state.mySide) - (steps()[b].side === state.mySide) || a - b).forEach((k, n) => { picks[k] = done[n] || null; });
    return { picks, stepIndex: slots[slots.length - 1] };
  }
  function recommend(i) {
    const free = i < freeN(), at = free ? poolAsMine(i) : { picks: state.picks.slice(), stepIndex: i };
    try { return Engine.recommend({ format: state.format, ...at, mySide: state.mySide, lane, mine: free || steps()[i]?.side === state.mySide }); }
    catch (e) { console.error(e); return null; }
  }

  let recIds = new Set();
  function renderRecs() {
    const box = $('recs'), i = recIndex(), s = i < freeN() ? { type: 'ban', side: state.mySide } : steps()[i], r = recommend(i);
    $('app').classList.toggle('is-done', !s);
    if (!s) { box.className = 'recs'; return box.replaceChildren(...summary(r)); }
    const mine = s.side === state.mySide;
    const title = mine ? (s.type === 'ban' ? '建議你禁' : '建議你選') : (s.type === 'ban' ? '對面可能會禁' : '對面可能會選');
    const items = (r?.items || []).filter(x => HERO.has(x.hero) && !state.picks.includes(x.hero));
    const chain = edit === null && r?.chain && HERO.has(r.chain.hero) ? r.chain : null, mineNow = mine && s.type === 'pick';
    recIds = new Set(items.map(x => x.hero)); if (chain && mineNow) recIds.add(chain.hero);
    box.className = `recs ${s.side} ${mine ? 'mine' : 'theirs'}`;
    box.replaceChildren(
      chain ? el('ol', { className: 'chain-box' }, recRow({ ...chain, top: items.every(x => (x.score || 0) <= chain.score) }, s, !mineNow)) : '',
      el('div', { className: 'recs-head' }, el('h2', {}, title), btn({ className: 'help', on: openSettings }, '顏色說明'), items.length > 0 && el('span', {}, mine && s.type === 'pick' ? '加減分' : '出現機率')),
      r?.basis ? el('p', { className: 'basis' }, basisText(r.basis)) : '',
      r?.laneTaken ? el('p', { className: 'basis' }, `${mine ? '我方' : '對面'}看起來已經有人走${LANE[lane]}了`) : '',
      items.length ? el('ol', {}, items.map(x => recRow(x, s))) : el('p', { className: 'none' }, lane ? `${LANE[lane]}沒有其他建議，換一路或從全部角色選` : '這一手算不出建議，直接從全部角色選'),
      s.type === 'ban' && edit === null && !banning() ? el('div', { className: 'recs-end' },
        btn({ on: () => { closeAsk(); put(null, target()); toast(`${SIDE[s.side]}這手沒禁`, true); } }, '這手沒禁')) : '');
  }
  const basisText = b => b.text || { exact: `完全一樣的局面 ${b.games} 場`, similar: `類似局面 ${b.games} 場`, general: `整體 ${b.games} 場` }[b.level] || '';

  const KIND = { data: '數據', counter: '克制', synergy: '搭配', caster: '選手', infer: '推測', high: '高端' };
  /* 新圖案還在試看：網址加 ?look=b 才顯示，定案後拿掉這個開關 */
  const LOOK = /[?&]look=b\b/.test(location.search);
  /* 為什麼推薦的小圖案：有對象的把對方頭像放旁邊 */
  const ICON = {
    counter: { o: 0, t: '克制', all: '克制對面', d: 'M20 3l-9.500 9.500M20 3h-4.500M20 3v4.500M6.500 11.500l6 6M9 15l-5.500 5.500' },
    danger: { o: 1, t: '會被剋：', all: '會被對面剋', d: 'M12 3.500L22 20.500H2zM12 10v5M12 17.600v.4' },
    unlink: { o: 2, t: '不搭', all: '跟隊友不搭', d: 'M15.500 14.500l3-3a4 4 0 0 0-5.700-5.700l-1 1M8.500 9.500l-3 3a4 4 0 0 0 5.700 5.700l1-1M4 4l16 16' },
    link: { o: 3, t: '搭', all: '搭配隊友', d: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1-1' },
    safe: { o: 4, t: '剋星不在了', all: '剋它的都拿不到了', d: 'M12 3l8 3v5.500c0 5-3.500 8-8 9.500-4.500-1.500-8-4.500-8-9.500V6zM8.500 12l2.500 2.500 4.500-5' },
    win: { o: 5, t: '勝率高', all: '這屆勝率高', d: 'M3 17l6-6 4 4 8-9M15.500 6H21v5.500' },
  };
  function badge(k, hero) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); path.setAttribute('d', ICON[k].d); svg.append(path);
    const say = ICON[k].t + (hero ? zh(hero) : '');
    return el('span', { className: `tag t-${k}${hero ? '' : ' solo'}`, title: say, role: 'img', 'aria-label': say }, hero && face(hero), el('span', { className: 'ic' }, svg));
  }
  const LINK = 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1';
  function linkIcon() {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); path.setAttribute('d', LINK); svg.append(path); return el('span', { className: 'chain-ic', 'aria-hidden': 'true' }, svg);
  }
  /* prep＝現在輪到對面，只給我先準備，點了不會填進對面 */
  function recRow(x, s, prep) {
    const open = openRec === x.hero, reasons = x.reasons || [];
    const lg = x.league || { games: 0, wins: 0 }, world = x.games >= 5 || !lg.games, shown = world ? x : lg, few = shown.games > 0 && shown.games < 5; // 世界賽不到 5 場就改寫聯賽戰績
    const pts = x.points || [], sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
    const pct = x.chain || (s.side === state.mySide && s.type === 'pick') ? sign(x.score) : x.prob >= 0.01 ? Math.round(x.prob * 100) + '%' : '不到 1%';
    const tags = (x.tags || []).slice().sort((a, b) => ICON[a.k].o - ICON[b.k].o).slice(0, 4);
    return el('li', { className: `rec${x.grade === null || x.grade === undefined || s.side !== state.mySide ? '' : ' g' + x.grade}${open ? ' open' : ''}${x.chain ? ' prism' : ''}` },
      x.chain && linkIcon(),
      btn({ className: 'rec-main', 'data-k': 'rec' + x.hero, title: prep ? '還沒輪到你，先準備' : `填進${s.type === 'ban' && freeN() ? '禁角' : label(s)}`, on: () => prep ? toast(`還沒輪到你，下一手先準備${zh(x.hero)}`) : tap(x.hero) },
        x.chain && el('span', { className: 'chain-t' }, prep ? '下一手先準備' : x.top ? '連鎖：現在就選' : '連鎖：可以接著選', el('b', {}, `跟${zh(x.chain.hero)}一起 ${x.chain.wins} 勝 ${x.chain.games - x.chain.wins} 敗`)),
        face(x.hero),
        el('span', { className: 'rec-mid' },
          el('span', { className: 'rec-name' }, el('b', {}, zh(x.hero)), LANE[x.lane] && el('i', {}, LANE[x.lane]),
            LOOK ? tags.map(t => badge(t.k, t.hero)) : x.highlight && el('mark', { className: x.highlight }, `${x.highlight === 'counter' ? '克制' : '搭'} ${x.highlightTargets.map(zh).join('、')}`),
            x.grade === 1 && !x.chain && (s.side === state.mySide ? el('mark', {}, '最推薦') : el('mark', { className: 'foe' }, '對面拿到會很強'))),
          pts.length ? el('span', { className: 'why pts' }, pts.map(q => el('span', { className: q.v > 0 ? 'up' : 'down' }, el('b', {}, sign(q.v)), q.text))) : reasons[0] && el('span', { className: 'why' }, reasons[0].text),
          !LOOK && x.safe && el('span', { className: 'safe' }, '剋星不在了'),
          !LOOK && x.warn && el('span', { className: 'warn' }, x.warn)),
        el('span', { className: 'rec-num' }, el('b', {}, pct),
          el('small', {}, shown.games ? `${world ? '世界賽' : '各國聯賽'} ${shown.wins} 勝 ${shown.games - shown.wins} 敗` : '沒有場數'), few && el('small', { className: 'few' }, '場數少')),
        x.combo && el('span', { className: 'combo' }, face(x.combo.hero), el('span', {}, x.combo.when === 'now' ? '這兩手一起拿' : '後面再補', el('b', {}, zh(x.combo.hero)), ` ${x.combo.wins} 勝 ${x.combo.games - x.combo.wins} 敗`))),
      btn({ className: 'rec-more', 'data-k': 'more' + x.hero, 'aria-expanded': String(open), 'aria-label': `${zh(x.hero)}的全部理由`, on: () => { openRec = open ? null : x.hero; render(); } }, open ? '收起' : '理由'),
      open && el('ul', { className: 'reasons' }, pts.map(q => el('li', {}, el('span', { className: 'kind ' + (q.v > 0 ? 'up' : 'down') }, `${sign(q.v)} 分`), el('span', {}, q.text + q.more))), reasons.map(q => el('li', {}, el('span', { className: 'kind ' + q.kind }, KIND[q.kind] || '說明'),
        el('span', {}, q.text, /^https?:\/\//.test(q.url || '') && el('a', { href: q.url, target: '_blank', rel: 'noopener noreferrer' }, q.source ? `來源：${q.source}` : '看來源'), !q.url && q.source && el('small', {}, `來源：${q.source}`))))));
  }

  function summary(r) {
    const ids = side => steps().map((s, i) => s.side === side && s.type === 'pick' ? state.picks[i] : null).filter(Boolean), at = { blue: window.Engine.seats(ids('blue')), red: window.Engine.seats(ids('red')) }, laneOf = (side, id) => at[side][ids(side).indexOf(id)];
    const team = side => el('div', { className: 'sum ' + side }, el('h3', {}, SIDE[side], side === state.mySide && el('b', {}, '我')),
      el('ul', {}, steps().map((s, i) => [s, state.picks[i]]).filter(([s]) => s.side === side && s.type === 'pick').map(([, id]) =>
        el('li', {}, id ? face(id) : '', el('b', {}, id ? zh(id) : '沒禁'), id && el('i', {}, LANE[laneOf(side, id)] || '')))));
    const w = r?.win, pc = w && Math.round(w.blue * 100), pair = (p, t) => p && el('li', {}, t, el('b', {}, p.pair.map(zh).join('＋')), ` ${p.wins} 勝 ${p.games - p.wins} 敗`);
    const short = w ? both().filter(s => w.missing[s].length) : [];
    const say = w && (short.length ? '算不準' : Math.abs(pc - 50) < 5 ? '兩邊差不多，看操作' : `${SIDE[pc > 50 ? 'blue' : 'red']}${(pc > 50 ? 'blue' : 'red') === state.mySide ? '（我）' : ''}陣容比較好`);
    const win = w && short.length ? el('div', { className: 'win' }, el('h3', {}, '預估勝率', el('small', {}, say)), el('p', { className: 'note' }, short.map(s => `${SIDE[s]}分路重疊，可能缺${w.missing[s].map(l => LANE[l]).join('、')}`).join('；') + '。五路排不滿，勝率算不準。')) : w && el('div', { className: 'win' }, el('h3', {}, '預估勝率', el('small', {}, say)),
      el('div', { className: 'win-bar', role: 'img', 'aria-label': `藍方 ${pc}%，紅方 ${100 - pc}%` }, both().map(s => { const n = s === 'blue' ? pc : 100 - pc, i = el('span', { className: s }, `${SIDE[s]} ${n}%`); i.style.flexGrow = n; return i; })),
      el('ul', {}, both().flatMap(s => [pair(w.sides[s].best, `${SIDE[s]}最搭：`), pair(w.sides[s].worst, `${SIDE[s]}不搭：`)])),
      el('p', { className: 'note' }, w.few ? '有一邊的角色在職業賽很少一起出場，數字參考就好。' : '看隊友搭不搭來猜，拿沒看過的世界賽試，約 10 場猜對 6 場。照推薦選的話，數字會偏高。'));
    return [el('div', { className: 'recs-head' }, el('h2', {}, '雙方陣容')), win || '',
      el('div', { className: 'sums' }, both().map(team)),
      el('ul', { className: 'sum-notes' }, (r?.summary || []).slice().sort((a, b) => b.startsWith(SIDE[state.mySide]) - a.startsWith(SIDE[state.mySide])).map(t => el('li', {}, t))),
      el('div', { className: 'recs-end' }, btn({ className: 'primary', on: () => reset() }, '再來一場'))];
  }

  /* ---------- 全部角色 ---------- */
  const tiles = new Map(heroes.map(h => [h.id, btn({ className: 'tile', 'data-k': 'tile' + h.id, on: () => tap(h.id) }, face(h.id), el('span', { className: 'nm' }, h.zh))]));
  $('lanes').append(...[['', '全部'], ...LANES].map(([k, t]) => btn({ 'data-lane': k, on: () => { lane = k; openRec = null; save(); render(); for (const n of ['flow', 'recs', 'grid']) $(n).scrollTop = 0; } }, t)));
  /* 打字找角色：有注音就用注音配對，不然照舊用國字或拼音；同樣符合的照禁用率排 */
  function lookup(q) {
    const list = byBan().filter(h => !lane || goes(h, lane));
    return Zhuyin.has(q) ? Zhuyin.find(q, list) : Voice.search(q, list).map(id => ({ id }));
  }
  const byBan = () => { const rate = BANS[+useHigh()]; return heroes.slice().sort((a, b) => rate(b.id) - rate(a.id) || byUse(a, b)); };
  /* 全部：純照禁用率；單一路線：主要走這路的在前，偶爾也走的另外一段 */
  function sections(q) {
    if (q) {
      return [['', lookup(q).map(x => HERO.get(x.id))]];
    }
    const sorted = heroes.slice().sort(byUse);
    if (lane) return [[LANE[lane], sorted.filter(h => mainLane(h) === lane)], ['偶爾也走這路', sorted.filter(h => mainLane(h) !== lane && laneCount(h, lane))], ['其他選角（這屆沒走過這路）', sorted.filter(h => !laneCount(h, lane) && goes(h, lane))]];
    // 「全部」不分路，純照禁用率由高到低；一樣高的看出場次數
    return [[`照禁用率排（世界賽${useHigh() ? '＋高端玩家排位' : ''}）`, byBan()]];
  }
  let shownKey = null, shown = [];
  function renderGrid() {
    const q = $('q').value.trim(), s = steps()[target()], key = lane + '|' + q + '|' + useHigh();
    $('grid').classList.toggle('searching', !!q);
    for (const b of $('lanes').children) b.setAttribute('aria-pressed', String(b.dataset.lane === lane));
    if (key !== shownKey) {
      const parts = sections(q).filter(x => x[1].length);
      shownKey = key; shown = parts.flatMap(x => x[1]);
      $('grid').replaceChildren(...parts.flatMap(([t, list]) => [...(t ? [el('h3', {}, t)] : []), ...list.map(h => tiles.get(h.id))]));
      $('none').hidden = shown.length > 0;
    }
    for (const h of shown) {
      const i = state.picks.indexOf(h.id), t = tiles.get(h.id), how = i < 0 ? '' : steps()[i].type === 'ban' ? '已禁' : '已選';
      t.disabled = i >= 0 || !s;
      t.classList.toggle('used', i >= 0);
      t.classList.toggle('in-recs', recIds.has(h.id)); // 手機上推薦過的不在下面重複
      t.dataset.used = how;
      t.setAttribute('aria-label', h.zh + (how && '，' + how));
      t.title = s && i < 0 ? `${nameOf(target())} ${h.zh}` : h.zh;
    }
    /* 整類都在上面推薦過：標題也標記起來，手機上一起藏，不留空標題 */
    let head = null; for (const n of $('grid').children) { if (n.tagName === 'H3') { head = n; n.classList.add('in-recs'); } else if (head && !n.classList.contains('in-recs')) head.classList.remove('in-recs'); }
    if (kbOpen) renderKb();
  }

  /* ---------- 注音鍵盤：排列跟一般注音鍵盤一樣，不用打聲調 ---------- */
  let kbOpen = false;
  const narrow = matchMedia('(max-width: 699px)');
  const KEYS = ['ㄅㄉ  ㄓ  ㄚㄞㄢㄦ', 'ㄆㄊㄍㄐㄔㄗㄧㄛㄟㄣ', 'ㄇㄋㄎㄑㄕㄘㄨㄜㄠㄤ', 'ㄈㄌㄏㄒㄖㄙㄩㄝㄡㄥ'];
  const typeIn = v => { hideToast(); $('q').value = v; renderGrid(); $('grid').scrollTop = 0; if (narrow.matches) $('flow').scrollTop = 0; };
  const keyAt = (row, col, props, t) => { const b = btn(props, t); b.style.gridRow = row; b.style.gridColumn = col; return b; };
  const keys = KEYS.flatMap((r, y) => [...r].map((c, x) => c === ' ' ? null : keyAt(y + 1, x + 1, { 'data-z': c, on: () => typeIn($('q').value + c) }, c)).filter(Boolean));
  const kbDel = keyAt(2, 11, { className: 'fn', 'aria-label': '刪掉一個', on: () => typeIn([...$('q').value].slice(0, -1).join('')) }, '刪');
  const kbClear = keyAt('3 / 5', 11, { className: 'fn', 'aria-label': '全部清空', on: () => typeIn('') }, '清空');
  $('kbKeys').append(...keys, kbDel, kbClear);
  function renderKb() {
    const q = $('q').value.trim(), words = Zhuyin.has(q) ? [...new Set(lookup(q).map(x => x.text).filter(Boolean))].slice(0, 16) : [];
    $('kbWords').replaceChildren(...(words.length ? words.map(w => btn({ on: () => typeIn(Zhuyin.choose(q, w)) }, w)) : [el('span', {}, q || '按第一個注音就開始找')]));
    for (const k of keys) k.disabled = !lookup(q + k.dataset.z).length; // 按了也找不到的變暗
    kbDel.disabled = kbClear.disabled = !q;
  }
  function openKb(on) {
    kbOpen = on; $('kb').hidden = !on; $('app').classList.toggle('kb-open', on); $('kbBtn').setAttribute('aria-expanded', String(on));
    if (on) { $('q').blur(); renderKb(); $('flow').scrollTop = 0; if (matchMedia('(max-height: 520px)').matches) $('picker').scrollIntoView(); }
  }
  $('kbWords').addEventListener('wheel', e => { if (e.deltaY) { e.preventDefault(); $('kbWords').scrollLeft += e.deltaY; } }, { passive: false }); // 滑鼠滾輪左右捲
  $('kbBtn').addEventListener('click', () => openKb(!kbOpen));
  $('kbClose').addEventListener('click', () => { clearSearch(); openKb(false); });
  $('kb').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') e.preventDefault(); }); // 滑鼠按鍵盤時，搜尋框的游標留著
  $('q').addEventListener('focus', () => { if (kbOpen && matchMedia('(pointer: coarse)').matches) openKb(false); }); // 手機改用自己的鍵盤，兩個不要疊在一起

  function clearSearch() { if ($('q').value) { $('q').value = ''; renderGrid(); } }
  $('q').addEventListener('input', renderGrid);
  $('q').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const left = shown.filter(h => !state.picks.includes(h.id));
    if ($('q').value.trim() && left.length === 1) { tap(left[0].id); if (matchMedia('(pointer: coarse)').matches) $('q').blur(); }
    else if (left.length > 1) toast('還有好幾隻，直接點頭像');
  });

  /* ---------- 語音 ---------- */
  let voice = null, queue = [], batch = null; // batch：這句話已經填了哪些（一次復原整句）
  const say = (msg, cls) => { $('strip').textContent = msg; $('strip').className = 'strip ' + (cls || ''); };
  const heard = (t, tail) => say('聽到：' + (t.length > 26 ? '…' + t.slice(-26) : t) + (tail || ''), 'live');
  const idleHint = () => voiceUsed ? '' : '語音會送到瀏覽器廠商辨識';

  function closeAsk() { queue = []; batch = null; $('ask').hidden = true; }
  function hear(alts, cut) {
    closeAsk(); $('toast').hidden = true;
    const r = Voice.parseAlternatives(alts, { heroes, mySide: state.mySide });
    if (r.cmd) {
      heard(alts[0]);
      if (r.cmd === 'undo') undo(); else if (r.cmd === 'reset') reset(); else if (r.cmd === 'bansdone') bansDone(); else setSide(r.side);
      return;
    }
    heard(alts[0], r.length ? '' : '（沒有填）');
    if (!r.length || !state.mySide) return;
    queue = cut ? r.map(x => ({ ...x, sure: false })) : r; // 斷線時沒聽完整的，問過才填
    batch = []; runQueue();
  }
  /* 這句話要填哪一格；填不了就回傳原因 */
  function slotFor(item) {
    if (banning()) {
      if (item.type === 'pick') return { why: '還在禁角，先按「禁完了」再選' };
      const i = edit ?? emptyBan(); // 不管講哪一方禁的，都放進同一排
      return i >= 0 ? { i } : { why: '禁角滿了' };
    }
    const i = target(), s = steps()[i];
    if (!s) return { why: '已經選完了' };
    const free = i < freeN(); // 回頭改排位賽的禁角：不管講哪一方
    if ((!free && item.side && item.side !== s.side) || (item.type && item.type !== s.type)) return { why: free ? '現在在改禁角' : `現在輪到${label(s)}` };
    return { i };
  }
  function runQueue() {
    const notes = [];
    while (queue.length) {
      const item = queue[0], top = item.candidates[0].id;
      if (item.sure && state.picks.includes(top)) { notes.push(`${zh(top)}已經有了`); queue.shift(); continue; }
      const { i, why } = slotFor(item);
      if (why) { notes.push(`${why}，${item.sure ? zh(top) : '這句'}沒有填`); queue = []; break; }
      if (!item.sure) {
        if (item.candidates.every(c => state.picks.includes(c.id))) { queue.shift(); continue; }
        ask(item, i); break;
      }
      queue.shift(); fillFromVoice(top, i);
    }
    const did = batch.reduce((out, [k, n]) => { const last = out[out.length - 1]; if (last && last[0] === k) last[1].push(n); else out.push([k, [n]]); return out; }, []).map(([k, n]) => `${k} ${n.join('、')}`);
    const msg = [...did, ...notes].join('；');
    if (msg) toast(msg, did.length > 0);
  }
  function fillFromVoice(id, i) {
    batch.push([nameOf(i), zh(id)]);
    put(id, i, batch.length > 1);
    clearSearch();
  }
  function ask(item, i) {
    $('ask').replaceChildren(
      el('p', {}, el('strong', {}, `${nameOf(i)}：你說的是哪一隻？`)),
      el('div', { className: 'ask-list' }, item.candidates.map(c => btn({ disabled: state.picks.includes(c.id), on: () => { $('ask').hidden = true; queue.shift(); fillFromVoice(c.id, i); runQueue(); } }, face(c.id), el('span', {}, zh(c.id))))),
      btn({ className: 'ask-no', on: () => { closeAsk(); toast('沒有填'); } }, '都不是'));
    $('ask').hidden = false;
  }

  voice = Voice.create({
    interim: t => heard(t),
    final: hear,
    state: (s, msg) => {
      const on = s === 'on';
      for (const b of all('.js-mic')) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = on ? '停止' : '語音'; }
      if (on) { say('正在聽，直接說「ban 洛倫」「對面選趙雲」', 'live'); if (!voiceUsed) { voiceUsed = true; save(); } }
      else if (s === 'error') say(msg, 'bad');
      else say(idleHint());
    },
  });
  for (const b of all('.js-mic')) {
    b.lastElementChild.textContent = '語音';
    b.disabled = !voice;
    if (voice) b.addEventListener('click', () => voice.on ? voice.stop() : voice.start());
  }
  say(voice ? idleHint() : '這個瀏覽器不能用語音，請用 Chrome 或 Edge 開');

  /* ---------- 按鈕 ---------- */
  for (const b of all('button[data-side]')) b.addEventListener('click', () => setSide(b.dataset.side));
  $('findBtn').addEventListener('click', () => openKb(true));
  for (const b of all('.js-undo')) b.addEventListener('click', undo);
  $('ranked').addEventListener('change', e => setFormat(e.target.checked ? 'ranked' : 'pro'));
  const LG = DATA.leagues ? DATA.leagues.games.length : 0;
  const HP = HIGH ? DATA.high.players.slice().sort((a, b) => b.games - a.games).map(p => p.name) : []; // 首頁只寫三位，設定裡列全部
  for (const n of all('.js-high-note')) n.textContent = HIGH ? (n.closest('#settings') ? `${HP.join('、')}，近兩個月的高段位排位 ${HIGH} 場` : `${HP.slice(0, 3).join('、')}等 ${HP.length} 位近兩個月的高段位排位 ${HIGH} 場`) : '';
  for (const c of all('.js-high')) c.addEventListener('change', e => { high = e.target.checked; save(); render(); });
  $('sideBtn').addEventListener('click', () => setSide(other(state.mySide)));
  $('resetBtn').addEventListener('click', () => reset());
  $('toast').lastElementChild.addEventListener('click', undo);
  for (const n of all('.look')) n.hidden = !LOOK;
  $('legend').replaceChildren(...Object.keys(ICON).map(k => el('li', {}, badge(k), ICON[k].all)));
  function openSettings() {
    $('formats').replaceChildren(...Object.entries(FORMATS).map(([k, f]) => el('label', {}, el('input', { type: 'radio', name: 'format', value: k, checked: k === state.format }), el('span', {}, f.label))));
    $('meta').textContent = [meta.event, meta.games ? `${meta.games} 場` : '', LG && `台灣 GCS、泰國 RPL、越南 AOG 最近一季和世界賽外卡 ${LG} 場`, meta.updated && `更新：${meta.updated}`, meta.note].filter(Boolean).join('　') || '沒有資料說明';
    $('settings').showModal();
  }
  $('setBtn').addEventListener('click', openSettings);
  $('formats').addEventListener('change', e => setFormat(e.target.value));
  $('setClose').addEventListener('click', () => $('settings').close());
  $('settings').addEventListener('click', e => { if (e.target === $('settings')) $('settings').close(); });

  render();
})();
