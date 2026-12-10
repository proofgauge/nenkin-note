/* 副業ノート: 申告が要るかの判定・書類の一覧・作成コーナーへ写す数字・一本道（8つの段）の進み具合
 * 決まりの数字は rules/<年>.json（K-001・K-002・K-003・K-005・P-008・N-009）から読む。個別の相談には答えない（当てはめるだけ）。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {}; SN.kits = SN.kits || {};
  const R = () => SN.rules;
  const yen = (n) => n == null ? '（未入力）' : SN.util.yen(n);
  const src = (year, keys) => keys.map((k) => R().source(year, k)).filter(Boolean);

  function nums(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling();
    const sc = SN.tax.salaryCalc(year, f); const zw = SN.tax.zatsuWorkCalc(year, f);
    const rows = (f.salaries || []).filter((x) => x.paid != null);
    const unadj = rows.filter((x) => x.nencho !== 'done').reduce((a, x) => a + x.paid, 0);
    const unknownNencho = rows.length >= 2 && rows.some((x) => !x.nencho);
    const other = zw.shotoku + (f.otherIncome || 0);
    return { f, sc, zw, other, count: rows.length, unadj, unknownNencho, withheld: (sc.withheld || 0) + (zw.withheld || 0) };
  }
  // 申告が要るか（所得税）。K-001（国税庁 No.1900）の条件に当てはめる。住民税は別に知らせる
  function hantei(v, year, filerId) {
    const n = nums(v, year, filerId); const f = n.f; const r1 = R().rule(year, 'K-001'); const P = r1 ? r1.params : { salaryMax: 20000000, otherIncomeMax: 200000 };
    const reasons = [], notes = []; let verdict, level = '目安';
    const sources = src(year, ['NTA-1900', 'KC-KYUYO-HITSUYO', 'CITY-JUMIN-SAITAMA']);
    if (!n.sc.has) return { verdict: 'まだ分からない', level: '要確認', reasons: ['給与の源泉徴収票の「支払金額」を入れると判定します（「給与と副業」の画面）。'], notes, sources, n, conds: [] };
    const sideKnown = n.zw.has || f.noWork || f.otherIncome != null;
    const c1 = n.sc.paid <= P.salaryMax;
    const lim = P.otherIncomeMax;
    const multi = n.count >= 2;
    const amount = multi ? n.unadj + n.other : n.other;
    const conds = [
      { ok: c1, t: '給与の収入金額（全部の合計）が2,000万円以下', v: yen(n.sc.paid) },
      { ok: sideKnown ? amount <= lim : null, t: multi ? '年末調整を受けなかった給与の収入と、副業などの所得の合計が20万円以下' : '副業など（給与以外）の所得の合計が20万円以下', v: sideKnown ? yen(amount) : '「給与と副業」の画面で入れるか「無い」を押してください' }
    ];
    if (!c1) { verdict = '必要'; reasons.push('給与の収入金額が2,000万円を超えるので、確定申告が必要です。'); }
    else if (multi && n.unknownNencho) { verdict = 'まだ分からない'; level = '要確認'; reasons.push('給与が2か所以上あります。それぞれ、年末調整を受けたかを「給与と副業」の画面で選んでください。'); }
    else if (!sideKnown) { verdict = 'まだ分からない'; level = '要確認'; reasons.push('副業の収入を入れるか、「副業の収入は無い」を押すと判定します。'); }
    else if (amount > lim) { verdict = '必要'; reasons.push((multi ? '年末調整を受けなかった給与と副業などの所得の合計' : '副業などの所得') + 'が20万円を超えるので、確定申告が必要です（国税庁 No.1900）。'); if (multi) { level = '要確認'; notes.push('給与を2か所以上から受けている人には、「所得控除を引いた額が150万円以下で、ほかの所得が20万円以下なら不要」という例外もあります。このノートは所得控除の合計を計算しないため、国税庁 No.1900 で確かめてください。'); } }
    else { verdict = '不要'; reasons.push('給与を1か所から受け、副業などの所得が20万円以下なので、所得税の確定申告は「しなくてもよい」条件に当てはまります（国税庁 No.1900）。'); if (multi) { level = '要確認'; notes.push('給与が2か所以上あるときの条件です。国税庁 No.1900 で確かめてください。'); } }
    const kanpuWhy = [];
    if (f.medical.length || f.transport.length) kanpuWhy.push('医療費控除を受けられるかもしれません（払った額が一定額を超えるとき）');
    if (n.zw.withheld > 0) kanpuWhy.push('副業の報酬から税金が引かれています（申告すると精算されます）');
    if ((f.furusato || []).length) kanpuWhy.push('ふるさと納税をしています（確定申告をすると、ワンストップ特例ではなく寄附金控除で受けます）');
    if (f.housing === 'first') kanpuWhy.push('住宅ローン控除の1年目です（確定申告をしないと受けられません）');
    if (f.socialIns.some((s) => s.how === 'direct' && s.amount)) kanpuWhy.push('自分で払った保険料（国民年金など）があります');
    if (verdict === '不要') {
      notes.push('所得税の申告が要らなくても、住民税の申告が要る場合があります。副業の所得が20万円以下でも、住民税は原則申告が要るとしている市区町村があります（さいたま市の案内の例）。住んでいる市区町村の税の窓口で確かめてください。');
      if ((f.furusato || []).length) notes.push('ふるさと納税が' + SN.kojo.furusato(v, year, filerId).maxCities + '団体以内なら、確定申告をしない人は、寄附先ごとにワンストップ特例の申請書を出せます（期限は寄附の翌年1月10日必着が目安）。確定申告をすると、そのワンストップの申請は無効になります。');
    }
    return { verdict, level, reasons, notes, kanpuWhy, conds, sources, n, juminSrc: src(year, ['KC-JUMIN-CHOSHU', 'CITY-JUMIN-SAITAMA']) };
  }

  const DOCS = [
    { id: 'kyuyo-slip', name: '給与所得の源泉徴収票（本業。副業が給与なら、その分も）', look: 'A6ほどの紙。「支払金額」「給与所得控除後の金額」「源泉徴収税額」「社会保険料等の金額」の欄がある。勤め先ごとに1枚。', from: '勤め先から。年末調整のあと、翌年1月ごろに配られる（電子で受け取る会社もある）。', lost: '勤め先に頼んで、もう一度出してもらう。', src: ['KC-KYUYO-HITSUYO', 'KC-KYUYO-ARU', 'NTA-1900'], cond: () => true },
    { id: 'gyomu-paper', name: '副業の収入が分かる物（支払調書・支払明細・入金の記録・売上の記録）', look: '支払った側が出す明細や支払調書、サイトの売上画面、通帳の入金。形は相手によって違う。', from: '副業の相手・利用しているサービス。1年分の合計が分かる画面や、通帳の入金の記録でもよい。', lost: '相手やサービスに頼むか、通帳・口座の記録で1年分を合計する。', src: ['KC-ZATSU', 'KC-GENKOU', 'KC-NET-TORIHIKI'], cond: (n) => n.zw.has || n.f.noWork === false },
    { id: 'keihi-paper', name: '副業の経費の領収書・レシート・記録', look: '副業のために払った物の領収書、クレジットカードの明細、通帳の記録。', from: '買った店・サービス。', lost: 'カードの明細や通帳の記録で代わりにする。（収入が300万円を超える年の翌々年などは、帳簿・書類の保存が決まっています: 手引き）', src: ['KC-ZATSU-KEISAN', 'NTA-2080-COPY'], cond: (n) => n.zw.has },
  ].concat(SN.kojo.DOCS.filter((d) => d.id !== 'seiho'));
  function docs(v, year, filerId) { const n = nums(v, year, filerId); return DOCS.filter((d) => d.cond(n)).map((d) => Object.assign({}, d, { sources: src(year, d.src) })); }

  function kcMap(v, year, filerId) {
    const n = nums(v, year, filerId); const f = n.f; const out = [];
    const sel = ['「給与」']; if (n.zw.has) sel.push('「雑（業務・その他）」');
    out.push({ screen: '「申告する所得の選択等」画面', press: '生年月日を入れ、申告する所得に印を付けて「次へ」。', rows: [['印を付ける所得', sel.join('・')]], src: ['KC-KYUYO-ARU', 'KC-ZATSU', 'KC-KYUYO-HITSUYO'], yo: n.zw.has ? '「雑（業務・その他）」の選び方の言葉は、{{年分}}の画面で確かめてください。' : '' });
    for (const [i, s] of (f.salaries || []).entries()) out.push({ screen: '「収入・所得の入力」画面 →「給与」（' + (i + 1) + '枚目）', press: '給与所得の源泉徴収票のとおりに入れる。年末調整を受けたかどうかは画面の質問に答える。', rows: [['支払者', s.payer || '（勤め先）'], ['支払金額', yen(s.paid)], ['給与所得控除後の金額', s.afterDed == null ? '（空欄なら作成コーナーが計算）' : yen(s.afterDed)], ['源泉徴収税額', yen(s.withheld)], ['社会保険料等の金額', yen(s.socialIns)], ['年末調整', s.nencho === 'done' ? '受けた' : s.nencho === 'none' ? '受けていない' : '（勤め先に確かめる）']], src: ['KC-KYUYO-ARU', 'KC-KYUYO-MIKAN', 'NTA-1410'] });
    for (const [i, s] of (n.zw.has ? (f.zatsuWork || []).filter((x) => x.income != null) : []).entries()) {
      const kanai = (s.kind === 'kanai' || s.kind === 'silver') && s.useMin; const note = kanai ? '（措法27）' : '';
      out.push({ screen: '「収入・所得の入力」画面 →「雑（業務・その他）」（' + (i + 1) + 'つ目）', press: '収入金額と必要経費を入れる。人の働きの対価（業務委託・原稿料・内職など）なら、「業務」に当たる選び方をする。', rows: [['支払者', (s.payer || '（相手）') + (kanai ? '＋末尾に「（措法27）」と入れる' : '')], ['収入金額', yen(s.income)], ['必要経費', yen(s.expense)], ['源泉徴収税額', yen(s.withheld)]].concat(kanai ? [['家内労働者等の特例', '給与の収入が最低額以上のときは使えない。使うときは、支払者欄の末尾に「（措法27）」']] : []), src: ['KC-ZATSU', 'KC-ZATSU-KEISAN', 'KC-GENKOU', 'KC-KANAI-NYURYOKU'], yo: '画面の名前と、必要経費の特例の入れ方は、{{年分}}の画面で確かめてください。' });
    }
    const jh = f.juminHow;
    const jumin = { screen: '「財産債務調書、住民税等に関する事項」画面', press: '副業分の住民税の払い方（給与から天引きか、自分で払うか）を選ぶ。', rows: [['給与以外の所得にかかる住民税の徴収方法', jh === 'self' ? '自分で納付（普通徴収）' : jh === 'special' ? '給与から天引き（特別徴収）' : '（まだ選んでいません。「給与と副業」の画面の下で選べます）']], src: ['KC-JUMIN-CHOSHU', 'ETAX-FAQ-JUMIN', 'CITY-FUTSU-BUNKYO'], yo: '選んだとおりにならない例外があります。市区町村に確かめてください。画面の言葉は{{年分}}の画面で確かめてください。' };
    return SN.kojo.fillAll(year, out.concat(SN.kojo.kcTail(v, year, filerId, { afterSalary: true, jumin })));
  }

  const IPPON = [
    ['hantei', '申告が要るか確かめる'], ['shorui', '書類を集める'], ['kazu', '数字を写して整理する'], ['houhou', '出し方を選ぶ'],
    ['kc', '作成コーナーに数字を入れる'], ['teishutsu', '出す（提出）'], ['nofu', '納める・戻るを確かめる'], ['hokan', '控えと書類をしまう']
  ];
  function ippon(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false); if (!f) return [];
    const ip = f.ippon || {}; const skip = !!ip.noFile; const n = nums(v, year, filerId);
    const done = {
      hantei: !!ip.hantei, shorui: !!ip.shorui || skip, kazu: (n.sc.has && (n.zw.has || !!f.noWork || f.otherIncome != null)) || skip,
      houhou: !!f.profile.submit || skip, kc: !!f.guidePrinted || !!ip.kc || skip, teishutsu: !!f.result.filedOn || skip, nofu: !!ip.nofu || skip, hokan: !!ip.hokan
    };
    return IPPON.map(([id, t], i) => ({ id, n: i + 1, t, done: done[id], skipped: skip && !['hantei', 'hokan'].includes(id) }));
  }
  const TAB = { hantei: ['ippon', 'ip-hantei'], shorui: ['docs'], kazu: ['work'], houhou: ['ippon', 'ip-houhou'], kc: ['kc'], teishutsu: ['result'], nofu: ['ippon', 'ip-nofu'], hokan: ['ippon', 'ip-hokan'] };
  const HINT = { hantei: '給与と副業の所得から、申告が要るかが分かります', shorui: 'その人に要る書類だけが並びます', kazu: '給与の源泉徴収票と副業の収入を、同じ名前の欄に写します', houhou: 'スマホで送る・印刷して郵送・税務署に持っていく、から1つ選びます', kc: '作成コーナーの画面ごとに、入れる数字を見ながら入力します', teishutsu: '出した日を書くと、来年このノートを開いたとき最初に出ます', nofu: '戻るお金・納めるお金・副業の住民税の払い方を確かめます', hokan: '申告書の控えと、数字の元の書類をしまいます' };
  const UI = {
    chapter: 'ippon-fukugyo', hanteiTitle: '所得税の確定申告が要る？',
    workTitle: '給与と副業の収入', workLead: '本業の給与（源泉徴収票）と、副業の収入を入れます。', noWorkLabel: '副業の収入は無い（今年は無し）',
    salTitle: '給与（本業・アルバイトなど）', salNote: '給与所得の源泉徴収票1枚ごとに入れます。2か所以上から給与をもらっているときは、1枚ずつ足します。', retire: false, nencho: 'wide',
    zatTitle: '副業の収入（給与以外）', zatNote: '相手やサービスごとに、1年の合計を入れます。', zatAdd: '副業の収入を足す', zatKinds: [['gyomu', '業務委託・原稿料・ネットでの仕事など'], ['kanai', '内職など（家内労働者等）'], ['other', 'その他の副業の収入']], zatDefault: 'gyomu', zatMin: ['kanai'],
    totalTitle: '給与以外（副業など）の所得の合計', totalNote: '20万円以下かどうかで、申告が要るかが変わります（「一本道」の1段目）。', jumin: true, kojo: true,
    kazuButtons: [['work', '給与と副業を入れる'], ['kojo', '控除（医療費・ふるさと・住宅ローン）']]
  };
  SN.kits.fukugyo = SN.fukugyo = { id: 'fukugyo', nums, hantei, DOCS, docs, kcMap, IPPON, ippon, TAB, HINT, UI, chapter: UI.chapter };
})(typeof globalThis !== 'undefined' ? globalThis : this);
