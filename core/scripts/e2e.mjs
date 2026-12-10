// 配布 zip を展開して、file:// で <道具>.html をヘッドレス Chrome で実際に操作する確認（CDP直接・依存なし）。
// 3つの道具（申告ノート・医療費ノート・年末調整ノート）で共通のスクリプト。tool.json の道具に合わせて確かめる中身を変える。
// 使い方: npm run release && npm run e2e
//  - 日本語・空白を含む場所に展開して file:// で開く／外部への通信が1件も起きないこと（Network のログ ＋ CSP）
//  - 最初の画面・次にやること・戻る/進む・番号を伏せる・右クリック・ゴミ箱・前の状態・ファイルへの自動保存・合わせる/入れ替える・鍵・
//    文字を大きく・この画面の読み方（簡潔版／詳しい版）・手引き・道具ごとの画面・ほかの道具とのファイルのやり取り
//  - 書き出し（xlsx・JSON）を本当にダウンロードして中身を検査し、画面写真を docs/screenshots/ に保存する
import fs from 'node:fs'; import path from 'node:path';
import { setup, launch, connect, stopChrome, reporter, sleep, SN, TOOL, root, mensekiCheck } from './e2e-lib.mjs';
// 年金ノートは画面の作りが違うので、専用のスクリプトで確かめる
if (TOOL.id === 'nenkin') { await import('./e2e-nenkin.mjs'); process.exit(process.exitCode || 0); }
if (TOOL.id === 'fukugyo' || TOOL.id === 'kojin') { await import('./e2e-kits.mjs'); process.exit(process.exitCode || 0); }
if (TOOL.id === 'shinkoku') { await import('./e2e-chooser.mjs'); process.exit(process.exitCode || 0); }
const env = await setup('e2e'); const { ok, done } = reporter();
const T = TOOL.id; const IS_S = T === 'shinkoku', IS_I = T === 'iryouhi', IS_N = T === 'nenmatsu';
const outDir = path.join(root, 'tests', 'e2e-out'); fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'docs', 'screenshots'))) if (f.endsWith('.png')) fs.unlinkSync(path.join(root, 'docs', 'screenshots', f));
const fixture = (n) => { const p = path.join(root, 'tests', 'fixtures', n); return fs.existsSync(p) ? p : null; };
let inst = null;
try {
  inst = await launch(env.work); const b = await connect(inst, env); const { ev, click, setVal, check, text, tab, shot, J } = b;
  const V = (expr) => ev('(()=>{const v=SNApp.V; const f=SN.model.filing(v,SNApp.Y,SNApp.P,false); return ' + expr + '})()');
  const stored = () => ev('localStorage.getItem(' + J(TOOL.key) + ')||""');
  const tabsText = () => text('#tabs');
  // ===== 1. 開く・外へ出ない =====
  await b.open();
  ok('file:// で開ける（日本語・空白入りの場所）', (await ev('location.protocol')) === 'file:' && (await ev('document.title')).startsWith(TOOL.name));
  await mensekiCheck(b, ok);
  if (IS_N) ok('最初の画面: 質問なしで、呼び名を聞くだけ（年末調整ノートは会社員用）', (await ev('document.querySelectorAll("[data-role]").length')) === 0 && await b.exists('#w-label'));
  else ok('最初の画面: 質問は1つ（' + TOOL.roles.length + 'つの大きなボタン）', /あなたに近いものを1つ選んでください/.test(await text()) && (await ev('document.querySelectorAll("[data-role]").length')) === TOOL.roles.length);
  ok('最初の画面でも「戻る」「進む」が上にあり、灰色（押せない）', await ev('document.querySelector("#b-undo").disabled && document.querySelector("#b-redo").disabled'));
  await shot('01-最初の画面');
  const attempts = await ev('(async()=>{const r={};' +
    'r.fetch = await fetch("https://example.com/?n=x").then(()=>"sent").catch(()=>"blocked");' +
    'r.post = await fetch("https://example.com/",{method:"POST",body:"x"}).then(()=>"sent").catch(()=>"blocked");' +
    'r.img = await new Promise(res=>{const i=new Image(); i.onload=()=>res("sent"); i.onerror=()=>res("blocked"); i.src="https://example.com/p.png"; setTimeout(()=>res("blocked"),1500)});' +
    'r.xhr = await new Promise(res=>{try{const x=new XMLHttpRequest(); x.open("GET","https://example.com/"); x.onload=()=>res("sent"); x.onerror=()=>res("blocked"); x.send()}catch(e){res("blocked")}});' +
    'r.ws = await new Promise(res=>{try{const w=new WebSocket("wss://example.com/"); w.onopen=()=>res("sent"); w.onerror=()=>res("blocked"); setTimeout(()=>res("blocked"),1500)}catch(e){res("blocked")}});' +
    'return r})()');
  await sleep(300);
  ok('外部への送信（fetch / POST / 画像 / XHR / WebSocket）は、すべて失敗する', Object.values(attempts).every((x) => x === 'blocked'), J(attempts));
  ok('Chrome が外部への要求を CSP で止めた（応答を受け取ったものは0件）', b.external().length > 0 && b.external().every((r) => b.st.failed.get(r.id) === 'csp' && !b.st.responded.has(r.id)));
  const extBefore = b.external().length;
  // ===== 2. 最初の画面 → はじめに（次にやること） =====
  if (IS_S) { await click('[data-role=pension]'); await sleep(150); ok('「年金をもらっている」を選ぶと、名前と生まれた年だけを聞く', await b.exists('#w-label') && await b.exists('#w-birth')); await setVal('#w-label', '母'); await setVal('#w-name', '検証 花子'); await setVal('#w-birth', '1952'); }
  if (IS_I) { await click('[data-role=self]'); await sleep(150); ok('「自分や家族の医療費」を選ぶと、名前だけを聞く', await b.exists('#w-label') && !(await b.exists('#w-birth'))); await setVal('#w-label', '母'); await setVal('#w-name', '検証 花子'); }
  if (IS_N) { await setVal('#w-label', 'わたし'); await setVal('#w-name', '検証 太郎'); }
  await click('[data-act=start]'); await sleep(250);
  const nSteps = IS_S ? 5 : IS_I ? 3 : 2;
  ok('はじめに: 大きな「次にやること」ボタンと「' + nSteps + 'つのうち0つ済み」', /次にやること：/.test(await text('#next')) && new RegExp(nSteps + 'つのうち 0つ 済み').test(await text()), (await text()).slice(0, 300));
  if (IS_S) ok('申告ノートに、医療費・年末調整の画面は無い（別の道具）／年金の人に売上・経費も出さない', !/医療費|年末調整|売上・経費|国の様式/.test(await tabsText()) && /年金/.test(await tabsText()), await tabsText());
  if (IS_I) ok('医療費ノートの画面は少ない（医療費・国の様式・作成コーナー・手順書・手引き・設定）', /医療費/.test(await tabsText()) && !/年金|年末調整|書類の置き場所|出したあと/.test(await tabsText()) && (await ev('document.querySelectorAll("#tabs [data-tab]").length')) === 7, await tabsText());
  if (IS_N) ok('年末調整ノートの画面は6つ（年末調整・確定申告も要る？・期限・手引き・設定）', /年末調整/.test(await tabsText()) && !/医療費|年金|作成コーナー/.test(await tabsText()) && (await ev('document.querySelectorAll("#tabs [data-tab]").length')) === 6, await tabsText());
  await shot('02-はじめに（次にやること）');
  await click('#next'); await sleep(150);
  ok('「次にやること」を押すと、その画面へ', new RegExp(IS_S ? '書類の置き場所' : IS_I ? '医療費' : '年末調整').test(await text('main h2')));
  // ===== 3. 戻る・進む =====
  await tab('settings'); await setVal('#np-label', '父'); await setVal('#np-name', '検証 次郎'); await click('[data-act=addperson]'); await sleep(150);
  ok('変更すると「戻る」が押せるようになる', await ev('!document.querySelector("#b-undo").disabled'));
  await click('#b-undo'); await sleep(200);
  ok('「戻る」: 家族の追加が消え、何を戻したか知らせる', !/検証 次郎/.test(await ev('document.querySelector("#ptable").innerHTML')) && /父さんの追加を戻しました/.test(await b.toast()), await b.toast());
  await click('#b-redo'); await sleep(200);
  ok('「進む」: もう一度追加される', /検証 次郎/.test(await ev('document.querySelector("#ptable").innerHTML')) && /やり直しました/.test(await b.toast()));
  await ev('document.activeElement && document.activeElement.blur(); document.body.focus(); true');
  await b.key('z', { ctrl: true, code: 'KeyZ', vk: 90 });
  ok('Ctrl+Z でも戻る', !/検証 次郎/.test(await ev('document.querySelector("#ptable").innerHTML')));
  await b.key('y', { ctrl: true, code: 'KeyY', vk: 89 });
  ok('Ctrl+Y で進む', /検証 次郎/.test(await ev('document.querySelector("#ptable").innerHTML')));
  ok('「戻る」「進む」は画面を変えても同じ場所（上の帯）にある', await ev('(()=>{const a=document.querySelector("#b-undo").getBoundingClientRect(); document.querySelectorAll("#tabs [data-tab]")[1].click(); const c=document.querySelector("#b-undo").getBoundingClientRect(); return Math.abs(a.top-c.top)<2 && Math.abs(a.left-c.left)<2 && getComputedStyle(document.querySelector("#top")).position==="sticky"})()'));
  // ===== 4. 番号を伏せる（設定） =====
  await tab('settings');
  ok('設定: 番号を伏せる（3種類 × 4つの選び方、1行の説明つき）', (await ev('document.querySelectorAll("[data-mask-type]").length')) === 3 && (await ev('document.querySelector("[data-mask-type=card]").options.length')) === 4 && /クレジットカード/.test(await text('#masking')));
  ok('はじめの設定: マイナンバー=全部、暗証番号=全部、カード番号=下4桁', (await ev('[...document.querySelectorAll("[data-mask-type]")].map(s=>s.value).join()')) === 'all,all,keep4');
  if (!IS_I) {
    // 医療費ノート以外: 家族の呼び名の欄で確かめる
    await setVal('#ptable tr[data-person]:last-child input[data-pp=label]', '父 123456789018'); await sleep(200);
    ok('マイナンバーらしき番号は、書いたその場で伏せる（止めない）', !(await stored()).includes('123456789018') && (await stored()).includes('＊＊＊＊＊＊＊＊＊＊＊＊'));
    await setVal('[data-mask-type=mynumber]', 'keep4'); await sleep(150);
    await setVal('#ptable tr[data-person]:last-child input[data-pp=label]', '父 123456789018'); await sleep(200);
    ok('設定を「下4桁を残す」にすると、そのとおりに伏せる（設定はノートのファイルに入る）', (await stored()).includes('父 ＊＊＊＊＊＊＊＊9018') && JSON.parse(await stored()).settings.mask.mynumber === 'keep4');
    await setVal('#ptable tr[data-person]:last-child input[data-pp=label]', '父'); await sleep(150);
    await setVal('#ptable tr[data-person]:last-child input[data-pp=name]', '診察券 0012345'); await ev('(()=>{const e=document.querySelector("#ptable tr[data-person]:last-child input[data-pp=name]"); e.focus(); e.setSelectionRange(4,11); return true})()');
    await b.rightClick('#ptable tr[data-person]:last-child input[data-pp=name]');
    ok('入力欄で文字を選んで右クリック →「この番号を伏せる」（全部・下2桁・下4桁・伏せない）', /この番号を全部伏せる/.test(await text('#ctx')) && /下2桁/.test(await text('#ctx')) && /伏せない/.test(await text('#ctx')));
    await click('#ctx [data-m-mask=keep2]'); await sleep(200);
    ok('選んだ所を下2桁を残して伏せる', (await ev('document.querySelector("#ptable tr[data-person]:last-child input[data-pp=name]").value')) === '診察券 ＊＊＊＊＊45');
    await shot('03-設定（番号を伏せる）');
  }
  // ===== 5. 医療費（医療費ノート） =====
  let nMed = 0;
  if (IS_I) {
    await tab('medical');
    await setVal('#m-payee', 'ひかり薬局', 'input');
    ok('名前から区分を自動で選ぶ（薬局→医薬品購入）', await ev('document.querySelector("input[name=m-cat][value=drug]").checked'));
    await setVal('#m-paid', '1,230'); await setVal('#m-date', '3/5'); await click('[data-act=addmed]'); await sleep(200);
    ok('1件ずつ追加できる（3/5 → 2026-03-05）', /2026-03-05/.test(await text('#medlist')) && /1,230円/.test(await text('#medlist')));
    await setVal('#m-payee', 'みどり内科'); await setVal('#m-paid', '2000'); await setVal('#m-note', '受付でマイナンバー 123456789018 を確認'); await sleep(100);
    ok('マイナンバーらしき番号は、書いたその場で伏せる（止めない）', (await ev('document.querySelector("#m-note").value')) === '受付でマイナンバー ＊＊＊＊＊＊＊＊＊＊＊＊ を確認' && /伏せました/.test(await text('.gmsg')));
    await click('[data-act=addmed]'); await sleep(200);
    ok('伏せたまま保存される（元の番号はどこにも残らない）', !(await stored()).includes('123456789018') && (await stored()).includes('＊＊＊＊＊＊＊＊＊＊＊＊'));
    await tab('settings'); await setVal('[data-mask-type=mynumber]', 'keep4'); await sleep(150); await shot('03-設定（番号を伏せる）');
    await tab('medical'); await setVal('#m-payee', 'あおば歯科'); await setVal('#m-paid', '3000'); await setVal('#m-note', '個人番号 123456789018'); await click('[data-act=addmed]'); await sleep(200);
    ok('設定を「下4桁を残す」にすると、そのとおりに伏せる', (await stored()).includes('個人番号 ＊＊＊＊＊＊＊＊9018') && JSON.parse(await stored()).settings.mask.mynumber === 'keep4');
    await setVal('#m-payee', 'さくら薬局'); await setVal('#m-paid', '500'); await setVal('#m-note', 'カード 4111 1111 1111 1111 で支払い'); await click('[data-act=addmed]'); await sleep(200);
    ok('カード番号は、はじめの設定で下4桁を残す', (await stored()).includes('カード ＊＊＊＊ ＊＊＊＊ ＊＊＊＊ 1111'));
    await setVal('#m-payee', 'こもれび整骨院'); await setVal('#m-paid', '1500'); await setVal('#m-note', '取引番号 123456789018 T1234567890123'); await click('[data-act=addmed]'); await sleep(200);
    ok('取引番号・インボイスの登録番号は伏せない', (await stored()).includes('取引番号 123456789018 T1234567890123'));
    const paste = fs.readFileSync(path.join(env.dir, 'examples', '貼り付けの例.txt'), 'utf8').replace(/^\uFEFF/, '');
    await ev('document.querySelector("#paste").closest("details").open=true; true');
    await setVal('#paste', paste, 'input'); await click('[data-act=readpaste]'); await sleep(200);
    ok('貼り付けたメモを読み取る（4件）', /4件 入れられます/.test(await text('#preview')), await text('#preview'));
    await click('[data-act=commit]'); await sleep(200);
    nMed = await V('f.medical.length');
    ok('貼り付けを入れると医療費が増える', nMed === 9, String(nMed));
    // 写真の読み取り結果（明細ノートの読み取り係・Grok）: 1件ずつ確かめる
    await b.setFile('#f-any', path.join(env.dir, 'examples', '写真の読み取り結果の例.json')); await sleep(300);
    ok('写真の読み取り結果: 1件ずつ確かめる画面（写真つき）', /3件のうち 1件目/.test(await text('#intake')) && await ev('!!document.querySelector("#intake img")'));
    ok('読み取った候補が入っている（日付・名前・金額）', (await ev('document.querySelector("#i-date").value')) === '2026-05-12' && (await ev('document.querySelector("#i-paid").value')) === '1520' && /みどり内科/.test(await ev('document.querySelector("#i-payee").value')));
    await shot('04-1件ずつ確かめる（写真）');
    await setVal('#i-paid', '1530'); await click('[data-act=intake-ok]'); await sleep(200);
    ok('直してから入れられる（1,520 → 1,530）', (await V('f.medical.some(m=>m.paid===1530)')) && /3件のうち 2件目/.test(await text('#intake')));
    await click('[data-act=intake-ok]'); await sleep(200);
    ok('読めなかった写真は、その旨を出して次へ', /読めませんでした/.test(await text('#intake')));
    await click('[data-act=intake-skip]'); await sleep(150);
    ok('確かめ終わると件数を出す', /2件を入れました/.test(await text('#intake')));
    await click('[data-act=intake-close]'); await sleep(150);
    await b.setFile('#f-any', path.join(env.dir, 'examples', '取り込み用JSONの例.json')); await sleep(300);
    ok('取り込み用JSON（Grok）も1件ずつ確かめる', /3件のうち 1件目/.test(await text('#intake')));
    for (let i = 0; i < 3; i++) { await click('[data-act=intake-ok]'); await sleep(180); }
    ok('残りの交通費・書類は一覧で入れる', /交通費 1件/.test(await text('#preview')));
    await click('[data-act=commit]'); await sleep(200);
    ok('取り込み用JSONの全部が入る', (await V('f.transport.length')) === 1);
  }
  // ===== 6. 右クリック・長押し・Shift+F10・「操作」ボタン（一覧の行） =====
  if (IS_I || IS_S) {
    if (IS_S) { await tab('docs'); }
    const listSel = IS_I ? '#medlist' : '#doctable'; const listName = IS_I ? 'medical' : 'documents';
    const firstRow = listSel + ' tr[data-row]';
    const count = () => V('f.' + listName + '.length');
    await b.rightClick(firstRow);
    ok('行の上で右クリックすると、自分のメニュー（複製・削除など）', await ev('!document.querySelector("#ctx").hidden') && /複製/.test(await text('#ctx')) && /削除/.test(await text('#ctx')) && (!IS_I || (/分類（区分）を直す/.test(await text('#ctx')) && /だれの分かを変える/.test(await text('#ctx')))));
    await shot('05-右クリックのメニュー');
    if (IS_I) {
      const rowId = await ev('document.querySelector(' + J(firstRow) + ').dataset.row.split(":")[1]');
      await click('#ctx [data-m-row=cat]'); await sleep(250);
      ok('「分類を直す」で選ぶ画面が出る', await ev('document.querySelector("#dlg").open') && /区分を直す/.test(await text('#dlg')));
      await ev('document.querySelectorAll("#dlg input[name=c]").forEach(c=>c.checked=c.value==="other"); true'); await b.dlg('ok');
      ok('区分が直る', await V('f.medical.find(m=>m.id===' + J(rowId) + ').cats.other===true'));
    } else await b.key('Escape', { code: 'Escape', vk: 27 });
    await b.focus(firstRow); await b.key('F10', { shift: true, code: 'F10', vk: 121 });
    ok('Shift+F10 でも同じメニュー（キーボードだけで使える）', await ev('!document.querySelector("#ctx").hidden && document.activeElement.closest("#ctx")!==null'));
    await b.key('Escape', { code: 'Escape', vk: 27 });
    ok('Esc でメニューを閉じ、元の行に戻る', await ev('document.querySelector("#ctx").hidden && document.activeElement.matches("tr[data-row]")'));
    await b.focus(firstRow); await b.key('ContextMenu', { code: 'ContextMenu', vk: 93 });
    ok('メニューキーでも開く', await ev('!document.querySelector("#ctx").hidden'));
    const c0 = await count();
    await click('#ctx [data-m-row=dup]'); await sleep(200);
    const n1 = await count();
    ok('「複製する」', n1 === c0 + 1, String(n1));
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    await b.longPress(listSel + ' tr[data-row]:nth-of-type(3)');
    ok('長押し（タッチ）でも同じメニュー', await ev('!document.querySelector("#ctx").hidden'));
    await click('#ctx [data-m-row=delete]'); await sleep(200);
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    ok('「削除」は確かめずにすぐ消え（ゴミ箱へ）、戻し方を知らせる', (await count()) === n1 - 1 && (await V('v.trash.length')) === 1 && /ゴミ箱で戻せます/.test(await b.toast()));
    await click('#b-undo'); await sleep(200);
    ok('「戻る」で削除を戻し、「○○の削除を戻しました」と出す', (await count()) === n1 && /の削除を戻しました/.test(await b.toast()), await b.toast());
    await click(listSel + ' [data-ops]'); await sleep(150);
    ok('見えるボタン「操作」からも同じメニュー', await ev('!document.querySelector("#ctx").hidden') && /削除/.test(await text('#ctx')));
    if (IS_I) {
      await click('#ctx [data-m-row=who]'); await sleep(250);
      await ev('(()=>{const s=document.querySelector("#dlg select[name=who]"); s.value=[...s.options].find(o=>/父/.test(o.textContent)).value; return true})()'); await b.dlg('ok');
      ok('「だれの分かを変える」', /父/.test(await text('#medlist tr[data-row]')) || (await V('f.medical.some(m=>SN.model.person(v,m.patient).label==="父")')));
      await setVal('#m-note', '診察券 0012345'); await ev('(()=>{const e=document.querySelector("#m-note"); e.focus(); e.setSelectionRange(4,11); return true})()');
      await b.rightClick('#m-note');
      ok('入力欄で文字を選んで右クリック →「この番号を伏せる」', /この番号を全部伏せる/.test(await text('#ctx')) && /下2桁/.test(await text('#ctx')));
      await click('#ctx [data-m-mask=keep2]'); await sleep(150);
      ok('選んだ所を下2桁を残して伏せる', (await ev('document.querySelector("#m-note").value')) === '診察券 ＊＊＊＊＊45');
      await ev('(()=>{const td=[...document.querySelectorAll("#medlist [data-f=payee]")].find(t=>/こもれび/.test(t.textContent)); const r=document.createRange(); const tn=td.firstChild; r.setStart(tn,0); r.setEnd(tn,4); const s=getSelection(); s.removeAllRanges(); s.addRange(r); document.dispatchEvent(new Event("selectionchange")); return true})()'); await sleep(150);
      await click('[data-act=maskmenu]'); await sleep(150);
      ok('見えるボタン「選んだ文字を伏せる」でも同じメニュー', /伏せる/.test(await text('#ctx')));
      await click('#ctx [data-m-mask=all]'); await sleep(200);
      ok('一覧の行の中で選んだ文字を伏せる', await V('f.medical.some(m=>m.payee==="＊＊＊＊整骨院")'));
      await click('#medlist [data-ops]'); await sleep(100);
    } else await click('#ctx [data-m-row=delete]').catch(() => {});
    // ===== 7. ゴミ箱 =====
    if (IS_I) { await click('#ctx [data-m-row=delete]'); await sleep(150); }
    await sleep(150); await tab('settings');
    ok('設定 → ゴミ箱に、消した物と日時が出る', /ゴミ箱（1件）/.test(await text('#trash')), await text('#trash'));
    await click('#trash [data-restore]'); await sleep(200);
    ok('ゴミ箱から「戻す」', /ゴミ箱（0件）/.test(await text('#trash')) && /元の場所に戻しました/.test(await b.toast()));
  }
  // ===== 7b. 前の状態 =====
  await tab('settings');
  ok('前の状態の一覧（時刻つき）がある', (await ev('document.querySelectorAll("#snaps [data-snap]").length')) >= 1 && /:/.test(await text('#snaps')));
  const beforeSnap = await ev('JSON.stringify(SNApp.V.people.map(p=>p.label))');
  const last = await ev('document.querySelectorAll("#snaps [data-snap]").length - 1');
  await click('#snaps [data-snap="' + last + '"]'); await sleep(250);
  ok('「この状態に戻す」で前の状態に戻る（始めたときは家族1人）', (await ev('SNApp.V.people.length')) === 1 && /状態に戻しました/.test(await b.toast()));
  await click('#b-undo'); await sleep(200);
  ok('前の状態に戻したのも「戻る」で取り消せる', (await ev('JSON.stringify(SNApp.V.people.map(p=>p.label))')) === beforeSnap);
  await tab('settings'); await shot('06-設定（ゴミ箱・前の状態）', true);
  // ===== 8. ファイルへの自動保存 =====
  const change = async (tag) => {
    if (IS_I) { await tab('medical'); await setVal('#m-payee', 'ふたば眼科' + tag); await setVal('#m-paid', '2400'); await click('[data-act=addmed]'); await sleep(400); }
    else if (IS_S) { await tab('docs'); await setVal('#doctable tr[data-row] input[data-dk=issuer]', 'ふたば' + tag); await sleep(400); }
    else { await tab('nencho'); await click('[data-nq=dep16]'); await sleep(400); }
  };
  ok('file:// の Chrome でファイルへの自動保存（File System Access API）が使える', await ev('window.isSecureContext && typeof window.showSaveFilePicker==="function"'));
  await tab('settings');
  await ev('window.__writes=[]; window.showSaveFilePicker=async()=>({name:' + J(TOOL.name + '.json') + ', queryPermission:async()=>"granted", createWritable:async()=>({write:async(d)=>{window.__writes.push(d)}, close:async()=>{}})}); true');
  await click('[data-act=choosefile]'); await sleep(400);
  ok('保存するファイルを選ぶと、すぐ書き込む', (await ev('window.__writes.length')) >= 1 && new RegExp(TOOL.name + '\\.json」に自動保存').test(await text('#savestate')), await text('#savestate'));
  const w0 = await ev('window.__writes.length');
  await change('A');
  ok('変えるたびに、そのファイルへ自動で保存する', (await ev('window.__writes.length')) > w0);
  await tab('settings'); await click('[data-act=stopfile]'); await sleep(150);
  await ev('delete window.showSaveFilePicker; window.showSaveFilePicker=undefined; true'); await tab('settings');
  ok('使えないブラウザでは、やさしい案内と「控えを保存」ボタン', /自動保存が使えません/.test(await text('#filesave')) && await b.exists('#filesave [data-act=backup]'));
  await change('B');
  ok('上の帯に、最後に保存した時刻と「控えを保存」', /ファイルの控え/.test(await text('#savestate')) && /変更あり/.test(await text('#savestate')) && await b.exists('#savestate [data-act=backup]'));
  ok('保存していない変更があると、閉じる前に確かめる（beforeunload）', await ev('(()=>{const e=new Event("beforeunload",{cancelable:true}); window.dispatchEvent(e); return e.defaultPrevented})()'));
  await click('#savestate [data-act=backup]');
  const jf = await b.waitFile((f) => f.endsWith('.json'));
  ok('「控えを保存」で1クリックでダウンロード（' + TOOL.name + '_日付.json）', !!jf && path.basename(jf).startsWith(TOOL.name + '_'));
  ok('控えを保存したあとは、閉じても確かめない', await ev('(()=>{const e=new Event("beforeunload",{cancelable:true}); window.dispatchEvent(e); return !e.defaultPrevented})()'));
  const jt = jf ? fs.readFileSync(jf, 'utf8') : ''; if (jf) fs.copyFileSync(jf, path.join(outDir, 'e2e-保存.json'));
  ok('保存したファイルに元の番号が入っていない', jt && !/123456789018(?!\d)/.test(jt.replace('取引番号 123456789018', '')) && !/4111 1111 1111 1111/.test(jt));
  // ===== 9. 別のノートを開く（合わせる・入れ替える） =====
  const other = SN.model.newVault(); const op = SN.model.addPerson(other, { label: 'いとこ', name: '検証 三郎' }); SN.model.filing(other, 2026, op.id, true); other.settings.filer = op.id; other.settings.year = 2026;
  const otherPath = path.join(env.work, 'べつのノート.json'); fs.writeFileSync(otherPath, JSON.stringify(other));
  const p0 = await ev('SNApp.V.people.length');
  await b.setFile('#f-json', otherPath); await sleep(300);
  ok('別のノートを開く前に聞く（合わせる・入れ替える・やめる）', await ev('document.querySelector("#dlg").open') && /合わせる/.test(await text('#dlg-btns')) && /入れ替える/.test(await text('#dlg-btns')));
  await shot('07-別のノートを開く');
  await b.dlg('merge');
  ok('「合わせる」: いまのノートに足す', (await ev('SNApp.V.people.length')) === p0 + 1);
  await b.setFile('#f-json', otherPath); await sleep(300); await b.dlg('replace');
  ok('「入れ替える」: ファイルの中身になる', (await ev('SNApp.V.people.length')) === 1);
  await click('#b-undo'); await sleep(200);
  ok('入れ替えも「戻る」で元に戻せる', (await ev('SNApp.V.people.length')) === p0 + 1);
  ok('開く前の状態も「前の状態」に取ってある', /開く前/.test(await ev('localStorage.getItem(' + J(TOOL.slug + '.snapshots') + ')')));
  await ev('(()=>{const v=SNApp.V; const p=v.people.find(x=>x.label==="いとこ"); if(p){SN.app.mutate("いとこを消す",()=>{v.people=v.people.filter(x=>x!==p); for(const y of Object.keys(v.filings)) delete v.filings[y][p.id];},{year:false})} SN.app.set({P: v.people[0].id}); SN.app.render(); return true})()');
  // ===== 10. 道具ごとの中身 =====
  if (IS_S) {
    await tab('pension');
    await setVal('[data-pen] [data-pk=paid]', '1990000'); await setVal('[data-pen] [data-pk=withheld]', '12500'); await setVal('[data-pen] [data-pk=socIns]', '188000'); await sleep(150); await tab('pension');
    ok('年金の所得を計算（65歳以上・1,990,000円 → 890,000円）', /890,000円/.test(await text()) && /公的年金等控除/.test(await text()));
    await shot('08-年金');
    await tab('kc');
    ok('作成コーナーの入力: 年金の画面ごとの手順と、あなたの数字', /公的年金等の入力/.test(await text('#guide')) && /1,990,000円/.test(await text('#guide')));
    ok('作成コーナーの入力: 医療費控除は「医療費ノートのファイルを取り込む」か「受けない」', /医療費ノート/.test(await text('#medin')) && await b.exists('#medin [data-act=medimport]') && await b.exists('#medin [data-act=nomed]'));
    await b.setFile('#f-med', path.join(env.dir, 'examples', '医療費ノートで作ったファイルの例（架空）.json')); await sleep(400);
    ok('医療費ノートのファイルを取り込む: 件数を知らせる（戻せる）', /医療費 \d+件を取り込みました/.test(await b.toast()), await b.toast());
    ok('取り込んだ医療費の合計と、差し引ける額が出る', /169,010円/.test(await text('#medin')) && /医療費で差し引ける額/.test(await text('#medin')), await text('#medin'));
    ok('取り込んだ医療費は、医療費控除の作成コーナーの手順書にも入る（入力順ガイド）', await ev('/医療費/.test(SN.forms.kcGuideHTML(SNApp.V,SNApp.Y,SNApp.P))'));
    await click('#b-undo'); await sleep(200);
    ok('取り込みも「戻る」で取り消せる', !/169,010円/.test(await text('#medin')) && /医療費ノートの取り込み/.test(await b.toast()));
    await click('#b-redo'); await sleep(200);
    await click('[data-act=printkc]'); await sleep(150);
    ok('印刷すると「済み」になる', (await ev('window.__printed')) >= 1 && (await V('f.guidePrinted')) === true);
    await shot('10-作成コーナーの入力（医療費を取り込んだ後）', true);
    // 事業（設定ですべての画面を出す）・明細ノートの売上・経費
    await tab('settings'); await check('#showall', true); await sleep(150);
    ok('「すべての画面を出す」で、売上・経費も出る（それでも医療費・年末調整は出ない）', /売上・経費/.test(await tabsText()) && !(await b.exists('#tabs [data-tab=medical]')) && !(await b.exists('#tabs [data-tab=nencho]')));
    await tab('business'); await b.setFile('#f-biz', path.join(env.dir, 'examples', '事業の取り込みの例.json')); await sleep(300);
    ok('明細ノートの売上・経費（business ブロック）を読み込める', /事業の売上・経費/.test(await text('#preview')));
    await click('[data-act=commit]'); await sleep(200);
    ok('収支内訳書の欄に振り分け、所得を出す（3,612,000 − 1,114,000 ＝ 2,498,000円）', /2,498,000円/.test(await text()) && /通信費/.test(await text()));
    await click('[data-act=shushimemo]'); await sleep(150);
    ok('収支内訳書の転記メモ（国税庁の様式ではない）を開く', (await ev('window.__opened.length')) >= 1);
    await shot('12-売上と経費', true);
    await tab('forms');
    ok('国の様式: 申告ノートは収支内訳書（国税庁のページへ）だけ。医療費の様式は入っていない', /収支内訳書/.test(await text()) && !/医療費集計フォーム/.test(await text()) && !(await ev('!!window.SN.template')));
    await shot('09-国の様式');
    // 鍵
    await tab('result'); await click('[data-act=lock]'); await sleep(200);
    ok('「提出済みにして鍵をかける」: 上に帯が出る', /鍵がかかっています/.test(await text('#lockbar')));
    await tab('pension');
    ok('鍵がかかると入力欄が押せない', await ev('document.querySelector("[data-pen] [data-pk=paid]").disabled'));
    await ev('SN.app.mutate("テスト",()=>{SN.model.filing(SNApp.V,SNApp.Y,SNApp.P).pension.length=0}); true');
    ok('鍵がかかった年は、変更そのものを受け付けない', (await V('f.pension.length')) === 1 && /鍵がかかっています/.test(await b.toast()));
    await shot('11-鍵（提出済み）');
    await click('#lockbar [data-act=unlock]'); await sleep(150);
    ok('鍵を外すと、また直せる', await ev('!document.querySelector("[data-pen] [data-pk=paid]").disabled'));
    // ほかの道具の画面へのリンク
    await ev('SN.app.setTab("medical"); true'); await sleep(200);
    ok('ほかの道具の画面（医療費）へ行こうとすると「医療費ノートにあります」と案内する', await ev('document.querySelector("#dlg").open') && /医療費ノート/.test(await text('#dlg')));
    await b.dlg('ok');
    // v0.3 までのファイル（医療費・年末調整が入っている）を開く
    await b.setFile('#f-json', path.join(root, 'tests', 'fixtures', 'v03-note.json')); await sleep(300); await b.dlg('replace'); await sleep(300); await tab('home');
    ok('v0.3 のファイル: 「医療費と年末調整は、別のノートに分かれました」と、残っている件数を出す', /別のノートに分かれました/.test(await text('#split-notice')) && /医療費 17件・年末調整の答え/.test(await text('#split-notice')) && /消していません/.test(await text('#split-notice')));
    ok('v0.3 のファイル: 医療費と年末調整の答えは消えずに残る（保存の中身）', JSON.parse(await stored()).filings['2026'][JSON.parse(await stored()).settings.filer].nencho.answers.life === true && (await V('f.medical.length')) === 9);
    ok('v0.3 のファイル: 医療費控除の数字はそのまま作成コーナーの入力に出る', await ev('/医療費/.test(SN.forms.kcGuideHTML(SNApp.V,SNApp.Y,SNApp.P))'));
    await shot('13-v0.3のファイルを開いたとき');
    await click('#split-notice [data-act=split04ok]'); await sleep(200);
    ok('「分かった」で案内を閉じる（ファイルに覚える）', !(await b.exists('#split-notice')) && JSON.parse(await stored()).settings.split04 === true);
  }
  if (IS_I) {
    await tab('medical');
    await ev('document.querySelector("#sogo").closest("details").open=true; true'); await setVal('#sogo', '890000'); await sleep(200); await tab('medical');
    ok('医療費の画面に、1年の所得の合計と差し引ける額', /1年の所得の合計/.test(await text()) && /890,000円/.test(await text()) && /医療費で差し引ける額/.test(await text()));
    await click('[data-act=xlsx]'); const xf = await b.waitFile((f) => f.endsWith('.xlsx'));
    ok('医療費集計フォーム（xlsx）がダウンロードされる', !!xf);
    if (xf) { const p = await SN.medical.parseForm(new Uint8Array(fs.readFileSync(xf))); const exp = await ev('SN.medical.totals(SNApp.V,SNApp.Y,SNApp.P).paid'); ok('xlsx を読み戻すと画面の合計と同じ', p.version === 'Ver.3.1' && p.rows.reduce((a, r) => a + r.paid, 0) === exp); fs.copyFileSync(xf, path.join(outDir, 'e2e-医療費集計フォーム.xlsx')); }
    ok('書き出すと「次にやること」の書き出しが済みになる', (await V('f.medExported')) === true);
    await ev('document.querySelector("#q-payee").closest("details").open=true; true');
    await setVal('#q-payee', 'ひかり薬局'); await setVal('#q-drug', 'かぜ薬'); await setVal('#q-paid', '15800'); await click('[data-act=addsm]'); await sleep(200);
    await check('[data-eff=tokutei]', true); await setVal('#q-issuer', 'みどり市'); await sleep(150);
    ok('市販薬の特例: 差し引ける額（15,800 − 12,000 ＝ 3,800円）と、どちらか一方だけの説明', /3,800円/.test(await text()) && /どちらか一方だけ/.test(await text()));
    await click('[data-act=smform]'); await sleep(200);
    ok('セルフメディケーション税制の明細書（国税庁の様式）を印刷用に開く', (await ev('window.__opened.length')) === 1 && /^blob:/.test(await ev('window.__opened[0]')));
    const smHTML = await ev('SN.forms.selfmedHTML(SNApp.V,SNApp.Y,SNApp.P,"x")');
    ok('明細書には出典（国税庁ホームページを加工して作成）と入れた数字', /出典：国税庁ホームページ/.test(smHTML) && /15,800/.test(smHTML) && /検証 花子/.test(smHTML));
    await tab('forms');
    ok('国の様式: 同梱2つ（医療費集計フォーム・明細書）と国税庁のページへ1つ。収支内訳書は無い', (await ev('[...document.querySelectorAll("main .card h3")].filter(h=>/数字を入れて出せます/.test(h.textContent)).length')) === 2 && (await ev('[...document.querySelectorAll("main .card h3")].filter(h=>/国税庁のページから/.test(h.textContent)).length')) === 1 && !/収支内訳書/.test(await text()));
    ok('申告ノートへ渡すファイルの案内（ファイルに保存）', /確定申告のノートで使うとき/.test(await text('#handoff')));
    await shot('09-国の様式', true);
    await click('#handoff [data-act=savejson]'); const hf = await b.waitFile((f) => f.endsWith('.json') && f !== jf);
    let handed = null; try { handed = hf ? JSON.parse(fs.readFileSync(hf, 'utf8')) : null; } catch (e) { /* */ }
    if (handed) {
      // 申告ノートで取り込めるか（同じ共通の中身で、申告ノートとして取り込む）
      SN.useTool('shinkoku'); const sv = SN.model.newVault(); const sp = SN.model.addPerson(sv, { label: '母', name: '検証 花子' }); SN.model.filing(sv, 2026, sp.id, true);
      const res = SN.model.importMedical(sv, SN.model.load(JSON.parse(JSON.stringify(handed))), 2026, sp.id); SN.useTool(T);
      ok('保存したファイルは、申告ノートで取り込める（医療費の件数が同じ）', res.count === (await V('f.medical.length+f.transport.length+f.selfmed.length')), JSON.stringify(res));
      fs.copyFileSync(hf, path.join(outDir, 'e2e-申告ノートへ.json'));
    } else ok('保存したファイルは、申告ノートで取り込める', false, 'ダウンロードなし');
    await tab('kc');
    ok('作成コーナーの入力: 医療費控除の手順だけ（入力方法の選択・要確認つき）', /医療費集計フォームを読み込む/.test(await text('#guide')) && /要確認/.test(await text('#guide')) && !(await b.exists('[data-act=tbkc]')));
    await click('[data-act=printkc]'); await sleep(150);
    ok('印刷すると「済み」になる', (await V('f.kcMedDone')) === true);
    await shot('10-作成コーナーの入力（医療費）', true);
    // 鍵（設定）
    await tab('settings'); await click('#lockcard [data-act=lock]'); await sleep(200);
    ok('設定の「出し終わったら鍵をかける」: 上に帯が出る', /鍵がかかっています/.test(await text('#lockbar')));
    await tab('medical');
    ok('鍵がかかると入力欄とボタンが押せない', await ev('document.querySelector("#m-payee").disabled && document.querySelector("[data-act=addmed]").disabled'));
    await shot('11-鍵（出し終わった）');
    await click('#lockbar [data-act=unlock]'); await sleep(150);
    ok('鍵を外すと、また直せる', await ev('!document.querySelector("#m-payee").disabled'));
    // 手伝う人
    await tab('settings'); await ev('(()=>{const r=document.querySelector("input[name=role][value=helper]"); r.checked=true; r.dispatchEvent(new Event("change",{bubbles:true}))})()'); await sleep(200);
    await tab('home');
    ok('「親の医療費を手伝う」にすると、手順書の印刷も次にやることに入る', /手順書を印刷して/.test(await text()));
    await tab('guides');
    ok('手順書: 手伝う人用が最初に出る（医療費の段だけ・年金の段は無い）', /医療費控除を手伝う人の手順書/.test(await text('#guide')) && !/年金の源泉徴収票/.test(await text('#guide')));
    await ev('window.__printed=0'); await click('main [data-act=print]'); await sleep(200);
    ok('手順書を印刷すると「済み」になる', (await ev('window.__printed')) === 1 && (await V('f.medGuidePrinted')) === true);
    await ev('SN.app.setTab("pension"); true'); await sleep(200);
    ok('ほかの道具の画面（年金）へ行こうとすると「年金ノートにあります」と案内する', await ev('document.querySelector("#dlg").open') && /年金ノート/.test(await text('#dlg')));
    await b.dlg('ok');
    const v3 = fixture('v03-note.json');
    if (v3) {
      await b.setFile('#f-json', v3); await sleep(300); await b.dlg('replace'); await sleep(300); await tab('medical');
      ok('申告ノート v0.3 のファイルを開くと、医療費がそのまま続きから使える', (await V('f.medical.length')) === 9 && /169,010円/.test(await text('#med-total')));
      await tab('home'); ok('年金などほかの記録は消さずに残していると知らせる', /年金/.test(await text('#other-notice')) && /消さずに残しています/.test(await text('#other-notice')));
    }
  }
  if (IS_N) {
    await tab('nencho');
    ok('年末調整: 何もしなくても、扶養控除等申告書と基礎控除…の申告書が出る', /扶養控除等（異動）申告書/.test(await text('#nencho-plan')) && /特定親族特別控除申告書/.test(await text('#nencho-plan')));
    await click('[data-nq=life]'); await sleep(150); await click('[data-nq=spouse]'); await sleep(150);
    ok('年末調整: 答えると、出す申告書と証明書が変わる', /保険料控除申告書/.test(await text('#nencho-plan')) && /生命保険料控除証明書/.test(await text('#nencho-plan')) && /配偶者の欄も書きます/.test(await text('#nencho-plan')));
    await click('#nencho-plan [data-sec=nc-hoken]'); await sleep(150);
    ok('年末調整: 「書き方を見る」で書き方が開く', (await ev('document.querySelector("#dlg").open')) && /保険料控除申告書の書き方/.test(await text('#dlg')));
    await b.dlg('close');
    await ev('window.__printed=0'); await click('#nencho-plan [data-act=print]'); await sleep(150);
    ok('年末調整: 一覧を印刷できる', (await ev('window.__printed')) === 1);
    ok('年末調整で済まない人: 申告ノート・医療費ノートを案内する', /申告ノート/.test(await text()) && /医療費ノート/.test(await text()));
    await click('[data-act=tbnenchodone]'); await sleep(150);
    await tab('home'); ok('年末調整: 「勤務先に出した」で済みになり、次は「確定申告も要るか」', /確定申告も要るか/.test(await text('#next')));
    await click('#b-undo'); await sleep(150);
    ok('年末調整: 「戻る」で取り消せる（何を戻したか出る）', /年末調整の申告書を出した.*を戻しました/.test(await b.toast()) && /年末調整の書類/.test(await text('#next')));
    await tab('flow');
    ok('「確定申告も要る？」: 給与だけ・あてはまる物で結果が出る', /結果/.test(await text('#flowres')));
    await tab('schedule');
    ok('期限: 年末調整の物だけ（確定申告の期間は出さない）', /年末調整の申告書を勤務先へ出す/.test(await text()) && !/確定申告の期間/.test(await text()));
    await shot('08-期限');
    await tab('settings'); await click('#lockcard [data-act=lock]'); await sleep(200);
    ok('設定の「出し終わったら鍵をかける」: 上に帯が出る', /鍵がかかっています/.test(await text('#lockbar')));
    await tab('nencho');
    ok('鍵がかかると答えを変えられない', await ev('document.querySelector("[data-nq=life]").disabled'));
    await click('#lockbar [data-act=unlock]'); await sleep(150);
    await ev('SN.app.setTab("medical"); true'); await sleep(200);
    ok('ほかの道具の画面（医療費）へ行こうとすると「医療費ノートにあります」と案内する', await ev('document.querySelector("#dlg").open') && /医療費ノート/.test(await text('#dlg')));
    await b.dlg('ok');
    const v3 = fixture('v03-note.json');
    if (v3) {
      await b.setFile('#f-json', v3); await sleep(300); await b.dlg('replace'); await sleep(300); await tab('nencho');
      ok('申告ノート v0.3 のファイルを開くと、年末調整の答えが続きから使える', await ev('document.querySelector("[data-nq=life]").checked && document.querySelector("[data-nq=spouse]").checked'));
      await tab('home'); ok('医療費・年金などほかの記録は消さずに残していると知らせる', /医療費/.test(await text('#other-notice')) && /消さずに残しています/.test(await text('#other-notice')));
    }
  }
  // ===== 11. 見やすさ・キーボード =====
  await tab('home'); await click('#b-big'); await sleep(150);
  ok('「文字を大きく」で全体の文字が大きくなる', await ev('document.documentElement.classList.contains("big") && parseFloat(getComputedStyle(document.documentElement).fontSize)>=24'));
  await shot('14-文字を大きく'); await click('#b-big'); await sleep(100);
  ok('ボタンは大きい（高さ44px以上）', await ev('[...document.querySelectorAll("main .btn:not(.small)")].every(b=>b.getBoundingClientRect().height>=44)'));
  ok('すべての操作はボタン（キーボードで届く）', await ev('[...document.querySelectorAll("[data-act],[data-ops],[data-tab]")].every(e=>e.tagName==="BUTTON"||e.tagName==="A")'));
  // ===== 12. 練習用のデータと画面写真 =====
  await tab('settings'); await click('[data-act=demo]'); await sleep(300);
  if (IS_N) ok('練習用の会社員（架空）を開ける', /試験 太郎さんの 令和8年分/.test(await text()));
  else ok('練習用の家族（架空）を開ける', /試験 梅子さんの 令和8年分/.test(await text()));
  await shot('15-はじめに（練習用）');
  if (IS_I) { await tab('medical'); ok('練習用の家族: 医療費合計 169,010円', /169,010円/.test(await text('#med-total'))); await shot('16-医療費（練習用の家族）', true); await tab('guides'); await shot('17-手順書'); }
  if (IS_S) { await tab('docs'); await shot('16-書類の置き場所'); await tab('schedule'); await shot('17-届く時期'); await tab('guides'); await shot('18-手順書'); ok('申告ノートの手順書: 医療費は医療費ノートへの案内1つ', /医療費ノート/.test(await text('#guide')) && !/医療費集計フォーム（Excel）を保存/.test(await text('#guide'))); }
  if (IS_N) { await tab('nencho'); await ev('scrollTo(0,0)'); await shot('16-年末調整（練習用の会社員）', true); }
  await b.send('Emulation.setDeviceMetricsOverride', { width: 420, height: 900, deviceScaleFactor: 1, mobile: true }); await tab('home'); await shot('19-スマホ幅'); await b.send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false });
  // ===== 13. 手引き（簡潔版・詳しい版）・この画面の読み方 =====
  const mode = () => ev('SNApp.V.settings.guideDetail');
  let allTabs = true; for (const t of await ev('[...document.querySelectorAll("#tabs [data-tab]")].map(b=>b.dataset.tab)')) { await tab(t); if (!(await b.exists('#howto'))) { allTabs = false; break; } }
  ok('どの画面にも「この画面の読み方」がある', allTabs);
  const mainTab = IS_S ? 'pension' : IS_I ? 'medical' : 'nencho'; const mainLabel = IS_S ? '年金' : IS_I ? '医療費' : '年末調整';
  await tab(mainTab); await click('#howto'); await sleep(200);
  ok('「この画面の読み方」で、その画面の説明が開く（画面はそのまま）', (await ev('document.querySelector("#dlg").open')) && new RegExp('「' + mainLabel + '」の画面').test(await text('#dlg')));
  ok('最初は「簡潔版」（よくある間違いは出ない）', (await mode()) === 'short' && !(await b.exists('#dlg .tb-miss')));
  await click('#dlg [data-mode=long]'); await sleep(150);
  ok('ワンタップで「詳しい版」に切り替わる（よくある間違い・こんなときは）', /よくある間違い/.test(await text('#dlg')) && /こんなときは/.test(await text('#dlg')) && (await mode()) === 'long');
  await shot('22-この画面の読み方（詳しい版）');
  await sleep(300); ok('選んだ版を覚えている（保存される）', /"guideDetail":"long"/.test(await stored()));
  await click('#dlg [data-act=tbgo]'); await sleep(250);
  ok('「手引きで続きを読む」で手引きのその説明へ（目立たせる）', (await ev('document.querySelector("#tabs [aria-current=page]").dataset.tab')) === 'tebiki' && await b.exists('#tb-y-' + mainTab + '.tb-hi'));
  const chs = await ev('[...document.querySelectorAll("[data-act=tbch]")].map(b=>b.dataset.ch)');
  const expectCh = IS_S ? ['kc-pension', 'jigyou'] : IS_I ? ['iryou', 'kc-medical'] : ['nencho'];
  ok('手引きの目次は、この道具の章だけ（' + chs.join('・') + '）', expectCh.every((c) => chs.includes(c)) && (IS_S ? !chs.includes('iryou') && !chs.includes('nencho') : IS_I ? !chs.includes('nencho') && !chs.includes('jigyou') : !chs.includes('iryou') && !chs.includes('kc-pension')));
  const mainCh = IS_S ? 'kc-pension' : IS_I ? 'iryou' : 'nencho';
  await click('[data-act=tbch][data-ch=' + mainCh + ']'); await sleep(200);
  const longT = await text('#tb-body');
  ok('章（詳しい版）: 出典・よくある間違いつき', /出典:/.test(longT) && /よくある間違い/.test(longT));
  if (IS_I) ok('医療費控除の早分かり: 入れた数字で計算し、見比べは計算だけ（すすめる言葉なし）', /169,010円/.test(longT) && /数字の上では/.test(longT) && !/おすすめ|お得|選ぶべき/.test(longT));
  await ev('scrollTo(0,0)'); await shot('20-手引き（詳しい版）');
  await click('[data-mode=short]'); await sleep(200);
  const shortT = await text('#tb-body');
  const srcOf = (s) => (s.match(/出典: [^／]+/g) || []).length;
  ok('簡潔版は短く、出典は同じく出す', shortT.length < longT.length && srcOf(shortT) > 0 && srcOf(shortT) === srcOf(longT) && !(await b.exists('#tb-body .tb-miss')));
  await ev('window.__printed=0'); await click('[data-act=tbprint]'); await sleep(100);
  ok('手引きの章を印刷できる（今の版のまま）', (await ev('window.__printed')) === 1 && /簡潔版/.test(await text('#tb-body h2')));
  const q = IS_S ? '青色' : IS_I ? '医療費のお知らせ' : '扶養'; const qSec = IS_S ? 'jg-aoiro' : IS_I ? 'ir-keep' : 'nc-fuyou';
  await ev('(()=>{const i=document.querySelector("#tb-q"); i.value=' + J(q) + '; i.dispatchEvent(new Event("input",{bubbles:true}))})()'); await sleep(150);
  ok('手引きを言葉でさがせる（' + q + '）', /件<\/b> 見つかりました/.test(await ev('document.querySelector("#tb-results").innerHTML')) && await b.exists('#tb-results [data-sec=' + qSec + ']'), await text('#tb-results'));
  await click('#tb-results [data-sec=' + qSec + ']'); await sleep(200);
  ok('さがした結果を押すと、その説明へ移る', await b.exists('#tb-' + qSec + '.tb-hi'));
  await click('[data-act=tbch][data-ch=yougo]'); await sleep(150);
  const nTerms = await ev('SN.tebiki.yougo().length');
  if (await b.exists('[data-act=tbclear]')) { await click('[data-act=tbclear]'); await sleep(150); }
  ok('用語集（1行の説明）: この道具に要る言葉だけ（' + nTerms + '語）', (await ev('document.querySelectorAll(".tb-yougo dt").length')) === nTerms && nTerms >= 15 && (IS_N ? /扶養控除/.test(await text('#tb-body')) && !/収支内訳書/.test(await text('#tb-body')) : IS_I ? /セルフメディケーション/.test(await text('#tb-body')) && !/開業届/.test(await text('#tb-body')) : /開業届/.test(await text('#tb-body')) && !/特定親族特別控除/.test(await text('#tb-body'))));
  await click('[data-act=tbch][data-ch=karenda]'); await sleep(150);
  ok('期限カレンダー（この道具とその人に関係する物だけ）', IS_N ? /年末調整の申告書を勤務先へ出す/.test(await text('#tb-body')) && !/確定申告の期間/.test(await text('#tb-body')) : /確定申告の期間/.test(await text('#tb-body')) && !/年末調整の申告書を勤務先へ出す/.test(await text('#tb-body')));
  if (!IS_N) { await tab(IS_S ? 'guides' : 'guides'); const gS = await text('#guide'); await click('[data-mode=long]'); await sleep(150); const gL = await text('#guide'); ok('手順書も簡潔版・詳しい版（どちらも出典つき）', gS.length < gL.length && /出典/.test(gS) && /出典/.test(gL)); }
  await click('#b-big'); await tab('tebiki'); await click('[data-act=tbch][data-ch=' + mainCh + ']'); await sleep(150);
  ok('文字を大きくしても手引きは横にはみ出さない', await ev('document.documentElement.scrollWidth <= innerWidth + 2'));
  await click('#b-big');
  await tab('settings'); await click('[data-act=wipe]'); await sleep(250); await b.dlg('ok');
  ok('このパソコンから消す（確かめてから）と、何も残らない', (await ev('localStorage.getItem(' + J(TOOL.key) + ')')) === null && (await ev('localStorage.getItem(' + J(TOOL.slug + '.snapshots') + ')')) === null && /ようこそ/.test(await text()));
  ok('操作中のJS例外なし', b.st.errors.length === 0, b.st.errors.join(' | '));
  ok('操作中に外部への要求は増えていない', b.external().length === extBefore, J(b.external().slice(extBefore).map((r) => r.url)));
} catch (e) {
  if (e.startup) { console.error(e.message); process.exitCode = 3; } else { console.error(e); ok('例外なく最後まで実行', false, e.message); }
} finally { stopChrome(inst); }
done();
process.exit(process.exitCode || 0);
