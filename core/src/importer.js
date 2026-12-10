/* 貼り付け・CSV・去年の集計フォーム・取り込み用JSON を、確かめてから記録に入れる */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const U = () => SN.util;
  function decodeText(u8) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(u8).replace(/^\uFEFF/, ''); } catch (e) {
      try { return new TextDecoder('shift_jis').decode(u8); } catch (e2) { throw new Error('文字コードが読めません（UTF-8 か Shift_JIS で保存してください）'); }
    }
  }
  function guessCategory(payee) {
    const s = String(payee || '');
    if (/薬局|ドラッグ|薬店|調剤/.test(s)) return 'drug';
    if (/介護|デイサービス|デイケア|訪問看護|訪問介護|ショートステイ|ケアプラン|ヘルパー/.test(s)) return 'care';
    if (/病院|医院|クリニック|歯科|診療所|整骨|接骨|鍼|眼科|内科|外科|皮膚科|耳鼻|医療センター|健診/.test(s)) return 'treat';
    if (/バス|JR|ＪＲ|鉄道|電車|交通|タクシー|地下鉄|メトロ/.test(s)) return 'other';
    return null;
  }
  const CAT_WORDS = [['treat', /診療|治療|病院|医院/], ['drug', /医薬|薬/], ['care', /介護/], ['other', /その他|交通/]];
  function catFromText(s) { const out = []; for (const [k, re] of CAT_WORDS) if (re.test(String(s || ''))) out.push(k); return out; }
  // CSV（"..." 対応）またはタブ区切り
  function splitRows(text) {
    const lines = String(text).replace(/\r\n?/g, '\n').split('\n').filter((l) => l.trim() !== '');
    if (!lines.length) return { delim: null, rows: [] };
    const tabs = lines.filter((l) => l.includes('\t')).length, commas = lines.filter((l) => /[,，]/.test(l) && !/\d[,，]\d{3}/.test(l.replace(/"[^"]*"/g, ''))).length;
    if (tabs >= lines.length / 2) return { delim: 'tab', rows: lines.map((l) => l.split('\t').map((x) => x.trim())) };
    const csvish = lines.filter((l) => (l.match(/,/g) || []).length >= 2).length;
    if (csvish >= lines.length / 2 || commas >= lines.length / 2 && csvish) return { delim: 'comma', rows: lines.map(parseCSVLine) };
    return { delim: null, rows: lines.map((l) => [l]) };
  }
  function parseCSVLine(l) {
    const out = []; let cur = '', q = false;
    for (let i = 0; i < l.length; i++) {
      const c = l[i];
      if (q) { if (c === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
      else if (c === '"') q = true; else if (c === ',') { out.push(cur.trim()); cur = ''; } else cur += c;
    }
    out.push(cur.trim()); return out;
  }
  const HEAD = [['reimbursed', /補填|補てん|保険金|給付/], ['patient', /受けた人|患者|対象者|氏名|名前|だれ|誰/], ['payee', /病院|薬局|名称|支払先|医療機関|店|施設/], ['date', /年月日|日付|支払日|受診日|^日$/], ['category', /区分|種類|分類|内容/], ['paid', /支払|金額|額|負担|円/], ['note', /メモ|備考/]];
  function mapHeader(row) {
    const map = {}; let hits = 0;
    row.forEach((h, i) => { for (const [k, re] of HEAD) if (re.test(String(h)) && map[k] == null) { map[k] = i; hits++; break; } });
    return hits >= 2 && map.paid != null ? map : null;
  }
  const isYen = (s) => /^[\d０-９,，]+円?$/.test(String(s).trim()) && U().parseYen(s) != null;
  function guessColumns(rows, defYear) {
    const n = Math.max.apply(null, rows.map((r) => r.length)); const map = {};
    const score = (i, fn) => rows.filter((r) => r[i] != null && r[i] !== '' && fn(r[i])).length;
    const cols = Array.from({ length: n }, (_, i) => i);
    const dateCol = cols.find((i) => score(i, (x) => U().parseDate(x, defYear) && !isYen(x) || /[\/年月]/.test(x) && U().parseDate(x, defYear)) >= rows.length * 0.6);
    if (dateCol != null) map.date = dateCol;
    const yenCols = cols.filter((i) => i !== dateCol && score(i, isYen) >= rows.length * 0.6);
    if (yenCols.length) { map.paid = yenCols[0]; if (yenCols[1] != null) map.reimbursed = yenCols[1]; }
    const textCols = cols.filter((i) => i !== dateCol && !yenCols.includes(i));
    const named = textCols.filter((i) => score(i, (x) => guessCategory(x)) >= rows.length * 0.4);
    if (named.length) map.payee = named[0];
    const rest = textCols.filter((i) => i !== map.payee);
    if (map.payee == null && rest.length) map.payee = rest.shift();
    if (rest.length) map.patient = rest.shift();
    if (rest.length && score(rest[0], (x) => catFromText(x).length) >= rows.length * 0.4) map.category = rest.shift();
    return map.paid != null ? map : null;
  }
  // 1行のメモ: 「3/5 さくら内科 1,230円」「2026年3月5日 ○○薬局 980」
  function parseFreeLine(line, defYear) {
    // 数字の読み取りは半角にした文で行い、名前は元の文（全角のまま）から取る
    const orig = Array.from(String(line).trim()); const half = orig.map((c) => U().toHalf(c)); const s = half.join('');
    const idx = []; let k = 0; half.forEach((h, n) => { for (let q = 0; q < h.length; q++) idx[k++] = n; }); idx[k] = orig.length;
    const cut = new Array(orig.length).fill(false); const mark = (a, b) => { for (let n = idx[a]; n < idx[b]; n++) cut[n] = true; };
    const out = {};
    const dm = s.match(/(令和|R|平成|H)?\s*(\d{1,4}\s*年\s*)?\d{1,2}\s*月\s*\d{1,2}\s*日/) || s.match(/(令和|R|平成|H)?\s*\d{1,4}\s*[\/\-.年]\s*\d{1,2}\s*[\/\-.月]?\s*(\d{1,2}\s*日?)?/);
    if (dm) { const d = U().parseDate(dm[0].trim(), defYear); if (d) { out.date = d; mark(dm.index, dm.index + dm[0].length); } }
    const rest = s.split('').map((c, n) => cut[idx[n]] ? ' ' : c).join('');
    const am = rest.match(/(?:[¥￥]\s*)?(\d[\d,]*)\s*円?(?!.*\d)/);
    if (am) {
      out.paid = am[1]; mark(am.index, am.index + am[0].length);
      // 金額のうしろの（ ）は、だれの分か（例: 860円（母））。名前の中の（ ）はそのまま残す
      const after = rest.slice(am.index + am[0].length); const pm = after.match(/^\s*[（(]([^）)]{1,10})[）)]/);
      if (pm) { out.patientName = pm[1]; mark(am.index + am[0].length, am.index + am[0].length + pm[0].length); }
    }
    if (/補填|補てん/.test(s)) out.warnReimb = true;
    out.payee = orig.map((c, n) => cut[n] ? ' ' : c).join('').replace(/[\s、,，。:：]+/g, ' ').trim();
    return out;
  }
  function resolvePatient(v, name, defId) {
    const n = String(name || '').replace(/\s/g, '');
    if (!n) return defId || null;
    const exact = v.people.find((p) => p.name.replace(/\s/g, '') === n || p.label.replace(/\s/g, '') === n);
    if (exact) return exact.id;
    const part = v.people.filter((p) => (p.name && (p.name.replace(/\s/g, '').includes(n) || n.includes(p.name.replace(/\s/g, '')))) || p.label.replace(/\s/g, '').includes(n));
    return part.length === 1 ? part[0].id : null;
  }
  function rowObj(cells, map) {
    const g = (k) => map[k] == null ? '' : (cells[map[k]] == null ? '' : String(cells[map[k]]));
    return { patientName: g('patient'), payee: g('payee'), paid: g('paid'), reimbursed: g('reimbursed'), date: g('date'), category: g('category'), note: g('note') };
  }
  // 候補を1件ずつ確かめる → { ok, rec, error, warns, src }
  function check(v, year, filerId, cand, defPatient) {
    const warns = []; const pid = resolvePatient(v, cand.patientName, defPatient);
    if (!pid) return { ok: false, error: '「' + cand.patientName + '」がだれか分かりません。先に「人」に追加するか、名前をそろえてください', cand };
    let cats = cand.cats && Object.keys(cand.cats).length ? cand.cats : null;
    if (!cats) { const fromText = catFromText(cand.category); if (fromText.length) cats = fromText; }
    let catGuessed = false;
    if (!cats) { const g = guessCategory(cand.payee); cats = [g || 'treat']; catGuessed = true; if (!g) warns.push('区分が分からないので「診療・治療」にしました。確かめてください'); }
    if (cand.warnReimb) warns.push('「補填」と書かれています。補填される金額を確かめてください');
    try {
      const rec = SN.model.medicalRecord(v, year, { patient: pid, payee: cand.payee, cats, paid: cand.paid, reimbursed: cand.reimbursed, date: cand.date || null, note: cand.note || '', catGuessed });
      if (!rec.payee) return { ok: false, error: '病院・薬局などの名前がありません', cand };
      if (!rec.date) warns.push('日付がありません（日付は任意です）');
      return { ok: true, rec, warns, cand };
    } catch (e) { return { ok: false, error: e.message, cand }; }
  }
  function previewText(v, year, filerId, text, opts) {
    opts = opts || {}; const defPatient = opts.patient || filerId;
    // 番号らしきものは、読み取る前にノートの設定どおりに伏せる
    const masked = SN.guard.apply(text, v.settings && v.settings.mask);
    const { delim, rows } = splitRows(masked.text);
    let cands = [];
    if (delim) {
      const hm = mapHeader(rows[0]);
      const body = hm ? rows.slice(1) : rows; const map = hm || guessColumns(body, year);
      if (!map) return { items: [], mode: delim, error: '金額の列が見つかりません。1行に「日付・病院や薬局の名前・金額」を書いて貼り付けてください' };
      cands = body.map((r) => Object.assign(rowObj(r, map), { raw: r.join(' ') }));
    } else cands = rows.map((r) => Object.assign(parseFreeLine(r[0], year), { raw: r[0] }));
    const items = cands.map((c) => check(v, year, filerId, c, defPatient));
    return { items, mode: delim || 'lines', masked: masked.hits.length };
  }
  function isDup(f, rec) { return f.medical.some((m) => m.patient === rec.patient && m.payee === rec.payee && m.paid === rec.paid && (m.date || '') === (rec.date || '')); }
  function commit(v, year, filerId, preview) {
    const f = SN.model.filing(v, year, filerId, true); let added = 0, dup = 0;
    for (const it of preview.items) { if (!it.ok) continue; if (isDup(f, it.rec)) { dup++; it.dup = true; continue; } f.medical.push(it.rec); SN.model.rememberPayee(v, it.rec.payee); added++; }
    for (const t of preview.transport || []) { if (!t.ok) continue; f.transport.push(t.rec); added++; }
    for (const d of preview.documents || []) { if (!d.ok) continue; f.documents.push(d.rec); added++; }
    if (preview.business && preview.business.ok) { const old = f.business; f.business = Object.assign({}, preview.business.rec, { map: Object.assign({}, old && old.map) }); f.profile.business = true; added++; }
    return { added, dup, skipped: preview.items.filter((i) => !i.ok).length + (preview.transport || []).filter((i) => !i.ok).length + (preview.documents || []).filter((i) => !i.ok).length };
  }
  // 国税庁の医療費集計フォーム（去年の分など）→ 候補
  function previewForm(v, year, filerId, parsed) {
    const items = parsed.rows.map((r) => check(v, year, filerId, { patientName: r.patientName, payee: r.payee, cats: r.cats, paid: r.paid, reimbursed: r.reimbursed, date: r.date }, filerId));
    return { items, mode: 'nta-form', version: parsed.version, errors: parsed.errors };
  }
  // 去年の集計フォームから、支払先の一覧だけを覚える（今年の入力を速くする）
  function learnPayees(v, parsed) { const set = new Set(); parsed.rows.forEach((r) => r.payee && set.add(r.payee)); set.forEach((p) => SN.model.rememberPayee(v, p)); return set.size; }
  // Grok などが作った取り込み用 JSON（schema/import.schema.json）
  const IMPORT_FORMAT = 'shinkoku-note-import';
  function validateImport(obj) {
    const errs = [];
    if (!obj || obj.format !== IMPORT_FORMAT) errs.push('format が "' + IMPORT_FORMAT + '" ではありません');
    if (obj && obj.version !== 1) errs.push('version は 1 だけに対応しています');
    if (obj && obj.year != null && !(Number.isInteger(obj.year) && obj.year >= 2000 && obj.year <= 2100)) errs.push('year が年（例 2026）ではありません');
    for (const k of ['medical', 'transport', 'documents']) if (obj && obj[k] != null && !Array.isArray(obj[k])) errs.push(k + ' は配列にしてください');
    if (obj) for (const k of Object.keys(obj)) if (!['format', 'version', 'year', 'medical', 'transport', 'documents', 'business', 'note', 'generator'].includes(k)) errs.push('知らない項目: ' + k);
    if (obj && obj.business != null) {
      const b = obj.business;
      if (typeof b !== 'object' || Array.isArray(b)) errs.push('business は { year, income, expenses } の形にしてください');
      else {
        if (!Number.isInteger(b.year)) errs.push('business.year は年（例 2026）にしてください');
        for (const k of ['income', 'expenses']) if (!Array.isArray(b[k])) errs.push('business.' + k + ' は配列にしてください'); else b[k].forEach((x, i) => { if (!x || typeof x.account !== 'string' || !Number.isInteger(x.amount)) errs.push('business.' + k + '[' + i + '] は { account: 文字, amount: 整数 } にしてください'); });
        for (const k of Object.keys(b)) if (!['year', 'income', 'expenses', 'allocation_note'].includes(k)) errs.push('business の知らない項目: ' + k);
        if (b.allocation_note != null && typeof b.allocation_note !== 'string') errs.push('business.allocation_note は文字にしてください');
      }
    }
    return errs;
  }
  function previewJSON(v, year, filerId, obj) {
    if (typeof obj === 'string') { try { obj = JSON.parse(obj); } catch (e) { return { items: [], error: 'JSON として読めません: ' + e.message }; } }
    const errs = validateImport(obj);
    if (errs.length) return { items: [], error: errs.slice(0, 6).join('\n'), errors: errs };
    obj = JSON.parse(JSON.stringify(obj)); const maskedN = SN.guard.applyDeep(obj, v.settings && v.settings.mask);
    if (obj.year && obj.year !== +year) return { items: [], error: 'このデータは ' + obj.year + '年分です。上で ' + obj.year + '年を選んでから読み込んでください' };
    const items = (obj.medical || []).map((m) => check(v, year, filerId, { patientName: m.patient, payee: m.payee, cats: m.category ? (Array.isArray(m.category) ? m.category : [m.category]) : null, paid: m.paid, reimbursed: m.reimbursed, date: m.date, note: m.note }, filerId));
    const transport = (obj.transport || []).map((t) => { const pid = resolvePatient(v, t.patient, filerId); if (!pid) return { ok: false, error: '「' + t.patient + '」がだれか分かりません', cand: t }; try { return { ok: true, rec: SN.model.transportRecord(v, year, Object.assign({}, t, { patient: pid })), warns: t.mode === 'taxi' ? ['タクシー代は原則として対象外です（M-004）'] : [], cand: t }; } catch (e) { return { ok: false, error: e.message, cand: t }; } });
    const documents = (obj.documents || []).map((d) => { try { const owner = d.owner ? resolvePatient(v, d.owner, filerId) : filerId; return { ok: true, rec: SN.model.docRecord(Object.assign({}, d, { owner })), cand: d }; } catch (e) { return { ok: false, error: e.message, cand: d }; } });
    let business = null;
    if (obj.business) { const r = SN.model.businessBlock(obj.business, obj.business.year); business = r.errs.length ? { ok: false, error: r.errs.join(' / ') } : { ok: true, rec: r.block }; if (business.ok && obj.business.year !== +year) business = { ok: false, error: '事業の数字は ' + obj.business.year + '年分です。上で ' + obj.business.year + '年を選んでから読み込んでください' }; }
    return { items, transport, documents, business, mode: 'json', masked: maskedN };
  }
  SN.importer = { decodeText, guessCategory, catFromText, splitRows, parseCSVLine, mapHeader, guessColumns, parseFreeLine, resolvePatient, check, previewText, previewForm, previewJSON, validateImport, commit, learnPayees, IMPORT_FORMAT };
})(typeof globalThis !== 'undefined' ? globalThis : this);
