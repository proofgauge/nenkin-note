/* 立場（最初の質問）ごとに見せる画面と、「次にやること」の順番 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const BASE_LABEL = { pension: '年金をもらっている', employee: '会社員', business: '個人事業', helper: '親の分を手伝う', self: '自分や家族の医療費をまとめる' };
  const BASE_HELP = { pension: '年金の源泉徴収票と医療費をまとめます', employee: '会社の年末調整で済むか、確定申告が要るかを確かめます', business: '売上と経費をまとめ、収支内訳書の数字を出します', helper: '親の書類と医療費をまとめ、手伝う人用の手順書を出します', self: '領収書を入れると、医療費控除の数字が出ます' };
  // 道具ごとに、選べる立場と、その言い方を変える
  function roleLabels() { const t = SN.tool; const o = {}; for (const k of t.roles) o[k] = (t.roleLabel && t.roleLabel[k]) || BASE_LABEL[k]; return o; }
  function roleHelps() { const t = SN.tool; const o = {}; for (const k of t.roles) o[k] = (t.roleHelp && t.roleHelp[k]) || BASE_HELP[k]; return o; }
  function roleName(k) { const t = SN.tool; return (t.roleLabel && t.roleLabel[k]) || BASE_LABEL[k] || ''; }
  const BASE_TABS = [
    ['home', 'はじめに'], ['ippon', '一本道'], ['nencho', '年末調整'], ['medical', '医療費'], ['pension', '年金'], ['work', '仕事の収入'], ['business', '売上・経費'], ['flow', '年末調整で済む？'],
    ['docs', '書類の置き場所'], ['schedule', '届く時期'], ['kc', '作成コーナーの入力'], ['forms', '国の様式'], ['guides', '手順書'], ['tebiki', '手引き'], ['result', '出したあと'], ['settings', '設定']
  ];
  function tabs() { const t = SN.tool; return BASE_TABS.filter((x) => t.tabs.includes(x[0])).map((x) => [x[0], (t.tabLabel && t.tabLabel[x[0]]) || x[1]]); }
  const BY_ROLE = {
    pension: ['home', 'medical', 'pension', 'docs', 'schedule', 'kc', 'forms', 'guides', 'tebiki', 'result', 'settings'],
    helper: ['home', 'medical', 'pension', 'docs', 'schedule', 'kc', 'forms', 'guides', 'tebiki', 'result', 'settings'],
    employee: ['home', 'nencho', 'medical', 'flow', 'docs', 'schedule', 'kc', 'forms', 'tebiki', 'result', 'settings'],
    business: ['home', 'business', 'medical', 'docs', 'schedule', 'kc', 'forms', 'tebiki', 'result', 'settings'],
    self: ['home', 'medical', 'forms', 'kc', 'guides', 'tebiki', 'settings']
  };
  function visibleTabs(v, f) {
    const t = SN.tool; const all = tabs().map((x) => x[0]);
    // 医療費ノート・年末調整ノートは画面が少ないので、いつも全部出す
    if (t.id !== 'shinkoku') return all;
    const s = v.settings || {}; if (s.showAll || !s.role) return all;
    const set = new Set(BY_ROLE[s.role] || BY_ROLE.pension);
    if (f && f.profile.pension) set.add('pension');
    if (f && (f.profile.business || f.business)) set.add('business');
    if (f && f.profile.salary) set.add('flow');
    // 申告ノートの「国の様式」は収支内訳書だけなので、個人事業の人にだけ出す
    if (!set.has('business')) set.delete('forms');
    return all.filter((k) => set.has(k));
  }
  function hasMed(f) { return f.medical.length + f.transport.length + f.selfmed.length > 0; }
  // 次にやること（順番どおり）。done は済んだかどうか
  function steps(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false); const role = (v.settings && v.settings.role) || SN.tool.roles[0]; const tool = SN.tool.id;
    if (!f) return [{ id: 'start', label: SN.util.wareki(year) + '分を始める', tab: 'home', act: 'newyear', done: false }];
    const st = [];
    if (tool === 'nenmatsu') {
      st.push({ id: 'nencho', label: '年末調整の書類を確かめて出す', hint: '質問に答えると、出す申告書と証明書が分かります', tab: 'nencho', done: !!(f.nencho && f.nencho.done) });
      st.push({ id: 'flow', label: '確定申告も要るか確かめる', hint: '当てはまる物に印を付けるだけ', tab: 'flow', done: !!f.flowAnswers });
      return st;
    }
    if (tool === 'nenkin' && SN.nenkin) {
      const TAB = { hantei: ['ippon', 'ip-hantei'], shorui: ['docs'], kazu: ['pension'], houhou: ['ippon', 'ip-houhou'], kc: ['kc'], teishutsu: ['result'], nofu: ['ippon', 'ip-nofu'], hokan: ['ippon', 'ip-hokan'] };
      const HINT = { hantei: '年金の額と、働いた収入から、申告が要るかが分かります', shorui: 'その人に要る書類だけが並びます', kazu: '源泉徴収票の数字を、同じ名前の欄に写します', houhou: 'スマホで送る・印刷して郵送・税務署へ持参', kc: '画面ごとに、入れる欄とあなたの数字', teishutsu: '出した日を書くと次へ進みます', nofu: '納める方法と期限・戻る時期', hokan: '控えと書類を年ごとにしまう' };
      return SN.nenkin.ippon(v, year, filerId).map((s) => ({ id: s.id, label: s.n + '. ' + s.t, hint: s.skipped ? '所得税の申告はしない、にしています' : HINT[s.id], tab: TAB[s.id][0], anchor: TAB[s.id][1], done: s.done }));
    }
    if (tool === 'iryouhi') {
      st.push({ id: 'medical', label: '医療費を入れる', hint: '領収書の写真・メモの貼り付け・1件ずつ、どれでも', tab: 'medical', done: hasMed(f) || !!f.noMedical });
      st.push({ id: 'forms', label: '国の様式（医療費集計フォーム）に書き出す', hint: 'Excel で保存して、作成コーナーで読み込みます', tab: 'forms', done: !!f.medExported || !!f.noMedical });
      st.push({ id: 'kc', label: '作成コーナーで医療費を入れる順番を見る', hint: 'どの画面で、何を押すか', tab: 'kc', done: !!f.kcMedDone || !!f.noMedical });
      if (role === 'helper') st.push({ id: 'guides', label: '手順書を印刷して、親と確かめる', hint: '手伝う人用と、親に渡す準備メモ', tab: 'guides', done: !!f.medGuidePrinted });
      return st;
    }
    // 申告ノート
    const docsDone = f.documents.length > 0 && f.documents.every((d) => d.location);
    const docsLeft = f.documents.filter((d) => !d.location).length;
    st.push({ id: 'docs', label: '書類の置き場所を決める', hint: docsLeft && docsLeft < f.documents.length ? '置き場所が空いている書類が、あと' + docsLeft + 'つ' : '届く書類を入れておく場所を決めます', tab: 'docs', done: docsDone });
    if (role === 'pension' || role === 'helper' || f.profile.pension) st.push({ id: 'pension', label: '年金の源泉徴収票の数字を写す', hint: '1月ごろ届く「公的年金等の源泉徴収票」の3つの数字', tab: 'pension', done: f.pension.some((n) => n.paid != null) });
    if (role === 'business' || f.profile.business) st.push({ id: 'business', label: '売上と経費を入れる', hint: '明細ノートなどから合計を読み込むか、科目ごとに入れます', tab: 'business', done: !!(f.business && (f.business.income.length || f.business.expenses.length)) });
    if (role === 'employee') st.push({ id: 'flow', label: '年末調整で済むか確かめる', hint: '当てはまる物に印を付けるだけ', tab: 'flow', done: !!f.flowAnswers });
    st.push({ id: 'medin', label: '医療費控除を受けるか決める', hint: '受けるなら、医療費ノートで作ったファイルを取り込みます', tab: 'kc', anchor: 'medin', done: hasMed(f) || !!f.noMedical });
    st.push({ id: 'kc', label: '作成コーナーの入力順ガイドを印刷する', hint: 'どの画面に、どの数字を入れるか', tab: 'kc', done: !!f.guidePrinted });
    st.push({ id: 'result', label: '出したら、出した日と戻る金額を書く', hint: '来年このノートを開くと最初に出ます', tab: 'result', done: !!f.result.filedOn });
    return st;
  }
  function next(list) { return list.find((s) => !s.done) || null; }
  // やさしい言葉（公式の言葉は小さく添える）
  const TERMS = {
    reimbursed: ['保険などから戻るお金', '補填される金額'],
    deduction: ['差し引ける額', '控除'],
    medicalDeduction: ['医療費で差し引ける額', '医療費控除'],
    withheld: ['引かれた税金', '源泉徴収税額'],
    paid: ['1年にもらった年金の額', '支払金額'],
    socIns: ['年金から引かれた保険料', '社会保険料の金額'],
    sogo: ['1年の所得の合計', '総所得金額等'],
    zatsu: ['年金の所得', '公的年金等に係る雑所得'],
    pensionDed: ['年金から差し引ける額', '公的年金等控除'],
    selfmed: ['市販薬の特例', 'セルフメディケーション税制'],
    payee: ['病院・薬局の名前', '病院・薬局などの名称'],
    patient: ['だれの分', '医療を受けた人'],
    kc: ['国の申告書作成ページ', '確定申告書等作成コーナー'],
    nencho: ['会社でする年末の手続き', '年末調整'],
    kiso: ['だれでも引ける額', '基礎控除'],
    shushi: ['売上と経費のまとめ', '収支内訳書']
  };
  function term(key) { const t = TERMS[key]; if (!t) return ''; return SN.util.esc(t[0]) + '<small class="off" title="国の書類での言い方">（' + SN.util.esc(t[1]) + '）</small>'; }
  SN.steps = { BY_ROLE, visibleTabs, steps, next, TERMS, term, roleName, hasMed };
  Object.defineProperty(SN.steps, 'ROLE_LABEL', { get: roleLabels, enumerable: true });
  Object.defineProperty(SN.steps, 'ROLE_HELP', { get: roleHelps, enumerable: true });
  Object.defineProperty(SN.steps, 'TABS', { get: tabs, enumerable: true });
})(typeof globalThis !== 'undefined' ? globalThis : this);
