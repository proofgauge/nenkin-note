/* 画面: 最初の質問・はじめに（次にやること）・医療費（1件ずつ確かめる取り込み・市販薬の特例を含む） */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc, T = A.T;
  const S = () => A.state();
  // ---- 最初の画面（質問は1つだけ）
  function welcome() {
    const tool = SN.tool; const single = tool.roles.length === 1;
    const role = A.getWelcomeRole() || (single ? tool.roles[0] : null); const L = SN.steps.ROLE_LABEL, HLP = SN.steps.ROLE_HELP;
    const openRow = '<p class="row"><button class="btn sec" data-act="open">保存したファイルを開く</button><button class="btn sec" data-act="demo">練習用の' + (tool.id === 'nenmatsu' ? '会社員' : '家族') + '（架空）で見てみる</button></p>';
    const lead = '<h2>ようこそ</h2><p class="big">' + E(tool.intro) + '<b>入れた内容は、このパソコンの中だけに残ります。</b></p>';
    if (!role) return lead +
      '<div class="card hi"><h3 id="q-role">あなたに近いものを1つ選んでください</h3><p class="muted">あとで「設定」で変えられます。</p><div class="roles" role="group" aria-labelledby="q-role">' +
      tool.roles.map((k) => '<button class="btn" data-role="' + k + '"><b>' + E(L[k]) + '</b><small>' + E(HLP[k] || '') + '</small></button>').join('') + '</div></div>' + openRow;
    const helper = role === 'helper'; const birth = (tool.id === 'shinkoku' || tool.id === 'nenkin') && (role === 'pension' || helper);
    return (single ? lead : '<h2>' + E(L[role]) + '</h2>') + '<div class="card hi big">' + (single ? '<h3>はじめに、呼び名だけ教えてください</h3>' : '') +
      '<label><span class="l">' + (helper ? '手伝う相手の呼び名（例: 母）' : 'あなたの呼び名（例: わたし）') + '</span><input id="w-label" value="' + (helper ? '母' : 'わたし') + '"></label>' +
      '<label><span class="l">氏名（なくても使えます。' + (tool.id === 'iryouhi' ? '国の様式の氏名の欄に使います' : '印刷する紙の名前に使います') + '）</span><input id="w-name" placeholder="例: 国税 花子"></label>' +
      (birth ? '<label><span class="l">生まれた年（西暦。なくても使えます。年金の計算で65歳以上かを見るのに使います）</span><input id="w-birth" class="short" inputmode="numeric" placeholder="例: 1952"></label>' : '') +
      '<p class="row"><button class="btn" data-act="start">はじめる</button>' + (single ? '' : '<button class="btn sec" data-role="">← 選び直す</button>') + '</p></div>' + (single ? openRow : '');
  }
  // ---- はじめに: 大きな「次にやること」と、どこまで済んだか
  function home() {
    const { V, Y, P } = S(); const f = A.F(false); const prevF = M.filing(V, Y - 1, P, false); const rs = SN.rules.get(Y);
    let h = '<h2>' + E(A.nameOf(P)) + 'さんの ' + U.wareki(Y) + '分</h2>';
    if (!rs) h += '<p class="warn">' + E(SN.rules.missing(Y).text) + '</p>';
    if (!f) return h + '<div class="card hi big"><p>' + U.wareki(Y) + '分は、まだ始めていません。</p>' + (prevF ? '<p>去年の分から、<b>書類の種類と置き場所・年金の支払者</b>を引き継ぎます（金額は引き継ぎません）。</p>' : '') + '<button class="btn huge" data-act="newyear">' + U.wareki(Y) + '分を始める</button></div>';
    const st = SN.steps.steps(V, Y, P); const nx = SN.steps.next(st); const done = st.filter((s) => s.done).length;
    h += '<div class="card hi big">' + (nx ? '<button class="btn huge" id="next" data-tab-go="' + nx.tab + '"' + (nx.anchor ? ' data-goto="' + nx.anchor + '"' : '') + '>次にやること：' + E(nx.label) + '<small>' + E(nx.hint || '') + '</small></button>' : '<p class="okmsg big">' + U.wareki(Y) + '分は、やることが全部済みました。おつかれさまでした。</p>') +
      '<p style="margin:.8rem 0 .2rem"><b>' + st.length + 'つのうち ' + done + 'つ 済み</b></p><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + st.length + '" aria-valuenow="' + done + '" aria-label="進み具合"><i style="width:' + Math.round(100 * done / st.length) + '%"></i></div>' +
      '<ol class="todo">' + st.map((s) => '<li class="' + (s.done ? 'done' : '') + '"><span class="mk">' + (s.done ? '✓' : '□') + '</span><a href="#" data-tab-go="' + s.tab + '"' + (s.anchor ? ' data-goto="' + s.anchor + '"' : '') + '>' + E(s.label) + '</a>' + (s.done ? ' <span class="badge b-ok">済み</span>' : '') + '</li>').join('') + '</ol></div>';
    if (f.lastYear) h += '<div class="card"><h3>去年の結果</h3><p>' + (f.lastYear.result.filedOn ? E(f.lastYear.result.filedOn) + ' に ' + E(f.lastYear.result.method || '') + ' で出しました。' : '出した記録はありません。') + (f.lastYear.result.refund != null ? ' 戻った金額: <b>' + U.yen(f.lastYear.result.refund) + '</b>。' : '') + '</p>' + (f.lastYear.result.memo ? '<p class="muted">去年のメモ: ' + E(f.lastYear.result.memo) + '</p>' : '') + '</div>';
    const ck = SN.checklist.items(V, Y, P).items.filter((i) => ['now', 'late', 'future'].includes(i.status)).slice(0, 3);
    if (ck.length) h += '<div class="card"><h3>このあと届く物・期限</h3><ul class="steps">' + ck.map((i) => '<li>' + (i.date ? '<b>' + E(i.date) + (i.dateEnd ? '〜' + E(i.dateEnd) : '') + '</b> ' : '') + lvl(i.kind) + ' ' + E(i.title) + '</li>').join('') + '</ul><a href="#" data-tab-go="schedule">ぜんぶ見る</a></div>';
    if (f.memo) h += '<div class="card"><b>メモ</b>: ' + E(f.memo) + '</div>';
    h += '<details class="card"><summary>このノートのきまり</summary><ul class="steps"><li>国税庁などが公表している決まりを、入れた内容に当てはめます。決まりにはすべて出典を付けています。</li><li>はっきりしない所は「<span class="yo">要確認</span>」と出します。推測はしません。</li><li>申告書そのものは作りません。国の「確定申告書等作成コーナー」で作ります。その入力の順番を「作成コーナーの入力」に用意しています。</li></ul></details>';
    return h;
  }
  const lvl = (l) => A.lvl(l);
  // ---- 医療費
  function catBoxes(prefix, cats) { return '<div class="cats" role="group" aria-label="区分">' + M.CATS.map((c) => '<label><input type="checkbox" name="' + prefix + '-cat" value="' + c + '"' + (cats && cats[c] ? ' checked' : '') + '>' + M.CAT_LABEL[c] + '</label>').join('') + '</div>'; }
  function sogoBox(f) {
    const { V, Y, P } = S(); const s = SN.tax.sogo(Y, V, P);
    return '<p>' + T('sogo') + ': ' + (s.value != null ? '<b>' + U.yen(s.value) + '</b> ' + lvl(s.level) + ' <span class="muted">' + E(s.text) + '</span>' : lvl('要確認') + ' ' + E(s.text)) + '</p>' +
      '<details><summary>自分で入れる（源泉徴収票などで分かっているとき）</summary><label><span class="l">1年の所得の合計（円）。空にすると自動の計算に戻ります</span><input class="short" id="sogo" inputmode="numeric" value="' + (f.sogoManual && f.sogo != null ? f.sogo : '') + '"></label>' + A.ruleBox('P-005') + '</details>';
  }
  function medical() {
    const { V, Y, P } = S(); const f = A.F(true); const t = SN.medical.totals(V, Y, P);
    const s = SN.tax.sogo(Y, V, P); const ded = SN.medical.deduction(Y, t.net, s.value);
    let h = '<h2>医療費（' + U.wareki(Y) + '分）</h2><div class="yr">';
    const it = A.getIntake(); if (it) h += intakeHTML(it);
    const totHTML = '<div class="card hi"><div class="row"><span>医療費の合計（戻るお金を引いた額）</span><span class="total" id="med-total">' + U.yen(t.net) + '</span></div>' +
      '<p class="muted">払った額 ' + U.yen(t.paid) + ' − 戻るお金 ' + U.yen(t.reimbursed) + (Object.keys(t.byPatient).length > 1 ? '。人ごと: ' + Object.entries(t.byPatient).map(([k, v]) => E(k) + ' ' + U.yen(v)).join('、') : '') + '</p>' + sogoBox(f) +
      '<p class="big">' + T('medicalDeduction') + ': ' + (ded.deduction != null ? '<b>' + U.yen(ded.deduction) + '</b> ' : '') + lvl(ded.level) + '</p><p class="muted">' + E(ded.text) + '</p>' + A.srcLinks(ded.sources) +
      '<p class="muted">戻る税金の額は、税率などで変わるので計算しません。作成コーナーで確かめてください。</p>' +
      '<div class="row"><button class="btn" data-act="xlsx" data-lockok>国税庁の医療費集計フォーム（Excel）を作る</button></div><div id="xlsx-msg"></div></div>';
    // 入れ方
    const last = f.medical[f.medical.length - 1] || {};
    let inHTML = '<div class="card"><h3>1件ずつ入れる</h3><div class="grid"><label><span class="l">' + T('patient') + '</span><select id="m-patient">' + A.peopleOptions(last.patient || P) + '</select></label>' +
      '<label><span class="l">' + T('payee') + '</span><input id="m-payee" list="payees" data-mask autocomplete="off" placeholder="例: ○○内科"></label><datalist id="payees">' + M.payeeList(V).map((x) => '<option value="' + E(x) + '">').join('') + '</datalist>' +
      '<label><span class="l">払った金額（円）</span><input id="m-paid" inputmode="numeric" placeholder="例: 1230"></label>' +
      '<label><span class="l">払った日（なくても可。例: 3/5）</span><input id="m-date" placeholder="例: 3/5"></label></div>' +
      '<div><span class="l"><b>区分</b>（名前から自動で選びます。違えば直してください）</span>' + catBoxes('m', { treat: true }) + '</div>' +
      '<details><summary>保険などから戻るお金がある</summary><label><span class="l">' + T('reimbursed') + '（円）</span><input id="m-reimb" class="short" inputmode="numeric"></label>' + A.ruleBox('M-002') + '</details>' +
      '<label><span class="l">メモ（なくても可）</span><input id="m-note" data-mask></label><p><button class="btn" data-act="addmed">追加する</button></p><div id="m-msg"></div></div>';
    inHTML += '<div class="card"><h3>写真やファイルから入れる</h3><p>領収書の写真を「明細ノートの読み取り係」で読んだファイル、Grok で作った取り込み用ファイル、表計算（CSV・Excel）を選べます。写真の物は<b>1件ずつ写真と見比べて</b>から入れます。</p>' +
      '<div class="row"><button class="btn" data-act="file">ファイルを選ぶ</button><button class="btn sec" data-act="prevform">去年の医療費集計フォームを読み込む</button></div>' +
      '<details><summary>メモや表を貼り付ける</summary><p class="muted">1行に「日付・名前・金額」があれば読み取ります。例: 3/5 さくら内科 1,230円</p><textarea id="paste" data-mask placeholder="ここに貼り付け"></textarea><button class="btn" data-act="readpaste">読み取る</button></details><div id="preview">' + previewHTML() + '</div></div>';
    const empty = !f.medical.length && !f.transport.length && !f.selfmed.length;
    if (f.noMedical) h += '<div class="card"><p><b>今年は医療費の申告をしない</b>、にしています。</p><button class="btn sec" data-act="nomed">やめる（医療費を入れる）</button></div>';
    else if (empty && !it) h += '<div class="card hi" id="medstart"><p><b>入れ方は3つ。どれでもかまいません。</b></p><div class="row"><button class="btn" data-act="file">写真やファイルから入れる</button><button class="btn sec" data-act="gomedform">1件ずつ手で入れる</button><button class="btn sec" data-act="nomed">今年は医療費の申告をしない</button></div><p class="muted">「申告をしない」は、あとで取り消せます。</p></div>';
    h += empty ? inHTML + totHTML : totHTML + inHTML;
    // 一覧
    const list = f.medical.slice().sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
    h += '<div class="card"><h3>入れた医療費（' + list.length + '件）</h3><p class="muted">行の上で右クリック（スマホは長押し）か「操作」ボタンで、区分やだれの分かを直したり、複製・削除ができます。消した物は「設定 → ゴミ箱」から戻せます。</p>' + (list.length ? '<div class="scroll"><table id="medlist"><tr><th>日付</th><th>だれ</th><th>病院・薬局など</th><th>区分</th><th>払った額</th><th>戻るお金</th><th></th></tr>' + list.map((x) => '<tr' + A.rowAttrs('medical', x.id, x.payee + ' ' + U.yen(x.paid)) + '><td class="d">' + E(x.date || '—') + '</td><td>' + E(A.short(x.patient)) + '</td><td data-f="payee">' + E(x.payee) + (x.note ? '<div class="muted" data-f="note">' + E(x.note) + '</div>' : '') + '</td><td>' + M.CATS.filter((c) => x.cats[c]).map((c) => M.CAT_LABEL[c]).join('・') + (x.catGuessed ? ' <span class="badge b-mut">自動</span>' : '') + '</td><td class="n">' + U.yen(x.paid) + '</td><td class="n">' + (x.reimbursed ? U.yen(x.reimbursed) : '') + '</td><td>' + A.opsBtn('medical', x.id) + '</td></tr>').join('') + '</table></div>' : '<p class="muted">まだありません。</p>') + '</div>';
    h += transport(f) + selfmed(f);
    h += '<details class="card"><summary>医療費控除の決まりと出典</summary>' + A.ruleBox('M-008') + A.ruleBox('M-003') + A.ruleBox('M-005') + A.ruleBox('M-006') + A.ruleBox('M-007') + A.ruleBox('F-001') + '</details>';
    return h + '</div>';
  }
  function transport(f) {
    const { P } = S();
    return '<div class="card"><h3>通院の交通費</h3><details><summary>入れる</summary><div class="grid"><label><span class="l">通院した人</span><select id="t-patient">' + A.peopleOptions(P) + '</select></label><label><span class="l">病院の名前</span><input id="t-fac" data-mask list="payees"></label>' +
      '<label><span class="l">乗り物</span><select id="t-mode">' + M.MODES.map((k) => '<option value="' + k + '">' + M.MODE_LABEL[k] + '</option>').join('') + '</select></label><label><span class="l">会社の名前（例: ○○バス）</span><input id="t-carrier" data-mask></label>' +
      '<label><span class="l">片道の運賃（円）</span><input id="t-fare" class="short" inputmode="numeric"></label><label><span class="l">回数</span><input id="t-times" class="short" inputmode="numeric" value="1"></label><label><span class="l">日付（なくても可）</span><input id="t-date" class="short"></label></div>' +
      '<div class="row"><label><input type="checkbox" id="t-round" checked>往復</label><label><input type="checkbox" id="t-taxi">（タクシーのとき）電車やバスが使えなかった</label></div><p class="muted">自家用車のガソリン代・駐車場代は対象外です。</p><button class="btn" data-act="addtr">交通費を追加</button><div id="t-msg"></div>' + A.ruleBox('M-004') + '</details>' +
      (f.transport.length ? '<div class="scroll"><table><tr><th>だれ</th><th>病院</th><th>乗り物</th><th>運賃</th><th>回数</th><th>合計</th><th></th></tr>' + f.transport.map((x) => '<tr' + A.rowAttrs('transport', x.id, x.carrier + ' ' + U.yen(M.fareTotal(x))) + '><td>' + E(A.short(x.patient)) + '</td><td data-f="facility">' + E(x.facility) + '</td><td data-f="carrier">' + E(x.carrier) + (x.mode === 'taxi' && !x.taxiNecessary ? ' <span class="badge b-warn">対象外</span>' : '') + '</td><td class="n">' + U.yen(x.fare) + (x.roundTrip ? '×往復' : '') + '</td><td class="n">' + x.times + '</td><td class="n">' + U.yen(M.fareTotal(x)) + '</td><td>' + A.opsBtn('transport', x.id) + '</td></tr>').join('') + '</table></div>' : '') + '</div>';
  }
  function selfmed(f) {
    const { V, Y, P } = S(); const sm = SN.tax.selfmed(Y, f); const t = SN.medical.totals(V, Y, P); const ded = SN.medical.deduction(Y, t.net, SN.tax.sogo(Y, V, P).value);
    const eff = f.selfmedEffort || { kinds: [], issuer: '' };
    let h = '<div class="card"><h3>市販の薬の特例 <small class="off">（セルフメディケーション税制）</small></h3><p>対象の市販薬（レシートに★などの印がある物）を買った人は、医療費控除の代わりにこちらを選べます。<b>どちらか一方だけで、あとから変えられません。</b></p>';
    h += '<details' + (f.selfmed.length ? ' open' : '') + '><summary>市販薬を入れる・明細書を作る</summary><div class="grid"><label><span class="l">薬局などの名前</span><input id="q-payee" data-mask list="payees"></label><label><span class="l">薬の名前</span><input id="q-drug" data-mask></label><label><span class="l">払った金額（円）</span><input id="q-paid" class="short" inputmode="numeric"></label><label><span class="l">買った日（なくても可）</span><input id="q-date" class="short"></label><label><span class="l">戻るお金（円・あれば）</span><input id="q-reimb" class="short" inputmode="numeric"></label></div><button class="btn" data-act="addsm">追加する</button><div id="q-msg"></div>';
    if (f.selfmed.length) h += '<div class="scroll"><table><tr><th>薬局など</th><th>薬</th><th>払った額</th><th>戻るお金</th><th></th></tr>' + f.selfmed.map((x) => '<tr' + A.rowAttrs('selfmed', x.id, (x.drug || x.payee) + ' ' + U.yen(x.paid)) + '><td data-f="payee">' + E(x.payee) + '</td><td data-f="drug">' + E(x.drug) + '</td><td class="n">' + U.yen(x.paid) + '</td><td class="n">' + (x.reimbursed ? U.yen(x.reimbursed) : '') + '</td><td>' + A.opsBtn('selfmed', x.id) + '</td></tr>').join('') + '</table></div>';
    h += '<h3>健康のための取組（どれか1つが要ります）</h3><div class="cats">' + Object.entries(SN.forms.EFFORT).map(([k, v]) => '<label><input type="checkbox" data-eff="' + k + '"' + (eff.kinds.includes(k) ? ' checked' : '') + '>' + E(v[0]) + '</label>').join('') + '</div><label><span class="l">取組の書類を出した所（例: ○○市、勤め先、保険者）</span><input id="q-issuer" data-mask value="' + E(eff.issuer) + '"></label><p class="muted">取組にかかった費用（人間ドックなど）は入りません。</p>';
    h += '<p>比べる目安: 医療費控除 ' + (ded.deduction != null ? U.yen(ded.deduction) : '（要確認）') + ' ／ 市販薬の特例 <b>' + U.yen(sm.deduction) + '</b> <span class="muted">（' + E(sm.text) + '）</span></p><p class="muted">どちらを選ぶかはご自身で決めてください。戻る税金の額は作成コーナーで確かめられます。</p>';
    h += '<div class="row"><button class="btn" data-act="smform" data-lockok>明細書（国税庁の様式）を印刷用に開く</button></div><p class="src">国税庁の様式「セルフメディケーション税制の明細書」に、入れた内容を重ねて表示します（出典：国税庁ホームページを加工して作成）。</p>' + A.ruleBox('S-001') + '</details></div>';
    return h;
  }
  // ---- 1件ずつ確かめる（写真の読み取り結果・取り込み用ファイル）
  function intakeHTML(it) {
    const { V, P } = S(); const cur = it.items[it.i];
    if (!cur) return '<div class="card hi big" id="intake"><h3>確かめ終わりました</h3><p>' + it.added + '件を入れました。' + (it.skipped ? it.skipped + '件はとばしました。' : '') + '</p><button class="btn" data-act="intake-close">閉じる</button></div>';
    const c = cur.cand || {}; let pid = c.patient || P;
    if (c.patientName) { const m = V.people.find((p) => p.name && (p.name === c.patientName || p.name.replace(/\s/g, '') === c.patientName.replace(/\s/g, '')) || p.label === c.patientName); if (m) pid = m.id; }
    const cats = {}; (c.cats || ['treat']).forEach((k) => { cats[k] = true; });
    let h = '<div class="card hi" id="intake"><h3>1件ずつ確かめる（' + it.items.length + '件のうち ' + (it.i + 1) + '件目）</h3><p class="muted">読み取りは間違うことがあります。' + (cur.thumb ? '写真と見比べて、' : '') + '違う所を直してから「これで入れる」を押してください。</p>' + (it.masked ? '<p class="okmsg">番号らしきもの ' + it.masked + '件を、設定どおりに伏せてあります。</p>' : '');
    if (cur.error) return h + '<p class="err">「' + E(cur.name) + '」は読めませんでした: ' + E(cur.error) + '</p><div class="row"><button class="btn" data-act="intake-skip">次へ</button><button class="btn sec" data-act="intake-close">ここでやめる</button></div></div>';
    h += '<div class="intake"><div>' + (cur.thumb ? '<img src="' + E(cur.thumb) + '" alt="' + E(cur.name || '領収書') + 'の写真">' : '') + (cur.name ? '<p class="muted">' + E(cur.name) + '</p>' : '') + (cur.lines && cur.lines.length ? '<details><summary>読み取った文字</summary><div class="lines">' + E(cur.lines.join('\n')) + '</div></details>' : '') + '</div><div>' +
      '<label><span class="l">払った日</span><input id="i-date" class="short" value="' + E(c.date || '') + '" placeholder="例: 3/5"></label>' +
      '<label><span class="l">' + T('payee') + '</span><input id="i-payee" data-mask list="payees" value="' + E(c.payee || '') + '"></label>' +
      '<label><span class="l">' + T('patient') + (c.patientName ? ' <small class="off">（読み取り: ' + E(c.patientName) + '）</small>' : '') + '</span><select id="i-patient">' + A.peopleOptions(pid) + '</select></label>' +
      '<label><span class="l">払った金額（円）' + (c.paidWhy ? ' <small class="off">（' + E(String(c.paidWhy).slice(0, 40)) + ' から）</small>' : '') + '</span><input id="i-paid" class="short" inputmode="numeric" value="' + (c.paid == null ? '' : c.paid) + '"></label>' +
      '<div><span class="l"><b>区分</b></span>' + catBoxes('i', cats) + '</div>' +
      '<label><span class="l">' + T('reimbursed') + '（円・あれば）</span><input id="i-reimb" class="short" inputmode="numeric" value="' + (c.reimbursed ? c.reimbursed : '') + '"></label>' +
      '<div id="i-msg"></div><div class="row"><button class="btn" data-act="intake-ok">これで入れる</button><button class="btn sec" data-act="intake-skip">とばす</button><button class="btn sec" data-act="intake-close">ここでやめる</button></div></div></div></div>';
    return h;
  }
  function previewHTML() {
    const pv = A.getPreview(); if (!pv) return '';
    if (pv.error) return '<div class="err">' + E(pv.error) + '</div>';
    const all = pv.items.concat(pv.transport || [], pv.documents || [], pv.business ? [pv.business] : []);
    const okN = all.filter((i) => i.ok).length;
    return '<h3>読み取った結果（' + okN + '件 入れられます' + (all.length - okN ? '、' + (all.length - okN) + '件 入れられません' : '') + '）</h3>' + (pv.masked ? '<p class="okmsg">番号らしきもの ' + pv.masked + '件を、設定どおりに伏せました。</p>' : '') + (pv.version ? '<p class="muted">国税庁 医療費集計フォーム ' + E(pv.version) + '</p>' : '') +
      (pv.items.length ? '<div class="scroll"><table id="pv"><tr><th></th><th>日付</th><th>だれ</th><th>名前</th><th>区分</th><th>金額</th><th>注意</th></tr>' + pv.items.map((i) => i.ok ? '<tr><td><span class="badge b-ok">OK</span></td><td>' + E(i.rec.date || '—') + '</td><td>' + E(A.short(i.rec.patient)) + '</td><td>' + E(i.rec.payee) + '</td><td>' + M.CATS.filter((c) => i.rec.cats[c]).map((c) => M.CAT_LABEL[c]).join('・') + '</td><td class="n">' + U.yen(i.rec.paid) + (i.rec.reimbursed ? '（戻る ' + U.yen(i.rec.reimbursed) + '）' : '') + '</td><td>' + E((i.warns || []).join(' ')) + '</td></tr>' : '<tr><td><span class="badge b-ng">×</span></td><td colspan="5">' + E(i.cand && i.cand.raw != null ? String(i.cand.raw).slice(0, 60) : JSON.stringify(i.cand || {}).slice(0, 60)) + '</td><td class="err">' + E(i.error) + '</td></tr>').join('') + '</table></div>' : '') +
      ((pv.transport || []).length ? '<p>交通費 ' + pv.transport.filter((i) => i.ok).length + '件</p>' : '') + ((pv.documents || []).length ? '<p>書類 ' + pv.documents.filter((i) => i.ok).length + '件</p>' : '') + (pv.business ? (pv.business.ok ? '<p>事業の売上・経費（' + pv.business.rec.income.length + '科目・' + pv.business.rec.expenses.length + '科目）</p>' : '<p class="err">事業: ' + E(pv.business.error) + '</p>') : '') +
      (okN ? '<div class="row"><button class="btn" data-act="commit">OKの ' + okN + '件を入れる</button><button class="btn sec" data-act="cancelpv">やめる</button></div>' : '<button class="btn sec" data-act="cancelpv">閉じる</button>');
  }
  Object.assign(A.parts, { welcome, home, medical });
  Object.assign(A, { catBoxes, previewHTML, intakeHTML });
  // 免責の「いつの制度にもとづくか」: いちばん新しい規則ファイルの年分と確認日から作る（年が変われば自動で変わる）
  function mensekiBasis() {
    const el = G.document && G.document.getElementById('menseki-basis'); if (!el) return;
    const ys = SN.rules.years(); const rs = ys.length ? SN.rules.get(ys[ys.length - 1]) : null; if (!rs) return;
    const m = /^(\d{4})-(\d{2})/.exec(rs.verifiedOn || '');
    el.textContent = rs.label + (m ? '（' + m[1] + '年' + Number(m[2]) + '月時点）' : '') + 'の制度にもとづいて作っています。';
    el.hidden = false;
  }
  if (G.document) { if (G.document.readyState === 'loading') G.document.addEventListener('DOMContentLoaded', mensekiBasis); else mensekiBasis(); }
})(typeof globalThis !== 'undefined' ? globalThis : this);
