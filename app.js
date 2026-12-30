(async function () {
  'use strict';
  const $ = id => document.getElementById(id);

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
  const zh = id => HERO.get(id)?.zh || id;
  const wide = matchMedia('(min-width: 1100px)');

  /* ---------- 狀態 ---------- */
  const KEY = 'aov-bp-v1';
  // picks[i]：角色 id；null＝這手跳過。長度就是目前輪到第幾手
  let state = { format: Object.keys(FORMATS)[0], mySide: null, picks: [] };
  let history = [], voiceUsed = false;
  let edit = null, lane = '', openRec = null;

  const valid = s => s && FORMATS[s.format] && (s.mySide === null || SIDE[s.mySide]) && Array.isArray(s.picks) &&
    s.picks.length <= FORMATS[s.format].steps.length && s.picks.every(p => p === null || HERO.has(p));
  try {
    const old = JSON.parse(localStorage.getItem(KEY));
    if (valid(old?.state)) { state = old.state; history = (old.history || []).filter(valid); }
    voiceUsed = !!old?.voiceUsed;
  } catch (e) { /* 存檔壞了就從頭開始 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ state, history, voiceUsed })); } catch (e) { /* 無痕模式可能不給存 */ } };

  const steps = () => FORMATS[state.format].steps;
  const target = () => edit ?? state.picks.length;
  const label = s => SIDE[s.side] + TYPE[s.type];

  function change(patch, keepHistory) {
    if (!keepHistory) history = [...history, state].slice(-60);
    state = { ...state, ...patch };
    edit = null; openRec = null;
    save(); render();
  }
  function undo() {
    if (!history.length) return toast('沒有上一步了');
    state = history[history.length - 1]; history = history.slice(0, -1);
    edit = null; openRec = null; closeAsk();
    save(); render(); toast('退回上一步了');
  }
  function reset(newGame) {
    closeAsk();
    if (!state.picks.length && !newGame) return toast('已經是空的了');
    change({ picks: [], ...(newGame ? { mySide: null } : {}) });
    toast('已經清空，重新開始', true);
  }
  function setSide(side) {
    if (state.mySide === side) return toast(`你是${SIDE[side]}`);
    const first = !state.mySide;
    change({ mySide: side }, first);
    if (!first) toast(`換成：我是${SIDE[side]}`, true);
  }
  /* 填進目前這一手。回傳有沒有填成功 */
  function put(id, keepHistory) {
    const i = target();
    if (i >= steps().length) return false;
    const picks = state.picks.slice(); picks[i] = id;
    change({ picks }, keepHistory);
    return true;
  }
  function tap(id) {
    const s = steps()[target()];
    if (!s || state.picks.includes(id)) return;
    closeAsk();
    put(id);
    toast(`${label(s)} ${zh(id)}`, true);
    clearSearch();
    if (!wide.matches) scrollTo(0, 0);
  }

  /* ---------- 小工具 ---------- */
  function el(tag, props, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'on') n.addEventListener('click', v);
      else if (k in n && k !== 'list') n[k] = v;
      else n.setAttribute(k, v);
    }
    n.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false));
    return n;
  }
  const btn = (props, ...kids) => el('button', { type: 'button', ...props }, ...kids);
  function face(id, cls) {
    const h = HERO.get(id), box = el('span', { className: 'face ' + (cls || '') });
    const img = el('img', { src: h?.img || '', alt: '', loading: 'lazy', decoding: 'async', draggable: false });
    img.onerror = () => { box.textContent = zh(id).slice(0, 1); };
    box.append(img);
    return box;
  }
  let toastTimer = 0;
  function toast(msg, canUndo) {
    const t = $('toast'); clearTimeout(toastTimer);
    t.firstElementChild.textContent = msg; t.lastElementChild.hidden = !canUndo; t.hidden = false;
    toastTimer = setTimeout(() => { t.hidden = true; }, 4500);
  }

  /* ---------- 畫面 ---------- */
  function render() {
    const focus = document.activeElement?.dataset?.k;
    $('start').hidden = !!state.mySide; $('app').hidden = !state.mySide;
    if (state.mySide) { renderBoard(); renderTurn(); renderRecs(); renderGrid(); }
    if (focus) document.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true });
  }

  function renderBoard() {
    $('sideBtn').textContent = '換邊'; $('sideBtn').title = `你現在是${SIDE[state.mySide]}，按一下換邊`;
    for (const side of ['blue', 'red']) {
      const slots = { ban: [], pick: [] };
      steps().forEach((s, i) => {
        if (s.side !== side) return;
        const id = state.picks[i], filled = i < state.picks.length, now = i === target();
        const say = `第 ${i + 1} 手 ${label(s)}` + (id ? ` ${zh(id)}，點一下可以改` : filled ? ' 跳過，點一下可以改' : now ? ' 現在輪到這裡' : ' 還沒到');
        slots[s.type].push(btn({
          className: `slot ${s.type}${now ? ' now' : ''}${id ? ' has' : ''}`, disabled: !filled, 'aria-label': say, title: say, 'data-k': 'slot' + i,
          on: () => { edit = edit === i ? null : i; openRec = null; closeAsk(); render(); if (edit !== null && !wide.matches) scrollTo(0, 0); },
        }, id ? face(id) : el('span', { className: 'num' }, filled ? '跳過' : String(i + 1)), s.type === 'pick' && el('span', { className: 'nm' }, id ? zh(id) : '')));
      });
      $(side).replaceChildren(
        el('h2', {}, SIDE[side], side === state.mySide && el('b', {}, '我')),
        el('div', { className: 'picks' }, slots.pick),
        el('div', { className: 'bans', 'aria-label': '禁角' }, slots.ban));
    }
    $('undoBtn').disabled = !history.length;
  }

  function renderTurn() {
    const i = target(), s = steps()[i], box = $('turn');
    box.className = 'turn ' + (s ? s.side : 'done');
    if (!s) return $('turnText').replaceChildren(el('strong', {}, '選完了'));
    let a = i, b = i; const same = k => steps()[k]?.side === s.side && steps()[k]?.type === s.type;
    while (same(a - 1)) a--; while (same(b + 1)) b++;
    const run = b > a ? `，連${TYPE[s.type]} ${i - a + 1}／${b - a + 1}` : '';
    $('turnText').replaceChildren(
      el('small', {}, edit !== null ? `改第 ${i + 1} 手` : `第 ${i + 1}／${steps().length} 手${run}`),
      el('strong', {}, edit !== null ? '改' : '輪到', el('em', {}, SIDE[s.side]), s.type === 'ban' ? '禁角' : '選角'));
  }

  function recommend() {
    try { return Engine.recommend({ format: state.format, picks: state.picks.slice(), mySide: state.mySide, stepIndex: target() }); }
    catch (e) { console.error(e); return null; }
  }

  function renderRecs() {
    const box = $('recs'), s = steps()[target()], r = recommend();
    $('picker').hidden = !s;
    $('app').classList.toggle('is-done', !s);
    if (!s) { box.className = 'recs'; return box.replaceChildren(...summary(r)); }
    const mine = s.side === state.mySide;
    const title = mine ? (s.type === 'ban' ? '建議你禁' : '建議你選') : (s.type === 'ban' ? '對面可能會禁' : '對面可能會選');
    const items = (r?.items || []).filter(x => HERO.has(x.hero) && !state.picks.includes(x.hero));
    box.className = `recs ${s.side} ${mine ? 'mine' : 'theirs'}`;
    box.replaceChildren(
      el('div', { className: 'recs-head' }, el('h2', {}, title), items.length > 0 && el('span', {}, '出現機率')),
      r?.basis ? el('p', { className: 'basis ' + r.basis.level }, basisText(r.basis)) : '',
      items.length ? el('ol', {}, items.map(x => recRow(x, s))) : el('p', { className: 'none' }, '這一手算不出建議，直接從下面選'),
      el('div', { className: 'recs-end' },
        edit !== null && btn({ on: () => { edit = null; render(); } }, '不改了'),
        btn({ on: () => { closeAsk(); put(null); toast(`${SIDE[s.side]}這手跳過`, true); } }, s.type === 'ban' ? '這手沒禁，跳過' : '這手不知道，跳過')));
  }
  const basisText = b => b.text || { exact: `完全一樣的局面 ${b.games} 場`, similar: `類似局面 ${b.games} 場`, general: `整體 ${b.games} 場` }[b.level] || '';

  const KIND = { data: '數據', counter: '克制', synergy: '搭配', caster: '賽評', infer: '推測' };
  function recRow(x, s) {
    const open = openRec === x.hero, reasons = x.reasons || [], names = (x.highlightTargets || []).map(zh).join('、');
    const few = x.games > 0 && x.games < 5;
    const pct = x.prob >= 0.01 ? Math.round(x.prob * 100) + '%' : '不到 1%';
    return el('li', { className: `rec ${x.highlight || ''} ${open ? 'open' : ''}` },
      btn({ className: 'rec-main', 'data-k': 'rec' + x.hero, title: `填進${label(s)}`, on: () => tap(x.hero) },
        face(x.hero),
        el('span', { className: 'rec-mid' },
          el('span', { className: 'rec-name' }, el('b', {}, zh(x.hero)), LANE[x.lane] && el('i', {}, LANE[x.lane]),
            x.highlight === 'counter' && el('mark', { className: 'counter' }, `克制 ${names}`),
            x.highlight === 'synergy' && el('mark', { className: 'synergy' }, `搭 ${names}`)),
          reasons[0] && el('span', { className: 'why' }, reasons[0].text),
          x.warn && el('span', { className: 'warn' }, x.warn)),
        el('span', { className: 'rec-num' }, el('b', {}, pct),
          el('small', {}, x.games ? `${x.wins} 勝 / ${x.games} 場` : '沒有場數'), few && el('small', { className: 'few' }, '場數少'))),
      btn({ className: 'rec-more', 'data-k': 'more' + x.hero, 'aria-expanded': String(open), 'aria-label': `${zh(x.hero)}的全部理由`, on: () => { openRec = open ? null : x.hero; renderRecs(); document.querySelector(`[data-k="more${CSS.escape(x.hero)}"]`)?.focus({ preventScroll: true }); } }, open ? '收起' : '理由'),
      open && el('ul', { className: 'reasons' }, reasons.map(q => el('li', {}, el('span', { className: 'kind ' + q.kind }, KIND[q.kind] || '說明'),
        el('span', {}, q.text, /^https?:\/\//.test(q.url || '') && el('a', { href: q.url, target: '_blank', rel: 'noopener noreferrer' }, q.source ? `來源：${q.source}` : '看來源'), !q.url && q.source && el('small', {}, `來源：${q.source}`))))));
  }

  function summary(r) {
    const team = side => el('div', { className: 'sum ' + side }, el('h3', {}, SIDE[side], side === state.mySide && el('b', {}, '我')),
      el('ul', {}, steps().map((s, i) => [s, state.picks[i]]).filter(([s]) => s.side === side && s.type === 'pick').map(([, id]) =>
        el('li', {}, id ? face(id) : '', el('b', {}, id ? zh(id) : '跳過'), id && el('i', {}, LANE[mainLane(HERO.get(id))] || '')))));
    return [el('div', { className: 'recs-head' }, el('h2', {}, '雙方陣容')),
      el('div', { className: 'sums' }, team('blue'), team('red')),
      el('ul', { className: 'sum-notes' }, (r?.summary || []).map(t => el('li', {}, t))),
      el('div', { className: 'recs-end' }, btn({ className: 'primary', on: () => { reset(true); scrollTo(0, 0); } }, '再來一場'))];
  }
  const laneCount = (h, l) => h.lanes?.[l] || 0;
  const mainLane = h => LANES.map(x => x[0]).reduce((a, b) => laneCount(h, b) > laneCount(h, a) ? b : a, laneCount(h, 'slayer') ? 'slayer' : LANES.map(x => x[0]).find(l => laneCount(h, l)) || '');

  /* ---------- 角色選擇區 ---------- */
  const tiles = new Map(heroes.map(h => [h.id, btn({ className: 'tile', 'data-k': 'tile' + h.id, on: () => tap(h.id) }, face(h.id), el('span', { className: 'nm' }, h.zh))]));
  $('lanes').append(...[['', '全部'], ...LANES].map(([k, t]) => btn({ 'data-lane': k, on: () => { lane = k; renderGrid(); $('grid').scrollTop = 0; } }, t)));
  let shown = [];
  function renderGrid() {
    const s = steps()[target()], q = $('q').value.trim();
    for (const b of $('lanes').children) b.setAttribute('aria-pressed', String(b.dataset.lane === lane));
    let list = q ? Voice.search(q, heroes).map(id => HERO.get(id)) : heroes;
    if (lane) { list = list.filter(h => laneCount(h, lane) > 0); if (!q) list = list.slice().sort((a, b) => laneCount(b, lane) - laneCount(a, lane)); }
    const same = list.length === shown.length && list.every((h, i) => h === shown[i]);
    for (const h of list) {
      const i = state.picks.indexOf(h.id), t = tiles.get(h.id);
      t.disabled = i >= 0;
      t.className = 'tile' + (i >= 0 ? ' used' : '');
      t.setAttribute('aria-label', h.zh + (i >= 0 ? `，已經${steps()[i].type === 'ban' ? '被禁' : '被選'}` : ''));
      t.dataset.used = i >= 0 ? (steps()[i].type === 'ban' ? '已禁' : '已選') : '';
      t.title = s && i < 0 ? `${label(s)} ${h.zh}` : h.zh;
    }
    if (!same) { $('grid').replaceChildren(...list.map(h => tiles.get(h.id))); shown = list; }
    $('none').hidden = list.length > 0;
  }
  function clearSearch() { if ($('q').value) { $('q').value = ''; renderGrid(); } }
  $('q').addEventListener('input', renderGrid);
  $('q').addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const free = shown.filter(h => !state.picks.includes(h.id));
    if ($('q').value.trim() && free.length === 1) { tap(free[0].id); if (!wide.matches) $('q').blur(); }
    else if (free.length > 1) toast('還有好幾隻，直接點頭像');
  });

  /* ---------- 語音 ---------- */
  let queue = [], batch = null; // batch：這句話已經填了哪些（一次復原整句）
  const say = (msg, cls) => { for (const n of document.querySelectorAll('.js-strip')) { n.textContent = msg; n.className = 'strip js-strip ' + (cls || ''); } };
  const idleHint = () => voiceUsed ? '' : '語音會送到瀏覽器廠商辨識';

  function closeAsk() { queue = []; batch = null; $('ask').hidden = true; }
  function hear(alts) {
    closeAsk(); $('toast').hidden = true;
    const r = Voice.parseAlternatives(alts, { heroes, mySide: state.mySide });
    if (r.cmd) {
      say(`聽到：${alts[0]}`, 'live');
      if (r.cmd === 'undo') undo(); else if (r.cmd === 'reset') reset(); else setSide(r.side);
      return;
    }
    say(`聽到：${alts[0]}${r.length ? '' : '（沒有填）'}`, 'live');
    if (!r.length) return;
    if (!state.mySide) return toast('先選你是藍方還是紅方');
    queue = r; batch = []; runQueue();
  }
  function runQueue() {
    const notes = [];
    while (queue.length) {
      const item = queue[0], s = steps()[target()];
      if (!s) { notes.push('已經選完了'); queue = []; break; }
      const top = item.candidates[0].id;
      if (item.sure && state.picks.includes(top)) { notes.push(`${zh(top)}已經有了`); queue.shift(); continue; }
      if ((item.side && item.side !== s.side) || (item.type && item.type !== s.type)) {
        notes.push(`現在輪到${label(s)}，${item.sure ? zh(top) : '這句'}沒有填`); queue = []; break;
      }
      if (!item.sure) { if (item.candidates.some(c => !state.picks.includes(c.id))) { ask(item, s); break; } queue.shift(); continue; }
      queue.shift(); fillFromVoice(top, s);
    }
    const did = batch.reduce((out, [k, n]) => { const last = out[out.length - 1]; if (last && last[0] === k) last[1].push(n); else out.push([k, [n]]); return out; }, []).map(([k, n]) => `${k} ${n.join('、')}`);
    const msg = [...did, ...notes].join('；');
    if (msg) toast(msg, did.length > 0);
  }
  function fillFromVoice(id, s) {
    put(id, batch.length > 0);
    batch.push([label(s), zh(id)]);
    clearSearch();
  }
  function ask(item, s) {
    $('ask').replaceChildren(
      el('p', {}, el('strong', {}, `${label(s)}：你說的是哪一隻？`)),
      el('div', { className: 'ask-list' }, item.candidates.map(c => btn({ disabled: state.picks.includes(c.id), on: () => { $('ask').hidden = true; queue.shift(); fillFromVoice(c.id, s); runQueue(); } }, face(c.id), el('span', {}, zh(c.id))))),
      btn({ className: 'ask-no', on: () => { closeAsk(); toast('沒有填'); } }, '都不是'));
    $('ask').hidden = false;
  }

  const voice = Voice.create({
    interim: t => say(`聽到：${t}`, 'live'),
    final: hear,
    state: (s, msg) => {
      const on = s === 'on';
      for (const b of document.querySelectorAll('.js-mic')) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.lastElementChild.textContent = on ? '停止' : '語音'; }
      if (on) { say('正在聽，直接說「藍方禁若伊」', 'live'); if (!voiceUsed) { voiceUsed = true; save(); } }
      else if (s === 'error') say(msg, 'bad');
      else say(idleHint());
    },
  });
  for (const b of document.querySelectorAll('.js-mic')) {
    b.lastElementChild.textContent = '語音';
    b.disabled = !voice;
    if (voice) b.addEventListener('click', () => voice.on ? voice.stop() : voice.start());
  }
  say(voice ? idleHint() : '這個瀏覽器不能用語音，請用 Chrome 或 Edge 開');

  /* ---------- 按鈕 ---------- */
  for (const b of document.querySelectorAll('[data-side]')) b.addEventListener('click', () => setSide(b.dataset.side));
  $('sideBtn').addEventListener('click', () => setSide(state.mySide === 'blue' ? 'red' : 'blue'));
  $('undoBtn').addEventListener('click', undo);
  $('resetBtn').addEventListener('click', () => { reset(); scrollTo(0, 0); });
  $('toast').lastElementChild.addEventListener('click', undo);
  $('setBtn').addEventListener('click', () => {
    $('formats').replaceChildren(...Object.entries(FORMATS).map(([k, f]) => el('label', {}, el('input', { type: 'radio', name: 'format', value: k, checked: k === state.format }), el('span', {}, f.label))));
    $('meta').textContent = [meta.event, meta.games ? `${meta.games} 場` : '', meta.updated && `更新：${meta.updated}`, meta.note].filter(Boolean).join('　') || '沒有資料說明';
    $('settings').showModal();
  });
  $('formats').addEventListener('change', e => {
    if (!FORMATS[e.target.value] || e.target.value === state.format) return;
    const had = state.picks.length > 0;
    closeAsk(); change({ format: e.target.value, picks: [] });
    toast(had ? '順序換了，禁選已清空' : '順序換了', true);
  });
  $('setClose').addEventListener('click', () => $('settings').close());
  $('settings').addEventListener('click', e => { if (e.target === $('settings')) $('settings').close(); });

  render();
})();
