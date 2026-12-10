/* 印刷できる手順書（年金を受け取る本人用／親を手伝う子ども用）と、親に渡す準備メモ */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const E = (s) => SN.util.esc(SN.rules.fill(null, s)); // {{年分}} などは、いちばん新しい規則ファイルで埋める
  function md(iso) { if (!iso) return '（時期は要確認）'; const [y, m, d] = iso.split('-').map(Number); return y + '年' + m + '月' + d + '日'; }
  function dt(rs, id) { return rs.dates.find((d) => d.id === id) || {}; }
  function S(year, keys) { return keys.map((k) => SN.rules.source(year, k)).filter(Boolean); }
  function pensioner(v, year, filerId) {
    const rs = SN.rules.get(year); if (!rs) return { title: '手順書', missing: SN.rules.missing(year), steps: [] };
    const p = SN.model.person(v, filerId) || { label: '' }; const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling();
    const fp = dt(rs, 'filing-period'), rf = dt(rs, 'refund-start'), slip = dt(rs, 'pension-slip'), mnp = dt(rs, 'mnp-iryou'), keep = dt(rs, 'receipts-keep');
    const loc = (kind) => { const d = f.documents.find((x) => x.kind === kind); return d && d.location ? '（置き場所: ' + d.location + '）' : ''; };
    const steps = [
      { k: 'med-receipts', when: '年内〜1月', text: '医療費の領収書は、届いたらすぐ1つの袋（箱）に入れます。' + loc('医療費の領収書') + 'このノートの「医療費」に、金額と病院・薬局の名前を入れます（まとめて貼り付けもできます）。', sources: S(year, ['NTA-1120']) },
      { k: 'pen-slip', when: md(slip.date) + 'ごろ（' + slip.kind + '）', text: '「公的年金等の源泉徴収票」が届きます。' + loc('公的年金等の源泉徴収票') + '届いたら「書類」で受け取り済みにし、「年金」に支払金額と源泉徴収税額を書き写します。', sources: S(year, ['SHOTOKU-226', 'NTA-GENSEN-FAQ']) },
      { k: 'socins', when: 'いつでも', text: '介護保険料・後期高齢者医療保険料などを口座振替や納付書で払った人は、その金額の分かる書類も集めます（年金から引かれた分は源泉徴収票に載っています）。届く時期は市区町村によって違います（要確認）。', sources: S(year, ['NTA-1130']) },
      { k: 'mnp', when: md(mnp.date) + '以降', text: 'マイナンバーカードを使う人は、マイナポータル連携で医療費の情報をまとめて取り込めます。ただし、マイナポータルの医療費情報はファイルとして取り出せないので、このノートには入りません。連携で入らない分（交通費や、反映されていない領収書）だけを、このノートの集計フォームで追加します。', sources: S(year, ['NTA-MNP', 'MYNA-4998']) },
      { k: 'export', when: '申告の前', text: '「書き出す」で、国税庁の医療費集計フォーム（Excel）を保存します。確定申告書等作成コーナーの医療費控除の画面で「医療費集計フォームを読み込む」を選んで、そのファイルを読み込みます。※{{年分}}の作成コーナーでこのファイルが読み込めるかは、公開後に確かめる必要があります（要確認）。', sources: S(year, ['NTA-IRYOU-INPUT', 'NTA-SHUKEI']), level: '要確認' },
      { k: 'kc-day', when: '申告の日', text: '国税庁の「確定申告書等作成コーナー」で申告書を作ります。マイナンバーや、マイナンバーカードの暗証番号は、国の画面（作成コーナー・e-Tax・マイナポータル）にだけ入力します。このノートや紙のメモには書きません。暗証番号を忘れたら、コンビニ等で初期化できる場合があります。', sources: S(year, ['NTA-PC-GUIDE', 'ETAX-PIN']) },
      { k: 'period', when: md(fp.date) + '〜' + md(fp.dateEnd), text: '確定申告の期間です。税金が戻るだけの申告（還付申告）は ' + md(rf.date) + ' から出せます。e-Tax で送るか、印刷して郵送・持参します。', sources: S(year, [fp.source, rf.source].filter(Boolean)) },
      { k: 'after', when: '出したあと', text: 'このノートの「結果」に、出した日・出し方・戻る金額を書いておきます。来年このノートを開くと、去年の結果が最初に出ます。', sources: [] },
      { k: 'keep', when: md(keep.date) + 'ごろまで（' + keep.kind + '）', text: '領収書は捨てずに保管します（5年間。起点は場合によるので長めに）。', sources: S(year, ['NTA-1120']), level: keep.kind }
    ];
    if (SN.tool && SN.tool.id === 'iryouhi') return { title: (p.name || p.label) + 'さんの医療費控除 手順書（' + rs.label + '）', audience: '医療費控除を受ける本人', steps: forMed(steps, false, p.name || p.label) };
    return { title: (p.name || p.label) + 'さんの確定申告 手順書（' + rs.label + '）', audience: '年金を受け取っている本人', steps: forTool(steps) };
  }
  function helper(v, year, filerId) {
    const rs = SN.rules.get(year); if (!rs) return { title: '手順書', missing: SN.rules.missing(year), steps: [] };
    const p = SN.model.person(v, filerId) || { label: '' }; const who = p.name || p.label;
    const fp = dt(rs, 'filing-period'), et = dt(rs, 'nenkin-etax-reg');
    const steps = [
      { k: 'docs', when: '秋〜年末', text: who + 'さんと一緒に「書類の置き場所」の表を印刷し、どこに何を置くか決めます。届いた物はそこへ入れてもらうだけにします。「親に渡す準備メモ」も印刷して渡せます。', sources: [] },
      { k: 'etax-reg', when: md(et.date) + 'まで（' + et.kind + '）', text: 'マイナポータル連携で年金の源泉徴収票を自動で入れたい場合は、ねんきんネットで電子送付の登録をしておきます（' + who + 'さん本人のマイナンバーカードで）。', sources: S(year, [et.source, 'NENKIN-MNP'].filter(Boolean)) },
      { k: 'family', when: '1〜2月', text: '同じ家計の家族の医療費は、まとめて1人が申告できます。このノートの「人」に家族を足して、だれの医療費かを選んで入れます。家族の医療費情報をマイナポータル連携で取る方法は、出典のマイナポータルの案内を見てください。', sources: S(year, ['NTA-1120', 'MYNA-7116']) },
      { k: 'day', when: '申告の日', text: '申告書は ' + who + 'さん本人の名前・本人の情報で作り、本人に内容を確かめてもらってから出します。マイナンバーカードの暗証番号は本人が入力し、子どもが預かったり書き留めたりしません。', sources: S(year, ['NTA-MNP', 'ETAX-PIN']) },
      { k: 'proxy', when: '代わりに出すとき', text: '家族が代わりに作成・送信するときの扱い（e-Tax の代理送信、税理士以外が関わるときの注意など）は、このノートでは判断しません。国税庁の案内か税務署で確かめてください（要確認）。', sources: S(year, ['GUIDE-OYA', 'NTA-KAIJO']), level: '要確認' },
      { k: 'period', when: md(fp.date) + '〜' + md(fp.dateEnd), text: '確定申告の期間です。会場で相談するなら事前予約が必要です。', sources: S(year, ['NTA-KAIJO']) },
      { k: 'after', when: '出したあと', text: 'このノートのファイルを保存して、' + who + 'さんの分として取っておきます。来年は「去年から引き継ぐ」で、書類の置き場所と年金の支払者がそのまま入ります。', sources: [] }
    ];
    if (SN.tool && SN.tool.id === 'iryouhi') return { title: who + 'さんの医療費控除を手伝う人の手順書（' + rs.label + '）', audience: '親を手伝う子ども・家族', steps: forMed(steps, true, who) };
    return { title: who + 'さんの確定申告を手伝う人の手順書（' + rs.label + '）', audience: '親を手伝う子ども・家族', steps: forTool(steps) };
  }
  // 申告ノート: 医療費の段は「医療費ノート」への案内1つにまとめる
  const MED_KEYS = ['med-receipts', 'mnp', 'export', 'keep', 'family'];
  function forTool(steps) {
    if (!SN.tool || SN.tool.id !== 'shinkoku') return steps;
    const out = []; let put = false;
    for (const st of steps) {
      if (!MED_KEYS.includes(st.k)) { out.push(st); continue; }
      if (put) continue; put = true;
      out.push({ k: 'med-pointer', when: '1〜2月', text: '医療費控除を受けるなら、医療費は「医療費ノート」でまとめます。できたファイルを、このノートの「作成コーナーの入力」で取り込むと、医療費控除の数字が入力順ガイドに出ます。', sources: st.sources });
    }
    return out;
  }
  // 医療費ノート: 年金・書類の段を外し、医療費の段だけにする
  function forMed(steps, helper, who) {
    const keep = helper ? ['docs', 'family', 'day', 'proxy', 'period', 'after'] : ['med-receipts', 'mnp', 'export', 'kc-day', 'period', 'after', 'keep'];
    return steps.filter((st) => keep.includes(st.k)).map((st) => {
      if (st.k === 'docs') return Object.assign({}, st, { text: who + 'さんと一緒に、医療費の領収書と「医療費のお知らせ」を入れておく袋（箱）を1つ決めます。「親に渡す準備メモ」も印刷して渡せます。' });
      if (st.k === 'family') return Object.assign({}, st, { text: '同じ家計の家族の医療費は、まとめて1人が申告できます。このノートの「設定」の「家族」に足して、だれの医療費かを選んで入れます。家族の医療費情報をマイナポータル連携で取る方法は、出典のマイナポータルの案内を見てください。' });
      if (st.k === 'after') return Object.assign({}, st, { text: 'このノートのファイルを保存して取っておきます。確定申告もする人は、そのファイルを「年金ノート」「副業ノート」「個人事業ノート」で取り込むと、医療費控除の数字がそのまま使えます。' });
      return st;
    });
  }
  function prepMemo(v, year, filerId) {
    const rs = SN.rules.get(year); const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling(); const p = SN.model.person(v, filerId) || { label: '' };
    let kinds = f.documents.length ? f.documents : (rs ? rs.dates.filter((d) => d.docKind && d.for.some((k) => k === 'all' || (f.profile[k]))) : []).map((d) => ({ kind: d.docKind, location: '' }));
    if (SN.tool && SN.tool.id === 'iryouhi') { kinds = kinds.filter((d) => /医療費/.test(d.kind)); if (!kinds.length) kinds = [{ kind: '医療費の領収書', location: '' }, { kind: '医療費のお知らせ', location: '' }]; }
    return { title: (p.name || p.label) + 'さんへ：届いたら入れておいてほしい物（' + (rs ? rs.label : year + '年分') + '）', items: kinds.map((d) => ({ kind: d.kind, issuer: d.issuer || '', location: d.location || '' })), footer: 'マイナンバーカードの暗証番号は、紙に書かないでください。だれにも教えないでください。' };
  }
  function srcHTML(s) { return s.length ? '<div class="g-src">出典: ' + s.map((x) => E(x.title) + ' ' + E(x.url)).join(' ／ ') + '</div>' : ''; }
  function toHTML(g, mode) {
    if (g.missing) return '<p class="yo">' + E(g.missing.text) + '</p>';
    return '<h2>' + E(g.title) + '</h2><p>対象: ' + E(g.audience) + '。このノートは国税庁などの公表している決まりを、あなたが入れた内容に当てはめるだけの道具です。個別の相談には答えません。</p><ol class="guide">' +
      g.steps.map((s) => '<li><div class="g-when">' + E(s.when) + (s.level === '要確認' ? ' <span class="yo">要確認</span>' : '') + '</div><div>' + E(mode === 'short' ? shortText(s.text) : s.text) + '</div>' + srcHTML(s.sources) + '</li>').join('') + '</ol>';
  }
  function shortText(t) { const a = String(t).split('。').filter(Boolean); return a.slice(0, 1).join('。') + '。';
  }
  function memoHTML(m) { return '<h2>' + E(m.title) + '</h2><table class="memo"><tr><th>届く物</th><th>どこから</th><th>入れる場所</th><th>届いたら✓</th></tr>' + m.items.map((i) => '<tr><td>' + E(i.kind) + '</td><td>' + E(i.issuer) + '</td><td>' + E(i.location || '　') + '</td><td>□</td></tr>').join('') + '</table><p class="warn">' + E(m.footer) + '</p>'; }
  SN.guides = { pensioner, helper, prepMemo, toHTML, memoHTML };
})(typeof globalThis !== 'undefined' ? globalThis : this);
