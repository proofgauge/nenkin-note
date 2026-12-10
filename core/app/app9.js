/* 申告ノート（どのノートを使えばいいか）: 5つのノートの中から、あてはまる物を押すと、使うノートが分かる小さな画面
 * 申告ノート v0.3 までのファイルを開くと、入っている記録に合うノートを案内する（ファイルは書き換えない・記録は消さない） */
(function (G) {
  'use strict';
  const SN = G.SN; if (SN.tool.id !== 'shinkoku') return;
  const U = SN.util, M = SN.model, A = SN.app; const E = U.esc; const T = SN.TOOLS;
  const $ = (s) => document.querySelector(s);
  // あてはまる物（短い質問）→ 使うノート
  const ASK = [
    ['nenkin', '年金をもらっている（もらう親の申告を手伝う）', '年金のほか、パートや再雇用の給与、シルバー人材センターの収入も入れられます'],
    ['fukugyo', '会社員で、副業の収入がある', '給与のほか、副業の収入・ふるさと納税・住宅ローン控除の1年目・医療費も入れられます'],
    ['kojin', '個人事業をしている（白色申告）', '売上と経費から、収支内訳書の欄ごとの数字と、作成コーナーに入れる数字が出ます'],
    ['iryouhi', '医療費控除を受けたい', '領収書を入れて、医療費控除の数字と国の様式（医療費集計フォーム）を作ります'],
    ['nenmatsu', '会社の年末調整の書類を確かめたい', '質問に答えると、勤め先に出す申告書とそろえる証明書が分かります']
  ];
  const MORE = {
    nenkin: '年金をもらいながら働く人は、このノートの「仕事の収入」に給与も入れます。医療費は医療費ノートのファイルを取り込めます。',
    fukugyo: '副業が内職・業務委託・ネットでの仕事のどれでも、ここで入れます。医療費は医療費ノートのファイルを取り込めます。',
    kojin: '給与もある人は、副業ノートも見てください。ふるさと納税・住宅ローン控除の1年目・医療費も、このノートの「控除」に入れます。',
    iryouhi: '医療費控除を受けるために確定申告をするなら、保存したファイルを年金ノート・副業ノート・個人事業ノートで取り込めます。',
    nenmatsu: '副業・医療費などで確定申告も要るかは、このノートの「確定申告も要る？」で確かめられます。'
  };
  const file = (id) => T[id].name + '.html';
  const zip = (id) => T[id].slug + '-v' + T[id].version + '.zip';
  function cards() {
    return '<div class="card hi"><h3 id="q-which">あてはまる物を1つ押してください</h3><p class="muted">いくつか当てはまるときは、いちばん近い物を。あとで別のノートも使えます（同じファイルを開けます）。</p>' +
      ASK.map(([id]) => '<div class="card okmsg" id="pick-' + id + '" hidden><h3>' + E(T[id].name) + 'を使います</h3><p class="big">' + E(T[id].intro) + '</p><ol class="steps"><li>配布の zip（<b>' + E(zip(id)) + '</b>）を「すべて展開」します。</li><li>中の <b>' + E(file(id)) + '</b> をダブルクリックして開きます。</li><li>最初の画面で呼び名を入れて「はじめる」を押します。</li></ol><p class="muted">' + E(MORE[id]) + '</p></div>').join('') +
      '<div class="roles" role="group" aria-labelledby="q-which">' + ASK.map(([id, q, h]) => '<button class="btn" data-choose="' + id + '"><b>' + E(q) + '</b><small>' + E(h) + '</small></button>').join('') + '</div>' + '</div>';
  }
  function mine() {
    const { V } = A.state(); if (!V || !V.people.length) return '';
    const c = M.contents(V); const rows = [];
    if (c.pension) rows.push(['年金の源泉徴収票の数字', 'nenkin']);
    if (c.salary || c.side) rows.push(['給与・副業・仕事の収入', c.pension ? 'nenkin' : 'fukugyo']);
    if (c.business) rows.push(['事業の売上・経費', 'kojin']);
    if (c.medical) rows.push(['医療費 ' + c.medical + '件', 'iryouhi']);
    if (c.nencho) rows.push(['年末調整の答え', 'nenmatsu']);
    if (c.furusato || c.housing) rows.push(['ふるさと納税・住宅ローン控除', c.business ? 'kojin' : 'fukugyo']);
    let h = '<div class="card warnbox" id="filemine"><h3>開いたファイルの中身</h3><p>このファイルは、<b>そのまま書き換えていません</b>。入っている記録は、1つも消していません。</p>';
    h += rows.length ? '<ul class="steps">' + rows.map(([w, id]) => '<li>' + E(w) + ' → <b>' + E(T[id].name) + '</b>の「ファイルを開く」で、このファイルを開くと続きから使えます。</li>').join('') + '</ul>' : '<p class="muted">数字の記録はまだ入っていません（人と書類の置き場所だけです）。</p>';
    return h + '<div class="row"><button class="btn" data-act="savejson">ファイルに保存（ほかのノートで開く用）</button></div></div>';
  }
  function chooser() {
    return '<h2>どのノートを使えばいいか</h2><p class="big">' + E(SN.tool.intro) + '<b>入れた内容は、このパソコンの中だけに残ります。</b></p>' + cards() +
      '<div class="card"><h3>前の「申告ノート」（v0.3 まで）で作ったファイルを持っている人</h3><p>「保存したファイルを開く」で開くと、入っている記録に合うノートを案内します。ファイルは書き換えません。</p><p class="row"><button class="btn sec" data-act="open">保存したファイルを開く</button></p></div>' + mine();
  }
  Object.assign(A.parts, { welcome: chooser, home: chooser });
  // 選んだ結果は、選ぶボタンの上（すぐ下の位置）に出す。画面はいちばん上に戻し、上の帯が何も隠さないようにする。
  function revealBelowTop() { window.scrollTo({ top: 0, behavior: 'auto' }); }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-choose]'); if (!b) return; ev.preventDefault();
    for (const [id] of ASK) { const el = $('#pick-' + id); if (el) el.hidden = id !== b.dataset.choose; }
    const t = $('#pick-' + b.dataset.choose); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); revealBelowTop(); }
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
