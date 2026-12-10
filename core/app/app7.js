/* 年金ノートの画面: 一本道（8つの段と進み具合）・仕事の収入・申告が要るかの判定・書類・作成コーナーの対応表
 * どの道具でも: 手引きの用語を押すと意味が出る */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc; const NK = (SN.kits || {})[SN.tool.id]; const UI = (NK && NK.UI) || {};
  const $ = (s) => document.querySelector(s);
  const S = () => A.state();
  const tool = SN.tool.id;
  const num = (s) => { const n = U.parseYen(s); return n == null ? null : n; };
  const val = (n) => n == null ? '' : String(n);
  const yen = (n) => n == null ? '（未入力）' : U.yen(n);
  const src = (keys) => A.srcLinks(keys.map((k) => SN.rules.source(S().Y, k)));
  const tbLink = (ch, sec, label) => '<button type="button" class="linkb" data-act="tbgo" data-ch="' + E(ch) + '"' + (sec ? ' data-sec="' + E(sec) + '"' : '') + '>📖 ' + E(label || '手引きで詳しく') + '</button>';
  const mark = (ok) => ok === true ? '<span class="badge b-ok">✓</span>' : ok === false ? '<span class="badge b-warn">✗</span>' : '<span class="badge b-mut">□</span>';
  const dateOf = (id) => { const rs = SN.rules.get(S().Y); return rs && rs.dates.find((d) => d.id === id); };
  const md = (iso) => iso ? U.wareki(+iso.slice(0, 4)) + (+iso.slice(5, 7)) + '月' + (+iso.slice(8, 10)) + '日' : '';

  // 用語のボタン（どの道具でも）
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button.yg'); if (!b) return; ev.preventDefault();
    const w = b.dataset.yg; const hit = SN.tebiki.YOUGO.find((x) => x[0] === w); if (!hit) return;
    const s = SN.rules.source(S().Y || 2026, hit[2]);
    A.ask(w, '<p class="big">' + E(hit[1]) + '</p>' + (s ? A.srcLinks([s]) : ''), [{ label: '閉じる', value: 'ok' }]);
  });
  if (!NK) return;

  // ---- 判定のカード（一本道の1段目と「年金」の画面で使う）
  function hanteiCard(compact) {
    if (tool !== 'nenkin') return genericCard(compact);
    return nenkinCard(compact);
  }
  // 年金以外の道具の判定カード（条件の一覧・出すと戻るかもしれない理由・注意）
  function genericCard(compact) {
    const { V, Y, P } = S(); const h = NK.hantei(V, Y, P);
    let x = '<div class="card hi" id="hantei"><h3>' + E(UI.hanteiTitle || '所得税の確定申告が要る？') + '</h3><p class="verdict">' + E(h.verdict === '必要' ? '申告が必要です' : h.verdict === '不要' ? (tool === 'kojin' ? '所得税は0円になる目安です' : '所得税の申告はしなくてもよい') : 'まだ分かりません') + ' ' + A.lvl(h.level) + '</p>';
    x += h.reasons.map((r) => '<p>' + E(r) + '</p>').join('');
    x += '<ul class="steps">' + (h.conds || []).map((c) => '<li>' + mark(c.ok) + ' ' + E(c.t) + '：<b>' + E(c.v) + '</b></li>').join('') + '</ul>';
    if (h.kanpuWhy && h.kanpuWhy.length) x += '<div class="okmsg"><b>出すと税金が戻る・受けられるものがあります</b><ul>' + h.kanpuWhy.map((k) => '<li>' + E(k) + '</li>').join('') + '</ul></div>';
    x += (h.notes || []).map((n) => '<p class="muted">' + E(n) + '</p>').join('');
    if (!compact) x += '<p class="row">' + (UI.kazuButtons || []).map(([t, l]) => '<a href="#" data-tab-go="' + t + '">' + E(l) + '</a>').join(' ／ ') + '</p>';
    x += A.ruleBox(tool === 'fukugyo' ? 'K-001' : 'N-001') + A.srcLinks(h.sources || []) + '</div>';
    return x;
  }
  function nenkinCard(compact) {
    const { V, Y, P } = S(); const f = A.F(true); const h = NK.hantei(V, Y, P);
    let x = '<div class="card hi" id="hantei"><h3>所得税の確定申告が要る？</h3><p class="verdict">' + E(h.verdict === '必要' ? '申告が必要です' : h.verdict === '不要' ? '所得税の申告はしなくてもよい' : 'まだ分かりません') + ' ' + A.lvl(h.level) + '</p>';
    x += h.reasons.map((r) => '<p>' + E(r) + '</p>').join('');
    x += '<ul class="steps">' + (h.conds || []).map((c) => '<li>' + mark(c.ok) + ' ' + E(c.t) + '：<b>' + E(c.v) + '</b></li>').join('') + '</ul>';
    x += '<fieldset class="row"><legend>年金は全部、源泉徴収の対象ですか（源泉徴収票が届く年金だけなら「はい」）</legend>' +
      ['yes:はい', 'no:いいえ（源泉徴収されない年金がある）', 'unk:分からない'].map((o) => { const [k, l] = o.split(':'); const on = (k === 'yes' && f.pensionAllWithheld === true) || (k === 'no' && f.pensionAllWithheld === false) || (k === 'unk' && f.pensionAllWithheld == null); return '<label><input type="radio" name="pallw" value="' + k + '"' + (on ? ' checked' : '') + '>' + E(l) + '</label>'; }).join('') + '</fieldset>';
    if (h.kanpuWhy && h.kanpuWhy.length) x += '<div class="okmsg"><b>出すと税金が戻るかもしれません</b><ul>' + h.kanpuWhy.map((k) => '<li>' + E(k) + '</li>').join('') + '</ul></div>';
    x += (h.notes || []).map((n) => '<p class="muted">' + E(n) + '</p>').join('');
    if (!compact) x += '<p class="row"><a href="#" data-tab-go="pension">年金の数字を入れる</a> ／ <a href="#" data-tab-go="work">仕事の収入を入れる</a></p>';
    x += A.ruleBox('P-007') + A.srcLinks(h.sources || []) + '</div>';
    return x;
  }

  // ---- 一本道
  function ippon() {
    const { V, Y, P } = S(); const f = A.F(true); const st = NK.ippon(V, Y, P); const ip = f.ippon || {};
    const cur = st.find((s) => !s.done); const done = st.filter((s) => s.done).length;
    const sec = (id) => (SN.tebiki.CH.find((c) => c.id === NK.chapter).secs.find((s) => s.id === id) || {});
    let h = '<h2>一本道：' + U.wareki(Y) + '分の確定申告</h2><p>上から順に進めると、出して、納める（戻る）ところまで終わります。<b>8つのうち ' + done + 'つ 済み</b></p>';
    h += '<div class="stepper" aria-hidden="true">' + st.map((s) => '<span class="' + (s.done ? 'd' : s === cur ? 'c' : '') + '">' + s.n + '</span>').join('') + '</div>';
    h += '<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="' + done + '" aria-label="一本道の進み具合"><i style="width:' + Math.round(100 * done / 8) + '%"></i></div>';
    if (ip.noFile) h += '<div class="card warnbox"><p>所得税の確定申告は「しない」にしています。住民税の申告が要るかは、住んでいる市区町村で確かめてください。' + src(['KC-FUYOU-SEIDO', 'NTA-TEBIKI-JUMIN']) + '</p><button class="btn sec" data-act="ip-file">やっぱり申告する</button></div>';
    h += '<ol class="ippon">' + st.map((s) => {
      const t = sec('ip-' + s.n); let body = '<ul class="tb-short">' + (t.s || []).map((x) => '<li>' + SN.tebiki.linkTerms(E(x), new Set()) + '</li>').join('') + '</ul>';
      body += stepBody(s, f, ip);
      return '<li id="ip-' + s.id + '" class="' + (s.done ? 'done' : s === cur ? 'cur' : '') + '"><div class="ih"><span class="num">' + s.n + '</span><b>' + E(s.t) + '</b>' + (s.skipped ? ' <span class="badge b-mut">今年はしない</span>' : s.done ? ' <span class="badge b-ok">済み</span>' : s === cur ? ' <span class="badge b-warn">いまここ</span>' : '') + '</div><div class="ib">' + body + '<p>' + tbLink(NK.chapter, 'ip-' + s.n) + '</p></div></li>';
    }).join('') + '</ol>';
    if (!cur) h += '<p class="okmsg big">' + U.wareki(Y) + '分は、全部済みました。おつかれさまでした。</p>';
    return h;
  }
  function doneBtn(id, on, label) { return '<button class="btn' + (on ? ' sec' : '') + '" data-act="ipdone" data-ip="' + id + '">' + (on ? '「済み」を取り消す' : E(label || '済んだ（次へ）')) + '</button>'; }
  function stepBody(s, f, ip) {
    const { V, Y, P } = S();
    if (s.id === 'hantei') {
      const h = NK.hantei(V, Y, P); let b = hanteiCard(false);
      b += '<p class="row">' + doneBtn('hantei', ip.hantei, '確かめた（次へ）') + (h.verdict === '不要' && !ip.noFile ? '<button class="btn sec" data-act="ip-nofile">所得税の申告はしない（ここで終わる）</button>' : '') + '</p>';
      return b;
    }
    if (s.id === 'shorui') { const d = NK.docs(V, Y, P); const n = d.filter((x) => f.docChecks && f.docChecks[x.id]).length; return '<p>この人に要る書類: <b>' + d.length + 'つのうち ' + n + 'つ そろった</b></p><p class="row"><button class="btn" data-tab-go="docs">書類の一覧を開く</button>' + doneBtn('shorui', ip.shorui, '書類がそろった') + '</p>'; }
    if (s.id === 'kazu') { const sg = SN.tax.sogo(Y, V, P); return '<p>' + SN.steps.term('sogo') + ': ' + (sg.value != null ? '<b>' + U.yen(sg.value) + '</b> ' + A.lvl(sg.level) : A.lvl('要確認')) + '</p><p class="row">' + (UI.kazuButtons || []).map(([t, l]) => '<button class="btn" data-tab-go="' + t + '">' + E(l) + '</button>').join('') + (tool === 'nenkin' && SN.app6 ? '<button class="btn sec" data-act="medimport">医療費ノートのファイルを取り込む</button>' : '') + '</p>'; }
    if (s.id === 'houhou') {
      const o = [['etax', 'スマホとマイナンバーカードで送る（e-Tax）'], ['mail', '作成コーナーで作って印刷し、郵送する'], ['visit', '印刷して税務署に持っていく']];
      return '<fieldset><legend>出し方を1つ選んでください（あとで変えられます）</legend>' + o.map(([k, l]) => '<label class="rowl"><input type="radio" name="submitway" value="' + k + '"' + (f.profile.submit === k ? ' checked' : '') + '> ' + E(l) + '</label>').join('<br>') + '</fieldset>' + src(['NTA-TEBIKI-TEISHUTSU', 'KC-ETAX-SEND']);
    }
    if (s.id === 'kc') return '<p class="row"><button class="btn" data-tab-go="kc">画面ごとの対応表を開く</button>' + doneBtn('kc', ip.kc || f.guidePrinted, '作成コーナーで作り終えた') + '</p>';
    if (s.id === 'teishutsu') {
      const w = f.profile.submit; const d = dateOf('filing-period');
      const how = w === 'etax' ? '作成コーナーの最後で送信し、「送信結果の確認」で受け付けられたことを確かめます。' : w === 'mail' ? '印刷した申告書を、住んでいる所の税務署あてに郵送します。消印の日が出した日です。' : w === 'visit' ? '印刷した申告書を、税務署の受付に出します。' : '先に4段目で出し方を選んでください。';
      return '<p><b>' + E(how) + '</b></p>' + (d ? '<p>期間: ' + E(md(d.date)) + '〜' + E(md(d.dateEnd)) + '（戻るだけの申告は1月1日から）</p>' : '') + '<p class="row"><button class="btn" data-tab-go="result">出した日を書く</button></p>' + src(['NTA-TEBIKI-TEISHUTSU', 'NTA-KAIJO']);
    }
    if (s.id === 'nofu') {
      return '<div class="grid"><div><h4>戻る（還付）とき</h4><ul class="steps"><li>作成コーナーで入れた本人の口座に振り込まれます。</li><li>目安: e-Tax はおおむね3週間、書面は1か月〜1か月半ほど（<span class="yo">要確認</span>）。</li></ul></div><div><h4>納める（納付）とき</h4><ul class="steps"><li>期限: 申告の期限と同じ日（' + E(md((dateOf('filing-period') || {}).dateEnd)) + '）。</li><li>口座からの引き落とし（振替納税。引き落とし日は国税庁の発表で確かめる）</li><li>ネットバンキング・ダイレクト納付・クレジットカード・スマホアプリ・コンビニ（QRコード）</li><li>金融機関・税務署の窓口（窓口にある納付書を使う）</li></ul></div></div>' +
        (UI.jumin ? '<p class="muted">副業分の住民税は、所得税とは別に、市区町村から知らせが来ます（払い方は「給与と副業」の画面の下で選べます）。</p>' : '') + '<p class="row">' + doneBtn('nofu', ip.nofu, '納めた／戻るのを待つだけになった') + '</p>' + src(['NTA-TEBIKI-NOFU', 'NTA-QA-KANPU']);
    }
    if (s.id === 'hokan') return '<p class="row">' + doneBtn('hokan', ip.hokan, 'しまった') + '<button class="btn sec" data-act="savejson">このノートもファイルに保存</button></p>';
    return '';
  }

  // ---- 仕事の収入
  function work() {
    const { V, Y, P } = S(); const f = A.F(true); const sc = SN.tax.salaryCalc(Y, f); const zw = SN.tax.zatsuWorkCalc(Y, f); const n = NK.nums(V, Y, P);
    let h = '<h2>' + E(UI.workTitle || '仕事の収入') + '（' + U.wareki(Y) + '分）</h2><div class="yr"><p>' + E(UI.workLead || '年金のほかに、パート・再雇用の給与や、シルバー人材センター・業務委託の報酬があれば入れます。') + '</p>';
    h += '<div class="card"><label class="rowl"><input type="checkbox" id="nowork"' + (f.noWork ? ' checked' : '') + '> ' + E(UI.noWorkLabel || '年金のほかに仕事の収入は無い') + '</label></div>';
    // 退職
    const rt = f.retired || {};
    if (UI.retire) h += '<div class="card" id="retire"><h3>この年に会社を辞めましたか</h3><div class="row"><label><input type="radio" name="retired" value="no"' + (!f.retired ? ' checked' : '') + '> いいえ</label><label><input type="radio" name="retired" value="yes"' + (f.retired ? ' checked' : '') + '> はい（この年に退職した）</label></div>' +
      (f.retired ? '<label><span class="l">退職金をもらうとき「退職所得の受給に関する申告書」を会社に出しましたか</span><select id="ret-shinkoku"><option value="">分からない（会社に聞く）</option><option value="yes"' + (rt.shinkoku === 'yes' ? ' selected' : '') + '>出した</option><option value="no"' + (rt.shinkoku === 'no' ? ' selected' : '') + '>出していない</option><option value="none"' + (rt.shinkoku === 'none' ? ' selected' : '') + '>退職金は無い</option></select></label><p class="muted">辞めるまでの給与の源泉徴収票を、下の「給与」に入れます。年末調整は「受けていない」になることが多いです。</p>' + tbLink('nk-taishoku', null, '退職した年の手引き') : '') + src(['NTA-1910', 'NTA-1420']) + '</div>';
    // 給与
    h += '<div class="card" id="salaries"><h3>' + E(UI.salTitle || '給与（パート・再雇用・退職した会社）') + '</h3><p class="muted">' + E(UI.salNote || '給与所得の源泉徴収票1枚ごとに入れます。番号の欄は写しません。') + '</p>';
    h += (f.salaries || []).map((s, i) => '<div class="card" data-sal="' + E(s.id) + '"><b>' + (i + 1) + '枚目</b><div class="grid">' +
      '<label><span class="l">勤め先（支払者）</span><input data-sk="payer" data-mask value="' + E(s.payer || '') + '"></label>' +
      '<label><span class="l">支払金額（円）</span><input data-sk="paid" inputmode="numeric" value="' + val(s.paid) + '"></label>' +
      '<label><span class="l">給与所得控除後の金額（円。空でもよい）</span><input data-sk="afterDed" inputmode="numeric" value="' + val(s.afterDed) + '"></label>' +
      '<label><span class="l">源泉徴収税額（円）</span><input data-sk="withheld" inputmode="numeric" value="' + val(s.withheld) + '"></label>' +
      '<label><span class="l">社会保険料等の金額（円）</span><input data-sk="socialIns" inputmode="numeric" value="' + val(s.socialIns) + '"></label>' +
      '<label><span class="l">年末調整</span><select data-sk="nencho"><option value="">分からない</option><option value="done"' + (s.nencho === 'done' ? ' selected' : '') + '>受けた（年末まで勤めた）</option><option value="none"' + (s.nencho === 'none' ? ' selected' : '') + '>' + (UI.nencho ? '受けていない（副業の給与・途中で辞めた など）' : '受けていない（途中で辞めた など）') + '</option></select></label></div>' +
      '<button class="btn small sec" data-act="delsal" data-id="' + E(s.id) + '">この給与を消す</button></div>').join('');
    h += '<button class="btn sec" data-act="addsal">給与の源泉徴収票を足す</button>';
    if (sc.has) h += '<p class="big">給与所得: <b>' + U.yen(sc.shotoku) + '</b> ' + A.lvl(sc.level) + '</p><p class="muted">支払金額の合計 ' + U.yen(sc.paid) + (sc.fromSlip != null ? '（源泉徴収票の「給与所得控除後の金額」を使いました）' : ' から、給与所得控除の表で計算した目安') + (sc.calc != null && sc.fromSlip != null && sc.calc !== sc.fromSlip ? '。表で計算すると ' + U.yen(sc.calc) + '。違うときは写し間違いがないか見てください' : '') + '</p>';
    if (n.chosei) h += '<p>給与と年金の両方があるので、所得金額調整控除 <b>' + U.yen(n.chosei) + '</b> を引きます → ' + U.yen(n.salaryAfter) + '</p>' + A.ruleBox('P-006');
    h += A.ruleBox('N-009') + src(['KC-KYUYO', 'NTA-1410']) + '</div>';
    // 雑所得
    h += '<div class="card" id="zatsu"><h3>' + E(UI.zatTitle || 'シルバー人材センター・業務委託などの報酬') + '</h3><p class="muted">' + E(UI.zatNote || '相手ごとに、1年の合計を入れます。') + '</p>';
    h += (f.zatsuWork || []).map((z, i) => '<div class="card" data-zat="' + E(z.id) + '"><b>' + (i + 1) + 'つ目</b><div class="grid">' +
      '<label><span class="l">相手（支払者）</span><input data-zk="payer" data-mask value="' + E(z.payer || '') + '"></label>' +
      '<label><span class="l">種類</span><select data-zk="kind">' + (UI.zatKinds || [['silver', 'シルバー人材センターの配分金'], ['gyomu', '業務委託の報酬'], ['other', 'その他の仕事の報酬']]).map(([k, l]) => '<option value="' + k + '"' + (z.kind === k ? ' selected' : '') + '>' + E(l) + '</option>').join('') + '</select></label>' +
      '<label><span class="l">収入（1年の合計・円）</span><input data-zk="income" inputmode="numeric" value="' + val(z.income) + '"></label>' +
      '<label><span class="l">必要経費（円）</span><input data-zk="expense" inputmode="numeric" value="' + val(z.expense) + '"></label>' +
      '<label><span class="l">源泉徴収税額（あれば・円）</span><input data-zk="withheld" inputmode="numeric" value="' + val(z.withheld) + '"></label></div>' +
      ((UI.zatMin || ['silver']).includes(z.kind) ? '<label class="rowl"><input type="checkbox" data-zk="useMin"' + (z.useMin ? ' checked' : '') + '> 必要経費の最低額（家内労働者等の特例）で計算する <span class="yo">要確認</span></label>' : '') +
      '<button class="btn small sec" data-act="delzat" data-id="' + E(z.id) + '">これを消す</button></div>').join('');
    h += '<button class="btn sec" data-act="addzat">' + E(UI.zatAdd || '仕事の報酬を足す') + '</button>';
    if (zw.has) h += '<p class="big">仕事の雑所得: <b>' + U.yen(zw.shotoku) + '</b> ' + A.lvl('目安') + '</p><p class="muted">収入 ' + U.yen(zw.income) + ' − 必要経費 ' + U.yen(zw.expense) + '</p>' + zw.notes.map((x) => '<p class="muted">' + E(x) + '</p>').join('');
    h += A.ruleBox('P-008') + src(['KC-SILVER', 'KC-ZATSU-GYOMU']) + '</div>';
    // その他
    h += '<div class="card"><h3>そのほかの所得</h3><label><span class="l">上のどれでもない所得（円。なければ空）</span><input class="short" id="other-income" inputmode="numeric" value="' + val(f.otherIncome) + '"></label></div>';
    h += '<div class="card hi"><h3>' + E(UI.totalTitle || '年金以外の所得の合計') + '</h3><p class="big"><b>' + U.yen(n.other) + '</b></p><p class="muted">' + E(UI.totalNote || '20万円以下かどうかで、申告が要るかが変わります（「一本道」の1段目）。') + '</p><a href="#" data-tab-go="ippon" data-goto="ip-hantei">申告が要るかを見る</a></div>';
    if (UI.jumin) {
      const jh = f.juminHow;
      h += '<div class="card" id="jumin"><h3>副業分の住民税を、どう払いますか</h3><p class="muted">作成コーナーの「財産債務調書、住民税等に関する事項」の画面で選ぶ内容です。選んだとおりにならない例外があります（市区町村に確かめます）。</p><fieldset class="row"><legend>払い方</legend>' +
        [['self', '自分で納付する（市区町村から届く納付書で払う）'], ['special', '給与から天引きにする（勤め先を通して払う）'], ['', 'まだ決めない']].map(([k, l]) => '<label><input type="radio" name="juminhow" value="' + k + '"' + ((jh || '') === k ? ' checked' : '') + '>' + E(l) + '</label>').join('') + '</fieldset>' + tbLink(NK.chapter === 'ippon-fukugyo' ? 'fk-jumin' : NK.chapter, '', '手引き「副業の住民税」') + A.ruleBox('K-005') + src(['KC-JUMIN-CHOSHU', 'ETAX-FAQ-JUMIN', 'CITY-FUTSU-BUNKYO']) + '</div>';
    }
    return h + '</div>';
  }

  // ---- 書類
  function docs() {
    const { V, Y, P } = S(); const f = A.F(true); const list = NK.docs(V, Y, P); const ck = f.docChecks || {};
    const n = list.filter((d) => ck[d.id]).length;
    let h = '<h2>そろえる書類（' + E(A.nameOf(P)) + 'さん・' + U.wareki(Y) + '分）</h2><p>入れた中身から、この人に要る物だけを並べています。<b>' + list.length + 'つのうち ' + n + 'つ そろった</b></p><div class="yr"><ul class="docl">';
    h += list.map((d) => '<li id="doc-' + E(d.id) + '"><label class="rowl"><input type="checkbox" data-dc="' + E(d.id) + '"' + (ck[d.id] ? ' checked' : '') + '> <span class="dn">' + E(d.name) + '</span></label>' +
      '<p><b>見た目</b>: ' + E(d.look) + '</p><p><b>もらう所</b>: ' + E(d.from) + '</p><details><summary>なくしたら・届かないとき</summary><p>' + E(d.lost) + '</p></details>' + A.srcLinks(d.sources) + '</li>').join('');
    h += '</ul><p class="row"><button class="btn" data-act="ipdone" data-ip="shorui">' + ((f.ippon || {}).shorui ? '「書類がそろった」を取り消す' : '書類がそろった（一本道の次へ）') + '</button></p><p class="muted">使わない書類（例: 医療費控除を受けないなら医療費の領収書）は、印を付けずに進んでかまいません。</p></div>';
    return h;
  }

  // ---- 作成コーナーの対応表
  function kc() {
    const { V, Y, P } = S(); const f = A.F(true); const rs = SN.rules.get(Y); const g = rs && rs.kcGuide;
    let h = '<h2>作成コーナーに入れる数字（' + U.wareki(Y) + '分）</h2>';
    h += '<p>国税庁の「確定申告書等作成コーナー」の画面の順に、<b>欄の名前</b>と<b>このノートの数字</b>を並べています。</p>';
    if (g) h += '<p class="warnbox">' + A.lvl('要確認') + ' 画面の名前は' + E(g.basisYear) + 'の国税庁の案内によります。' + E(g.note) + '</p>';
    h += (tool === 'nenkin' && SN.app6 ? SN.app6.medCard() : '');
    h += '<div id="guide">' + NK.kcMap(V, Y, P).map((x, i) => '<div class="card"><h3>' + (i + 1) + '. ' + E(x.screen) + (x.yo ? ' <span class="badge b-warn">要確認</span>' : '') + '</h3><p>' + E(x.press) + '</p>' +
      (x.rows.length ? '<table class="kcmap"><tr><th>作成コーナーの欄</th><th>入れる数字</th></tr>' + x.rows.map(([k, v]) => '<tr><td>' + E(k) + '</td><td><b>' + E(v) + '</b></td></tr>').join('') + '</table>' : '') +
      (x.yo ? '<p class="tb-yo">' + E(x.yo) + '</p>' : '') + src(x.src) + '</div>').join('') + '</div>';
    h += '<p class="row noprint"><button class="btn" data-act="kcprint" data-lockok>この表を印刷する</button>' + tbLink(NK.chapter, 'ip-5', '作成コーナーの進め方') + '</p>';
    return h;
  }
  // 「年金」の画面: 下の判定を、仕事の収入も見た判定に入れ替える
  const pen0 = A.parts.pension; const nk = tool === 'nenkin';
  function pension() {
    const h = pen0(); const i = h.indexOf('<div class="card"><h3>年金の人は申告しなくてよい場合があります');
    const base = i < 0 ? h : h.slice(0, i) + '</div>';
    return base + hanteiCard(false);
  }
  Object.assign(A.parts, { ippon, work, docs, kc }); if (nk) A.parts.pension = pension;

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button[data-act]'); if (!t) return; const a = t.dataset.act;
    const known = ['ipdone', 'ip-nofile', 'ip-file', 'addsal', 'delsal', 'addzat', 'delzat', 'kcprint']; if (!known.includes(a)) return;
    ev.stopImmediatePropagation();
    if (A.locked() && a !== 'kcprint') { A.toast(U.wareki(S().Y) + '分は鍵がかかっています'); return; }
    if (a === 'ipdone') { const k = t.dataset.ip; A.mutate('一本道の「済み」', () => { const f = A.F(true); f.ippon = Object.assign({}, f.ippon); f.ippon[k] = !f.ippon[k]; if (k === 'kc' && !f.ippon.kc) f.guidePrinted = false; }); A.render(); const el = document.getElementById('ip-' + k) || document.getElementById('ip-' + ((NK.ippon(S().V, S().Y, S().P).find((s) => !s.done) || {}).id)); if (el) el.scrollIntoView({ block: 'nearest' }); return; }
    if (a === 'ip-nofile') { A.mutate('「所得税の申告はしない」', () => { const f = A.F(true); f.ippon = Object.assign({}, f.ippon, { noFile: true, hantei: true }); }); A.render(); A.toast('所得税の申告はしない、にしました。住民税の申告は市区町村で確かめてください', 6000); return; }
    if (a === 'ip-file') { A.mutate('「やっぱり申告する」', () => { const f = A.F(true); f.ippon = Object.assign({}, f.ippon, { noFile: false }); }); A.render(); return; }
    if (a === 'addsal') { A.mutate('給与の追加', () => { const f = A.F(true); f.noWork = false; f.profile.salary = true; f.salaries.push({ id: U.uid('w'), payer: '', paid: null, afterDed: null, withheld: null, socialIns: null, nencho: f.retired ? 'none' : null }); }); A.render(); const c = document.querySelectorAll('[data-sal] input'); const last = document.querySelectorAll('[data-sal]'); if (last.length) last[last.length - 1].querySelector('input').focus(); return; }
    if (a === 'delsal') { A.mutate('給与の削除', () => { const f = A.F(true); f.salaries = f.salaries.filter((s) => s.id !== t.dataset.id); }); A.render(); A.toast('消しました（元に戻すときは「戻る」）'); return; }
    if (a === 'addzat') { A.mutate('仕事の報酬の追加', () => { const f = A.F(true); f.noWork = false; f.zatsuWork.push({ id: U.uid('z'), payer: '', kind: UI.zatDefault || 'silver', income: null, expense: null, withheld: null, useMin: false }); }); A.render(); const last = document.querySelectorAll('[data-zat]'); if (last.length) last[last.length - 1].querySelector('input').focus(); return; }
    if (a === 'delzat') { A.mutate('仕事の報酬の削除', () => { const f = A.F(true); f.zatsuWork = f.zatsuWork.filter((s) => s.id !== t.dataset.id); }); A.render(); A.toast('消しました（元に戻すときは「戻る」）'); return; }
    if (a === 'kcprint') { A.mutate('作成コーナーの表の印刷', () => { A.F(true).guidePrinted = true; }); G.print(); A.render(); return; }
  }, true);
  document.addEventListener('change', (ev) => {
    const el = ev.target; const st = S(); if (!st.V) return;
    const isOurs = el.name === 'pallw' || el.name === 'submitway' || el.name === 'retired' || el.name === 'juminhow' || el.id === 'ret-shinkoku' || el.id === 'nowork' || el.dataset.sk || el.dataset.zk || el.dataset.dc;
    if (!isOurs) return; ev.stopImmediatePropagation();
    if (A.locked()) { A.toast(U.wareki(st.Y) + '分は鍵がかかっています'); A.render(); return; }
    const f = A.F(true);
    if (el.name === 'pallw') { A.mutate('年金が全部源泉徴収の対象か', () => { f.pensionAllWithheld = el.value === 'yes' ? true : el.value === 'no' ? false : null; }); A.render(); return; }
    if (el.name === 'submitway') { A.mutate('出し方の変更', () => { f.profile.submit = el.value; f.profile.device = el.value === 'etax' ? 'phone' : f.profile.device; f.result.method = f.result.method || (el.value === 'etax' ? 'e-Tax' : el.value === 'mail' ? '郵送' : '税務署に持参'); }); A.render(); const n = document.getElementById('ip-kc'); if (n) n.scrollIntoView({ block: 'nearest' }); return; }
    if (el.name === 'juminhow') { A.mutate('副業の住民税の払い方', () => { f.juminHow = el.value || null; }); A.render(); return; }
    if (el.name === 'retired') { A.mutate('退職した年かどうか', () => { f.retired = el.value === 'yes' ? (f.retired || { thisYear: true, shinkoku: null }) : null; }); A.render(); return; }
    if (el.id === 'ret-shinkoku') { A.mutate('退職所得の受給に関する申告書', () => { f.retired = Object.assign({ thisYear: true }, f.retired, { shinkoku: el.value || null }); }); A.render(); return; }
    if (el.id === 'nowork') { A.mutate('仕事の収入は無い', () => { f.noWork = el.checked; }); A.render(); return; }
    if (el.dataset.dc) { A.mutate('書類の「そろった」', () => { f.docChecks = Object.assign({}, f.docChecks, { [el.dataset.dc]: el.checked }); }); A.render(); const b = document.querySelector('[data-dc="' + el.dataset.dc + '"]'); if (b) b.focus(); return; }
    const sal = el.closest('[data-sal]'); if (sal && el.dataset.sk) { const s = f.salaries.find((x) => x.id === sal.dataset.sal); const k = el.dataset.sk; A.mutate('給与の変更', () => { s[k] = k === 'payer' ? M.checkStr(el.value) : k === 'nencho' ? (el.value || null) : num(el.value); }); A.render(); A.toast('保存しました'); return; }
    const z = el.closest('[data-zat]'); if (z && el.dataset.zk) { const s = f.zatsuWork.find((x) => x.id === z.dataset.zat); const k = el.dataset.zk; A.mutate('仕事の報酬の変更', () => { s[k] = k === 'payer' ? M.checkStr(el.value) : k === 'kind' ? el.value : k === 'useMin' ? el.checked : num(el.value); }); A.render(); A.toast('保存しました'); return; }
  }, true);
  SN.app7 = { hanteiCard, ippon, work, docs, kc, tbLink };
})(typeof globalThis !== 'undefined' ? globalThis : this);
