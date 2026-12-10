/* 計算: 公的年金等控除 → 年金の雑所得 → 総所得金額等、セルフメディケーション税制、事業の集計（収支内訳書の欄） */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const R = () => SN.rules;
  // 12月31日の年齢で65歳以上か（生まれた年だけで判定。12月31日時点の年齢は「年−生まれた年」）
  function age65(year, birthYear) { if (!birthYear) return null; return year - birthYear >= 65; }
  // 公的年金等控除額（P-004）
  function pensionDeduction(year, income, isOver65, otherIncome) {
    const rule = R().rule(year, 'P-004'); if (!rule) return null;
    const p = rule.params; const tb = p.tables[isOver65 ? '65+' : 'under65'];
    const col = otherIncome <= p.otherIncomeColumns[0] ? 0 : otherIncome <= p.otherIncomeColumns[1] ? 1 : 2;
    const row = tb.find((r) => r.upTo == null || income <= r.upTo);
    return row.fixed ? row.fixed[col] : income * row.rate + row.add[col];
  }
  // 年金の雑所得 → { level, income, deduction, zatsu, text, sources }
  function pensionIncome(year, v, filerId) {
    const f = SN.model.filing(v, year, filerId, false); const rule = R().rule(year, 'P-004');
    if (!rule) return Object.assign({ level: '要確認' }, R().missing(year));
    const src = rule.sources.map((k) => R().source(year, k));
    const slips = f ? f.pension.filter((n) => n.paid != null) : [];
    if (!slips.length) return { level: '要確認', text: '年金の源泉徴収票の「支払金額」を入れると計算します。', sources: src };
    const p = SN.model.person(v, filerId); const o65 = age65(year, p && p.birthYear);
    if (o65 == null) return { level: '要確認', text: '生まれた年を「人と設定」に入れると、65歳以上かどうかで計算します。', sources: src };
    const income = slips.reduce((a, n) => a + n.paid, 0);
    const other = otherIncomeTotal(year, f);
    const ded = Math.min(income, pensionDeduction(year, income, o65, other));
    const zatsu = Math.max(0, Math.floor(income - ded));
    return { level: '目安', income, deduction: ded, zatsu, over65: o65, otherIncome: other, text: '年金の収入 ' + SN.util.yen(income) + ' − 公的年金等控除 ' + SN.util.yen(Math.floor(ded)) + '（' + (o65 ? '65歳以上' : '65歳未満') + '）＝ 年金の所得 ' + SN.util.yen(zatsu), sources: src, rule };
  }
  // ---- 給与（パート・再雇用など）: 給与所得の源泉徴収票の「支払金額」→ 給与所得（N-009。2枚以上は合計してから表に当てる）
  function salaryShotokuOf(year, total) {
    const r = R().rule(year, 'N-009'); if (!r || total == null) return null; const p = r.params;
    for (const row of p.special) { const [upTo, kind, val] = row; if (total < upTo) return kind === 'flat' ? val : kind === 'minus' ? Math.max(0, total - val) : 0; }  // zero: 「なし」
    const a = total < p.round4000Below ? Math.floor(total / 4000) * 4000 : total;
    for (const row of p.table) { const [upTo, kind, x, y] = row; if (upTo == null || total <= upTo) { const ded = kind === 'fixed' ? x : a * x + y; return Math.max(0, Math.floor(a - ded)); } }
    return null;
  }
  function salaryCalc(year, f) {
    const list = (f && f.salaries) || []; const rows = list.filter((x) => x.paid != null);
    if (!rows.length) return { has: false, paid: 0, shotoku: f && f.salaryIncome ? f.salaryIncome : 0, withheld: 0, socialIns: 0, manual: !!(f && f.salaryIncome) };
    const paid = rows.reduce((a, x) => a + x.paid, 0);
    const fromSlip = rows.length === 1 && rows[0].afterDed != null ? rows[0].afterDed : null;
    const calc = salaryShotokuOf(year, paid);
    const r = R().rule(year, 'N-009');
    return { has: true, paid, shotoku: fromSlip != null ? fromSlip : calc, calc, fromSlip, withheld: rows.reduce((a, x) => a + (x.withheld || 0), 0), socialIns: rows.reduce((a, x) => a + (x.socialIns || 0), 0),
      noNencho: rows.some((x) => x.nencho === 'none'), count: rows.length, level: fromSlip != null ? '確定' : '目安', sources: r ? r.sources.map((k) => R().source(year, k)) : [] };
  }
  // ---- 雑所得（業務）: シルバー人材センターの配分金・業務委託など。収入 − 必要経費
  function zatsuWorkCalc(year, f) {
    const list = ((f && f.zatsuWork) || []).filter((x) => x.income != null);
    const p8 = (R().rule(year, 'P-008') || { params: { minimum: 690000 } }).params;
    let income = 0, expense = 0, withheld = 0; const notes = [];
    const sal = salaryCalc(year, f); const salPaid = sal.has ? sal.paid : 0; const salDed = sal.has && sal.shotoku != null ? Math.max(0, sal.paid - sal.shotoku) : 0;
    for (const x of list) {
      let ex = x.expense || 0;
      if ((x.kind === 'silver' || x.kind === 'kanai') && x.useMin) {
        const who = x.payer || (x.kind === 'silver' ? 'シルバー人材センター' : '家内労働');
        if (salPaid >= p8.minimum) notes.push(who + ': 給与の収入が最低額（' + SN.util.yen(p8.minimum) + '）以上のため、必要経費の特例は使えません（実際の必要経費で計算）。');
        else {
          const floor = Math.min(x.income, Math.max(0, p8.minimum - salDed));
          if (ex < floor) { ex = floor; notes.push(who + ': 必要経費を特例の最低額 ' + SN.util.yen(floor) + ' で計算' + (salPaid ? '（給与があるため ' + SN.util.yen(p8.minimum) + ' − 給与所得控除額 ' + SN.util.yen(salDed) + '）' : '') + '（要確認）。'); }
        }
      }
      income += x.income; expense += ex; withheld += x.withheld || 0;
    }
    return { has: list.length > 0, income, expense, shotoku: Math.max(0, income - expense), withheld, notes };
  }
  // ---- 所得金額調整控除（給与と年金の両方がある人。P-006）
  function chosei(year, salaryShotoku, pensionZatsu) {
    const r = R().rule(year, 'P-006'); if (!r || !salaryShotoku || !pensionZatsu) return 0; const c = r.params.cap;
    return Math.max(0, Math.min(salaryShotoku, c) + Math.min(pensionZatsu, c) - r.params.base);
  }
  function businessIncome(f) { if (!f || !f.business) return 0; const b = businessTotals(f.business); return b.line['21']; }
  // 年金以外の合計所得金額（このノートで分かる範囲）
  function otherIncomeTotal(year, f) { if (!f) return 0; const sc = salaryCalc(year, f); return (f.otherIncome || 0) + (sc.shotoku || 0) + zatsuWorkCalc(year, f).shotoku + Math.max(0, businessIncome(f)); }
  // 総所得金額等の目安（P-005）
  function sogo(year, v, filerId) {
    const f = SN.model.filing(v, year, filerId, false); const rule = R().rule(year, 'P-005');
    const src = rule ? rule.sources.map((k) => R().source(year, k)) : [];
    if (!f) return { level: '要確認', value: null, text: '', sources: src };
    if (f.sogo != null && f.sogoManual) return { level: '手入力', value: f.sogo, text: '自分で入れた額: ' + SN.util.yen(f.sogo), sources: src };
    const parts = []; let total = 0; let unknown = false;
    if (f.profile.pension) { const pi = pensionIncome(year, v, filerId); if (pi.zatsu == null) unknown = true; else { total += pi.zatsu; parts.push('年金の所得 ' + SN.util.yen(pi.zatsu)); } }
    if (f.business) { const b = businessIncome(f); total += b; parts.push('事業の所得 ' + SN.util.yen(b)); }
    const sc = salaryCalc(year, f);
    if (sc.shotoku) { let sv = sc.shotoku; const pz = f.profile.pension ? (pensionIncome(year, v, filerId).zatsu || 0) : 0; const ch = chosei(year, sv, pz); sv -= ch; total += sv; parts.push('給与の所得 ' + SN.util.yen(sv) + (ch ? '（所得金額調整控除 ' + SN.util.yen(ch) + ' を引いた後）' : '')); }
    const zw = zatsuWorkCalc(year, f); if (zw.has) { total += zw.shotoku; parts.push('仕事の雑所得 ' + SN.util.yen(zw.shotoku)); }
    if (f.otherIncome) { total += f.otherIncome; parts.push('その他の所得 ' + SN.util.yen(f.otherIncome)); }
    if (unknown || !parts.length) return { level: '要確認', value: null, text: unknown ? '年金の所得が計算できないため、まだ出せません。' : '収入を入れると計算します。', sources: src };
    return { level: '目安', value: Math.max(0, total), text: parts.join(' ＋ ') + ' ＝ ' + SN.util.yen(Math.max(0, total)), sources: src, unsure: rule && rule.unsure };
  }
  // セルフメディケーション税制（S-001）
  function selfmed(year, f) {
    const rule = R().rule(year, 'S-001'); if (!rule) return Object.assign({ level: '要確認' }, R().missing(year));
    const list = (f && f.selfmed) || [];
    const paid = list.reduce((a, x) => a + (x.paid || 0), 0), reimb = list.reduce((a, x) => a + Math.min(x.reimbursed || 0, x.paid || 0), 0);
    const net = Math.max(0, paid - reimb); const ded = Math.min(rule.params.max, Math.max(0, net - rule.params.floor));
    return { level: list.length ? '確定' : '要確認', paid, reimbursed: reimb, net, deduction: ded, text: '（購入額 ' + SN.util.yen(paid) + ' − 補填 ' + SN.util.yen(reimb) + '）− 12,000円 ＝ ' + SN.util.yen(ded) + '（最高 88,000円）', sources: rule.sources.map((k) => R().source(year, k)) };
  }
  // ---- 事業（個人事業）の集計: 科目 → 収支内訳書の欄
  function lineRule(year) { const r = R().rule(year, 'B-001') || R().rule(R().years().slice(-1)[0], 'B-001'); return r ? r.params : { lines: [], freeSlots: [] }; }
  const norm = (s) => String(s || '').replace(/[\s　（）()]/g, '');
  function lineOf(account, params) {
    const a = norm(account);
    for (const [id, mark, label, names] of params.lines) if (names.some((n) => norm(n) === a) || norm(label) === a) return id;
    for (const [id, mark, label, names] of params.lines) if (names.some((n) => n.length >= 2 && a.includes(norm(n)))) return id;
    return null;
  }
  function businessTotals(b, year) {
    const params = lineRule(year || 2026); const line = {}; const free = []; const unsure = [];
    const add = (id, amt) => { line[id] = (line[id] || 0) + amt; };
    for (const x of b.income || []) { const id = lineOf(x.account, params); if (id === '1' || id === '2' || id === '3') add(id, x.amount); else { add('3', x.amount); unsure.push('収入「' + x.account + '」を「③その他の収入」に入れました'); } }
    for (const x of b.expenses || []) {
      let id = (b.map && b.map[x.account]) || lineOf(x.account, params);
      if (id && !['1', '2', '3'].includes(id)) { add(id, x.amount); continue; }
      const slot = free.find((s) => s.account === x.account);
      if (slot) slot.amount += x.amount; else if (free.length < params.freeSlots.length) free.push({ mark: params.freeSlots[free.length], account: x.account, amount: x.amount });
      else { add('re', x.amount); unsure.push('経費「' + x.account + '」は空き欄が足りないので「雑費」に入れました'); }
    }
    const L = (k) => line[k] || 0;
    line['4'] = L('1') + L('2') + L('3');
    line['7'] = L('5') + L('6'); line['9'] = L('7') - L('8'); line['10'] = L('4') - L('9');
    const others = ['i', 'ro', 'ha', 'ni', 'ho', 'he', 'to', 'chi', 'ri', 'nu', 'ru', 're'].reduce((a, k) => a + L(k), 0) + free.reduce((a, s) => a + s.amount, 0);
    line['17'] = others;
    line['18'] = L('11') + L('12') + L('13') + L('14') + L('15') + L('16') + others;
    line['19'] = L('10') - L('18'); line['20'] = b.jusenja || 0; line['21'] = L('19') - L('20');
    if (L('6') && !L('5') && !L('8')) unsure.push('仕入があります。年の初めと終わりの在庫（棚卸）を入れていないので、⑤⑧は0円のままです（要確認）');
    return { line, free, unsure, params };
  }
  SN.tax = { age65, pensionDeduction, pensionIncome, otherIncomeTotal, salaryShotokuOf, salaryCalc, zatsuWorkCalc, chosei, sogo, selfmed, lineOf, businessTotals };
})(typeof globalThis !== 'undefined' ? globalThis : this);
