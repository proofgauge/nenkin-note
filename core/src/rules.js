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
  // 本文の {{年分}} などを、その年の規則ファイル（dates・label・kcGuide・texts）から埋める。年が変わっても、規則ファイルを直せば文章が変わる
  function md(iso, withYear) { if (!iso) return '（要確認）'; const y = +iso.slice(0, 4); return (withYear ? SN.util.wareki(y) : '') + (+iso.slice(5, 7)) + '月' + (+iso.slice(8, 10)) + '日'; }
  function vars(year) {
    const rs = get(year) || get(years().slice(-1)[0]); if (!rs) return {};
    const y = rs.taxYear; const fp = (rs.dates || []).find((d) => d.id === 'filing-period'); const os = (rs.dates || []).find((d) => d.id === 'onestop-deadline'); const rk = (rs.dates || []).find((d) => d.id === 'receipts-keep');
    const T = rs.texts || {};
    const o = { '年分': rs.label, '西暦年分': y + '年分', '翌年': SN.util.wareki(y + 1), '画面基準': rs.kcGuide ? rs.kcGuide.basisYear : (T.kcBasis || ''), '作成コーナー公開': T.kcOpen || '', '保管年数': T.filingKeep || '5年' };
    if (fp && fp.date) { o['申告期間'] = md(fp.date, true) + '〜' + (fp.dateEnd ? md(fp.dateEnd, fp.dateEnd.slice(0, 4) !== fp.date.slice(0, 4)) : ''); o['申告期限'] = fp.dateEnd ? md(fp.dateEnd, true) : ''; o['申告開始'] = md(fp.date, true); }
    const p8 = (rs.rules || []).find((r) => r.id === 'P-008'); if (p8 && p8.params && p8.params.minimum) o['家内労働者の最低額'] = (p8.params.minimum / 10000) + '万円';
    if (os && os.date) o['ワンストップ期限'] = md(os.date, true);
    if (rk && rk.date) o['領収書の保管期限'] = md(rk.date, true);
    return o;
  }
  function fill(year, text) { if (text == null) return text; const t = String(text); if (t.indexOf('{{') < 0) return t; const v = vars(year); return t.replace(/\{\{([^}]+)\}\}/g, (m, k) => (k in v ? v[k] : m)); }
  SN.rules = { register, get, years, rule, source, missing, fill, vars };
})(typeof globalThis !== 'undefined' ? globalThis : this);
