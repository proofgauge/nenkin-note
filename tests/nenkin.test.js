'use strict';
/* 年金ノート: 年金＋仕事の収入・申告が要るかの判定・書類・作成コーナーの表・一本道・前年からの変更点・ほかの道具のファイル */
const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const SN = (globalThis.SN_TOOL = 'nenkin', require('../core/src/index.js')); const M = SN.model;
const withTool = (id, fn) => { const was = SN.tool.id; SN.useTool(id); try { return fn(); } finally { SN.useTool(was); } };
function person(birthYear, fill) { const v = M.newVault(); const a = M.addPerson(v, { label: 'わたし', birthYear }); v.settings.filer = a.id; v.settings.role = 'pension'; const f = M.filing(v, 2026, a.id, true); f.profile.pension = true; if (fill) fill(f); return { v, a, f }; }
const pen = (paid, withheld) => M.pensionRecord({ issuer: '日本年金機構', paid, withheld: withheld || 0, socIns: 0 });
const sal = (paid, o) => Object.assign({ id: 'w' + paid, payer: '勤め先', paid, afterDed: null, withheld: 0, socialIns: 0, nencho: 'done' }, o || {});

test('給与所得（令和8年分 N-009）: 74万円の最低額・特例の段・4,000円単位・上の段', () => {
  const g = (x) => SN.tax.salaryShotokuOf(2026, x);
  assert.equal(g(500000), 0); assert.equal(g(740999), 0); assert.equal(g(741000), 1000); assert.equal(g(1000000), 260000);
  assert.equal(g(2190999), 1450999); assert.equal(g(2191000), 1451000); assert.equal(g(2195000), 1453000); assert.equal(g(2199999), 1456000); assert.equal(g(2200000), 1460000);
  assert.equal(g(3600000), 2440000); assert.equal(g(5000000), 3560000); assert.equal(g(9000000), 7050000);
});
test('所得金額調整控除（P-006）: 給与と年金の両方が10万円を超えると10万円', () => {
  assert.equal(SN.tax.chosei(2026, 300000, 50000), 50000); assert.equal(SN.tax.chosei(2026, 1880000, 100000), 100000); assert.equal(SN.tax.chosei(2026, 50000, 30000), 0); assert.equal(SN.tax.chosei(2026, 500000, 0), 0);
});
test('給与が2枚: 合計してから表に当てる。1枚なら「給与所得控除後の金額」を使う', () => {
  const two = SN.tax.salaryCalc(2026, { salaries: [sal(600000), sal(600000)] }); assert.equal(two.paid, 1200000); assert.equal(two.shotoku, 460000); assert.equal(two.count, 2);
  const one = SN.tax.salaryCalc(2026, { salaries: [sal(1000000, { afterDed: 260000 })] }); assert.equal(one.fromSlip, 260000); assert.equal(one.level, '確定');
});
test('シルバー人材センター: 収入 − 経費。最低額の特例は選んだときだけ（69万円・要確認）', () => {
  const z = SN.tax.zatsuWorkCalc(2026, { zatsuWork: [{ kind: 'silver', income: 300000, expense: 20000 }] }); assert.equal(z.shotoku, 280000);
  const m = SN.tax.zatsuWorkCalc(2026, { zatsuWork: [{ kind: 'silver', income: 800000, expense: 20000, useMin: true }] }); assert.equal(m.expense, 690000); assert.equal(m.shotoku, 110000); assert.ok(/要確認/.test(m.notes[0]));
});
test('判定: 年金だけ150万円 → 申告不要（住民税の案内つき）', () => withTool('nenkin', () => {
  const { v, a } = person(1952, (f) => { f.pension.push(pen(1500000)); f.pensionAllWithheld = true; f.noWork = true; });
  const h = SN.nenkin.hantei(v, 2026, a.id); assert.equal(h.verdict, '不要'); assert.ok(h.notes.some((n) => /住民税/.test(n)));
}));
test('判定: 年金400万円超 → 必要／源泉徴収されない年金がある → 必要／答えが無い → まだ分からない', () => withTool('nenkin', () => {
  assert.equal(SN.nenkin.hantei(person(1952, (f) => { f.pension.push(pen(4100000)); f.noWork = true; f.pensionAllWithheld = true; }).v, 2026, null).verdict !== undefined, true);
  let p = person(1952, (f) => { f.pension.push(pen(4100000)); f.noWork = true; f.pensionAllWithheld = true; }); assert.equal(SN.nenkin.hantei(p.v, 2026, p.a.id).verdict, '必要');
  p = person(1952, (f) => { f.pension.push(pen(1500000)); f.noWork = true; f.pensionAllWithheld = false; }); assert.equal(SN.nenkin.hantei(p.v, 2026, p.a.id).verdict, '必要');
  p = person(1952, (f) => { f.pension.push(pen(1500000)); }); assert.equal(SN.nenkin.hantei(p.v, 2026, p.a.id).verdict, 'まだ分からない');
}));
test('判定: 年金＋パート（給与所得が20万円以下なら不要、超えれば必要・No.1900 の要確認）', () => withTool('nenkin', () => {
  let p = person(1958, (f) => { f.pension.push(pen(1000000)); f.pensionAllWithheld = true; f.salaries = [sal(900000)]; });
  assert.equal(SN.nenkin.nums(p.v, 2026, p.a.id).other, 160000); assert.equal(SN.nenkin.hantei(p.v, 2026, p.a.id).verdict, '不要');
  p = person(1958, (f) => { f.pension.push(pen(1000000)); f.pensionAllWithheld = true; f.salaries = [sal(1000000)]; });
  const h = SN.nenkin.hantei(p.v, 2026, p.a.id); assert.equal(h.verdict, '必要'); assert.equal(h.level, '要確認'); assert.ok(h.notes.some((n) => /No\.1900/.test(n)));
}));
test('判定: 退職した年（年末調整なし・源泉徴収あり）は「戻るかもしれない」。所得金額調整控除を引く', () => withTool('nenkin', () => {
  const p = person(1961, (f) => { f.pension.push(pen(1200000, 8000)); f.pensionAllWithheld = true; f.salaries = [sal(2800000, { withheld: 52000, nencho: 'none' })]; f.retired = { thisYear: true, shinkoku: 'yes' }; });
  const h = SN.nenkin.hantei(p.v, 2026, p.a.id); assert.equal(h.verdict, '必要'); assert.equal(h.n.chosei, 100000); assert.equal(h.n.other, 1780000);
  assert.ok(h.kanpuWhy.some((k) => /年末調整/.test(k))); assert.equal(SN.tax.sogo(2026, p.v, p.a.id).value, 1880000);
  const ids = SN.nenkin.docs(p.v, 2026, p.a.id).map((d) => d.id); for (const id of ['nk-slip', 'kyuyo-slip', 'taishoku-slip']) assert.ok(ids.includes(id)); assert.ok(!ids.includes('zatsu-paper'));
  const kc = SN.nenkin.kcMap(p.v, 2026, p.a.id); assert.ok(kc.some((x) => /給与所得/.test(x.screen) && x.rows.some((r) => r[1] === '2,800,000円'))); assert.ok(kc.some((x) => /退職所得/.test(x.screen)));
  for (const x of kc) assert.ok(x.src.length > 0 && x.src.every((k) => SN.rules.source(2026, k)), '作成コーナーの表には出典: ' + x.screen);
}));
test('一本道: 8つの段。申告しないにすると2〜7段目は「今年はしない」', () => withTool('nenkin', () => {
  const p = person(1952, (f) => { f.pension.push(pen(1500000)); f.noWork = true; });
  assert.equal(SN.nenkin.ippon(p.v, 2026, p.a.id).length, 8); assert.deepEqual(SN.nenkin.ippon(p.v, 2026, p.a.id).map((s) => s.done), [false, false, true, false, false, false, false, false]);
  p.f.ippon = { hantei: true, noFile: true }; assert.deepEqual(SN.nenkin.ippon(p.v, 2026, p.a.id).map((s) => s.done), [true, true, true, true, true, true, true, false]);
  assert.equal(SN.steps.steps(p.v, 2026, p.a.id).length, 8);
}));
test('年金ノートの手引き: 章はすべて出典つき・出典の鍵は規則ファイルにある・用語が足されている', () => withTool('nenkin', () => {
  const p = person(1952); const c = SN.tebiki.chapters(p.v, 2026, p.a.id);
  for (const ch of c.mine.filter((x) => x.secs)) for (const s of ch.secs) { assert.ok((s.src || []).length > 0, ch.id + '/' + s.id + ' に出典'); for (const k of s.src) assert.ok(SN.rules.source(2026, k) || SN.rules.rule(2026, k), '出典の鍵 ' + k); assert.ok((s.s || []).length && (s.l || []).length, s.id + ' に簡潔版と詳しい版'); }
  assert.ok(c.mine[0].id === 'ippon-nenkin'); assert.ok(SN.tebiki.yougo().some(([w]) => w === '申告不要制度'));
  const words = /すすめ|おすすめ|べきです/; for (const ch of c.mine.filter((x) => x.secs)) for (const s of ch.secs) for (const t of (s.s || []).concat(s.l || [])) assert.ok(!words.test(t), 'すすめる言葉: ' + t);
}));
test('前年からの変更点: 道具ごとに関係する物だけ', () => {
  const ids = (tool) => withTool(tool, () => { const p = person(1952); return SN.tebiki.chapters(p.v, 2026, p.a.id).mine.find((x) => x.id === 'henko').secs.map((s) => s.id); });
  assert.ok(ids('nenkin').includes('hn-kanai')); assert.ok(!ids('nenkin').includes('hn-seiho')); assert.ok(ids('nenmatsu').includes('hn-seiho')); assert.ok(ids('iryouhi').includes('hn-kiso'));
});
test('v0.3 の申告ノートのファイルを年金ノートで開ける（中身は消えない）', () => withTool('nenkin', () => {
  const raw = fs.readFileSync(path.join(__dirname, 'fixtures', 'v03-note.json'), 'utf8'); const v = M.load(raw);
  const before = M.contents(JSON.parse(raw)); const after = M.contents(v); assert.deepEqual(after, before);
  for (const y of Object.keys(v.filings)) for (const k of Object.keys(v.filings[y])) { const f = v.filings[y][k]; assert.ok(Array.isArray(f.salaries) && Array.isArray(f.zatsuWork)); }
}));
test('練習用（架空）: 退職した年の父と、年金とパートの母', () => withTool('nenkin', () => {
  const v = SN.demo.build(); assert.equal(v.settings.role, 'helper'); const [ch, ha] = v.people;
  assert.equal(SN.nenkin.hantei(v, 2026, ch.id).verdict, '必要'); assert.equal(SN.nenkin.hantei(v, 2026, ha.id).verdict, '必要');
}));
