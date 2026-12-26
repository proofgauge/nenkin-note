/* 画面（続き）: 年金・売上と経費・書類・届く時期・年末調整・作成コーナーの入力・国の様式・手順書・出したあと・設定 */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc, T = A.T;
  const S = () => A.state();
  const FORMS = { paper: '紙', pdf: 'PDF', photo: '写真', none: 'まだ無い' };
  const METHODS = ['e-Tax（作成コーナー）', '作成コーナーで印刷して郵送', '作成コーナーで印刷して税務署へ持参', '申告会場で相談して提出', '出さなかった（申告不要）'];
  const yenIn = (id, v, cls, extra) => '<input id="' + id + '" class="' + (cls || 'short') + '" inputmode="numeric" value="' + (v == null ? '' : v) + '"' + (extra || '') + '>';
  function pension() {
    const { V, Y, P } = S(); const f = A.F(true); const p = M.person(V, P);
    let h = '<h2>年金（' + U.wareki(Y) + '分）</h2><div class="yr"><div class="card"><h3>年金の源泉徴収票（1月ごろ届くはがき）</h3><p>はがきの3つの数字を写します。番号の欄（基礎年金番号など）は写しません。</p>';
    h += f.pension.map((n, i) => '<div class="card"' + A.rowAttrs('pension', n.id, '源泉徴収票 ' + (i + 1) + '枚目') + ' data-pen="' + E(n.id) + '"><div class="grid"><label><span class="l">支払者（例: 日本年金機構）</span><input data-pk="issuer" data-mask value="' + E(n.issuer) + '"></label><label><span class="l">' + T('paid') + '（円）</span><input data-pk="paid" inputmode="numeric" value="' + (n.paid == null ? '' : n.paid) + '"></label><label><span class="l">' + T('withheld') + '（円）</span><input data-pk="withheld" inputmode="numeric" value="' + (n.withheld == null ? '' : n.withheld) + '"></label><label><span class="l">' + T('socIns') + '（円）</span><input data-pk="socIns" inputmode="numeric" value="' + (n.socIns == null ? '' : n.socIns) + '"></label></div>' + (n.fromLastYear ? '<p class="muted">去年から引き継いだ支払者です。金額は今年のはがきから入れてください。</p>' : '') + A.opsBtn('pension', n.id) + '</div>').join('');
    h += '<button class="btn sec" data-act="addpen">はがきをもう1枚追加</button>' + A.srcLinks([SN.rules.source(Y, 'NTA-GENSEN-FAQ'), SN.rules.source(Y, 'NTA-R8-PENSION')]) + '</div>';
    const pi = SN.tax.pensionIncome(Y, V, P);
    h += '<div class="card hi"><h3>' + T('zatsu') + '</h3>' + (pi.zatsu != null ? '<p class="big"><b>' + U.yen(pi.zatsu) + '</b> ' + A.lvl(pi.level) + '</p><p>' + E(pi.text) + '</p>' : '<p>' + A.lvl('要確認') + ' ' + E(pi.text || '') + '</p>') +
      (!p || !p.birthYear ? '<label><span class="l">生まれた年（西暦）</span><input class="short" inputmode="numeric" data-person-birth="' + E(P) + '" placeholder="例: 1952"></label>' : '') +
      '<p class="muted">' + T('pensionDed') + 'の表（国税庁）を当てはめた目安です。年齢は12月31日の年齢で見ます。</p>' + A.ruleBox('P-004') + A.srcLinks(pi.sources) + '</div>';
    h += '<div class="card"><h3>自分で払った保険料（口座振替・納付書）</h3><p class="muted">年金から引かれた分は、はがきの「社会保険料の金額」に入っているので、ここには入れません。</p>' +
      (f.socialIns.length ? '<table><tr><th>種類</th><th>金額</th><th></th></tr>' + f.socialIns.map((s) => '<tr' + A.rowAttrs('socialIns', s.id, M.SOCINS[s.kind]) + '><td>' + E(M.SOCINS[s.kind]) + '</td><td class="n">' + (s.amount == null ? '<span class="badge b-warn">未入力</span>' : U.yen(s.amount)) + '</td><td>' + A.opsBtn('socialIns', s.id) + '</td></tr>').join('') + '</table>' : '') +
      '<div class="grid"><label><span class="l">種類</span><select id="s-kind">' + Object.entries(M.SOCINS).map(([k, l]) => '<option value="' + k + '">' + l + '</option>').join('') + '</select></label><label><span class="l">金額（円）</span>' + yenIn('s-amount') + '</label></div><button class="btn sec" data-act="addsoc">追加</button>' + A.srcLinks([SN.rules.source(Y, 'NTA-1130')]) + '</div>';
    const paid = f.pension.reduce((a, n) => a + (n.paid || 0), 0);
    h += '<div class="card"><h3>年金の人は申告しなくてよい場合があります</h3><label><span class="l">年金以外の所得（円。なければ 0）</span>' + yenIn('other-income', f.otherIncome) + '</label>';
    const d = SN.flow.decide(Y, { work: f.profile.salary ? 'both' : 'pension', pensionIncome: f.pension.some((n) => n.paid != null) ? paid : null, otherIncome: f.otherIncome, iryou: f.medical.length > 0 });
    h += '<p>' + A.lvl(d.verdict === '要確認' ? '要確認' : '確定') + ' <b>' + E(d.verdict) + '</b></p>' + d.reasons.map((r) => '<p>' + E(r) + '</p>').join('') + A.srcLinks(d.sources) + A.ruleBox('P-001') + A.ruleBox('P-003') + A.ruleBox('P-002') + '</div></div>';
    return h;
  }
  function business() {
    const { V, Y, P } = S(); const f = A.F(true); const b = f.business || { income: [], expenses: [], allocation_note: '', map: {} };
    const r = SN.tax.businessTotals(b, Y); const params = r.params;
    const lineName = (id) => { const l = params.lines.find((x) => x[0] === id); return l ? l[1] + ' ' + l[2] : ''; };
    let h = '<h2>売上・経費（' + U.wareki(Y) + '分）</h2><div class="yr"><p>1年分の売上と経費を<b>科目ごとの合計</b>で入れると、' + T('shushi') + 'の欄ごとの数字と、事業の所得を出します。</p>';
    h += '<div class="card"><h3>入れ方</h3><div class="row"><button class="btn" data-act="bizfile">明細ノートなどの書き出しを読み込む</button></div><p class="muted">「取り込み用JSON」の business の形（科目と金額の一覧）を読み込みます。</p><div id="preview">' + A.previewHTML() + '</div>' +
      '<details><summary>手で入れる</summary><div class="grid"><label><span class="l">売上か経費か</span><select id="b-kind"><option value="expenses">経費</option><option value="income">売上・収入</option></select></label><label><span class="l">科目（例: 通信費）</span><input id="b-acc" data-mask list="b-accs"></label><datalist id="b-accs">' + params.lines.map((l) => '<option value="' + E(l[2].replace(/（.*?）/g, '')) + '">').join('') + '</datalist><label><span class="l">1年の合計（円）</span>' + yenIn('b-amt') + '</label></div><button class="btn sec" data-act="addbiz">追加</button><div id="b-msg"></div></details></div>';
    const row = (list, x, side) => { const id = side === 'in' ? null : ((b.map && b.map[x.account]) || SN.tax.lineOf(x.account, params)); const free = r.free.find((s) => s.account === x.account);
      return '<tr' + A.rowAttrs(list, x.id, x.account + ' ' + U.yen(x.amount)) + '><td data-f="account">' + E(x.account) + '</td><td class="n">' + U.yen(x.amount) + '</td>' + (side === 'in' ? '' : '<td><select data-bizmap="' + E(x.account) + '" aria-label="' + E(x.account) + 'を入れる欄"><option value="">' + (free ? E(free.mark) + '（空き欄）' : '自動') + '</option>' + params.lines.filter((l) => !['1', '2', '3'].includes(l[0])).map((l) => '<option value="' + l[0] + '"' + (b.map && b.map[x.account] === l[0] ? ' selected' : '') + '>' + E(l[1] + ' ' + l[2]) + '</option>').join('') + '</select>' + (id && !(b.map && b.map[x.account]) ? ' <span class="muted">→ ' + E(lineName(id)) + '</span>' : '') + '</td>') + '<td>' + A.opsBtn(list, x.id) + '</td></tr>'; };
    if (b.income.length || b.expenses.length) {
      h += '<div class="card"><h3>売上・収入</h3><table><tr><th>科目</th><th>金額</th><th></th></tr>' + b.income.map((x) => row('bizIncome', x, 'in')).join('') + '</table><h3>経費</h3><div class="scroll"><table><tr><th>科目</th><th>金額</th><th>収支内訳書の欄</th><th></th></tr>' + b.expenses.map((x) => row('bizExpense', x, 'ex')).join('') + '</table></div>' +
        '<label><span class="l">家の分と仕事の分の分け方のメモ（例: 家賃の30%を仕事の分にした） <small class="off">家事按分</small></span><input id="b-note" data-mask value="' + E(b.allocation_note || '') + '"></label></div>';
      h += '<div class="card hi big"><p>売上・収入 ④ <b>' + U.yen(r.line['4']) + '</b> − 原価 ⑨ ' + U.yen(r.line['9']) + ' − 経費 ⑱ <b>' + U.yen(r.line['18']) + '</b> ＝ 事業の所得 ㉑ <b>' + U.yen(r.line['21']) + '</b></p>' + r.unsure.map((u) => '<p class="warn">' + E(u) + '</p>').join('') +
        '<div class="row"><button class="btn" data-act="shushimemo" data-lockok>収支内訳書の転記メモを開く</button></div><p class="muted">転記メモは国税庁の様式ではありません。国税庁の収支内訳書（PDF）や作成コーナーに書き写すためのメモです。</p>' + A.ruleBox('B-001') + A.srcLinks([SN.rules.source(Y, 'NTA-SHUSHI-FORM'), SN.rules.source(Y, 'NTA-SHUSHI-KC')]) + '</div>';
    }
    return h + '</div>';
  }
  function docs() {
    const { V, Y, P } = S(); const f = A.F(true); const rs = SN.rules.get(Y);
    const kinds = rs ? rs.docKinds : (SN.rules.get(SN.rules.years().slice(-1)[0]) || { docKinds: [] }).docKinds;
    let h = '<h2>書類の置き場所（' + U.wareki(Y) + '分）</h2><div class="yr"><p>届く書類と、入れておく場所を決める表です。届いたら「受け取った」を押すだけ。来年は種類と置き場所がそのまま引き継がれます。</p>';
    h += '<div class="card"><div class="scroll"><table id="doctable"><tr><th>書類</th><th>だれの</th><th>出す所</th><th>形</th><th>置き場所</th><th>受け取った日</th><th></th></tr>' + f.documents.map((d) => '<tr data-doc="' + E(d.id) + '"' + A.rowAttrs('documents', d.id, d.kind) + '><td>' + E(d.kind) + (d.fromLastYear ? ' <span class="badge b-mut">去年から</span>' : '') + '</td><td><select data-dk="owner" aria-label="だれの">' + A.peopleOptions(d.owner || P) + '</select></td><td><input data-dk="issuer" data-mask aria-label="出す所" value="' + E(d.issuer) + '"></td><td><select data-dk="form" aria-label="形">' + Object.entries(FORMS).map(([k, l]) => '<option value="' + k + '"' + (d.form === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></td><td><input data-dk="location" data-mask aria-label="置き場所" value="' + E(d.location) + '" placeholder="例: 居間の棚・青いファイル"></td><td>' + (d.received ? '<span class="badge b-ok">' + E(d.received) + '</span> <button class="btn small sec" data-unrecv="' + E(d.id) + '">取り消す</button>' : '<button class="btn small" data-recv="' + E(d.id) + '">受け取った</button>') + '</td><td>' + A.opsBtn('documents', d.id) + '</td></tr>').join('') + '</table></div>' +
      '<div class="row" style="margin-top:.6rem"><select id="d-kind" style="width:auto" aria-label="書類の種類">' + kinds.map((k) => '<option>' + E(k) + '</option>').join('') + '</select><button class="btn sec" data-act="adddoc">書類を追加</button><button class="btn sec" data-act="docsame">空いている置き場所を、同じ場所でうめる</button><button class="btn sec" data-act="print" data-lockok>この表を印刷</button></div></div>';
    h += '<div class="card">' + A.ruleBox('M-007') + '<p class="muted">マイナンバーや暗証番号は、この表に書かないでください（書いても、設定どおりに伏せます）。</p></div></div>';
    return h;
  }
  function schedule() {
    const { V, Y, P } = S(); const c = SN.checklist.items(V, Y, P);
    if (c.missing) return '<h2>届く時期</h2><p class="warn">' + E(c.missing.text) + '</p>' + A.srcLinks(c.missing.sources);
    const badge = { done: 'b-ok', unknown: 'b-warn', late: 'b-ng', ifany: 'b-mut', past: 'b-mut', now: 'b-warn', future: 'b-mut' };
    return '<h2>届く時期と期限（' + U.wareki(Y) + '分）</h2><p>「公式」は国や会社が公表している日付、「目安」は例年の時期、「要確認」は時期が決まっていない物です。</p><div class="card"><div class="scroll"><table id="cktable"><tr><th>いつ</th><th>こと</th><th>状態</th></tr>' + c.items.map((i) => '<tr><td>' + (i.date ? E(i.date) + (i.dateEnd ? '〜' + E(i.dateEnd) : '') : '—') + ' ' + A.lvl(i.kind) + '</td><td>' + E(i.title) + (i.note ? '<div class="muted">' + E(i.note) + '</div>' : '') + (i.source ? A.srcLinks([i.source]) : '') + '</td><td><span class="badge ' + badge[i.status] + '">' + E(SN.checklist.STATUS[i.status]) + '</span></td></tr>').join('') + '</table></div>' +
      '<p class="row"><button class="btn" data-act="ics">カレンダーに入れるファイル（.ics）を保存</button></p><p class="muted">スマホやパソコンのカレンダーに読み込むと、前の日に知らせます。</p></div>';
  }
  function flow() {
    const { V, Y, P } = S(); const f = A.F(true); const pr = f.profile;
    const a = Object.assign({ work: pr.pension && pr.salary ? 'both' : pr.salary ? 'salary' : pr.pension ? 'pension' : 'none', iryou: f.medical.length > 0 || f.transport.length > 0, furusato: 0, housing: '', hoken: false, fuyou: false, other20: false }, f.flowAnswers || {});
    if (a.pensionIncome == null && f.pension.some((n) => n.paid != null)) a.pensionIncome = f.pension.reduce((s, n) => s + (n.paid || 0), 0);
    if (a.otherIncome == null && f.otherIncome != null) a.otherIncome = f.otherIncome;
    const ra = (v, l) => '<label><input type="radio" name="fl-work" value="' + v + '"' + (a.work === v ? ' checked' : '') + '>' + l + '</label>';
    const cb = (k, l) => '<label><input type="checkbox" data-fl="' + k + '"' + (a[k] ? ' checked' : '') + '>' + l + '</label>';
    const d = SN.flow.decide(Y, a);
    let h = '<h2>' + T('nencho') + 'で済む？ 確定申告が要る？（' + U.wareki(Y) + '分）</h2><div class="yr"><div class="card"><h3>収入</h3><div class="row">' + ra('salary', '給与だけ（勤め先で年末調整）') + ra('pension', '年金だけ') + ra('both', '給与と年金の両方') + ra('none', 'どちらもない') + '</div>' +
      '<div class="grid"><label><span class="l">年金の収入（はがきの支払金額の合計）</span><input data-fln="pensionIncome" class="short" inputmode="numeric" value="' + (a.pensionIncome == null ? '' : a.pensionIncome) + '"></label><label><span class="l">年金以外の所得</span><input data-fln="otherIncome" class="short" inputmode="numeric" value="' + (a.otherIncome == null ? '' : a.otherIncome) + '"></label></div>' +
      '<h3>あてはまる物</h3><div>' + cb('iryou', '医療費控除を受けたい') + cb('hoken', '生命保険・地震保険の保険料を払った') + cb('fuyou', '扶養している家族・配偶者がいる') + cb('other20', '給与・年金のほかに20万円を超える所得がある') + '</div><div class="grid"><label><span class="l">ふるさと納税をした団体の数</span><input data-fln="furusato" class="short" inputmode="numeric" value="' + (a.furusato || 0) + '"></label><label><span class="l">住宅ローン控除</span><select data-fls="housing"><option value=""' + (!a.housing ? ' selected' : '') + '>なし</option><option value="first"' + (a.housing === 'first' ? ' selected' : '') + '>1年目</option><option value="later"' + (a.housing === 'later' ? ' selected' : '') + '>2年目以降</option></select></label></div></div>';
    h += '<div class="card hi big" id="flowres"><h3>結果: ' + E(d.verdict) + '</h3>' + (d.reasons || []).map((r) => '<p>' + E(r) + '</p>').join('') + (d.text ? '<p class="warn">' + E(d.text) + '</p>' : '') + '<table><tr><th>項目</th><th>どこで</th><th>説明</th></tr>' + (d.items || []).map((i) => '<tr><td>' + E(i.label) + '</td><td><b>' + E(i.routeLabel) + '</b></td><td>' + E(i.text) + A.srcLinks(i.sources) + '</td></tr>').join('') + '</table>' + A.srcLinks(d.sources) + '</div></div>';
    const needK = /確定申告/.test(d.verdict || '') || (d.items || []).some((i) => /確定申告/.test(i.routeLabel || ''));
    if (SN.tool.id === 'nenmatsu' && needK) h += '<div class="card" id="flow-next"><h3>確定申告をするときは</h3><p>このノートで保存したファイルは、ほかの道具でもそのまま開けます。</p><ul class="steps"><li>医療費控除を受けるとき: ' + E(SN.tools.nm('iryouhi')) + '（領収書をまとめて、国の様式に書き出す）</li><li>年金・個人事業などで確定申告をするとき: ' + E(SN.tools.nm('shinkoku')) + '（書類の置き場所・作成コーナーの入力順）</li></ul><p class="muted">申告書は、国税庁の「確定申告書等作成コーナー」で作ります。</p></div>';
    return h;
  }
  function kc() {
    const { V, Y, P } = S(); const f = A.F(true); const html = SN.forms.kcGuideHTML(V, Y, P);
    const body = html.slice(html.indexOf('<body>') + 6, html.lastIndexOf('</body>')).replace(/<h1>/, '<h3>').replace(/<\/h1>/, '</h3>');
    return '<h2>' + T('kc') + 'の入力順ガイド</h2><div class="noprint"><p>国の作成コーナーで、<b>どの画面に、どの数字を入れるか</b>を順番に並べました。印刷して、横に置きながら進めてください。</p><div class="row"><button class="btn" data-act="printkc" data-lockok>印刷する</button>' + (f.guidePrinted ? '<span class="badge b-ok">印刷済み</span>' : '<button class="btn sec" data-act="kcdone" data-lockok>画面で見るので済みにする</button>') + '</div></div><div class="card kc" id="guide">' + body + '</div>';
  }
  function forms() {
    const { V, Y, P } = S(); const rs = SN.rules.get(Y) || SN.rules.get(SN.rules.years().slice(-1)[0]);
    let h = '<h2>国の様式</h2><p>国税庁の様式のうち、このノートの数字を<b>あらかじめ入れて</b>出せる物と、国税庁のページから取ってくる物です。</p>';
    for (const fm of rs.forms.filter((x) => SN.tools.hasForm(x.id))) {
      const src = SN.rules.source(Y, fm.source);
      h += '<div class="card"><h3>' + E(fm.name) + ' <span class="badge b-ok">国税庁の様式</span>' + (fm.kind === 'bundled' ? ' <span class="badge b-mut">数字を入れて出せます</span>' : ' <span class="badge b-mut">国税庁のページから</span>') + '</h3>';
      if (fm.id === 'iryou-shukei') h += '<button class="btn" data-act="xlsx" data-lockok>医療費を入れて作る（Excel）</button><div id="xlsx-msg"></div>';
      if (fm.id === 'selfmed-meisai') h += '<button class="btn" data-act="smform" data-lockok>市販薬の分を入れて印刷用に開く</button>';
      if (fm.id === 'shushi') h += '<button class="btn sec" data-act="shushimemo" data-lockok>このノートの転記メモを開く</button>';
      h += '<p class="muted">' + E(fm.why) + '</p>' + (fm.kind === 'bundled' ? '<p class="src">出典：国税庁ホームページ（' + E(src.url) + '）を加工して作成。国税庁が作った物ではありません。</p>' : '<p class="src">国税庁のページ: <a href="' + E(src.url) + '" target="_blank" rel="noopener noreferrer">' + E(src.title) + '</a></p>') + '</div>';
    }
    h += '<div class="card"><h3>このノートが作る物 <span class="badge b-mut">国税庁の様式ではありません</span></h3><ul class="steps"><li><a href="#" data-tab-go="kc">作成コーナーの入力順ガイド</a></li>' + (SN.tool.id === 'shinkoku' ? '<li>収支内訳書の転記メモ（売上・経費を入れたとき）</li>' : '') + '<li><a href="#" data-tab-go="guides">手順書・親に渡す準備メモ</a></li></ul>' + A.srcLinks([SN.rules.source(Y, 'NTA-COPY')]) + '</div>';
    return h;
  }
  function guides() {
    const { V, Y, P } = S(); const k = A.getGuideKind() || (V.settings.role === 'helper' ? 'helper' : 'pensioner');
    const g0 = 0; const g = k === 'helper' ? SN.guides.helper(V, Y, P) : k === 'memo' ? null : SN.guides.pensioner(V, Y, P);
    const body = k === 'memo' ? SN.guides.memoHTML(SN.guides.prepMemo(V, Y, P)) : SN.guides.toHTML(g, SN.app5 ? SN.app5.modeOf() : 'long');
    return '<div class="noprint"><h2>手順書（印刷して手元に）</h2><div class="row"><label><input type="radio" name="gk" value="pensioner"' + (k === 'pensioner' ? ' checked' : '') + '>本人用（' + (SN.tool.id === 'iryouhi' ? '医療費をまとめる本人' : '年金をもらっている人') + '）</label><label><input type="radio" name="gk" value="helper"' + (k === 'helper' ? ' checked' : '') + '>手伝う人用（子ども・家族）</label><label><input type="radio" name="gk" value="memo"' + (k === 'memo' ? ' checked' : '') + '>親に渡す準備メモ</label></div>' + (SN.app5 ? SN.app5.modeBarHTML() : '') + '<p><button class="btn" data-act="print">印刷する</button></p></div><div class="card" id="guide">' + body + '</div>';
  }
  function result() {
    const { V, Y, P } = S(); const f = A.F(true); const r = f.result;
    let h = '<h2>出したあと（' + U.wareki(Y) + '分）</h2><p>ここに書いておくと、来年このノートを開いたときに最初に出ます。</p><div class="yr"><div class="card"><div class="grid"><label><span class="l">出し方</span><select data-rk="method"><option value="">—</option>' + METHODS.map((m) => '<option' + (r.method === m ? ' selected' : '') + '>' + E(m) + '</option>').join('') + '</select></label><label><span class="l">出した日</span><input data-rk="filedOn" class="short" value="' + E(r.filedOn || '') + '" placeholder="例: 2027/2/20"></label><label><span class="l">戻る（戻った）金額（円）</span><input data-rk="refund" class="short" inputmode="numeric" value="' + (r.refund == null ? '' : r.refund) + '"></label></div><label><span class="l">メモ（来年の自分へ）</span><textarea data-rk="memo" data-mask>' + E(r.memo || '') + '</textarea></label><label><span class="l">今年のメモ</span><input data-fk="memo" data-mask value="' + E(f.memo || '') + '"></label></div></div>';
    h += '<div class="card"><h3>提出済みにして鍵をかける</h3><p>出したあとで、うっかり数字を変えてしまわないように、この年の分を<b>変更できなく</b>します。鍵はいつでも外せます。</p>' + (f.locked ? '<p class="okmsg">🔒 鍵がかかっています。</p><button class="btn sec" data-act="unlock" data-lockok>鍵を外す</button>' : '<button class="btn" data-act="lock" data-lockok>提出済みにして鍵をかける</button>') + '</div>' + A.ruleBox('P-002');
    return h;
  }
  function settings() {
    const { V, Y, P } = S(); const f = A.F(true); const st = V.settings; const G2 = SN.guard;
    const rel = { self: '本人', spouse: '配偶者', parent: '親', child: '子', other: 'その他' };
    const cb = (k, l) => '<label><input type="checkbox" data-prof="' + k + '"' + (f.profile[k] ? ' checked' : '') + '>' + l + '</label>';
    let h = '<h2>設定</h2>';
    const roleBox = '<div class="row" role="radiogroup" aria-label="使う人">' + Object.entries(SN.steps.ROLE_LABEL).map(([k, l]) => '<label><input type="radio" name="role" value="' + k + '"' + (st.role === k ? ' checked' : '') + '>' + E(l) + '</label>').join('') + '</div>';
    // 医療費ノートは立場（自分の分／手伝う）だけ。年末調整ノートは選ぶ物が無いので出さない
    if (SN.tool.id === 'iryouhi') h += '<div class="card"><h3>使う人</h3>' + roleBox + '</div>';
    if (SN.tool.id === 'shinkoku') h += '<div class="card"><h3>使う人</h3>' + roleBox + '<p class="muted">これに合わせて、上の画面の数を減らしています。</p><label><input type="checkbox" id="showall"' + (st.showAll ? ' checked' : '') + '>すべての画面を出す</label>' +
      '<h3>' + E(A.nameOf(P)) + 'さんの ' + U.wareki(Y) + '分にあてはまる物</h3><div class="row">' + cb('pension', '年金をもらっている') + cb('salary', '給与をもらっている') + cb('business', '個人事業をしている') + cb('medical', '医療費控除を受けたい') + cb('hasMyna', 'マイナンバーカードを持っている') + '</div></div>';
    h += '<div class="card" id="masking"><h3>番号を伏せる</h3><p class="muted">入れた文字の中に番号らしきものがあると、ここで選んだとおりに ＊ で伏せます。</p>' + G2.TYPES.map((t) => '<label><span class="l">' + E(G2.TYPE_LABEL[t]) + '</span><span class="muted">' + E(G2.TYPE_HELP[t]) + '</span><br><select data-mask-type="' + t + '" style="max-width:20rem">' + G2.MODES.map((m) => '<option value="' + m + '"' + (st.mask[t] === m ? ' selected' : '') + '>' + E(G2.MODE_LABEL[m]) + (G2.DEFAULTS[t] === m ? '（はじめの設定）' : '') + '</option>').join('') + '</select></label>').join('') + '<p class="muted">短い番号（暗証番号など）は、下を残す設定でも半分以上を伏せます。伏せた文字は元に戻せません（すぐなら「戻る」で戻せます）。</p><button class="btn sec small" data-act="remask">いま入っている物にも当てはめる</button></div>';
    h += '<div class="card"><h3>見やすさ</h3><label><input type="checkbox" id="bigtext"' + (st.bigText ? ' checked' : '') + '>文字を大きくする</label></div>';
    h += '<div class="card"><h3>家族</h3><p class="muted">同じ家計の家族の医療費は、まとめて1人が申告できます。</p><table id="ptable"><tr><th>呼び名</th><th>氏名</th><th>続柄</th><th>生まれた年</th></tr>' + V.people.map((p) => '<tr data-person="' + E(p.id) + '"><td><input data-pp="label" data-mask aria-label="呼び名" value="' + E(p.label) + '"></td><td><input data-pp="name" data-mask aria-label="氏名" value="' + E(p.name) + '"></td><td><select data-pp="relation" aria-label="続柄">' + Object.entries(rel).map(([k, l]) => '<option value="' + k + '"' + (p.relation === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></td><td><input data-pp="birthYear" class="short" inputmode="numeric" aria-label="生まれた年" value="' + (p.birthYear || '') + '"></td></tr>').join('') + '</table><p class="row"><input id="np-label" placeholder="呼び名（例: 父）" data-mask style="max-width:12rem" aria-label="新しい家族の呼び名"><input id="np-name" placeholder="氏名（なくても可）" data-mask style="max-width:14rem" aria-label="新しい家族の氏名"><button class="btn sec" data-act="addperson">家族を追加</button></p></div>';
    const fi = A.fileInfo();
    h += '<div class="card" id="filesave"><h3>ファイルに自動で保存</h3>' + (A.fsOK() ? (fi.handle ? '<p>このノートの保存先は「' + E(fi.name) + '」です。保存結果は画面上部で確認できます。</p><button class="btn sec" data-act="stopfile">やめる</button>' : '<p>今のノートを編集する間だけ、選んだファイルに自動で保存します。開き直したとき、練習用や別のノートに切り替えたとき、「戻る」「進む」を使ったときは保存先を選び直してください。</p><button class="btn" data-act="choosefile">保存するファイルを選ぶ</button>') : '<p>このブラウザでは、ファイルへの自動保存が使えません。ときどき「控えを保存」を押してください（上に最後に保存した時刻が出ます）。</p><button class="btn" data-act="backup">控えを保存</button>') + '</div>';
    const snaps = A.snapshots();
    h += '<div class="card" id="snaps"><h3>前の状態に戻す</h3><p class="muted">このノートは、ときどき自動で「その時の状態」を取っておきます（最近の20個と、日ごとに1個）。</p><button class="btn sec small" data-act="snapnow">いまの状態を取っておく</button>' + (snaps.length ? '<div class="scroll"><table><tr><th>いつ</th><th>中身</th><th></th></tr>' + snaps.map((s, i) => '<tr><td>' + E(new Date(s.at).toLocaleString('ja-JP')) + (s.daily ? ' <span class="badge b-mut">その日の分</span>' : '') + '</td><td>' + E(s.label) + '<div class="muted">' + E(s.summary || '') + '</div></td><td><button class="btn small sec" data-snap="' + i + '">この状態に戻す</button></td></tr>').join('') + '</table></div>' : '<p class="muted">まだありません。</p>') + '</div>';
    const tr = V.trash || [];
    h += '<div class="card" id="trash"><h3>ゴミ箱（' + tr.length + '件）</h3><p class="muted">消した物はここに入ります。「戻す」で元の場所に戻ります。</p>' + (tr.length ? '<div class="scroll"><table><tr><th>消した日時</th><th>物</th><th></th></tr>' + tr.map((t) => '<tr><td>' + E(new Date(t.deletedAt).toLocaleString('ja-JP')) + '</td><td>' + E((M.LISTS[t.list] || t.list) + '：' + M.describe(t.list, t.item)) + '（' + E(U.wareki(t.year)) + '分・' + E(A.short(t.filer)) + '）</td><td><button class="btn small" data-restore="' + E(t.id) + '">戻す</button></td></tr>').join('') + '</table></div><button class="btn ng small" data-act="emptytrash">ゴミ箱を空にする</button>' : '') + '</div>';
    h += '<div class="card"><h3>データ</h3><p>このノートの中身は、このパソコンのブラウザと、保存したファイルにだけあります。パソコンを替えるとき・家族に渡すときは、ファイルに保存して渡してください。</p><div class="row"><button class="btn" data-act="savejson">ファイルに保存</button><button class="btn sec" data-act="open">ファイルを開く</button><button class="btn sec" data-act="demo">練習用の家族（架空）を開く</button><button class="btn ng" data-act="wipe">このパソコンから消す</button></div><p class="warn">共用のパソコンでは使わないでください。</p></div>';
    return h;
  }
  Object.assign(A.parts, { pension, business, docs, schedule, flow, kc, forms, guides, result, settings, people: settings });
})(typeof globalThis !== 'undefined' ? globalThis : this);
