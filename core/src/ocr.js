/* 写真の読み取り結果（明細ノートの読み取り係 meisai-ocr の JSON）から、領収書1枚ずつの候補を作る。
 * 候補は「1件ずつ確かめる」画面で、本人が直してから入れる（ここでは決めつけない）。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const U = () => SN.util;
  const TOTAL = /(合計|領収金額|領収額|ご請求額|請求額|お支払(い)?(金)?額|負担額|今回(お)?支払|お預り?金額?|小計)/;
  const PAYEE = /(病院|医院|クリニック|診療所|歯科|薬局|ドラッグ|調剤|整骨|接骨|眼科|内科|外科|皮膚科|耳鼻|医療センター|デイサービス|訪問看護|介護)/;
  const yenIn = (t) => { const m = U().toHalf(t).replace(/[＊*]+/g, ' ').match(/[¥￥]?\s*(\d{1,3}(?:,\d{3})+|\d+)\s*円?/g); return m ? m.map((x) => U().parseYen(x.replace(/[^\d,]/g, ''))).filter((n) => n != null) : []; };
  function isOcr(obj) { return obj && obj.format === 'meisai-ocr' && Array.isArray(obj.files); }
  // 1ページ → 候補
  function guessPage(lines, year) {
    const texts = lines.map((l) => String(l.text || ''));
    let date = null;
    for (const t of texts) { const m = U().toHalf(t).match(/(令和|R|平成|H)?\s*\d{1,4}\s*[\/\-.年]\s*\d{1,2}\s*[\/\-.月]\s*\d{1,2}\s*日?/); if (m) { const d = U().parseDate(m[0].replace(/\s/g, ''), year); if (d) { date = d; break; } } }
    let paid = null, paidWhy = '';
    for (const t of texts) if (TOTAL.test(t) && !/小計/.test(t)) { const ns = yenIn(t); if (ns.length) { paid = ns[ns.length - 1]; paidWhy = t; break; } }
    if (paid == null) for (const t of texts) if (/小計/.test(t)) { const ns = yenIn(t); if (ns.length) { paid = ns[ns.length - 1]; paidWhy = t; break; } }
    if (paid == null) { const all = []; texts.forEach((t) => { if (/[円¥￥]/.test(t)) yenIn(t).forEach((n) => all.push(n)); }); if (all.length) { paid = Math.max.apply(null, all); paidWhy = '（いちばん大きい金額）'; } }
    let payee = texts.find((t) => PAYEE.test(t)) || '';
    payee = payee.replace(/(領収書|領収証|御中|様)/g, '').replace(/[\s　]+/g, ' ').trim().slice(0, 40);
    let patient = '';
    for (const t of texts) { const m = t.match(/([^\s　:：]{1,10}(?:[ 　][^\s　:：]{1,10})?)\s*様/); if (m && !/お客/.test(m[1])) { patient = m[1]; break; } }
    const cat = SN.importer ? SN.importer.guessCategory(payee) : null;
    return { date, paid, paidWhy, payee, patientName: patient, cats: cat ? [cat] : null, catGuessed: true };
  }
  // 読み取り結果ファイル → [{ thumb, name, lines, cand }]
  function candidates(obj, year) {
    const out = [];
    for (const f of obj.files || []) {
      if (f.error) { out.push({ name: f.name, error: f.error, lines: [], thumb: null, cand: null }); continue; }
      (f.pages || []).forEach((p, i) => { const lines = (p.lines || []).map((l) => String(l.text || '')); out.push({ name: f.name + (f.pages.length > 1 ? '（' + (i + 1) + 'ページ）' : ''), thumb: typeof p.thumb === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p.thumb) ? p.thumb : null, lines, cand: guessPage(p.lines || [], year) }); });
    }
    return out;
  }
  SN.ocr = { isOcr, guessPage, candidates };
})(typeof globalThis !== 'undefined' ? globalThis : this);
