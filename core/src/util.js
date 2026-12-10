/* 共通の小道具（文字・金額・日付の正規化） */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  // 全角英数字・記号を半角にする（「１２，３４０円」→「12,340円」）
  function toHalf(s) {
    return String(s == null ? '' : s).replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/\u3000/g, ' ').replace(/[\u2212\u2010-\u2015\u30FC\uFF70]/g, (c) => (c === '\u30FC' || c === '\uFF70') ? c : '-');
  }
  // 金額: 「¥12,340」「12340円」「１２３４０」→ 12340。負・小数・空は null
  function parseYen(v) {
    if (typeof v === 'number') return Number.isInteger(v) && v >= 0 ? v : null;
    const s = toHalf(v).replace(/[¥\\円,\s]/g, '').replace(/^\+/, '');
    if (!/^\d{1,12}$/.test(s)) return null;
    return parseInt(s, 10);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function validYMD(y, m, d) { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; }
  const ERA = { '令和': 2018, 'R': 2018, '平成': 1988, 'H': 1988 };
  // Excel の日付シリアル値 ⇔ 'YYYY-MM-DD'（1900年うるう年問題の影響しない1900-03-01以降のみ）
  function serialToISO(n) { const t = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  function isoToSerial(iso) { const [y, m, d] = iso.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000); }
  // 日付: 2026-03-05 / 2026/3/5 / 2026年3月5日 / 令和8年3月5日 / R8.3.5 / 3/5（年は defYear）/ 20260305 / Excelのシリアル値
  function parseDate(v, defYear) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v > 20000 && v < 80000 ? serialToISO(v) : null;
    let s = toHalf(v).trim().replace(/\s+/g, '');
    let m;
    if (/^\d{5}$/.test(s)) { const n = +s; return n > 20000 && n < 80000 ? serialToISO(n) : null; }
    let y, mo, d;
    if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = s.match(/^(\d{4})[-\/.年](\d{1,2})[-\/.月](\d{1,2})日?$/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = s.match(/^(令和|平成|R|H)(\d{1,2}|元)[.年\/-](\d{1,2})[.月\/-](\d{1,2})日?$/i))) { y = ERA[m[1].toUpperCase() === 'R' ? 'R' : m[1].toUpperCase() === 'H' ? 'H' : m[1]] + (m[2] === '元' ? 1 : +m[2]); mo = +m[3]; d = +m[4]; }
    else if ((m = s.match(/^(\d{1,2})[\/月.-](\d{1,2})日?$/)) && defYear) { y = defYear; mo = +m[1]; d = +m[2]; }
    else return null;
    return validYMD(y, mo, d) ? y + '-' + pad(mo) + '-' + pad(d) : null;
  }
  function chars(s) { return Array.from(String(s || '')).length; }
  function truncChars(s, n) { return Array.from(String(s || '')).slice(0, n).join(''); }
  let seq = 0;
  function uid(p) { const b = new Uint8Array(4); (G.crypto && G.crypto.getRandomValues) ? G.crypto.getRandomValues(b) : b.forEach((_, i) => { b[i] = Math.random() * 256; }); return (p || 'x') + Date.now().toString(36) + (seq++).toString(36) + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join(''); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function yen(n) { return n == null ? '' : Number(n).toLocaleString('ja-JP') + '円'; }
  function wareki(y) { return y >= 2019 ? '令和' + (y - 2018 === 1 ? '元' : (y - 2018)) + '年' : '平成' + (y - 1988) + '年'; }
  function todayISO() { const t = new Date(); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  SN.util = { toHalf, parseYen, parseDate, serialToISO, isoToSerial, chars, truncChars, uid, esc, yen, wareki, pad, todayISO };
})(typeof globalThis !== 'undefined' ? globalThis : this);
