/* 番号を伏せる: マイナンバー・暗証番号/パスワード・カード番号らしきものを、設定に合わせて「＊」で伏せる。
 * 止める（入力を断る）のではなく伏せる。伏せ方は種類ごとに選べる（ノートのファイルに保存）。
 *   伏せない / 全部伏せる / 下2桁を残して伏せる / 下4桁を残して伏せる
 * 見つけ方:
 *   - 「マイナンバー」「個人番号」「暗証」「パスワード」「PIN」の言葉のすぐ近くにある番号
 *   - 12桁で、マイナンバーの検査用数字（チェックデジット）が合う番号
 *     （平成26年総務省令第85号 第5条の算式。e-Gov 法令ID 426M60000008085。rules の EGOV-MYNUMBER-CD）
 *   - 14〜16桁で、カード番号の検査（Luhn）が合う番号
 *   - インボイスの登録番号（T＋13桁）、JANコード（8・13桁）、取引番号・伝票番号などと書かれた番号は対象外 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const TYPES = ['mynumber', 'secret', 'card'];
  const TYPE_LABEL = { mynumber: 'マイナンバー', secret: '暗証番号・パスワード', card: 'カード番号' };
  const TYPE_HELP = {
    mynumber: '12桁のマイナンバーらしき番号や「マイナンバー」「個人番号」と書いた横の番号を伏せます。',
    secret: '「暗証番号」「パスワード」「PIN」と書いた横の番号や文字を伏せます。',
    card: 'クレジットカードなどの番号らしき14〜16桁の数字を伏せます。'
  };
  const MODES = ['none', 'all', 'keep2', 'keep4'];
  const MODE_LABEL = { none: '伏せない', all: '全部伏せる', keep2: '下2桁を残して伏せる', keep4: '下4桁を残して伏せる' };
  const DEFAULTS = { mynumber: 'all', secret: 'all', card: 'keep4' };
  const STAR = '＊';
  function settingsOf(s) { const o = Object.assign({}, DEFAULTS); if (s) for (const t of TYPES) if (MODES.includes(s[t])) o[t] = s[t]; return o; }
  const isDigit = (c) => /[0-9０-９]/.test(c);
  const half = (c) => { const n = c.charCodeAt(0); return n >= 0xFF10 && n <= 0xFF19 ? String.fromCharCode(n - 0xFEE0) : c; };
  // マイナンバーの検査用数字。Pn = 11桁の最下位を1桁目としたn桁目、Qn = n+1（1〜6）／ n−5（7〜11）。余り≦1 なら 0、それ以外は 11−余り
  function myNumberValid(d) {
    if (!/^\d{12}$/.test(d)) return false;
    let sum = 0;
    for (let n = 1; n <= 11; n++) { const p = +d[11 - n]; const q = n <= 6 ? n + 1 : n - 5; sum += p * q; }
    const r = sum % 11; const cd = r <= 1 ? 0 : 11 - r;
    return cd === +d[11];
  }
  function luhnValid(d) {
    if (!/^\d+$/.test(d)) return false;
    let s = 0;
    for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2 === 1) { x *= 2; if (x > 9) x -= 9; } s += x; }
    return s % 10 === 0;
  }
  const KW = [
    ['mynumber', /(マイナンバー|個人番号)/g],
    ['secret', /(暗証番号|暗証|パスワード|ﾊﾟｽﾜｰﾄﾞ|password|passcode|ＰＩＮ|\bPIN\b)/gi]
  ];
  const ALLOW_BEFORE = /(取引|伝票|注文|受付|受注|レシート|会員|問い?合わせ|問合せ|お客様|整理|管理|No\.?|ＮＯ|№|JAN|ＪＡＮ|T|Ｔ)\s*(番号|No\.?)?\s*[:：#＃]?\s*$/i;
  // 数字の並び（全角・空白・ハイフン区切りを含む）を探す
  function digitRuns(s) {
    const out = []; const re = /[0-9０-９](?:[0-9０-９]|[ \u3000\-－‐−](?=[0-9０-９]))*/g; let m;
    while ((m = re.exec(s))) {
      const digits = Array.from(m[0]).filter(isDigit).map(half).join('');
      const groups = []; const gre = /[0-9０-９]+/g; let g; while ((g = gre.exec(m[0]))) groups.push({ start: m.index + g.index, end: m.index + g.index + g[0].length, digits: Array.from(g[0]).map(half).join('') });
      out.push({ start: m.index, end: m.index + m[0].length, digits, groups });
    }
    return out;
  }
  // 伏せる場所を探す → [{type, start, end}]
  function find(s) {
    s = String(s == null ? '' : s); const hits = [];
    const kws = [];
    for (const [type, re] of KW) { re.lastIndex = 0; let m; while ((m = re.exec(s))) kws.push({ type, start: m.index, end: m.index + m[0].length }); }
    // パスワード・暗証は数字以外のこともある: 言葉のうしろの1語をまるごと
    for (const k of kws) {
      if (k.type !== 'secret') continue;
      const rest = s.slice(k.end); const m = rest.match(/^\s*(?:は|:|：|=|＝)?\s*([^\s、。,，）)」』]+)/);
      if (!m) continue;
      if (/^(番号|を|も|が|の|と|について|変更|入力|設定|忘れ|です|でした)/.test(m[1])) continue;
      const start = k.end + m[0].length - m[1].length; let end = start + m[1].length;
      const tail = s.slice(start, end).match(/(です|でした|だ|。)$/); if (tail) end -= tail[0].length;
      if (end > start) hits.push({ type: 'secret', start, end });
    }
    const runs = digitRuns(s);
    for (const r of runs) {
      if (hits.some((h) => h.start < r.end && h.end > r.start)) continue;
      const before = s.slice(Math.max(0, r.start - 14), r.start);
      // インボイス登録番号（T＋13桁）は対象外
      if (r.digits.length === 13 && /[TＴ]\s*$/.test(s.slice(Math.max(0, r.start - 2), r.start))) continue;
      const kw = kws.filter((k) => k.end <= r.start && r.start - k.end <= 12 && /^[\s\u3000:：は=＝（(「]*(番号|カード)?[\s\u3000:：は=＝（(「]*$/.test(s.slice(k.end, r.start))).pop();
      if (kw && r.digits.length >= 3) { hits.push({ type: kw.type, start: r.start, end: r.end }); continue; }
      if (ALLOW_BEFORE.test(before) && !/カード/.test(before)) continue;
      if (r.digits.length === 12 && myNumberValid(r.digits)) { hits.push({ type: 'mynumber', start: r.start, end: r.end }); continue; }
      if (r.digits.length >= 14 && r.digits.length <= 16 && luhnValid(r.digits)) { hits.push({ type: 'card', start: r.start, end: r.end }); continue; }
      // 区切られた長い並び（例「2025 1234-5678-9018」）は、区切りごとのまとまりの中も見る
      if (r.groups.length > 1) {
        for (let i = 0; i < r.groups.length; i++) {
          let d = '';
          for (let j = i; j < r.groups.length; j++) {
            d += r.groups[j].digits; if (d.length > 16) break; if (i === 0 && j === r.groups.length - 1) break;
            const pre = s.slice(Math.max(0, r.groups[i].start - 14), r.groups[i].start);
            const lens = r.groups.slice(i, j + 1).map((g) => g.digits.length).join('-');
            if (!/^(\d+|4-4-4|4-4-4-4|4-4-4-2|4-4-4-3|4-6-4|4-6-5)$/.test(lens)) continue;
            if (d.length === 12 && myNumberValid(d)) { hits.push({ type: 'mynumber', start: r.groups[i].start, end: r.groups[j].end }); i = j; break; }
            if (d.length >= 14 && luhnValid(d) && !ALLOW_BEFORE.test(pre)) { hits.push({ type: 'card', start: r.groups[i].start, end: r.groups[j].end }); i = j; break; }
          }
        }
      }
    }
    return hits.sort((a, b) => a.start - b.start);
  }
  // 1つの部分を伏せる
  function maskPart(part, mode) {
    if (mode === 'none') return part;
    const chars = Array.from(part);
    const sig = chars.map((c, i) => (/[\s\u3000\-－‐−]/.test(c) ? -1 : i)).filter((i) => i >= 0);
    // 下を残すときも、短い番号（暗証番号など）は半分以上を伏せる
    const keep = mode === 'all' ? 0 : Math.min(mode === 'keep2' ? 2 : 4, Math.floor(sig.length / 2));
    const keepIdx = new Set(keep ? sig.slice(-keep) : []);
    return chars.map((c, i) => (sig.includes(i) && !keepIdx.has(i) ? STAR : c)).join('');
  }
  // 文字を設定どおりに伏せる → { text, hits }
  function apply(s, settings) {
    if (s == null || s === '') return { text: s == null ? '' : String(s), hits: [] };
    const st = settingsOf(settings); const str = String(s); const hits = find(str).filter((h) => st[h.type] !== 'none');
    let out = '', p = 0;
    for (const h of hits) { if (h.start < p) continue; out += str.slice(p, h.start) + maskPart(str.slice(h.start, h.end), st[h.type]); p = h.end; }
    out += str.slice(p);
    return { text: out, hits };
  }
  function clean(s, settings) { return apply(s, settings).text; }
  // 選んだ文字を手で伏せる（右クリック・ボタン）
  function maskRange(s, start, end, mode) { s = String(s); return s.slice(0, start) + maskPart(s.slice(start, end), mode) + s.slice(end); }
  const SKIP_KEYS = /^(id|docId|patient|owner|filer|filerId|app|format|thumb)$/;
  // オブジェクトの文字を全部伏せる（読み込んだファイルにも使う）。変えた数を返す
  // 項目名そのものが番号の種類を表すとき（例 pin, mynumber, cardNo）は、中身を丸ごとその種類として伏せる
  const KEY_TYPE = [[/^(mynumber|myNumber|my_number|kojinBango|individualNumber)$/i, 'mynumber'], [/^(pin|password|passcode|secret|ansho)$/i, 'secret'], [/^(card|cardNo|cardNumber|card_number)$/i, 'card']];
  function applyDeep(obj, settings) {
    settings = settingsOf(settings); let n = 0;
    const byKey = (k, x) => { for (const [re, t] of KEY_TYPE) if (re.test(k)) { const m = maskPart(x, settings[t]); return m; } return null; };
    const walk = (o) => {
      if (Array.isArray(o)) { o.forEach((x, i) => { if (typeof x === 'string') { const r = apply(x, settings); if (r.text !== x) { o[i] = r.text; n++; } } else walk(x); }); }
      else if (o && typeof o === 'object') for (const k of Object.keys(o)) { const x = o[k]; if (typeof x === 'string') { if (SKIP_KEYS.test(k) || k === 'mask') continue; const bk = byKey(k, x); if (bk != null) { if (bk !== x) { o[k] = bk; n++; } continue; } const r = apply(x, settings); if (r.text !== x) { o[k] = r.text; n++; } } else if (k !== 'mask') walk(x); }
    };
    walk(obj); return n;
  }
  // 互換: 以前の checkText（v0.1）。今は止めずに伏せるので、いつも ok
  function checkText() { return { ok: true }; }
  SN.guard = { TYPES, TYPE_LABEL, TYPE_HELP, MODES, MODE_LABEL, DEFAULTS, STAR, settingsOf, myNumberValid, luhnValid, find, apply, clean, maskPart, maskRange, applyDeep, checkText };
})(typeof globalThis !== 'undefined' ? globalThis : this);
