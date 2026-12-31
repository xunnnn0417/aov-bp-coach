/* 注音找角色（純函式，可在 node 測試）。
   每個字打字首或整個音都算：ㄇㄊ、ㄇㄛㄊ、莫ㄊ 都找得到莫托斯。 */
(function (root) {
  'use strict';
  // 角色名和綽號用到的字，「注音+同音字」用 | 分開，不含聲調；有兩種念法的字兩邊都放。新角色有新字要補，tests/zhuyin.test.js 會檢查
  const TABLE = 'ㄅㄛ伯博|ㄅㄟ貝|ㄅㄠ寶|ㄅㄤ邦|ㄅㄧ比|ㄅㄧㄢ蝙|ㄅㄨ布|ㄆㄟ佩|ㄆㄢ潘|ㄆㄧ皮|ㄆㄨ普|ㄇㄚ馬瑪|ㄇㄛ摩莫魔|ㄇㄞ麥|ㄇㄟ美|ㄇㄠ貓|ㄇㄢ鰻|ㄇㄧ蜜米|ㄇㄧㄥ冥明|ㄇㄨ木穆|ㄈㄚ法|ㄈㄛ佛|ㄈㄟ緋菲斐|ㄈㄢ凡|ㄈㄣ芬|ㄈㄥ鋒|ㄈㄨ芙弗佛蝠|ㄉㄚ達大|ㄉㄜ德|ㄉㄠ刀|ㄉㄧ狄蒂|ㄉㄧㄝ蝶|ㄉㄧㄠ貂|ㄉㄧㄢ電|ㄉㄨ杜|ㄉㄨㄛ朵鐸|ㄉㄨㄣ頓|ㄊㄚ塔|ㄊㄜ特|ㄊㄡ頭|ㄊㄧ緹提|ㄊㄧㄝ鐵|ㄊㄨ圖兔|ㄊㄨㄛ拓托|ㄋㄚ娜納|ㄋㄞ奈|ㄋㄧ尼妮|ㄋㄧㄠ鳥|ㄋㄧㄡ牛|ㄋㄨㄛ諾|ㄋㄩ女|ㄌㄚ拉菈|ㄌㄞ萊|ㄌㄟ淚雷|ㄌㄠ酪老|ㄌㄢ蘭瀾|ㄌㄤ朗|ㄌㄧ莉里梨離力狸麗|ㄌㄧㄝ列|ㄌㄧㄡ流|ㄌㄧㄢ連|ㄌㄧㄣ琳|ㄌㄧㄥ令靈|ㄌㄨ露路盧|ㄌㄨㄛ洛蘿羅酪|ㄌㄨㄣ倫|ㄌㄨㄥ龍|ㄌㄩ呂|ㄍㄜ歌格哥戈|ㄍㄥ耿|ㄍㄨ古|ㄎㄚ卡|ㄎㄜ克可科|ㄎㄞ凱|ㄎㄨㄚ夸|ㄎㄨㄟ葵奎|ㄎㄨㄤ狂|ㄎㄨㄥ空|ㄏㄞ海亥|ㄏㄡ猴|ㄏㄨ狐蝴|ㄏㄨㄚ花|ㄐㄧ己姬|ㄐㄧㄚ枷迦甲茄加|ㄐㄧㄢ劍|ㄐㄧㄣ金堇|ㄐㄩ狙|ㄐㄩㄝ爵|ㄑㄧ綺齊|ㄑㄧㄝ茄|ㄑㄧㄥ清青|ㄒㄧ希西|ㄒㄧㄚ夏俠|ㄒㄧㄠ筱小|ㄒㄧㄤ象|ㄒㄧㄥ星|ㄒㄩㄥ熊|ㄓ之|ㄓㄚ查|ㄓㄠ趙|ㄓㄡ晝|ㄓㄣ震|ㄓㄤ章|ㄔㄚ叉查|ㄔㄠ超|ㄔㄡ丑|ㄔㄢ蟬|ㄔㄨㄥ蟲|ㄕ師世士史石|ㄕㄚ鯊|ㄕㄜ射|ㄕㄠ少|ㄕㄡ手|ㄕㄢ閃|ㄕㄣ神|ㄖㄣ人|ㄖㄨㄛ若|ㄖㄨㄟ瑞|ㄗ子茲|ㄗㄢ贊|ㄗㄨ祖|ㄘㄨㄟ翠|ㄙ司思絲斯|ㄙㄚ颯薩|ㄙㄜ瑟|ㄙㄣ森|ㄙㄨ蘇|ㄙㄨㄛ索|ㄚ阿|ㄞ艾埃愛|ㄡ歐|ㄢ安|ㄣ恩|ㄤ昂|ㄦ爾兒|ㄧ伊依|ㄧㄚ亞芽犽|ㄧㄝ夜葉爺|ㄧㄢ硯|ㄧㄣ隱因銀|ㄧㄤ揚|ㄨ霧悟|ㄨㄚ蛙|ㄨㄛ渥|ㄨㄟ薇維|ㄨㄣ文|ㄨㄤ王|ㄩ魚|ㄩㄝ月|ㄩㄢ元緣|ㄩㄣ雲|ㄩㄥ勇';
  const SOUND = new Map();
  for (const g of TABLE.split('|')) {
    const z = g.match(/^[\u3105-\u3129]+/)[0];
    for (const c of g.slice(z.length)) SOUND.set(c, [...(SOUND.get(c) || []), z]);
  }
  const isZ = c => c >= '\u3105' && c <= '\u3129';
  const isTone = c => /[ˉˊˇˋ˙\s]/.test(c); // 打了聲調＝這個字的音打完了
  const has = q => [...String(q)].some(isZ);
  const fold = s => root.Voice?.fold ? root.Voice.fold(s) : s;
  const clean = s => [...String(s)].filter(c => c >= '\u4e00' && c <= '\u9fff');

  /* 從名字第 i 個字開始，把打的 q 用完；mid＝最後一段注音從第幾個字開始。對不上回傳 null */
  function walk(name, i, q, t, tail, mid) {
    if (t === tail) mid = i;
    if (t === q.length) return { mid, end: i };
    if (isTone(q[t])) return walk(name, i, q, t + 1, tail === t ? t + 1 : tail, mid);
    if (i >= name.length) return null;
    if (!isZ(q[t])) return fold(q[t]) === fold(name[i]) ? walk(name, i + 1, q, t + 1, tail, mid) : null;
    for (const z of SOUND.get(name[i]) || []) {
      let n = 0; while (n < z.length && q[t + n] === z[n]) n++;
      for (; n > 0; n--) {
        if (q[t + n] !== undefined && isTone(q[t + n]) && n < z.length) continue;
        const r = walk(name, i + 1, q, t + n, tail, mid); if (r) return r;
      }
    }
    return null;
  }
  /* 排序：名字第一個字就對上 → 綽號第一個字對上 → 名字後面的字 → 綽號後面的字；同一級照傳進來的順序。
     text＝這段注音對到的國字，可以拿來選字 */
  function find(query, heroes) {
    const q = [...String(query).normalize('NFKC')].filter((c, i, a) => !(isTone(c) && (i === 0 || isTone(a[i - 1])))); if (!q.length) return [];
    let tail = q.length; while (tail > 0 && (isZ(q[tail - 1]) || isTone(q[tail - 1]))) tail--;
    const out = [];
    for (const h of heroes) {
      let best = null;
      for (const [k, raw] of [h.zh, ...(h.aliases || [])].entries()) {
        const name = clean(raw);
        for (let i = 0; i < name.length; i++) {
          const r = walk(name, i, q, 0, tail, 0), rank = (i ? 2 : 0) + (k ? 1 : 0); if (!r) continue;
          if (!best || rank < best.rank) best = { id: h.id, rank, at: i, text: name.slice(r.mid, r.end).join('') };
          break;
        }
      }
      if (best) out.push(best);
    }
    return out.sort((a, b) => a.rank - b.rank || (a.rank > 1 ? a.at - b.at : 0));
  }
  /* 把最後一段注音換成選到的字 */
  const choose = (query, text) => { const a = [...String(query)]; while (a.length && (isZ(a[a.length - 1]) || isTone(a[a.length - 1]))) a.pop(); return a.join('') + text; };
  root.Zhuyin = { has, find, choose, SOUND, clean };
})(typeof window === 'undefined' ? globalThis : window);
