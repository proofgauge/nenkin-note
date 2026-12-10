/* 1つのファイル（vault）に、人ごと・年ごとの記録を全部まとめる */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const U = () => SN.util;
  const SCHEMA = 1;
  const CATS = ['treat', 'drug', 'care', 'other'];
  const CAT_LABEL = { treat: '診療・治療', drug: '医薬品購入', care: '介護保険サービス', other: 'その他の医療費' };
  const MODES = ['train', 'bus', 'taxi', 'other'];
  const MODE_LABEL = { train: '電車', bus: 'バス', taxi: 'タクシー', other: 'その他の公共交通機関' };
  function newVault() {
    return { app: 'shinkoku-note', schemaVersion: SCHEMA, id: U().uid('v'), madeBy: SN.tool ? SN.tool.id : 'shinkoku', people: [], filings: {}, payees: [], trash: [], settings: Object.assign(defaultSettings(), { split04: true }) };
  }
  // 使う人の立場（最初の質問）: pension 年金をもらっている / employee 会社員 / business 個人事業 / helper 親の分を手伝う
  const ROLES = ['pension', 'employee', 'business', 'helper', 'self'];
  function defaultSettings() { return { year: null, filer: null, role: null, mask: Object.assign({}, SN.guard.DEFAULTS), bigText: false, showAll: false, warnedShared: false, guideDetail: 'short' }; }
  function blankFiling() {
    return { profile: { pension: false, salary: false, business: false, medical: true, housing: false, hasMyna: null, device: null, submit: null }, sogo: null, sogoManual: false, nencho: null, salaryIncome: null, otherIncome: null, medical: [], transport: [], selfmed: [], selfmedEffort: { kinds: [], issuer: '' }, pension: [], socialIns: [], documents: [], business: null, result: { method: null, filedOn: null, refund: null, memo: '' }, memo: '', locked: false, guidePrinted: false,
      // 年金ノート: 仕事の収入（給与・雑所得）、退職した年、一本道の「済み」、書類の「そろった」
      salaries: [], zatsuWork: [], noWork: false, retired: null, pensionAllWithheld: null, ippon: {}, docChecks: {}, furusato: [], housing: null, juminHow: null };
  }
  // 番号の伏せ方（ノートの設定）。記録を作るときに使う
  let MASK = null;
  function useMask(m) { MASK = SN.guard.settingsOf(m); }
  function checkStr(s) { return s == null ? '' : SN.guard.clean(String(s), MASK || SN.guard.DEFAULTS); }
  function addPerson(v, p) {
    useMask(v.settings && v.settings.mask);
    const person = { id: U().uid('p'), label: checkStr(p.label || p.name || '本人', '呼び名').slice(0, 20), name: checkStr(p.name || '', '氏名').slice(0, 30), relation: p.relation || 'self', birthYear: p.birthYear ? +p.birthYear : null };
    v.people.push(person); return person;
  }
  function person(v, id) { return v.people.find((p) => p.id === id) || null; }
  // 年×申告する人 の記録を返す（なければ作る。前の年があれば、毎年おなじ物は引き継ぐ）
  function filing(v, year, filerId, create) {
    const y = String(year);
    if (v.filings[y] && v.filings[y][filerId]) return v.filings[y][filerId];
    if (!create) return null;
    v.filings[y] = v.filings[y] || {};
    const f = blankFiling();
    const prev = v.filings[String(year - 1)] && v.filings[String(year - 1)][filerId];
    if (prev) carryOver(prev, f);
    v.filings[y][filerId] = f; return f;
  }
  // 去年 → 今年: 状況（年金・給与など）、書類の種類・発行元・置き場所を引き継ぐ。金額や受け取り状況は引き継がない
  function carryOver(prev, f) {
    f.profile = Object.assign({}, prev.profile);
    f.documents = prev.documents.map((d) => ({ id: U().uid('d'), kind: d.kind, owner: d.owner, issuer: d.issuer, form: d.form, location: d.location, received: null, note: '', fromLastYear: true }));
    f.pension = prev.pension.map((p) => ({ id: U().uid('n'), issuer: p.issuer, paid: null, withheld: null, socIns: null, docId: null, note: '', fromLastYear: true }));
    if (prev.business) f.business = { year: prev.business.year + 1, income: [], expenses: [], allocation_note: prev.business.allocation_note || '', map: Object.assign({}, prev.business.map), fromLastYear: true };
    f.salaries = (prev.salaries || []).map((s) => ({ id: U().uid('w'), payer: s.payer, paid: null, afterDed: null, withheld: null, socialIns: null, nencho: null, fromLastYear: true }));
    f.zatsuWork = (prev.zatsuWork || []).map((s) => ({ id: U().uid('z'), payer: s.payer, kind: s.kind, income: null, expense: null, withheld: null, useMin: s.useMin, fromLastYear: true }));
    f.selfmedEffort = { kinds: (prev.selfmedEffort && prev.selfmedEffort.kinds || []).slice(), issuer: prev.selfmedEffort && prev.selfmedEffort.issuer || '' };
    f.socialIns = prev.socialIns.map((s) => ({ id: U().uid('s'), kind: s.kind, how: s.how, amount: null, note: '', fromLastYear: true }));
    f.lastYear = { result: Object.assign({}, prev.result), memo: prev.memo || '', medicalTotal: prev.medical.reduce((a, m) => a + (m.paid || 0) - Math.min(m.reimbursed || 0, m.paid || 0), 0) + prev.transport.reduce((a, t) => a + fareTotal(t), 0) };
  }
  function fareTotal(t) { return (t.fare || 0) * (t.roundTrip ? 2 : 1) * (t.times || 1); }
  function normCats(c) { const out = {}; if (Array.isArray(c)) c.forEach((k) => { if (CATS.includes(k)) out[k] = true; }); else if (c && typeof c === 'object') CATS.forEach((k) => { if (c[k]) out[k] = true; }); else if (typeof c === 'string' && CATS.includes(c)) out[c] = true; return out; }
  function rememberPayee(v, name) { if (!name) return; v.payees = [name].concat((v.payees || []).filter((x) => x !== name)).slice(0, 200); }
  // 医療費の1件。year は申告する年（支払った日がその年か確かめる）
  function medicalRecord(v, year, r) {
    useMask(v.settings && v.settings.mask);
    const paid = U().parseYen(r.paid); if (paid == null || paid === 0) throw new Error('支払った金額を数字で入れてください');
    const reimbursed = r.reimbursed == null || r.reimbursed === '' ? 0 : U().parseYen(r.reimbursed);
    if (reimbursed == null) throw new Error('補填される金額は数字で入れてください');
    const date = r.date ? U().parseDate(r.date, year) : null;
    if (r.date && !date) throw new Error('日付が読めません: ' + r.date);
    if (date && +date.slice(0, 4) !== +year) throw new Error('支払った日（' + date + '）が' + year + '年ではありません。医療費控除は実際に支払った年の分です');
    if (!r.patient || !person(v, r.patient)) throw new Error('医療を受けた人を選んでください');
    const cats = normCats(r.cats); if (!Object.keys(cats).length) cats[SN.importer ? (SN.importer.guessCategory(r.payee) || 'treat') : 'treat'] = true;
    return { id: r.id || U().uid('m'), patient: r.patient, payee: checkStr(String(r.payee || '').trim(), '病院・薬局などの名称'), cats, paid, reimbursed, date, docId: r.docId || null, note: checkStr(r.note || '', 'メモ'), catGuessed: !!r.catGuessed };
  }
  function transportRecord(v, year, r) {
    useMask(v.settings && v.settings.mask);
    const fare = U().parseYen(r.fare); if (!fare) throw new Error('運賃（片道）を数字で入れてください');
    const date = r.date ? U().parseDate(r.date, year) : null;
    if (r.date && !date) throw new Error('日付が読めません: ' + r.date);
    if (date && +date.slice(0, 4) !== +year) throw new Error('通院した日（' + date + '）が' + year + '年ではありません');
    if (!r.patient || !person(v, r.patient)) throw new Error('通院した人を選んでください');
    const mode = MODES.includes(r.mode) ? r.mode : 'other';
    return { id: r.id || U().uid('t'), patient: r.patient, date, facility: checkStr(r.facility || '', '病院名'), carrier: checkStr(r.carrier || MODE_LABEL[mode], '交通機関'), mode, fare, roundTrip: r.roundTrip !== false, times: Math.max(1, parseInt(r.times, 10) || 1), taxiNecessary: !!r.taxiNecessary, note: checkStr(r.note || '', 'メモ') };
  }
  function addMedical(v, year, filerId, r) { const f = filing(v, year, filerId, true); const m = medicalRecord(v, year, r); f.medical.push(m); rememberPayee(v, m.payee); return m; }
  function addTransport(v, year, filerId, r) { const f = filing(v, year, filerId, true); const t = transportRecord(v, year, r); f.transport.push(t); return t; }
  function remove(list, id) { const i = list.findIndex((x) => x.id === id); if (i >= 0) list.splice(i, 1); return i >= 0; }
  // ---- ゴミ箱（消してもすぐには無くならない）
  const LISTS = { medical: '医療費', transport: '交通費', selfmed: '市販薬', pension: '年金の源泉徴収票', socialIns: '保険料', documents: '書類', bizIncome: '事業の売上', bizExpense: '事業の経費' };
  function getList(f, list) {
    if (list === 'bizIncome' || list === 'bizExpense') { if (!f.business) f.business = { year: null, income: [], expenses: [], allocation_note: '', map: {} }; return list === 'bizIncome' ? f.business.income : f.business.expenses; }
    return f[list] || null;
  }
  function softDelete(v, year, filerId, list, id) {
    const f = filing(v, year, filerId, false); const arr = f && getList(f, list); if (!arr) return null;
    const i = arr.findIndex((x) => x.id === id); if (i < 0) return null;
    const item = arr.splice(i, 1)[0];
    const t = { id: U().uid('x'), list, year: +year, filer: filerId, index: i, item, deletedAt: new Date().toISOString() };
    v.trash = v.trash || []; v.trash.unshift(t); v.trash = v.trash.slice(0, 300); return t;
  }
  function restore(v, trashId) {
    const i = (v.trash || []).findIndex((t) => t.id === trashId); if (i < 0) return null;
    const t = v.trash.splice(i, 1)[0]; const f = filing(v, t.year, t.filer, true); const arr = getList(f, t.list);
    arr.splice(Math.min(t.index, arr.length), 0, t.item); return t;
  }
  function describe(list, item) {
    if (!item) return '';
    if (list === 'medical') return (item.payee || '') + ' ' + U().yen(item.paid);
    if (list === 'transport') return (item.carrier || '') + ' ' + U().yen(fareTotal(item));
    if (list === 'selfmed') return (item.drug || item.payee || '') + ' ' + U().yen(item.paid);
    if (list === 'pension') return (item.issuer || '') + (item.paid != null ? ' ' + U().yen(item.paid) : '');
    if (list === 'socialIns') return (SOCINS[item.kind] || '') + ' ' + U().yen(item.amount);
    if (list === 'documents') return item.kind || '';
    if (list === 'bizIncome' || list === 'bizExpense') return (item.account || '') + ' ' + U().yen(item.amount);
    return '';
  }
  function duplicate(v, year, filerId, list, id) {
    const f = filing(v, year, filerId, false); const arr = f && getList(f, list); if (!arr) return null; const i = arr.findIndex((x) => x.id === id); if (i < 0) return null;
    const c = JSON.parse(JSON.stringify(arr[i])); c.id = U().uid(list[0]); arr.splice(i + 1, 0, c); return c;
  }
  // ---- セルフメディケーション税制の対象の市販薬
  function selfmedRecord(v, year, r) {
    useMask(v.settings && v.settings.mask);
    const paid = U().parseYen(r.paid); if (!paid) throw new Error('払った金額を数字で入れてください');
    const reimbursed = r.reimbursed == null || r.reimbursed === '' ? 0 : U().parseYen(r.reimbursed); if (reimbursed == null) throw new Error('戻ってくるお金は数字で入れてください');
    const date = r.date ? U().parseDate(r.date, year) : null; if (r.date && !date) throw new Error('日付が読めません: ' + r.date);
    if (date && +date.slice(0, 4) !== +year) throw new Error('買った日（' + date + '）が' + year + '年ではありません');
    return { id: r.id || U().uid('q'), patient: r.patient || null, payee: checkStr(String(r.payee || '').trim()), drug: checkStr(String(r.drug || '').trim()), paid, reimbursed, date, note: checkStr(r.note || '') };
  }
  // ---- 個人事業: 取り込んだ科目ごとの合計（business ブロック）
  function businessBlock(b, year) {
    const errs = [];
    if (!b || typeof b !== 'object') return { errs: ['business が読めません'] };
    if (b.year != null && b.year !== +year) errs.push('事業の数字は ' + b.year + '年分です（いま ' + year + '年分を開いています）');
    const rows = (k) => (Array.isArray(b[k]) ? b[k] : []).map((x, i) => { const a = Number.isInteger(x && x.amount) ? x.amount : U().parseYen(x && x.amount); if (!x || typeof x.account !== 'string' || !x.account.trim() || a == null) { errs.push(k + ' の ' + (i + 1) + '件目が読めません'); return null; } return { id: U().uid('b'), account: checkStr(x.account.trim()).slice(0, 30), amount: a }; }).filter(Boolean);
    const out = { year: b.year != null ? b.year : +year, income: rows('income'), expenses: rows('expenses'), allocation_note: checkStr(b.allocation_note || '').slice(0, 500), map: {}, importedAt: new Date().toISOString() };
    return { errs, block: out };
  }
  // ---- 別のノートと合わせる（人は呼び名・氏名で同じ人とみなす。同じ id の記録は二重に入れない）
  function merge(v, other) {
    const idMap = {};
    for (const p of other.people) { const same = v.people.find((q) => (p.name && q.name === p.name) || (!p.name && q.label === p.label)); if (same) idMap[p.id] = same.id; else { v.people.push(Object.assign({}, p)); idMap[p.id] = p.id; } }
    const fix = (x) => { const c = JSON.parse(JSON.stringify(x)); for (const k of ['patient', 'owner']) if (c[k] && idMap[c[k]]) c[k] = idMap[c[k]]; return c; };
    let added = 0;
    for (const y of Object.keys(other.filings)) for (const fid of Object.keys(other.filings[y])) {
      const src = Object.assign(blankFiling(), other.filings[y][fid]); const to = idMap[fid] || fid; const dst = filing(v, +y, to, true);
      for (const k of Object.keys(LISTS)) for (const it of src[k] || []) if (!dst[k].some((d) => d.id === it.id)) { dst[k].push(fix(it)); added++; }
      if (!dst.business && src.business) dst.business = src.business;
      if (!dst.nencho && src.nencho) dst.nencho = src.nencho;
      if (!dst.flowAnswers && src.flowAnswers) dst.flowAnswers = src.flowAnswers;
      if (src.noMedical && !dst.medical.length) dst.noMedical = true;
      for (const k of ['medExported', 'kcMedDone', 'medGuidePrinted', 'guidePrinted']) if (src[k]) dst[k] = true;
      if (!dst.result.filedOn && src.result && src.result.filedOn) dst.result = src.result;
    }
    for (const p of other.payees || []) rememberPayee(v, p);
    return { added, people: other.people.length };
  }
  function pensionRecord(r) {
    const n = (x, w) => { if (x == null || x === '') return null; const y = U().parseYen(x); if (y == null) throw new Error(w + 'は数字で入れてください'); return y; };
    return { id: r.id || U().uid('n'), issuer: checkStr(r.issuer || '日本年金機構', '支払者'), paid: n(r.paid, '支払金額'), withheld: n(r.withheld, '源泉徴収税額'), socIns: n(r.socIns, '社会保険料の金額'), docId: r.docId || null, note: checkStr(r.note || '', 'メモ') };
  }
  const SOCINS = { kaigo: '介護保険料', koki: '後期高齢者医療保険料', kokuho: '国民健康保険料（税）', kokunen: '国民年金保険料', other: 'その他の社会保険料' };
  function socInsRecord(r) { const a = U().parseYen(r.amount); if (a == null) throw new Error('金額を数字で入れてください'); return { id: r.id || U().uid('s'), kind: SOCINS[r.kind] ? r.kind : 'other', how: r.how === 'pension' ? 'pension' : 'direct', amount: a, note: checkStr(r.note || '', 'メモ') }; }
  function docRecord(r) { return { id: r.id || U().uid('d'), kind: checkStr(r.kind || 'その他', '書類の種類'), owner: r.owner || null, issuer: checkStr(r.issuer || '', '発行元'), form: ['paper', 'pdf', 'photo', 'none'].includes(r.form) ? r.form : 'paper', location: checkStr(r.location || '', '置き場所'), received: r.received ? U().parseDate(r.received) : null, note: checkStr(r.note || '', 'メモ') }; }
  // 読み込んだ JSON を確かめる（形と、番号が混ざっていないか）
  function validate(v) {
    const errs = [];
    if (!v || v.app !== 'shinkoku-note') errs.push('申告ノートの仲間（年金・副業・個人事業・医療費・年末調整の各ノート）のファイルではありません');
    else {
      if (typeof v.schemaVersion !== 'number' || v.schemaVersion > SCHEMA) errs.push('新しい版で作られたファイルです（schemaVersion ' + v.schemaVersion + '）');
      if (!Array.isArray(v.people)) errs.push('people がありません');
      if (!v.filings || typeof v.filings !== 'object') errs.push('filings がありません');
    }
    return errs;
  }
  function load(json) {
    const v = typeof json === 'string' ? JSON.parse(json) : json;
    const errs = validate(v); if (errs.length) { const e = new Error(errs.slice(0, 5).join('\n')); e.errors = errs; throw e; }
    v.payees = v.payees || []; v.trash = v.trash || []; v.settings = Object.assign(defaultSettings(), v.settings || {}); v.settings.mask = SN.guard.settingsOf(v.settings.mask);
    for (const y of Object.keys(v.filings)) for (const k of Object.keys(v.filings[y])) { const f = v.filings[y][k] = Object.assign(blankFiling(), v.filings[y][k]); f.profile = Object.assign(blankFiling().profile, f.profile); f.selfmedEffort = Object.assign({ kinds: [], issuer: '' }, f.selfmedEffort); }
    // ファイルの中の番号も、このノートの設定どおりに伏せる
    Object.defineProperty(v, 'maskedOnLoad', { value: 0, writable: true, enumerable: false, configurable: true }); v.maskedOnLoad = SN.guard.applyDeep({ people: v.people, filings: v.filings, payees: v.payees, trash: v.trash }, v.settings.mask);
    useMask(v.settings.mask);
    return v;
  }
  // 医療費ノートのファイルから、その年の医療費（領収書・交通費・市販薬）を、いまの人の分として入れ替える（申告ノート用）
  function importMedical(v, other, year, filerId) {
    const fs = (other && other.filings && other.filings[String(year)]) || {};
    let best = null, bestN = -1;
    for (const [fid, f0] of Object.entries(fs)) { const f = Object.assign(blankFiling(), f0); const n = f.medical.length + f.transport.length + f.selfmed.length; if (n > bestN || (n === bestN && f.noMedical)) { best = [fid, f]; bestN = n; } }
    if (!best || (bestN <= 0 && !best[1].noMedical)) return { count: 0, year, none: true };
    const [ofid, of] = best; const idMap = { [ofid]: filerId };
    for (const p of other.people || []) { if (idMap[p.id]) continue; const same = v.people.find((q) => (p.name && q.name === p.name) || (!p.name && q.label === p.label)); if (same) idMap[p.id] = same.id; }
    const used = new Set(); for (const k of ['medical', 'transport', 'selfmed']) for (const it of of[k]) if (it.patient) used.add(it.patient);
    let addedPeople = 0;
    for (const p of other.people || []) if (!idMap[p.id] && used.has(p.id)) { const np = Object.assign({}, p, { id: U().uid('p'), relation: p.relation === 'self' ? 'other' : p.relation }); v.people.push(np); idMap[p.id] = np.id; addedPeople++; }
    const fix = (x) => { const c = JSON.parse(JSON.stringify(x)); for (const k of ['patient', 'owner']) if (c[k] && idMap[c[k]]) c[k] = idMap[c[k]]; return c; };
    const dst = filing(v, year, filerId, true);
    dst.medical = of.medical.map(fix); dst.transport = of.transport.map(fix); dst.selfmed = of.selfmed.map(fix);
    if (of.selfmedEffort) dst.selfmedEffort = JSON.parse(JSON.stringify(of.selfmedEffort));
    dst.noMedical = bestN <= 0 && !!of.noMedical;
    if (of.sogo != null && of.sogoManual && !dst.sogoManual) { dst.sogo = of.sogo; dst.sogoManual = true; }
    for (const p of other.payees || []) rememberPayee(v, p);
    const from = (other.people || []).find((p) => p.id === ofid);
    return { count: bestN, year, fromLabel: from ? (from.name || from.label) : '', addedPeople, noMedical: dst.noMedical };
  }
  // ほかの道具で扱う記録が、このファイルにどれだけあるか（v0.3 のファイルを開いたときの案内に使う）
  function contents(v) {
    const o = { medical: 0, nencho: false, pension: false, business: false, salary: false, side: false, furusato: false, housing: false, years: [] };
    for (const y of Object.keys(v.filings || {})) for (const k of Object.keys(v.filings[y])) {
      const f = v.filings[y][k]; const n = (f.medical || []).length + (f.transport || []).length + (f.selfmed || []).length;
      o.medical += n; if (f.nencho && (f.nencho.done || Object.values(f.nencho.answers || {}).some(Boolean))) o.nencho = true;
      if ((f.pension || []).some((x) => x.paid != null)) o.pension = true; if (f.business && ((f.business.income || []).length || (f.business.expenses || []).length)) o.business = true; if ((f.salaries || []).some((x) => x.paid != null)) o.salary = true; if ((f.zatsuWork || []).some((x) => x.income != null)) o.side = true; if ((f.furusato || []).length) o.furusato = true; if (f.housing === 'first' || f.housing === 'second') o.housing = true;
    }
    return o;
  }
  function payeeList(v) { return (v.payees || []).slice(); }
  SN.model = { importMedical, contents, ROLES, LISTS, getList, defaultSettings, useMask, softDelete, restore, describe, duplicate, selfmedRecord, businessBlock, merge, SCHEMA, CATS, CAT_LABEL, MODES, MODE_LABEL, SOCINS, newVault, blankFiling, addPerson, person, filing, carryOver, fareTotal, normCats, medicalRecord, transportRecord, addMedical, addTransport, remove, pensionRecord, socInsRecord, docRecord, validate, load, payeeList, rememberPayee, checkStr };
})(typeof globalThis !== 'undefined' ? globalThis : this);
