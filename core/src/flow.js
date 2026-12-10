/* 年末調整で済む物・確定申告が要る物の振り分け（規則ファイルの flow を使う） */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const ROUTE = { kakutei: '確定申告', nencho: '年末調整', depends: '場合による', pension: '年金の人', onestop: 'ワンストップ特例' };
  // a = { work: 'salary'|'pension'|'both'|'none', pensionIncome, otherIncome, iryou, furusato(件数), housing: 'first'|'later'|'', hoken, fuyou, other20 }
  function decide(year, a) {
    const rs = SN.rules.get(year); if (!rs) return Object.assign({ verdict: '要確認', items: [] }, SN.rules.missing(year));
    const F = (id) => rs.flow.find((x) => x.id === id);
    const srcs = (ids) => ids.map((k) => SN.rules.source(year, k)).filter(Boolean);
    const salary = a.work === 'salary' || a.work === 'both', pension = a.work === 'pension' || a.work === 'both';
    const items = [];
    const put = (id, label, route, extra) => { const fl = F(id); items.push({ id, label: label || fl.label, route, routeLabel: ROUTE[route], text: (extra ? extra + ' ' : '') + fl.text, sources: srcs(fl.sources) }); };
    const needK = []; // 確定申告が必要（または出すと得）な理由
    if (a.iryou) { put('iryou', null, 'kakutei'); needK.push('医療費控除'); }
    if (a.housing === 'first') { put('housing1', '住宅ローン控除（1年目）', 'kakutei'); needK.push('住宅ローン控除1年目'); }
    if (a.other20) { put('other20', '給与・年金のほかの所得', 'kakutei'); needK.push('ほかの所得'); }
    if (a.housing === 'later') put('housing2', '住宅ローン控除（2年目以降）', salary ? 'nencho' : 'kakutei', salary ? '' : '給与がない人は確定申告で受けます。');
    if (a.hoken) put('hoken', '生命保険料・地震保険料の控除', salary ? 'nencho' : 'kakutei', salary ? '' : '年金だけの人は年末調整がないので確定申告で入れます。');
    if (a.fuyou) put('fuyou', '扶養・配偶者の控除', salary ? 'nencho' : 'kakutei', salary ? '' : '年金だけの人は、年金の「扶養親族等申告書」に書いた分は源泉徴収に反映されます。それ以外は確定申告で。');
    const fz = +a.furusato || 0;
    if (fz > 0) {
      const toK = needK.length > 0 || fz > 5 || !salary || a.work === 'both';
      put('furusato', 'ふるさと納税（' + fz + '団体）', toK ? 'kakutei' : 'onestop', toK ? (needK.length ? '今回は確定申告をするので、' : fz > 5 ? '6団体以上なので、' : '') + 'ワンストップ特例は使えません。' : '');
    }
    const reasons = []; let verdict;
    if (pension) {
      put('pension', '年金', 'pension');
      const P = (SN.rules.rule(year, 'P-001') || {}).params || {};
      const pi = a.pensionIncome == null || a.pensionIncome === '' ? null : SN.util.parseYen(a.pensionIncome);
      const oi = a.otherIncome == null || a.otherIncome === '' ? null : SN.util.parseYen(a.otherIncome);
      if (a.work === 'both') { verdict = '要確認'; reasons.push('給与と年金の両方がある人は、給与の年末調整とは別に確定申告が必要になる場合があります。国税庁 No.1900 の条件で確かめてください。'); }
      else if (pi == null || oi == null) { verdict = '要確認'; reasons.push('年金の収入（源泉徴収票の「支払金額」）と、年金以外の所得を入れると、申告不要制度に当てはまるか判定します。'); }
      else if (pi <= P.pensionMax && oi <= P.otherIncomeMax) { verdict = needK.length || fz || a.hoken || a.fuyou || a.housing ? '出すと戻る可能性' : '不要'; reasons.push('年金の収入が400万円以下、年金以外の所得が20万円以下なので、所得税の確定申告は不要です（申告不要制度）。' + (verdict !== '不要' ? 'ただし、' + (needK.concat(fz ? ['ふるさと納税'] : [], a.hoken ? ['保険料控除'] : []).join('・') || '控除') + 'で税金を戻すには申告が必要です。' : '') + '住民税の申告が必要な場合があります（お住まいの市区町村で要確認）。'); }
      else { verdict = '必要'; reasons.push(pi > P.pensionMax ? '年金の収入が400万円を超えるので、確定申告が必要です。' : '年金以外の所得が20万円を超えるので、確定申告が必要です。'); }
    } else if (salary) {
      if (needK.length) { verdict = needK.includes('ほかの所得') ? '必要' : '出すと戻る可能性'; reasons.push(needK.join('・') + 'は年末調整では受けられないので、確定申告が必要です。'); }
      else { verdict = '年末調整で済む'; reasons.push('選んだ項目は年末調整で済みます（勤め先に申告書を出してください）。'); }
    } else { verdict = '要確認'; reasons.push('給与も年金もない場合は、事業などの所得によって変わります。国税庁の案内で確かめてください。'); }
    const sources = [SN.rules.source(year, 'NTA-NENCHO-KAKUTEI'), SN.rules.source(year, 'NTA-1900'), pension ? SN.rules.source(year, 'NTA-FUYOU') : null].filter(Boolean);
    return { verdict, reasons, items, sources, ruleSet: rs.ruleSetId };
  }
  SN.flow = { decide, ROUTE };
})(typeof globalThis !== 'undefined' ? globalThis : this);
