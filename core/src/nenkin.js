/* 年金ノート: 申告が要るかの判定・書類の一覧・作成コーナーへ写す数字・一本道（8つの段）の進み具合
 * 決まりの数字はすべて rules/<年>.json（P-006・P-007・P-008・N-009 など）から読む。個別の相談には答えない（当てはめるだけ）。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {}; SN.kits = SN.kits || {};
  const U = () => SN.util; const R = () => SN.rules;
  const yen = (n) => n == null ? '（未入力）' : SN.util.yen(n);
  const src = (year, keys) => keys.map((k) => R().source(year, k)).filter(Boolean);

  // ---- 入っている数字のまとめ
  function nums(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling();
    const slips = f.pension.filter((n) => n.paid != null);
    const pi = slips.length ? SN.tax.pensionIncome(year, v, filerId) : { income: 0, zatsu: 0 };
    const sc = SN.tax.salaryCalc(year, f); const zw = SN.tax.zatsuWorkCalc(year, f);
    const ch = SN.tax.chosei(year, sc.shotoku || 0, pi.zatsu || 0);
    const salaryAfter = Math.max(0, (sc.shotoku || 0) - ch);
    const other = salaryAfter + zw.shotoku + (f.otherIncome || 0);
    const pensionWithheld = slips.reduce((a, n) => a + (n.withheld || 0), 0);
    return { f, slips, pension: slips.reduce((a, n) => a + n.paid, 0), pi, sc, zw, chosei: ch, salaryAfter, other, pensionWithheld, withheld: pensionWithheld + (sc.withheld || 0) + (zw.withheld || 0) };
  }
  // ---- 申告が要るか（所得税）。P-007 の3つの条件に当てはめる。住民税・還付は別に知らせる
  function hantei(v, year, filerId) {
    const n = nums(v, year, filerId); const f = n.f; const r7 = R().rule(year, 'P-007'); const P = r7 ? r7.params : { pensionMax: 4000000, otherIncomeMax: 200000 };
    const reasons = [], notes = []; let verdict, level = '目安';
    const sources = src(year, ['KC-FUYOU-SEIDO', 'NTA-1600', 'NTA-TEBIKI-JUMIN']);
    if (!n.slips.length) return { verdict: 'まだ分からない', level: '要確認', reasons: ['年金の源泉徴収票の「支払金額」を入れると判定します（「年金」の画面）。'], notes, sources, n, conds: [] };
    const workKnown = n.sc.has || n.zw.has || f.noWork || f.otherIncome != null;
    const c1 = n.pension <= P.pensionMax, c3 = n.other <= P.otherIncomeMax, c2 = f.pensionAllWithheld;
    const conds = [
      { ok: c1, t: '年金の収入（源泉徴収票の支払金額の合計）が400万円以下', v: yen(n.pension) },
      { ok: c2 === true ? true : c2 === false ? false : null, t: '年金の全部が源泉徴収の対象', v: c2 == null ? '「年金」の画面で答えてください' : c2 ? 'はい' : 'いいえ' },
      { ok: workKnown ? c3 : null, t: '年金以外の所得（給与所得・仕事の雑所得など）が20万円以下', v: workKnown ? yen(n.other) : '「仕事の収入」の画面で入れるか「無い」を押してください' }
    ];
    if (!c1) { verdict = '必要'; reasons.push('年金の収入が400万円を超えるので、確定申告が必要です。'); }
    else if (workKnown && !c3) { verdict = '必要'; reasons.push('年金以外の所得が20万円を超えるので、確定申告が必要です。'); if (n.sc.has && !n.sc.noNencho) { level = '要確認'; notes.push('給与の年末調整を受けている人で、年金の所得が少ない人は、国税庁 No.1900 の条件でも確かめてください（このノートは、年金の申告不要制度の条件だけで判定しています）。'); } }
    else if (c2 === false) { verdict = '必要'; reasons.push('源泉徴収の対象ではない年金があるので、申告不要制度には当てはまりません。'); }
    else if (!workKnown || c2 == null) { verdict = 'まだ分からない'; level = '要確認'; reasons.push('下の □ の所を入れると判定します。'); if (workKnown && c2 == null) reasons.push('年金が全部源泉徴収の対象かが分からないときは、年金の支払者（日本年金機構など）か、税務署の電話相談で確かめてください。'); }
    else { verdict = '不要'; reasons.push('3つの条件に当てはまるので、所得税の確定申告は「しなくてもよい」です（公的年金等の申告不要制度）。'); }
    // 還付の見込み（出すと戻ることがある）
    const kanpuWhy = [];
    if (n.withheld > 0) {
      if (n.sc.noNencho) kanpuWhy.push('年の途中で退職して年末調整を受けていない給与があります（引かれた税金が多すぎることがあります）');
      if (f.medical.length || f.transport.length) kanpuWhy.push('医療費控除を受けられるかもしれません');
      if (f.socialIns.some((s) => s.how === 'direct' && s.amount)) kanpuWhy.push('自分で払った保険料（国民健康保険・介護保険・後期高齢者医療など）があります');
      if (n.zw.withheld > 0) kanpuWhy.push('仕事の報酬から税金が引かれています');
    }
    if (verdict === '不要') {
      notes.push('ただし、税金を戻してもらう（還付）には、申告書を出す必要があります。' + (n.withheld > 0 ? '源泉徴収された税金が ' + yen(n.withheld) + ' あります。' : ''));
      notes.push('所得税の申告が要らなくても、住民税の申告が要る場合があります（年金以外の所得がある・源泉徴収票に無い控除を受けたいとき など）。住んでいる市区町村の税の窓口で確かめてください。');
    }
    if (n.chosei) notes.push('給与と年金の両方があるので、所得金額調整控除 ' + yen(n.chosei) + ' を給与所得から引いて計算しています。');
    return { verdict, level, reasons, notes, kanpuWhy, conds, sources, n, juminSrc: src(year, ['KC-FUYOU-SEIDO', 'NTA-TEBIKI-JUMIN']) };
  }

  // ---- そろえる書類（見た目・もらう所・なくしたら）。cond はその人に当てはまるか
  const DOCS = [
    { id: 'nk-slip', name: '公的年金等の源泉徴収票', look: 'はがき大の紙。「支払金額」「源泉徴収税額」「社会保険料の金額」の欄がある。年金が2つ以上ある人は、支払者ごとに1枚ずつ届く。', from: '日本年金機構（企業年金・共済などは、それぞれの支払者）から郵送で届く。1月ごろ。', lost: 'ねんきんネット、電話（ねんきん自動音声送付受付サービス）、年金事務所の窓口で再交付を頼める。原則、過去5年分。', src: ['NENKIN-GENSEN-MIKATA', 'NENKIN-GENSEN-LOST'], cond: () => true },
    { id: 'kyuyo-slip', name: '給与所得の源泉徴収票（パート・再雇用・退職した会社）', look: 'A6ほどの紙。「支払金額」「給与所得控除後の金額」「源泉徴収税額」「社会保険料等の金額」の欄がある。勤め先ごとに1枚。', from: '勤め先から。年の途中で辞めたときは退職のあと、続けて勤めているときは翌年1月ごろ。', lost: '勤め先に頼んで、もう一度出してもらう（勤め先には交付する決まりがあります）。', src: ['KC-KYUYO', 'SHOTOKU-226'], cond: (n) => n.sc.has || n.f.retired },
    { id: 'taishoku-slip', name: '退職所得の源泉徴収票', look: '退職金の「支払金額」「源泉徴収税額」が書いてある紙。', from: '退職金を払った勤め先から。', lost: '勤め先に頼んで、もう一度出してもらう。', src: ['KC-TAISHOKU', 'NTA-1420'], cond: (n) => !!n.f.retired && n.f.retired.shinkoku !== 'none' },
    { id: 'zatsu-paper', name: '仕事の報酬の額が分かる物（シルバー人材センターの配分金・業務委託の報酬）', look: '支払った側が出す明細や支払調書など。形は相手によって違う。', from: 'シルバー人材センターや仕事の相手。もらえる物があるか、相手に聞く。', lost: '相手に頼むか、通帳の入金の記録で1年分を合計する。', src: ['KC-ZATSU-GYOMU', 'KC-SILVER'], cond: (n) => n.zw.has },
    { id: 'shakai', name: '自分で払った保険料の額が分かる物（国民健康保険・介護保険・後期高齢者医療）', look: '市区町村から届く納付額のお知らせや、領収書・通帳の記録。年金から天引きされた分は、年金の源泉徴収票の「社会保険料の金額」に入っている（別に要らない）。', from: '住んでいる市区町村の保険・税の窓口。', lost: '市区町村の窓口で、1年の納付額を確かめる。', src: ['KC-KOUKI', 'KC-KAIGO', 'NTA-1130', 'NENKIN-GENSEN-MIKATA'], cond: () => true },
    { id: 'seiho', name: '生命保険料控除証明書・地震保険料控除証明書', look: '保険会社から届くはがきや封書。「控除証明書」と書いてある。', from: '保険会社から、10〜11月ごろ。', lost: '保険会社に頼んで、もう一度出してもらう。', src: ['NTA-1140', 'NTA-1145', 'INS-DATES'], cond: () => true },
    { id: 'iryou', name: '医療費の領収書か「医療費のお知らせ」（医療費控除を受けるとき）', look: '病院・薬局の領収書。健康保険から届く「医療費のお知らせ」も使える。', from: '病院・薬局・健康保険（後期高齢者医療なら広域連合など）。', lost: '病院・薬局に頼んで領収証明を出してもらえる場合がある（要確認）。医療費ノートにまとめると、ここに取り込めます。', src: ['NTA-1120', 'NTA-IRYOU-INPUT'], cond: () => true },
    { id: 'fuyou', name: '年金の「扶養親族等申告書」の控え（配偶者などを書いた人）', look: '日本年金機構から秋ごろ届く申告書。配偶者や扶養親族を書いて出す。', from: '日本年金機構から郵送（届かない人は、出す必要がない人です）。', lost: '日本年金機構の案内で、出し直し方を確かめる。', src: ['NENKIN-FUYOU', 'NENKIN-FUYOU-FAQ'], cond: () => true },
    { id: 'card', name: 'マイナンバーカード（e-Tax で出すとき）', look: '顔写真つきのカード。e-Tax で送るときに、スマホで読み取る。', from: '住んでいる市区町村で作る。', lost: '市区町村の窓口へ。暗証番号を忘れたときの直し方は e-Tax の案内に。', src: ['ETAX-PIN', 'NTA-MNP'], cond: () => true },
    { id: 'kouza', name: '税金を戻してもらう口座が分かる物（通帳など）', look: '本人の口座の通帳やキャッシュカード。口座番号は作成コーナーの画面に直接入れる（このノートには書かない）。', from: '手元の物。', lost: '銀行に確かめる。', src: ['NTA-2030'], cond: () => true }
  ];
  function docs(v, year, filerId) { const n = nums(v, year, filerId); return DOCS.filter((d) => d.cond(n)).map((d) => Object.assign({}, d, { sources: src(year, d.src) })); }

  // ---- 作成コーナーで写す数字（画面ごと）。画面の名前は令和7年分の国税庁の案内にあるものだけ。無い物は「要確認」
  function kcMap(v, year, filerId) {
    const n = nums(v, year, filerId); const f = n.f; const out = [];
    const sel = ['「公的年金等」']; if (n.sc.has) sel.push('「給与」'); if (n.zw.has) sel.push('雑所得（業務）'); if (f.retired && f.retired.shinkoku !== 'none') sel.push('「退職金」（退職所得を書くとき）');
    out.push({ screen: '「申告する所得の選択等」画面', press: '生年月日を入れ、申告する所得に印を付けて「次へ」。', rows: [['印を付ける所得', sel.join('・')]], src: ['NTA-R7-NENKIN-GUIDE', 'KC-KYUYO', 'KC-TAISHOKU'], yo: n.zw.has ? '雑所得（業務）の選び方の言葉は、{{年分}}の画面で確かめてください。' : '' });
    for (const [i, s] of n.slips.entries()) out.push({ screen: '「公的年金等の入力」画面（' + (i + 1) + '枚目）', press: '「＋公的年金等を入力する」を押し、源泉徴収票のとおりに入れる。', rows: [['支払者', s.issuer || '（源泉徴収票の支払者）'], ['支払金額', yen(s.paid)], ['源泉徴収税額', yen(s.withheld)], ['社会保険料の金額', yen(s.socIns)]], src: ['NTA-R7-NENKIN-GUIDE', 'NENKIN-GENSEN-MIKATA'] });
    for (const [i, s] of (f.salaries || []).entries()) out.push({ screen: '「収入・所得の入力」画面 →「給与所得」（' + (i + 1) + '枚目）', press: '給与所得の源泉徴収票のとおりに入れる。年末調整を受けたかどうかは画面の質問に答える。', rows: [['支払者', s.payer || '（勤め先）'], ['支払金額', yen(s.paid)], ['給与所得控除後の金額', s.afterDed == null ? '（空欄なら作成コーナーが計算）' : yen(s.afterDed)], ['源泉徴収税額', yen(s.withheld)], ['社会保険料等の金額', yen(s.socialIns)], ['年末調整', s.nencho === 'done' ? '受けた' : s.nencho === 'none' ? '受けていない' : '（源泉徴収票で確かめる）']], src: ['KC-KYUYO'], yo: '年末調整を受けたかどうかで画面が変わります。{{年分}}の画面で確かめてください。' });
    for (const s of (f.zatsuWork || []).filter((x) => x.income != null)) out.push({ screen: '雑所得（業務）の入力', press: '「業務に該当しますか」には、シルバー人材センターなど人の働きの対価なら「該当する」。', rows: [['支払者', s.payer || '（相手）'], ['収入金額', yen(s.income)], ['必要経費', yen(s.expense)], ['源泉徴収税額', yen(s.withheld)]], src: ['KC-SILVER', 'KC-ZATSU-GYOMU'], yo: '画面の名前と、必要経費の特例の入れ方は、{{年分}}の画面で確かめてください。' });
    if (f.retired && f.retired.shinkoku !== 'none') out.push({ screen: '「収入・所得の入力」画面 →「退職所得」', press: '確定申告書を出すときは、退職所得の源泉徴収票の金額も入れる。', rows: [['退職所得の受給に関する申告書', f.retired.shinkoku === 'yes' ? '出した' : f.retired.shinkoku === 'no' ? '出していない（確定申告で精算）' : f.retired.shinkoku === 'none' ? '退職金は無い（この画面は使わない）' : '（勤め先に確かめる）'], ['入れる数字', '退職所得の源泉徴収票の「支払金額」「源泉徴収税額」などを、紙のとおりに']], src: ['KC-TAISHOKU', 'NTA-1420'] });
    const ded = [];
    const direct = f.socialIns.filter((s) => s.how === 'direct' && s.amount != null); if (direct.length) ded.push(['社会保険料控除（自分で払った分）', direct.map((s) => SN.model.SOCINS[s.kind] + ' ' + yen(s.amount)).join('、')]);
    if (f.medical.length || f.transport.length) { const t = SN.medical.totals(v, year, filerId); ded.push(['医療費控除', '払った額 ' + yen(t.paid) + '・戻るお金 ' + yen(t.reimbursed) + '（医療費集計フォームを読み込むか、合計を入れる）']); }
    ded.push(['年金・給与から引かれた保険料', '年金・給与の入力で入っているので、ここでは足さない']);
    out.push({ screen: '「控除の入力（1/2）」画面', press: '社会保険料控除・生命保険料控除・医療費控除などを入れる。', rows: ded, src: ['NTA-R7-NENKIN-GUIDE', 'KC-KOUKI'] });
    out.push({ screen: '「控除の入力（2/2）」画面', press: '配偶者・扶養・障害者の控除などを入れる。', rows: [['配偶者控除など', '配偶者の所得の見積額で決まる（手引き「夫婦の配偶者控除」）']], src: ['NTA-R7-NENKIN-GUIDE', 'NTA-1191'] });
    out.push({ screen: '「計算結果の確認」画面', press: '還付なら「還付方法等の入力」、納付なら「納付方法等の入力」へ。', rows: [['このノートの目安（1年の所得の合計）', yen(SN.tax.sogo(year, v, filerId).value)]], src: ['NTA-R7-NENKIN-GUIDE'] });
    out.push({ screen: '「マイナンバーの入力」画面', press: 'マイナンバーはこの画面で直接入れる（このノートには書かない）。', rows: [], src: ['NTA-R7-NENKIN-GUIDE'] });
    out.push({ screen: '送信または印刷', press: 'e-Tax なら送信して「送信結果の確認」。紙で出すなら「申告書等印刷」。', rows: [], src: ['NTA-R7-NENKIN-GUIDE', 'NTA-TEBIKI-TEISHUTSU'] });
    const F = (x) => SN.rules.fill(year, x);
    return out.map((x) => Object.assign({}, x, { screen: F(x.screen), press: F(x.press), yo: F(x.yo), rows: x.rows.map(([a, b]) => [F(a), F(b)]) }));
  }

  // ---- 一本道（8つの段）。done は入れた中身か「済み」の印で決まる
  const IPPON = [
    ['hantei', '申告が要るか確かめる'], ['shorui', '書類を集める'], ['kazu', '数字を写して整理する'], ['houhou', '出し方を選ぶ'],
    ['kc', '作成コーナーに数字を入れる'], ['teishutsu', '出す（提出）'], ['nofu', '納める・戻るを確かめる'], ['hokan', '控えと書類をしまう']
  ];
  function ippon(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false); if (!f) return [];
    const ip = f.ippon || {}; const skip = !!ip.noFile;
    const n = nums(v, year, filerId);
    const done = {
      hantei: !!ip.hantei, shorui: !!ip.shorui || skip, kazu: (n.slips.length > 0 && (n.sc.has || n.zw.has || !!f.noWork)) || skip,
      houhou: !!f.profile.submit || skip, kc: !!f.guidePrinted || !!ip.kc || skip, teishutsu: !!f.result.filedOn || skip, nofu: !!ip.nofu || skip, hokan: !!ip.hokan
    };
    return IPPON.map(([id, t], i) => ({ id, n: i + 1, t, done: done[id], skipped: skip && !['hantei', 'hokan'].includes(id) }));
  }
  // 申告ノートの kcValues に、給与・仕事の雑所得の数字を足す（年金ノート以外の道具でも、入っていれば出す）
  if (SN.forms && SN.forms.kcValues) {
    const k0 = SN.forms.kcValues;
    SN.forms.kcValues = function (v, year, filerId) {
      const out = k0(v, year, filerId); const f = SN.model.filing(v, year, filerId, false); if (!f) return out;
      const sc = SN.tax.salaryCalc(year, f), zw = SN.tax.zatsuWorkCalc(year, f);
      if (sc.has) { out['income-select'] = (out['income-select'] || []).filter((x) => !/給与があれば/.test(x)).concat(['「給与」にもチェック']); out['income-input'] = (out['income-input'] || []).concat((f.salaries || []).map((s, i) => '給与 ' + (i + 1) + '枚目（' + (s.payer || '勤め先') + '）: 支払金額 ' + yen(s.paid) + ' ／ 源泉徴収税額 ' + yen(s.withheld) + ' ／ 社会保険料等 ' + yen(s.socialIns))); }
      if (zw.has) { out['income-select'] = (out['income-select'] || []).concat(['仕事の雑所得（業務）にもチェック（言葉は作成コーナーで確かめる）']); out['income-input'] = (out['income-input'] || []).concat(['仕事の雑所得: 収入 ' + yen(zw.income) + ' ／ 必要経費 ' + yen(zw.expense)]); }
      return out;
    };
  }
  const TAB = { hantei: ['ippon', 'ip-hantei'], shorui: ['docs'], kazu: ['pension'], houhou: ['ippon', 'ip-houhou'], kc: ['kc'], teishutsu: ['result'], nofu: ['ippon', 'ip-nofu'], hokan: ['ippon', 'ip-hokan'] };
  const HINT = { hantei: '年金の額と、働いた収入から、申告が要るかが分かります', shorui: 'その人に要る書類だけが並びます', kazu: '源泉徴収票の数字を、同じ名前の欄に写します', houhou: 'スマホで送る・印刷して郵送・税務署に持っていく、から1つ選びます', kc: '作成コーナーの画面ごとに、入れる数字を見ながら入力します', teishutsu: '出した日を書くと、来年このノートを開いたとき最初に出ます', nofu: '戻るお金・納めるお金を確かめます', hokan: '申告書の控えと、数字の元の書類をしまいます' };
  SN.kits.nenkin = SN.nenkin = { id: 'nenkin', nums, hantei, DOCS, docs, kcMap, IPPON, ippon, TAB, HINT, chapter: 'ippon-nenkin', UI: { chapter: 'ippon-nenkin', hanteiTitle: '所得税の確定申告が要る？', retire: true, pension: true, kazuButtons: [['pension', '年金の数字'], ['work', '仕事の収入']] } };
})(typeof globalThis !== 'undefined' ? globalThis : this);
