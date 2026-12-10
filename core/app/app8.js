/* 副業ノート・個人事業ノートの「控除」の画面: 医療費の取り込み・ふるさと納税・住宅ローン控除（1年目） */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc;
  const S = () => A.state(); const tool = SN.tool.id;
  const kit = (SN.kits || {})[tool];
  if (!kit || !kit.UI || !kit.UI.kojo) return;
  const num = (s) => { const n = U.parseYen(s); return n == null ? null : n; };
  const val = (n) => n == null ? '' : String(n);
  const yen = (n) => n == null ? '（未入力）' : U.yen(n);
  const src = (keys) => A.srcLinks(keys.map((k) => SN.rules.source(S().Y, k)).filter(Boolean));

  function furusatoCard() {
    const { V, Y, P } = S(); const f = A.F(true); const k = SN.kojo.furusato(V, Y, P);
    let h = '<div class="card" id="furusato"><h3>ふるさと納税</h3><p class="muted">寄附した件数ごとに、金額と、ワンストップ特例の申請書を出したかを入れます。確定申告をするときは、ワンストップ特例を出した分も、全部ここに入れます。</p>';
    h += (f.furusato || []).map((x, i) => '<div class="card" data-fu="' + E(x.id) + '"><b>' + (i + 1) + '件目</b><div class="grid">' +
      '<label><span class="l">寄附先の自治体（メモ用）</span><input data-fk="city" value="' + E(x.city || '') + '"></label>' +
      '<label><span class="l">寄附の金額（円）</span><input data-fk="amount" inputmode="numeric" value="' + val(x.amount) + '"></label>' +
      '<label><span class="l">ワンストップ特例の申請書</span><select data-fk="onestop"><option value=""' + (x.onestop == null ? ' selected' : '') + '>まだ決めていない</option><option value="yes"' + (x.onestop === true ? ' selected' : '') + '>出した（出す）</option><option value="no"' + (x.onestop === false ? ' selected' : '') + '>出さない</option></select></label></div>' +
      '<button class="btn small sec" data-act="delfk" data-id="' + E(x.id) + '">この寄附を消す</button></div>').join('');
    h += '<button class="btn sec" data-act="addfk">寄附を足す</button>';
    if (k.count) {
      h += '<p class="big">寄附の合計: <b>' + U.yen(k.total) + '</b>（' + k.count + '件）</p>';
      if (k.deduction != null) h += '<p>寄附金控除（所得から引く額）の目安: <b>' + U.yen(k.deduction) + '</b> ' + A.lvl('目安') + '</p><p class="muted">寄附の合計（総所得金額等の40%＝' + U.yen(k.limit) + 'まで）− ' + U.yen(k.floor) + '円。住民税の控除は、このノートでは計算しません。</p>';
      else h += '<p class="muted">所得の目安が出るまで（給与などを入れると）、控除の目安は出せません。</p>';
      if (!k.within) h += '<p class="warnbox">' + k.count + '件あります。ワンストップ特例は' + k.maxCities + '団体までです。確定申告をするなら、全部ここに入れます。</p>';
    }
    h += '<p class="muted">確定申告をしない人だけが、ワンストップ特例（' + k.maxCities + '団体以内・申請書は翌年1月10日必着が目安）で済ませられます。</p>' + A.ruleBox('K-002') + src(['NTA-1155', 'SOUMU-FURU-NAGARE', 'KC-FURU-NYURYOKU', 'FURU-1007']) + '<p>' + SN.app7.tbLink(tool === 'fukugyo' ? 'fk-kojo' : 'kj-kojo', tool === 'fukugyo' ? 'fo-1' : 'jo-1', '手引き「ふるさと納税」') + '</p></div>';
    return h;
  }
  function socCard() {
    const { Y } = S(); const f = A.F(true); const M2 = SN.model;
    return '<div class="card" id="socins"><h3>自分で払った保険料（国民健康保険・国民年金など）</h3><p class="muted">' + (tool === 'kojin' ? '事業の人は年末調整がないので、1年に払った額を入れます。確定申告で「社会保険料控除」に入れます。' : '給与から引かれた分は源泉徴収票に入っているので、ここには入れません。自分で口座振替・納付書で払った分だけ入れます。') + '</p>' +
      ((f.socialIns || []).length ? '<table><tr><th>種類</th><th>金額</th><th></th></tr>' + f.socialIns.map((s) => '<tr' + A.rowAttrs('socialIns', s.id, M2.SOCINS[s.kind]) + '><td>' + E(M2.SOCINS[s.kind]) + '</td><td class="n">' + (s.amount == null ? '<span class="badge b-warn">未入力</span>' : U.yen(s.amount)) + '</td><td>' + A.opsBtn('socialIns', s.id) + '</td></tr>').join('') + '</table>' : '') +
      '<div class="grid"><label><span class="l">種類</span><select id="s-kind">' + Object.entries(M2.SOCINS).map(([k, l]) => '<option value="' + k + '">' + l + '</option>').join('') + '</select></label><label><span class="l">金額（円）</span><input id="s-amount" inputmode="numeric" class="short"></label></div><button class="btn sec" data-act="addsoc">追加</button>' + src(['NTA-1130']) + '</div>';
  }
  function housingCard() {
    const f = A.F(true); const hv = f.housing || '';
    let h = '<div class="card" id="housing"><h3>住宅ローン控除</h3><fieldset class="row"><legend>この年の状況</legend>' +
      [['first', SN.kojo.HOUSING.first], ['second', SN.kojo.HOUSING.second], ['none', SN.kojo.HOUSING.none], ['', 'まだ決めない']].map(([k, l]) => '<label><input type="radio" name="housing" value="' + k + '"' + (hv === k ? ' checked' : '') + '>' + E(l) + '</label>').join('') + '</fieldset>';
    if (hv === 'first') h += '<p>1年目は確定申告で受けます。「書類」の画面に、そろえる書類（年末残高等証明書・契約書の写しなど）が出ます。控除の額は、住宅の種類・入居した年で変わるため、このノートは計算しません。</p>';
    else if (hv === 'second') h += '<p>2年目以降は、年末調整で受けられます。確定申告をするときは、年末調整で受けた控除も、作成コーナーの案内に従って入れます。</p>';
    return h + A.ruleBox('K-003') + src(['NTA-1211-1', 'NTA-KURASHI-HOME', 'KC-JUTAKU', 'NTA-1210']) + '<p>' + SN.app7.tbLink(tool === 'fukugyo' ? 'fk-kojo' : 'kj-kojo', tool === 'fukugyo' ? 'fo-2' : 'jo-2', '手引き「住宅ローン控除の1年目」') + '</p></div>';
  }
  function kojo() {
    const { Y } = S();
    return '<h2>控除（' + U.wareki(Y) + '分）</h2><p>確定申告をするときに、いっしょに入れられる控除です。当てはまる物だけ入れます。</p><div class="yr">' + SN.app6.medCard() + socCard() + furusatoCard() + housingCard() + '</div>';
  }
  Object.assign(A.parts, { kojo });

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button[data-act]'); if (!t) return; const a = t.dataset.act;
    if (a !== 'addfk' && a !== 'delfk') return; ev.stopImmediatePropagation();
    if (A.locked()) { A.toast(U.wareki(S().Y) + '分は鍵がかかっています'); return; }
    if (a === 'addfk') { A.mutate('ふるさと納税の追加', () => { const f = A.F(true); f.furusato = (f.furusato || []).concat([{ id: U.uid('u'), city: '', amount: null, onestop: null }]); }); A.render(); const l = document.querySelectorAll('[data-fu]'); if (l.length) l[l.length - 1].querySelector('input').focus(); return; }
    A.mutate('ふるさと納税の削除', () => { const f = A.F(true); f.furusato = (f.furusato || []).filter((x) => x.id !== t.dataset.id); }); A.render(); A.toast('消しました（元に戻すときは「戻る」）');
  }, true);
  document.addEventListener('change', (ev) => {
    const el = ev.target; const st = S(); if (!st.V) return;
    if (!(el.name === 'housing' || el.dataset.fk)) return; ev.stopImmediatePropagation();
    if (A.locked()) { A.toast(U.wareki(st.Y) + '分は鍵がかかっています'); A.render(); return; }
    const f = A.F(true);
    if (el.name === 'housing') { A.mutate('住宅ローン控除', () => { f.housing = el.value || null; if (f.housing === 'first') f.profile.housing = true; }); A.render(); return; }
    const row = el.closest('[data-fu]'); const x = (f.furusato || []).find((y) => y.id === row.dataset.fu); const k = el.dataset.fk;
    A.mutate('ふるさと納税の変更', () => { x[k] = k === 'city' ? M.checkStr(el.value) : k === 'onestop' ? (el.value === 'yes' ? true : el.value === 'no' ? false : null) : num(el.value); }); A.render(); A.toast('保存しました');
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : this);
