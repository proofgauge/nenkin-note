/* 医療費の集計と、国税庁「医療費集計フォーム Ver.3.1」への書き出し・読み込み */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const FORM = { version: '3.1', sheet: '医療費集計フォーム', firstRow: 9, lastRow: 1003, maxRows: 995, nameMax: 10, payeeMax: 20, amountMax: 999999999, check: '該当する', cols: { patient: 'B', payee: 'C', treat: 'D', drug: 'E', care: 'F', other: 'G', paid: 'H', reimbursed: 'I', date: 'J' } };
  const CATS = ['treat', 'drug', 'care', 'other'];
  // 記録 → 書き出す行。まとめ方: 人×支払先×区分（補填のある領収書はまとめない / M-002）。通院費は人×交通機関で「その他の医療費」
  function formRows(v, year, filerId, opts) {
    opts = opts || {}; const group = opts.group !== false;
    const f = SN.model.filing(v, year, filerId, false); const warnings = []; const excluded = [];
    if (!f) return { rows: [], warnings, excluded };
    const nameOf = (pid) => { const p = SN.model.person(v, pid); return p ? (p.name || p.label) : '（不明）'; };
    const rows = [], idx = new Map();
    const push = (r, key) => {
      if (group && key && idx.has(key)) { const g = idx.get(key); g.paid += r.paid; if (g.date !== r.date) g.date = null; g.count++; return; }
      const row = Object.assign({ count: 1 }, r); rows.push(row); if (group && key) idx.set(key, row);
    };
    for (const m of f.medical) {
      const cats = {}; CATS.forEach((c) => { cats[c] = !!m.cats[c]; });
      const reimb = Math.min(m.reimbursed || 0, m.paid);
      if ((m.reimbursed || 0) > m.paid) warnings.push('補填される金額が支払額より多い領収書があります（' + m.payee + '）。支払額までで書き出します（M-002）');
      const r = { patient: nameOf(m.patient), payee: m.payee, cats, paid: m.paid, reimbursed: reimb, date: m.date };
      push(r, reimb ? null : [m.patient, m.payee, CATS.filter((c) => cats[c]).join('+')].join('|'));
    }
    for (const t of f.transport) {
      if (t.mode === 'taxi' && !t.taxiNecessary) { excluded.push(t); continue; }
      const r = { patient: nameOf(t.patient), payee: t.carrier || '通院の交通費', cats: { treat: false, drug: false, care: false, other: true }, paid: SN.model.fareTotal(t), reimbursed: 0, date: t.date };
      push(r, [t.patient, 'T', r.payee].join('|'));
    }
    if (excluded.length) warnings.push('タクシー代 ' + excluded.length + '件は書き出していません。公共交通機関が利用できなかった場合だけ対象です（M-004）。該当する場合は「公共交通機関が使えなかった」に印を付けてください');
    for (const r of rows) {
      if (SN.util.chars(r.patient) > FORM.nameMax) { warnings.push('医療を受けた人「' + r.patient + '」が10文字を超えるので、10文字に切りました'); r.patient = SN.util.truncChars(r.patient, FORM.nameMax); }
      if (SN.util.chars(r.payee) > FORM.payeeMax) { warnings.push('名称「' + r.payee + '」が20文字を超えるので、20文字に切りました'); r.payee = SN.util.truncChars(r.payee, FORM.payeeMax); }
      if (r.paid > FORM.amountMax) throw new Error('金額が9桁を超えています: ' + r.payee);
    }
    rows.sort((a, b) => (a.patient + a.payee).localeCompare(b.patient + b.payee, 'ja') || String(a.date || '').localeCompare(String(b.date || '')));
    if (rows.length > FORM.maxRows) throw new Error('書き出す行が ' + rows.length + ' 行あり、フォームの上限 995 行を超えます。「まとめる」を選んでください');
    return { rows, warnings, excluded };
  }
  function totals(v, year, filerId) {
    const { rows, excluded } = formRows(v, year, filerId, { group: true });
    const paid = rows.reduce((a, r) => a + r.paid, 0), reimbursed = rows.reduce((a, r) => a + r.reimbursed, 0);
    const byPatient = {}; for (const r of rows) byPatient[r.patient] = (byPatient[r.patient] || 0) + r.paid - r.reimbursed;
    return { paid, reimbursed, net: paid - reimbursed, byPatient, excludedCount: excluded.length, rows: rows.length };
  }
  // M-001: 医療費控除の額。総所得金額等が分からないときは要確認
  function deduction(year, net, sogo) {
    const rule = SN.rules.rule(year, 'M-001'); if (!rule) return SN.rules.missing(year);
    const P = rule.params; const src = rule.sources.map((k) => SN.rules.source(year, k));
    if (sogo == null || sogo === '') return { level: '要確認', net, text: '引く額は「10万円」か「所得の5%」のどちらか小さい方です。所得を入れると計算します（年金だけの人は、年金の収入から決まった額を引いた「年金の所得」）。', sources: src, rule };
    const s = SN.util.parseYen(sogo); if (s == null) return { level: '要確認', net, text: '総所得金額等が数字ではありません', sources: src, rule };
    const floor = s < P.lowIncomeLimit ? Math.floor(s * P.lowIncomeRate) : P.floor;
    const ded = Math.max(0, Math.min(P.max, net - floor));
    return { level: s < P.lowIncomeLimit ? '目安' : '確定', net, floor, deduction: ded, text: '（医療費 ' + SN.util.yen(net) + '）−（' + (s < P.lowIncomeLimit ? '所得の5% ' : '') + SN.util.yen(floor) + '）＝ 医療費控除 ' + SN.util.yen(ded) + (s < P.lowIncomeLimit ? '（5%の1円未満は切り捨てた参考値）' : ''), sources: src, rule };
  }
  // ---- xlsx 書き出し（国税庁のひな形の入力欄だけを書き換える）
  const b64 = (s) => { const bin = (typeof atob === 'function') ? atob(s) : Buffer.from(s, 'base64').toString('binary'); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  function buildXLSX(template, rows) {
    if (!template || !template.files) throw new Error('医療費集計フォームのひな形が入っていません');
    if (rows.length > FORM.maxRows) throw new Error('995行を超えています');
    const X = SN.xlsx; const T = template.files;
    let sst = T['xl/sharedStrings.xml'].t, sheet = T['xl/worksheets/sheet1.xml'].t, wb = T['xl/workbook.xml'].t;
    const list = X.parseSST(sst); const index = new Map(list.map((s, i) => [s, i]));
    const add = [];
    const si = (s) => { if (index.has(s)) return index.get(s); const i = list.length + add.length; add.push(s); index.set(s, i); return i; };
    const checkIdx = si(FORM.check);
    const cells = new Map(); let refs = 0;
    rows.forEach((r, k) => {
      const n = FORM.firstRow + k; const C = FORM.cols;
      cells.set(C.patient + n, { s: si(r.patient) }); cells.set(C.payee + n, { s: si(r.payee) });
      for (const c of CATS) if (r.cats[c]) cells.set(C[c] + n, { s: checkIdx });
      cells.set(C.paid + n, { n: r.paid }); if (r.reimbursed) cells.set(C.reimbursed + n, { n: r.reimbursed });
      if (r.date) cells.set(C.date + n, { n: SN.util.isoToSerial(r.date) });
      refs += 2 + CATS.filter((c) => r.cats[c]).length;
    });
    // 支払年月日: 様式の J 列は「文字列」書式。国税庁の入力例（ご利用に当たって K25）と同じく日付のシリアル値を入れ、
    // 表示用に J 列の書式を複製して日付書式（組み込み 14）にした書式を1つ足す
    let styles = T['xl/styles.xml'].t; let dateStyle = null;
    if (rows.some((r) => r.date)) {
      const js = (sheet.match(/<c r="J9" s="(\d+)"\/>/) || [])[1];
      const m = styles.match(/<cellXfs count="(\d+)">([\s\S]*?)<\/cellXfs>/);
      const xfs = m ? m[2].match(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) : null;
      if (!js || !xfs || xfs.length !== +m[1]) throw new Error('ひな形の書式が想定と違います');
      dateStyle = xfs.length;
      const clone = xfs[+js].replace(/numFmtId="\d+"/, 'numFmtId="14"');
      styles = styles.replace(m[0], '<cellXfs count="' + (xfs.length + 1) + '">' + m[2] + clone + '</cellXfs>');
    }
    let hit = 0;
    sheet = sheet.replace(/<c r="([B-J])(\d+)" s="(\d+)"\/>/g, (all, col, row, s) => {
      const v = cells.get(col + row); if (!v) return all; hit++;
      return v.s != null ? '<c r="' + col + row + '" s="' + s + '" t="s"><v>' + v.s + '</v></c>' : '<c r="' + col + row + '" s="' + (col === 'J' && dateStyle != null ? dateStyle : s) + '"><v>' + v.n + '</v></c>';
    });
    if (hit !== cells.size) throw new Error('ひな形の入力欄が想定と違います（' + hit + '/' + cells.size + '）。様式の版を確認してください');
    const sumP = rows.reduce((a, r) => a + r.paid, 0), sumR = rows.reduce((a, r) => a + r.reimbursed, 0);
    // 合計欄（数式）の表示用の値。開いたときに再計算もさせる
    sheet = sheet.replace(/(<c r="C3" s="\d+") t="str">(<f>[^<]*<\/f>)<v\/><\/c>/, (a, h, fml) => sumP ? h + '>' + fml + '<v>' + sumP + '</v></c>' : a)
      .replace(/(<c r="C4" s="\d+") t="str">(<f>[^<]*<\/f>)<v\/><\/c>/, (a, h, fml) => sumR ? h + '>' + fml + '<v>' + sumR + '</v></c>' : a);
    wb = wb.replace(/<calcPr ([^>]*?)\/>/, (a, attrs) => /fullCalcOnLoad/.test(attrs) ? a : '<calcPr ' + attrs + ' fullCalcOnLoad="1"/>');
    const total = (sst.match(/count="(\d+)"/) || [0, 0])[1];
    sst = sst.replace(/<sst ([^>]*?)count="\d+" uniqueCount="\d+">/, (a, pre) => '<sst ' + pre + 'count="' + (+total + refs) + '" uniqueCount="' + (list.length + add.length) + '">')
      .replace('</sst>', add.map((s) => '<si><t xml:space="preserve">' + X.xmlEsc(s) + '</t></si>').join('') + '</sst>');
    const out = template.order.map((name) => {
      let d = T[name].t != null ? T[name].t : b64(T[name].b);
      if (name === 'xl/sharedStrings.xml') d = sst; if (name === 'xl/worksheets/sheet1.xml') d = sheet; if (name === 'xl/workbook.xml') d = wb; if (name === 'xl/styles.xml') d = styles;
      return { name, data: d };
    });
    return SN.zip.zip(out);
  }
  // ---- 読み込み（去年の医療費集計フォームや、自分で入力した集計フォーム）
  async function parseForm(u8) {
    const wbk = await SN.xlsx.readWorkbook(u8);
    const sh = wbk.sheets.find((s) => s.name === FORM.sheet) || wbk.sheets.find((s) => /^医療費集計フォーム/.test(String(s.cells.A1 || '')));
    if (!sh) throw new Error('国税庁の「医療費集計フォーム」ではないようです（シート名「医療費集計フォーム」が見つかりません）。ふつうの表なら「貼り付け・CSV」から読み込んでください');
    const version = String(sh.cells.A1 || '').replace(/^医療費集計フォーム\s*/, '').trim();
    const rows = [], errors = [];
    for (let n = FORM.firstRow; n <= FORM.lastRow; n++) {
      const C = FORM.cols; const g = (k) => sh.cells[C[k] + n];
      if (g('patient') == null && g('payee') == null && g('paid') == null) continue;
      const cats = {}; CATS.forEach((c) => { if (g(c) === FORM.check) cats[c] = true; });
      const paid = typeof g('paid') === 'number' ? g('paid') : SN.util.parseYen(g('paid'));
      const reimb = g('reimbursed') == null ? 0 : (typeof g('reimbursed') === 'number' ? g('reimbursed') : SN.util.parseYen(g('reimbursed')));
      const date = g('date') == null ? null : SN.util.parseDate(g('date'));
      if (paid == null) { errors.push(n + '行目: 金額が読めません'); continue; }
      rows.push({ line: n, patientName: String(g('patient') || ''), payee: String(g('payee') || ''), cats, paid, reimbursed: reimb || 0, date });
    }
    return { version, rows, errors };
  }
  SN.medical = { FORM, formRows, totals, deduction, buildXLSX, parseForm };
})(typeof globalThis !== 'undefined' ? globalThis : this);
