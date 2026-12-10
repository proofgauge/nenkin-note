/* 国の様式・作成コーナー用の印刷物
 *  - セルフメディケーション税制の明細書: 国税庁の様式（画像）に、入れた内容を重ねて印刷（国税庁の様式を加工。NOTICE.md）
 *  - 作成コーナーの入力順ガイド: 国税庁の入力例（令和7年分）の順番に、あなたの数字を添える
 *  - 収支内訳書の転記メモ: 国税庁の様式ではない、このノートの書き出し */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const U = () => SN.util;
  const E = (s) => SN.util.esc(s);
  // ---- セルフメディケーション税制の明細書（様式の画像 2481×3508 を基準にした位置）
  const W = 2481, H = 3508;
  const ROWS_Y = [1139, 1221, 1304, 1388, 1472, 1554, 1638, 1721, 1806, 1889, 1972, 2057, 2140, 2224, 2307, 2391, 2475, 2558, 2640];
  const COLS = { payee: [145, 718], drug: [721, 1564], paid: [1569, 1919], reimb: [1924, 2276] };
  const EFFORT = { kenshin: ['健康診査', 605, 607], tokutei: ['特定健康診査', 605, 652], yobou: ['予防接種', 988, 607], gan: ['がん検診', 988, 652], teiki: ['定期健康診断', 1295, 607], other: ['その他', 1295, 652] };
  const pct = (x, total) => (100 * x / total).toFixed(3) + '%';
  function box(x0, y0, x1, y1, text, cls) { return '<div class="' + (cls || 't') + '" style="left:' + pct(x0, W) + ';top:' + pct(y0, H) + ';width:' + pct(x1 - x0, W) + ';height:' + pct(y1 - y0, H) + '">' + E(text) + '</div>'; }
  // 支払先ごとにまとめる（様式の見出しに「薬局などの支払先の名称」ごとにまとめて記入できる、とある）
  function selfmedRows(list) {
    const by = new Map();
    for (const x of list) { const k = x.payee || '（支払先なし）'; const g = by.get(k) || { payee: k, drugs: [], paid: 0, reimb: 0 }; if (x.drug && !g.drugs.includes(x.drug)) g.drugs.push(x.drug); g.paid += x.paid || 0; g.reimb += Math.min(x.reimbursed || 0, x.paid || 0); by.set(k, g); }
    return [...by.values()].map((g) => ({ payee: g.payee, drug: g.drugs.length > 2 ? g.drugs.slice(0, 2).join('、') + ' ほか' + (g.drugs.length - 2) + '品' : g.drugs.join('、'), paid: g.paid, reimb: g.reimb }));
  }
  function selfmedPages(v, year, filerId, img) {
    const f = SN.model.filing(v, year, filerId, false); const p = SN.model.person(v, filerId);
    const rows = selfmedRows((f && f.selfmed) || []); const calc = SN.tax.selfmed(year, f);
    const chunks = []; for (let i = 0; i < Math.max(1, rows.length); i += 18) chunks.push(rows.slice(i, i + 18));
    const n = (x) => Number(x).toLocaleString('ja-JP');
    const eff = (f && f.selfmedEffort) || { kinds: [], issuer: '' };
    return chunks.map((ch, pi) => {
      let h = '<section class="sheet"><img class="bg" alt="国税庁の様式「セルフメディケーション税制の明細書」" src="' + img + '">';
      h += box(150, 170, 650, 300, '令和' + (year - 2018), 't year');
      if (p && p.name) h += box(1420, 360, 2047, 440, p.name, 't name');
      for (const k of eff.kinds || []) if (EFFORT[k]) h += box(EFFORT[k][1] - 24, EFFORT[k][2] - 30, EFFORT[k][1] + 30, EFFORT[k][2] + 28, '✓', 't chk');
      if (eff.issuer) h += box(560, 715, 1600, 825, eff.issuer, 't');
      ch.forEach((r, i) => {
        const y0 = ROWS_Y[i], y1 = ROWS_Y[i + 1], top = i === 0 ? y0 + 22 : y0;
        h += box(COLS.payee[0] + 10, top, COLS.payee[1] - 6, y1, r.payee, 't cell') + box(COLS.drug[0] + 10, top, COLS.drug[1] - 6, y1, r.drug, 't cell');
        h += box(COLS.paid[0], top, COLS.paid[1] - 60, y1, n(r.paid), 't cell num') + (r.reimb ? box(COLS.reimb[0], top, COLS.reimb[1] - 60, y1, n(r.reimb), 't cell num') : '');
      });
      const A = ch.reduce((a, r) => a + r.paid, 0), B = ch.reduce((a, r) => a + r.reimb, 0);
      h += box(COLS.paid[0] + 60, 2680, COLS.paid[1] - 30, 2782, n(A), 't cell num') + box(COLS.reimb[0] + 60, 2680, COLS.reimb[1] - 30, 2782, n(B), 't cell num');
      if (pi === chunks.length - 1) {
        h += box(600, 2900, 960, 2979, n(calc.paid), 't cell num') + box(600, 2980, 1020, 3064, n(calc.reimbursed), 't cell num') + box(600, 3075, 1020, 3149, n(calc.net), 't cell num') + box(600, 3175, 1020, 3262, n(calc.deduction), 't cell num');
      }
      return h + '</section>';
    });
  }
  function selfmedHTML(v, year, filerId, img) {
    const pages = selfmedPages(v, year, filerId, img);
    const css = '@page{size:A4;margin:0}body{margin:0;font-family:"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif;color:#000}.bar{font:16px/1.6 sans-serif;padding:12px;background:#fff8d6;border-bottom:2px solid #b38f00}@media print{.bar{display:none}}.sheet{position:relative;width:210mm;height:297mm;overflow:hidden;page-break-after:always}.bg{position:absolute;inset:0;width:100%;height:100%}.t{position:absolute;display:flex;align-items:center;font-size:3.1mm;line-height:1.1;overflow:hidden;white-space:nowrap;color:#0a2a8a}.num{justify-content:flex-end;font-family:sans-serif}.year{justify-content:flex-end;font-size:6mm}.name{font-size:4.2mm}.chk{justify-content:center;font-size:4.5mm;font-weight:bold}';
    return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>セルフメディケーション税制の明細書（' + E(U().wareki(year)) + '分）</title><style>' + css + '</style></head><body>' +
      '<div class="bar"><b>国税庁の様式「セルフメディケーション税制の明細書」</b>に、このノートで入れた内容を重ねたものです。印刷して中身を確かめてから使ってください。<br>出典：国税庁ホームページ（https://www.nta.go.jp/taxes/shiraberu/shinkoku/yoshiki/01/shinkokusho/pdf/r04/016.pdf）を加工して作成。国税庁が作ったものではありません。納税地は空けてあります（手で書いてください）。' + (pages.length > 1 ? '<br><b>18行を超えたので ' + pages.length + ' 枚に分けました。計算（3 控除額の計算）は最後の1枚に全体の合計で書いてあります。</b>' : '') + '</div>' + pages.join('') + '</body></html>';
  }
  // ---- 作成コーナーの入力順ガイド
  function kcValues(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling(); const out = {};
    const y = (n) => n == null ? '（未入力）' : U().yen(n);
    const sel = [];
    if (f.pension.length || f.profile.pension) sel.push('「公的年金、企業年金など」にチェック');
    if (f.business) sel.push('事業の収入があるので、事業（営業等）の所得にもチェック（画面の名前は作成コーナーで確かめてください）');
    if (f.profile.salary) sel.push('給与があれば「給与」にもチェック');
    out['income-select'] = sel;
    out.pension = f.pension.map((n, i) => '源泉徴収票 ' + (i + 1) + '枚目（' + (n.issuer || '支払者') + '）: 支払金額 ' + y(n.paid) + ' ／ 源泉徴収税額 ' + y(n.withheld) + ' ／ 社会保険料の額 ' + y(n.socIns));
    const d = [];
    const direct = f.socialIns.filter((s) => s.how === 'direct' && s.amount != null);
    if (direct.length) d.push('社会保険料控除（自分で払った分）: ' + direct.map((s) => SN.model.SOCINS[s.kind] + ' ' + U().yen(s.amount)).join('、'));
    const sm = SN.tax.selfmed(year, f);
    const hasMed = f.medical.length + f.transport.length > 0;
    if (hasMed) { const t = SN.medical.totals(v, year, filerId); d.push('医療費控除: 「医療費集計フォーム」を読み込む（このノートの「国の様式」から作れます）。払った額の合計 ' + U().yen(t.paid) + '、戻るお金 ' + U().yen(t.reimbursed)); }
    if (f.selfmed.length) d.push('セルフメディケーション税制を選ぶ場合: 市販薬の合計 ' + U().yen(sm.paid) + '、戻るお金 ' + U().yen(sm.reimbursed) + '、差し引ける額の目安 ' + U().yen(sm.deduction) + '（通常の医療費控除とどちらか一方だけ）');
    out.deduct1 = d;
    if (f.business) { const b = SN.tax.businessTotals(f.business, year); out['income-input'] = ['事業: 売上 ' + U().yen(b.line['4']) + '、経費 ' + U().yen(b.line['18']) + '、所得 ' + U().yen(b.line['21']) + '（収支内訳書の作り方は作成コーナーの案内に従ってください。このノートの「転記メモ」に欄ごとの数字があります）']; }
    return out;
  }
  function kcGuideHTML(v, year, filerId) {
    const rs = SN.rules.get(year) || SN.rules.get(SN.rules.years().slice(-1)[0]); const g = rs.kcGuide; const src = rs.sources[g.basis];
    const vals = kcValues(v, year, filerId); const p = SN.model.person(v, filerId);
    let h = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>作成コーナーの入力順ガイド</title><style>body{font:18px/1.7 sans-serif;max-width:46em;margin:1em auto;padding:0 1em;color:#000}h1{font-size:26px}ol{padding-left:1.4em}li{margin:0 0 1em;padding:.4em .6em;border:2px solid #333;border-radius:8px;break-inside:avoid}li h2{font-size:20px;margin:0}.mine{background:#eef6ff;border-left:6px solid #0a4fb3;padding:.3em .6em;margin:.4em 0}.chk{font-size:22px}.note{border:2px dashed #a60;padding:.5em;background:#fff8e6}.small{font-size:14px}@media print{.noprint{display:none}}</style></head><body>';
    h += '<h1>作成コーナーの入力順ガイド（' + E(U().wareki(year)) + '分' + (p ? '・' + E(p.label) : '') + '）</h1>';
    h += '<p class="note">上から順に進み、終わった所の □ に ✓ を付けてください。<b>マイナンバー・口座番号・暗証番号は、作成コーナーの画面で直接入れます。</b>このガイドには書きません。<br>' + E(g.note) + '</p>';
    h += '<ol>';
    for (const s of g.screens) {
      h += '<li><h2><span class="chk">□</span> ' + E(s.title) + '</h2><div>' + E(s.text) + '</div>';
      const mine = vals[s.id];
      if (mine && mine.length) h += mine.map((m) => '<div class="mine">あなたの数字: ' + E(m) + '</div>').join('');
      else if (s.id === 'pension' && !(vals.pension || []).length) h += '<div class="mine">年金の源泉徴収票が無ければ、この画面はありません。</div>';
      h += '</li>';
    }
    h += '</ol><p class="small">この順番は、国税庁「' + E(src.title) + '」（' + E(src.url) + '）にもとづきます（' + E(g.basisYear) + '）。' + E(U().wareki(year)) + '分の画面の名前や順番は、作成コーナーを開いて確かめてください（要確認）。このガイドは申告ノートが作ったもので、国税庁の資料ではありません。</p></body></html>';
    return h;
  }
  // ---- 収支内訳書（一般用）の転記メモ（国税庁の様式ではない）
  function shushiMemoHTML(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false); const p = SN.model.person(v, filerId);
    const b = SN.tax.businessTotals((f && f.business) || { income: [], expenses: [] }, year);
    const L = b.line; const y = (n) => (n || 0).toLocaleString('ja-JP') + ' 円';
    const rows = [];
    for (const [id, mark, label] of b.params.lines) rows.push([mark, label, L[id] || 0]);
    const calc = [['④', '計（①＋②＋③）', L['4']], ['⑦', '小計（⑤＋⑥）', L['7']], ['⑨', '差引原価（⑦−⑧）', L['9']], ['⑩', '差引金額（④−⑨）', L['10']], ['⑰', '小計（その他の経費の合計）', L['17']], ['⑱', '経費計', L['18']], ['⑲', '専従者控除前の所得金額（⑩−⑱）', L['19']], ['⑳', '専従者控除', L['20']], ['㉑', '所得金額（⑲−⑳）', L['21']]];
    let h = '<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>収支内訳書の転記メモ</title><style>body{font:18px/1.6 sans-serif;max-width:46em;margin:1em auto;padding:0 1em}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:.3em .5em}td.n{text-align:right;font-variant-numeric:tabular-nums}.note{border:2px dashed #a60;padding:.5em;background:#fff8e6}</style></head><body>';
    h += '<h1>収支内訳書（一般用）の転記メモ（' + E(U().wareki(year)) + '分' + (p ? '・' + E(p.label) : '') + '）</h1>';
    h += '<p class="note"><b>これは国税庁の様式ではありません。</b>国税庁の「収支内訳書（一般用）」（' + E(SN.rules.source(year, 'NTA-SHUSHI-FORM').url) + '）や作成コーナーに書き写すためのメモです。欄の番号は' + E(SN.rules.fill(year, '{{画面基準}}')) + 'の様式で確かめたものです。</p>';
    h += '<table><tr><th>欄</th><th>項目</th><th>金額</th></tr>' + rows.concat(calc).filter((r) => r[2] || ['④', '⑱', '㉑'].includes(r[0])).map((r) => '<tr><td>' + E(r[0]) + '</td><td>' + E(r[1]) + '</td><td class="n">' + y(r[2]) + '</td></tr>').join('');
    for (const s of b.free) h += '<tr><td>' + E(s.mark) + '</td><td>' + E(s.account) + '（空き欄に科目名を書く）</td><td class="n">' + y(s.amount) + '</td></tr>';
    h += '</table>';
    if (b.unsure.length) h += '<h2>確かめてほしい所</h2><ul>' + b.unsure.map((u) => '<li>' + E(u) + '</li>').join('') + '</ul>';
    if (f && f.business && f.business.allocation_note) h += '<p>家の分と仕事の分の分け方（家事按分）のメモ: ' + E(f.business.allocation_note) + '</p>';
    return h + '</body></html>';
  }
  SN.forms = { selfmedRows, selfmedHTML, kcValues, kcGuideHTML, shushiMemoHTML, EFFORT };
})(typeof globalThis !== 'undefined' ? globalThis : this);
