// 年金ノートの e2e（e2e.mjs から呼ばれる）: 配布 zip を展開して file:// で開き、3人の架空の人で一本道を最後まで進める
//  1) 退職した年の父を手伝う娘（給与＋年金・年末調整なし → 申告が要る・戻るかもしれない）
//  2) 70代・年金だけ（申告不要 → 「申告しない」→ 住民税の案内 → 保管で終わる）
//  3) 年金＋パート（給与所得が20万円超 → 申告が要る・No.1900 の要確認）
import fs from 'node:fs'; import path from 'node:path';
import { setup, launch, connect, stopChrome, reporter, sleep, TOOL, root, mensekiCheck } from './e2e-lib.mjs';
const env = await setup('e2e'); const { ok, done, checks } = reporter();
// 使う人になって最初から使ってみた記録（npm run e2e:personas のとき docs/ux_trial/<回>.md に書く）
const TRIAL = process.argv.includes('--trial') ? process.argv[process.argv.indexOf('--trial') + 1] || 'round-latest' : null;
const P = []; const persona = (name, goal) => P.push({ name, goal, from: checks.length });
for (const f of fs.readdirSync(path.join(root, 'docs', 'screenshots'))) if (f.endsWith('.png')) fs.unlinkSync(path.join(root, 'docs', 'screenshots', f));
let inst = null;
try {
  inst = await launch(env.work); const b = await connect(inst, env); const { ev, click, setVal, check, text, tab, shot, J } = b;
  const F = (expr) => ev('(()=>{const v=SNApp.V; const f=SN.model.filing(v,SNApp.Y,SNApp.P,false); return ' + expr + '})()');
  const steps = () => ev('SN.steps.steps(SNApp.V,SNApp.Y,SNApp.P).map(s=>s.done?1:0).join("")');
  const radio = (name, value) => ev('(()=>{const e=document.querySelector("input[name=' + name + '][value=' + value + ']"); e.checked=true; e.dispatchEvent(new Event("change",{bubbles:true})); return true})()');
  const wipe = async () => { await tab('settings'); await click('[data-act=wipe]'); await sleep(250); await b.dlg('ok'); await sleep(200); };
  const start = async (role, label, birth) => { await click('[data-role=' + role + ']'); await sleep(150); await setVal('#w-label', label); await setVal('#w-birth', String(birth)); await click('[data-act=start]'); await sleep(300); };
  const ipdone = async (id) => { await click('[data-act=ipdone][data-ip=' + id + ']'); await sleep(200); };
  await b.open();
  ok('file:// で開ける（日本語・空白入りの場所）', (await ev('location.protocol')) === 'file:' && (await ev('document.title')).startsWith(TOOL.name));
  await mensekiCheck(b, ok);
  ok('画面の上に「令和8年分（2026年分）対応」', /令和8年分（2026年分）対応/.test(await text('.yearbadge')));
  ok('最初の画面: 質問は1つ（2つの大きなボタン: 自分の分／親を手伝う）', (await ev('document.querySelectorAll("[data-role]").length')) === 2);
  await shot('01-最初の画面');
  // ===== 1) 退職した年の父を手伝う娘 =====
  persona('退職した年の父（65歳・6月退職・給与＋年金・年末調整なし）を手伝う娘（はじめて）', '必要か分かる → 書類 → 数字 → 郵送 → 戻るかもしれないと分かる → 保管まで');
  await start('helper', '父', 1961);
  ok('はじめに: 「次にやること」は一本道の1段目、8つの段が並ぶ', /次にやること：1\. 申告が要るか確かめる/.test(await text('#next')) && (await ev('document.querySelectorAll("ol.todo li").length')) === 8);
  ok('画面は少なく、年金の人に要る物だけ（医療費・年末調整・売上は無い）', !/医療費|年末調整|売上・経費/.test(await text('#tabs')) && /一本道/.test(await text('#tabs')) && /仕事の収入/.test(await text('#tabs')));
  await click('#next'); await sleep(250);
  ok('「次にやること」を押すと一本道へ（進み具合の表示つき）', /一本道/.test(await text('main h2')) && /8つのうち 0つ 済み/.test(await text()) && await b.exists('.stepper'));
  ok('判定: 年金の数字がまだ無いので「まだ分かりません」', /まだ分かりません/.test(await text('#hantei')));
  await shot('02-一本道（はじめ）');
  await tab('pension');
  await setVal('[data-pen] input[data-pk=paid]', '1200000'); await setVal('[data-pen] input[data-pk=withheld]', '8000'); await setVal('[data-pen] input[data-pk=socIns]', '60000');
  await radio('pallw', 'yes'); await sleep(150);
  ok('年金の画面: 判定のカード（3つの条件）が出る', /年金の全部が源泉徴収の対象/.test(await text('#hantei')));
  await tab('work');
  await radio('retired', 'yes'); await sleep(150);
  await setVal('#ret-shinkoku', 'yes');
  await click('[data-act=addsal]'); await sleep(200);
  ok('退職した年の給与は、年末調整「受けていない」が先に選ばれる', (await F('f.salaries[0].nencho')) === 'none');
  await setVal('[data-sal] input[data-sk=payer]', '検証工業'); await setVal('[data-sal] input[data-sk=paid]', '2800000'); await setVal('[data-sal] input[data-sk=withheld]', '52000'); await setVal('[data-sal] input[data-sk=socialIns]', '410000');
  const wt = await text();
  ok('仕事の収入: 給与所得 1,880,000円（給与所得控除の表）と所得金額調整控除 100,000円', /給与所得: 1,880,000円/.test(wt) && /所得金額調整控除 100,000円/.test(wt), wt.slice(0, 300));
  ok('仕事の収入: 年金以外の所得の合計 1,780,000円', /1,780,000円/.test(await text('#main .card.hi:last-of-type')) || /年金以外の所得の合計1,780,000円/.test(wt.replace(/\s/g, '')));
  await shot('03-仕事の収入', true);
  await tab('ippon');
  const ht = await text('#hantei');
  ok('判定: 申告が必要（年金以外の所得が20万円超）', /申告が必要です/.test(ht) && /20万円を超える/.test(ht), ht.slice(0, 200));
  ok('判定: 退職して年末調整なし → 戻るかもしれない、と出る', /出すと税金が戻るかもしれません/.test(ht) && /年末調整を受けていない給与/.test(ht));
  await shot('04-判定');
  await ipdone('hantei');
  ok('1段目が済むと、次は2段目（書類）に「いまここ」', /^1/.test(await steps()) && /いまここ/.test(await text('#ip-shorui')));
  await click('#ip-shorui [data-tab-go=docs]'); await sleep(200);
  const dt = await text();
  ok('書類: 年金・給与・退職所得の源泉徴収票が並び、見た目・もらう所・なくしたら がある', /公的年金等の源泉徴収票/.test(dt) && /給与所得の源泉徴収票/.test(dt) && /退職所得の源泉徴収票/.test(dt) && /見た目/.test(dt) && /もらう所/.test(dt) && /なくしたら/.test(dt));
  ok('書類: 年金の源泉徴収票の再交付（ねんきんネット）を案内', /ねんきんネット/.test(dt));
  for (const id of ['nk-slip', 'kyuyo-slip', 'taishoku-slip', 'shakai', 'card', 'kouza']) await check('[data-dc=' + id + ']', true);
  await shot('05-書類', true);
  await ipdone('shorui');
  ok('3段目（数字）は、年金と給与を入れたので済み', (await steps()).startsWith('111'));
  await tab('ippon');
  await radio('submitway', 'mail'); await sleep(200);
  ok('4段目: 出し方（印刷して郵送）を選ぶと済み、6段目の説明が郵送に変わる', (await steps()).startsWith('1111') && /税務署あてに郵送/.test(await text('#ip-teishutsu')));
  await tab('kc');
  const kt = await text();
  ok('作成コーナーの表: 画面の名前・欄・あなたの数字（給与の支払金額 2,800,000円、年金 1,200,000円）', /「申告する所得の選択等」画面/.test(kt) && /2,800,000円/.test(kt) && /1,200,000円/.test(kt) && /支払金額/.test(kt));
  ok('作成コーナーの表: 退職所得・自分で払った保険料・令和7年分の画面名である注意（要確認）', /退職所得/.test(kt) && /令和7年分/.test(kt) && /要確認/.test(kt));
  await shot('06-作成コーナーの表', true);
  await click('[data-act=kcprint]'); await sleep(200);
  ok('表を印刷すると5段目が済み', (await steps()).startsWith('11111') && (await ev('window.__printed||0')) >= 1);
  await tab('result'); await setVal('[data-rk=filedOn]', '2027-02-20'); await sleep(200);
  ok('出した日を書くと6段目が済み', (await steps()).startsWith('111111'));
  await tab('ippon');
  ok('7段目: 納める方法（振替納税・コンビニなど）と戻る目安が書いてある', /振替納税/.test(await text('#ip-nofu')) && /3週間/.test(await text('#ip-nofu')));
  await ipdone('nofu'); await ipdone('hokan');
  ok('8つ全部済み → 「全部済みました」', (await steps()) === '11111111' && /全部済みました/.test(await text()));
  await shot('07-一本道（全部済み）', true);
  // 手引き
  await tab('tebiki');
  ok('手引き: 一本道の章が最初に開く', /一本道/.test(await text('#tb-body h2')));
  await click('[data-mode=long]'); await sleep(150);
  const tl = await text('#tb-body');
  ok('手引き（詳しい版）: よくある間違い・こんなとき・出典がある', /よくある間違い/.test(tl) && /こんなときは/.test(tl) && /出典/.test(tl));
  await click('#tb-body button.yg'); await sleep(250);
  ok('本文の用語を押すと、意味が小さな画面で出る', await ev('document.querySelector("#dlg").open') && (await text('#dlg-b')).length > 10);
  await shot('08-用語の意味');
  await b.dlg('ok');
  await click('[data-act=tbch][data-ch=henko]'); await sleep(150);
  ok('手引き: 前年からの変更点（基礎控除・給与所得控除・62万円）', /基礎控除/.test(await text('#tb-body')) && /62万円/.test(await text('#tb-body')) && /74万円/.test(await text('#tb-body')));
  for (const ch of ['nk-taishoku', 'nk-shigoto', 'nk-tetsudau', 'nk-soudan', 'nk-faq']) { await click('[data-act=tbch][data-ch=' + ch + ']'); await sleep(100); }
  const toc = await ev('[...document.querySelectorAll(".tb-toc [data-ch]")].map(b=>b.dataset.ch)');
  ok('手引きの目次: 一本道・書類・退職した年・働く人・扶養・保険料・親を手伝う・よくある間違い・質問・相談先・変更点（年金の人に要る章だけ）', ['ippon-nenkin', 'nk-shorui', 'nk-taishoku', 'nk-shigoto', 'nk-fuyou', 'nk-hoken', 'nk-tetsudau', 'nk-machigai', 'nk-faq', 'nk-soudan', 'henko'].every((x) => toc.includes(x)) && !toc.includes('nencho') && !toc.includes('jigyou'), J(toc));
  await click('[data-act=tbch][data-ch=nk-soudan]'); await sleep(120);
  ok('相談先の章: 電話相談センター・相談会場・市区町村', /電話相談センター/.test(await text('#tb-body')) && /市区町村/.test(await text('#tb-body')));
  await click('[data-act=tbch][data-ch=ippon-nenkin]'); await sleep(150); await shot('09-手引き（一本道・詳しい版）');
  await click('[data-mode=short]'); await sleep(100);
  // ===== 2) 70代・年金だけ =====
  persona('74歳・年金だけ（150万円）の本人', '所得税の申告は要らないと分かる → 住民税の確かめ先が分かる → 保管で終わる');
  await wipe();
  await start('pension', 'わたし', 1952);
  await tab('pension'); await setVal('[data-pen] input[data-pk=paid]', '1500000'); await setVal('[data-pen] input[data-pk=withheld]', '0'); await radio('pallw', 'yes'); await sleep(150);
  await tab('work'); await check('#nowork', true); await sleep(150);
  await tab('ippon');
  const h2 = await text('#hantei');
  ok('年金だけ（150万円）: 所得税の申告はしなくてもよい・住民税の案内', /しなくてもよい/.test(h2) && /住民税/.test(h2), h2.slice(0, 200));
  await click('[data-act=ip-nofile]'); await sleep(200);
  ok('「申告しない」を選ぶと、2〜7段目は「今年はしない」、残りは保管だけ', (await steps()) === '11111110' && /今年はしない/.test(await text()));
  await ipdone('hokan');
  ok('保管まで済むと全部済み', (await steps()) === '11111111');
  await shot('10-年金だけ（申告しない）', true);
  // ===== 3) 年金＋パート =====
  persona('68歳・年金100万円＋パート100万円＋シルバー人材センター30万円の本人', '申告が要ると分かる → 書類 → e-Tax → 作成コーナーの欄が分かる');
  await wipe();
  await start('pension', 'わたし', 1958);
  await tab('pension'); await setVal('[data-pen] input[data-pk=paid]', '1000000'); await setVal('[data-pen] input[data-pk=withheld]', '0'); await radio('pallw', 'yes');
  await tab('work'); await click('[data-act=addsal]'); await sleep(150);
  await setVal('[data-sal] input[data-sk=paid]', '1000000'); await setVal('[data-sal] input[data-sk=withheld]', '2000'); await setVal('[data-sal] select[data-sk=nencho]', 'done');
  ok('パート 100万円: 給与所得 260,000円（給与所得控除74万円）', /給与所得: 260,000円/.test(await text()));
  await click('[data-act=addzat]'); await sleep(150);
  await setVal('[data-zat] input[data-zk=income]', '300000'); await setVal('[data-zat] input[data-zk=expense]', '20000');
  ok('シルバー人材センター 30万円・経費2万円: 仕事の雑所得 280,000円', /仕事の雑所得: 280,000円/.test(await text()));
  await tab('ippon');
  const h3 = await text('#hantei');
  ok('年金＋パート: 申告が必要・No.1900 の要確認', /申告が必要です/.test(h3) && /No\.1900/.test(h3));
  await ipdone('hantei'); await tab('docs');
  ok('書類: 仕事の報酬の額が分かる物（シルバー人材センター）', /シルバー人材センター/.test(await text()));
  await ipdone('shorui'); await tab('ippon'); await radio('submitway', 'etax'); await sleep(150);
  ok('e-Tax を選ぶと、6段目は送信の説明', /送信/.test(await text('#ip-teishutsu')));
  await tab('kc');
  ok('作成コーナーの表: 雑所得（業務）「該当する」と給与', /該当する/.test(await text()) && /給与所得/.test(await text()));
  // スマホの幅
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await tab('ippon'); await sleep(200);
  ok('スマホの幅でも横にはみ出さない（一本道）', await ev('document.documentElement.scrollWidth <= innerWidth + 2'));
  await shot('11-スマホの幅（一本道）');
  await b.send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false });
  // ===== 練習用 =====
  persona('練習用の家族（架空）を開いて見るだけの人', '練習用で一本道が見られる');
  await wipe(); await click('[data-act=demo]'); await sleep(300);
  ok('練習用（架空）: 退職した年の父が開く', /試験 健一さんの 令和8年分/.test(await text()));
  await tab('ippon'); await shot('12-練習用（退職した年の父）', true);
  ok('操作中のJS例外なし', b.st.errors.length === 0, b.st.errors.join(' | '));
  ok('外部への要求は0件', b.external().length === 0, J(b.external().map((r) => r.url)));
} catch (e) {
  if (e.startup) { console.error(e.message); process.exitCode = 3; } else { console.error(e); ok('例外なく最後まで実行', false, e.message); }
} finally { stopChrome(inst); }
const res = done();
if (TRIAL) {
  const L = ['# 使ってみた記録（' + TRIAL + '）', '', TOOL.name + ' v' + (await import('node:fs')).default.readFileSync(path.join(root, 'package.json'), 'utf8').match(/"version": "([^"]+)"/)[1] + '。配布 zip を展開して、ヘッドレス Chrome で file:// から最初の画面より操作しました（架空の人・架空の数字）。', ''];
  P.forEach((p, i) => { const end = i + 1 < P.length ? P[i + 1].from : checks.length; const cs = checks.slice(p.from, end); const bad = cs.filter((c) => !c[1]);
    L.push('## ' + (i + 1) + '. ' + p.name, '', 'めざす所: ' + p.goal, '', '結果: ' + (bad.length ? '**つまずきあり（' + bad.length + '件）**' : '**最後まで進めた（提出完了・納付／還付まで分かった）**'), '', '| 見た所・した事 | 結果 |', '|---|---|');
    for (const c of cs) L.push('| ' + c[0].replace(/\|/g, '／') + ' | ' + (c[1] ? 'OK' : 'つまずき') + ' |'); L.push(''); });
  fs.mkdirSync(path.join(root, 'docs', 'ux_trial'), { recursive: true }); fs.writeFileSync(path.join(root, 'docs', 'ux_trial', TRIAL + '.md'), L.join('\n') + '\n');
  console.log('書きました: docs/ux_trial/' + TRIAL + '.md');
}
process.exit(process.exitCode || 0);
