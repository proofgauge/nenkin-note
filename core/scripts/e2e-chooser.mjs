// 申告ノート（どのノートを使えばいいか）の e2e（e2e.mjs から呼ばれる）: 配布 zip を展開して file:// で開き、
//  1) はじめて来た人が、あてはまる物を押して、使うノートが分かる
//  2) 申告ノート v0.3 までのファイルを持っている人が、ファイルを開いて、合うノートの案内を見る（記録は消えない）
import fs from 'node:fs'; import path from 'node:path';
import { setup, launch, connect, stopChrome, reporter, sleep, TOOL, root, mensekiCheck } from './e2e-lib.mjs';
const env = await setup('e2e'); const { ok, done, checks } = reporter();
const TRIAL = process.argv.includes('--trial') ? process.argv[process.argv.indexOf('--trial') + 1] || 'round-latest' : null;
const P = []; const persona = (name, goal) => P.push({ name, goal, from: checks.length });
for (const f of fs.readdirSync(path.join(root, 'docs', 'screenshots'))) if (f.endsWith('.png')) fs.unlinkSync(path.join(root, 'docs', 'screenshots', f));
let inst = null;
try {
  inst = await launch(env.work); const b = await connect(inst, env); const { ev, click, text, tab, shot, J } = b;
  await b.open();
  ok('file:// で開ける（日本語・空白入りの場所）', (await ev('location.protocol')) === 'file:' && (await ev('document.title')).startsWith(TOOL.name));
  await mensekiCheck(b, ok);
  ok('画面の上に「令和8年分（2026年分）対応」', /令和8年分（2026年分）対応/.test(await text('.yearbadge')));
  persona('はじめて来た人（どのノートを使えばいいか分からない）', 'あてはまる物を押して、使うノートと開き方が分かる');
  ok('最初の画面: 「どのノートを使えばいいか」と、あてはまる物の5つのボタン', /どのノートを使えばいいか/.test(await text('main h2')) && (await ev('document.querySelectorAll("[data-choose]").length')) === 5);
  ok('はじめは、選んだ結果は出ていない', (await ev('document.querySelectorAll(".card.okmsg:not([hidden])").length')) === 0);
  await shot('01-最初の画面');
  for (const [id, name, kw] of [['nenkin', '年金ノート', /年金をもらう人/], ['fukugyo', '副業ノート', /副業/], ['kojin', '個人事業ノート', /白色申告/], ['iryouhi', '医療費ノート', /医療費控除/], ['nenmatsu', '年末調整ノート', /年末調整/]]) {
    await click('[data-choose=' + id + ']'); await sleep(120);
    const t = await text('#pick-' + id);
    ok(name + ': 押すと、使うノート・zipの名前・開くファイルの名前が出る（ほかの結果は閉じる）', new RegExp(name + 'を使います').test(t) && new RegExp(name + '\\.html').test(t) && /\.zip/.test(t) && kw.test(t) && (await ev('document.querySelectorAll(".card.okmsg:not([hidden])").length')) === 1, t.slice(0, 160));
  }
  const vis = async (label) => { const g = await ev("(()=>{const top=document.getElementById('top').getBoundingClientRect(); const pick=document.querySelector('.card.hi').getBoundingClientRect(); const btn=document.querySelector('[data-choose]').getBoundingClientRect(); const res=[...document.querySelectorAll('.card.okmsg:not([hidden])')][0]; const rb=res?res.getBoundingClientRect():null; return {bar:Math.round(top.bottom), pick:Math.round(pick.top), btn:Math.round(btn.top), resTop:rb?Math.round(rb.top):null, vh:innerHeight, sy:Math.round(scrollY)}})()");
    ok(label + ': 上の帯が、選ぶボタンの上のふちを隠さない（ボタンの上 ' + g.btn + 'px ≧ 帯の下 ' + g.bar + 'px）', g.btn >= g.bar - 1 && g.pick >= g.bar - 1, J(g));
    ok(label + ': 選んだ結果の見出し（「〜を使います」）が画面に入っている', g.resTop != null && g.resTop >= g.bar - 1 && g.resTop + 40 <= g.vh, J(g)); };
  await vis('パソコンの幅');
  await click('[data-choose=fukugyo]'); await sleep(200);
  await shot('02-選ぶと、使うノートが出る');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(250);
  await ev('window.scrollTo(0,0)'); await click('[data-choose=nenkin]'); await sleep(250);
  await vis('スマホの幅');
  await shot('02b-スマホの幅で選んだ');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(200);
  persona('申告ノート v0.3 までのファイルを持っている人', 'ファイルを開く → 入っている記録に合うノートが分かる → 記録は消えていない');
  const fixture = JSON.parse(fs.readFileSync(path.join(env.dir, 'examples', 'v0.3の申告ノートのファイルの例（架空）.json'), 'utf8'));
  const want = { med: 0, pen: 0 }; for (const y of Object.keys(fixture.filings)) for (const k of Object.keys(fixture.filings[y])) { const f = fixture.filings[y][k]; want.med += (f.medical || []).length + (f.transport || []).length + (f.selfmed || []).length; want.pen += (f.pension || []).length; }
  await b.setFile('#f-json', path.join(env.dir, 'examples', 'v0.3の申告ノートのファイルの例（架空）.json')); await sleep(500);
  const mt = await text('#filemine');
  ok('開いたファイルの中身: 書き換えていない・消していない、と出る', /書き換えていません/.test(mt) && /1つも消していません/.test(mt), mt.slice(0, 200));
  ok('入っている記録に合うノートの案内（年金→年金ノート／医療費→医療費ノート など）', (want.pen ? /年金ノート/.test(mt) : true) && (want.med ? /医療費ノート/.test(mt) : true), mt.slice(0, 400));
  const got = await ev('(()=>{let m=0,p=0; for (const y of Object.keys(SNApp.V.filings)) for (const k of Object.keys(SNApp.V.filings[y])) { const f=SNApp.V.filings[y][k]; m+=f.medical.length+f.transport.length+f.selfmed.length; p+=f.pension.length; } return {m,p}})()');
  ok('記録は消えていない（医療費 ' + want.med + '件・年金 ' + want.pen + '件）', got.m === want.med && got.p === want.pen, J(got));
  ok('ファイルを開いたあとも、画面は「ノートを選ぶ」と「設定」だけ', (await ev('[...document.querySelectorAll("#tabs [data-tab]")].map(b=>b.dataset.tab).join(",")')) === 'home,settings');
  ok('ファイルに保存ボタンがある（ほかのノートで開く用）', await b.exists('#filemine [data-act=savejson]'));
  await shot('03-v0.3のファイルを開いた', true);
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(250);
  ok('スマホの幅でも横にはみ出さない', await ev('document.documentElement.scrollWidth <= innerWidth + 2'));
  const hh = await ev('(()=>{const a=document.getElementById("top").getBoundingClientRect().height; const n=document.querySelector(".nav2").getBoundingClientRect().height; return Math.round(a+n)})()');
  ok('スマホの幅: 上の帯が画面の高さの3割以内（' + hh + 'px / 844px）', hh <= 844 * 0.3, String(hh));
  await shot('04-スマホの幅');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false });
  ok('操作中のJS例外なし', b.st.errors.length === 0, b.st.errors.join(' | '));
  ok('外部への要求は0件', b.external().length === 0, J(b.external().map((r) => r.url)));
} catch (e) {
  if (e.startup) { console.error(e.message); process.exitCode = 3; } else { console.error(e); ok('例外なく最後まで実行', false, e.message); }
} finally { stopChrome(inst); }
const res = done();
if (TRIAL) {
  const L = ['# 使ってみた記録（' + TRIAL + '）', '', TOOL.name + ' v' + fs.readFileSync(path.join(root, 'package.json'), 'utf8').match(/"version": "([^"]+)"/)[1] + '。配布 zip を展開して、ヘッドレス Chrome で file:// から最初の画面より操作しました（架空の人。画面の文字を読んで、押せる所を押すだけの操作）。', ''];
  P.forEach((p, i) => { const end = i + 1 < P.length ? P[i + 1].from : checks.length; const cs = checks.slice(p.from, end); const bad = cs.filter((c) => !c[1]);
    L.push('## ' + (i + 1) + '. ' + p.name, '', 'めざす所: ' + p.goal, '', '結果: ' + (bad.length ? '**つまずきあり（' + bad.length + '件）**' : '**最後まで進めた**'), '', '| 見た所・した事 | 結果 |', '|---|---|');
    for (const c of cs) L.push('| ' + c[0].replace(/\|/g, '／') + ' | ' + (c[1] ? 'OK' : 'つまずき') + ' |'); L.push(''); });
  fs.mkdirSync(path.join(root, 'docs', 'ux_trial'), { recursive: true }); fs.writeFileSync(path.join(root, 'docs', 'ux_trial', TRIAL + '.md'), L.join('\n') + '\n');
  console.log('書きました: docs/ux_trial/' + TRIAL + '.md');
}
process.exit(process.exitCode || 0);
