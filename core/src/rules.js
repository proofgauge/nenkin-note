/* 年ごとの規則ファイル（rules/<年>.json）を登録して引く */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const sets = {};
  function register(rs) { sets[String(rs.taxYear)] = rs; }
  function get(year) { return sets[String(year)] || null; }
  function years() { return Object.keys(sets).map(Number).sort(); }
  function rule(year, id) { const rs = get(year); return rs ? rs.rules.find((r) => r.id === id) || null : null; }
  function source(year, key) { const rs = get(year) || get(years().slice(-1)[0]); return rs && rs.sources[key] ? Object.assign({ key }, rs.sources[key]) : null; }
  // 年の規則がないときの共通の表示
  function missing(year) { return { level: '要確認', text: SN.util.wareki(year) + '分（' + year + '年分）の規則はまだ収録していません。国税庁の最新の案内を確認してください。', sources: [{ title: '国税庁 確定申告特集', url: 'https://www.nta.go.jp/taxes/shiraberu/shinkoku/tokushu/' }] }; }
  SN.rules = { register, get, years, rule, source, missing };
})(typeof globalThis !== 'undefined' ? globalThis : this);
