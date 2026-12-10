/* 個人事業ノート（白色申告）: 申告が要るかの目安・書類の一覧・作成コーナーへ写す数字・一本道（8つの段）の進み具合
 * 決まりの数字は rules/<年>.json（N-001 基礎控除・N-007/N-008 開業届と白色の記帳・K-004・B-001 収支内訳書の欄）から読む。個別の相談には答えない（当てはめるだけ）。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {}; SN.kits = SN.kits || {};
  const R = () => SN.rules;
  const yen = (n) => n == null ? '（未入力）' : SN.util.yen(n);
  const src = (year, keys) => keys.map((k) => R().source(year, k)).filter(Boolean);

  function nums(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling();
    const has = !!(f.business && ((f.business.income || []).length || (f.business.expenses || []).length));
    const b = SN.tax.businessTotals(f.business || { income: [], expenses: [] }, year);
    const L = b.line;
    return { f, has, b, L, sales: L['4'] || 0, expense: L['18'] || 0, shotoku: L['21'] || 0, other: (f.otherIncome || 0) };
  }
  // 申告が要るかの目安: 事業の所得が基礎控除以下なら、所得税は0円になる目安。超えたら、ほかの控除を引いても税額が出るかを作成コーナーで確かめる
  function hantei(v, year, filerId) {
    const n = nums(v, year, filerId); const f = n.f; const r1 = R().rule(year, 'N-001'); const basic = r1 ? r1.params.brackets[0][1] : 1040000;
    const reasons = [], notes = []; let verdict, level = '目安';
    const sources = src(year, ['NTA-1199', 'KC-JIGYO', 'KC-SHIRO-KICHO']);
    const conds = [];
    if (!n.has) return { verdict: 'まだ分からない', level: '要確認', reasons: ['売上と経費を入れると、目安が出ます（「売上と経費」の画面）。'], notes, sources, n, conds, basic };
    const total = n.shotoku + n.other;
    conds.push({ ok: total <= basic, t: '事業などの所得の合計が、基礎控除（合計所得489万円以下の人は104万円）以下', v: yen(total) });
    if (total > basic) { verdict = '必要'; reasons.push('事業の所得が基礎控除より多いので、確定申告をするのがふつうです。'); notes.push('社会保険料控除などで税額が0円になる人は、申告の義務がないことがあります。このノートは、ほかの所得控除の合計までは計算しません。作成コーナーの「計算結果の確認」で、納める税額を確かめてください。'); }
    else { verdict = '不要'; reasons.push('事業などの所得が基礎控除以下なので、所得税は0円になる目安です（ほかの収入がない場合）。'); notes.push('ただし、源泉徴収された報酬があって税金を戻してもらいたいときは、申告書を出す必要があります。'); notes.push('所得税が0円でも、住民税の申告が要ることがあります。住んでいる市区町村の税の窓口で確かめてください。'); }
    const kanpuWhy = [];
    if (f.medical.length || f.transport.length) kanpuWhy.push('医療費控除を受けられるかもしれません（払った額が一定額を超えるとき）');
    if ((f.furusato || []).length) kanpuWhy.push('ふるさと納税をしています（確定申告をすると寄附金控除で受けます）');
    if (f.housing === 'first') kanpuWhy.push('住宅ローン控除の1年目です（確定申告をしないと受けられません）');
    if (f.socialIns.some((s) => s.how === 'direct' && s.amount)) kanpuWhy.push('自分で払った保険料（国民健康保険・国民年金など）があります');
    notes.push('白色申告でも、帳簿をつけて、帳簿と書類を保存する決まりがあります（手引き「開業届・白色申告・記帳」）。');
    return { verdict, level, reasons, notes, kanpuWhy, conds, sources, n, basic };
  }

  const DOCS = [
    { id: 'sales-record', name: '売上の記録（請求書の控え・入金の記録・売上の帳簿）', look: '取引先に出した請求書の控え、通帳の入金、売上を書いた帳簿やアプリの画面。', from: '自分で作った物と、取引先・口座の記録。', lost: '通帳・口座の記録、取引先の支払明細で1年分を合計する。', src: ['KC-JIGYO', 'KC-JIGYO-KEISAN', 'KC-SHIRO-KICHO'], cond: () => true },
    { id: 'keihi-record', name: '経費の領収書・レシート・カードの明細', look: '仕事のために払った物の領収書、クレジットカードの明細、通帳の引き落としの記録。', from: '買った店・サービス・カード会社。', lost: 'カードの明細や通帳の記録で代わりにする。', src: ['KC-JIGYO-KEISAN', 'NTA-2080-COPY', 'KC-SHIRO-KICHO'], cond: () => true },
    { id: 'kaigyo', name: '開業届の控え（出した人）', look: '税務署に出した「個人事業の開業・廃業等届出書」の控え（受付印か、e-Tax の受信通知）。', from: '自分で出した控え。', lost: 'e-Tax で出したなら、メッセージボックスで確かめる。税務署で聞く。', src: ['NTA-2090', 'NTA-2070'], cond: () => true },
    { id: 'shakai', name: '自分で払った保険料の額が分かる物（国民健康保険・国民年金など）', look: '市区町村から届く納付額のお知らせ、国民年金の控除証明書（秋ごろ届くはがき）、領収書・通帳の記録。', from: '市区町村の窓口、日本年金機構。', lost: '市区町村の窓口で、1年の納付額を確かめる。', src: ['NTA-1130'], cond: () => true },
    { id: 'seiho', name: '生命保険料控除証明書・地震保険料控除証明書', look: '保険会社から届くはがきや封書。「控除証明書」と書いてある。', from: '保険会社から、10〜11月ごろ。', lost: '保険会社に頼んで、もう一度出してもらう。', src: ['NTA-1140', 'NTA-1145', 'INS-DATES'], cond: () => true }
  ].concat(SN.kojo.DOCS.filter((d) => d.id !== 'seiho'));
  function docs(v, year, filerId) { const n = nums(v, year, filerId); return DOCS.filter((d) => d.cond(n)).map((d) => Object.assign({}, d, { sources: src(year, d.src) })); }

  function kcMap(v, year, filerId) {
    const n = nums(v, year, filerId); const out = [];
    out.push({ screen: '「申告する所得の選択等」画面', press: '生年月日を入れ、申告する所得に印を付けて「次へ」。', rows: [['印を付ける所得', '「事業（営業等）」']], src: ['KC-JIGYO', 'KC-R7-SHUSHI'], yo: '事業の所得の選び方の言葉は、{{年分}}の画面で確かめてください。' });
    const rows = [['収入金額（収支内訳書 ④）', yen(n.L['4'])], ['必要経費（収支内訳書 ⑱）', yen(n.L['18'])], ['所得金額（収支内訳書 ㉑）', yen(n.L['21'])]];
    for (const [id, mark, label] of n.b.params.lines) if (n.L[id] && !['4', '7', '9', '10', '17', '18', '19', '20', '21'].includes(id)) rows.push([mark + ' ' + label, yen(n.L[id])]);
    for (const s of n.b.free) rows.push([s.mark + ' ' + s.account + '（空き欄）', yen(s.amount)]);
    out.push({ screen: '「収入・所得の入力」画面 →「事業（営業等）」→ 収支内訳書', press: '白色申告は、収支内訳書の画面で、売上と経費を欄ごとに入れる。このノートの「収支内訳書のメモ」と同じ数字です。', rows, src: ['KC-JIGYO', 'KC-JIGYO-KEISAN', 'KC-R7-SHUSHI', 'NTA-SHUSHI-KC'], yo: '収支内訳書の画面の名前と順番は、{{年分}}の作成コーナーで確かめてください。' });
    return SN.kojo.fillAll(year, out.concat(SN.kojo.kcTail(v, year, filerId, {})));
  }

  const IPPON = [
    ['hantei', '申告が要るか確かめる'], ['shorui', '書類を集める'], ['kazu', '売上と経費を入れる'], ['houhou', '出し方を選ぶ'],
    ['kc', '作成コーナーに数字を入れる'], ['teishutsu', '出す（提出）'], ['nofu', '納める・戻るを確かめる'], ['hokan', '控えと書類をしまう']
  ];
  function ippon(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false); if (!f) return [];
    const ip = f.ippon || {}; const skip = !!ip.noFile; const n = nums(v, year, filerId);
    const done = {
      hantei: !!ip.hantei, shorui: !!ip.shorui || skip, kazu: n.has || skip,
      houhou: !!f.profile.submit || skip, kc: !!f.guidePrinted || !!ip.kc || skip, teishutsu: !!f.result.filedOn || skip, nofu: !!ip.nofu || skip, hokan: !!ip.hokan
    };
    return IPPON.map(([id, t], i) => ({ id, n: i + 1, t, done: done[id], skipped: skip && !['hantei', 'hokan'].includes(id) }));
  }
  const TAB = { hantei: ['ippon', 'ip-hantei'], shorui: ['docs'], kazu: ['business'], houhou: ['ippon', 'ip-houhou'], kc: ['kc'], teishutsu: ['result'], nofu: ['ippon', 'ip-nofu'], hokan: ['ippon', 'ip-hokan'] };
  const HINT = { hantei: '事業の所得から、申告が要るかの目安が分かります', shorui: 'その人に要る書類だけが並びます', kazu: '売上と経費を、明細ノートから読み込むか、科目ごとに入れます', houhou: 'スマホで送る・印刷して郵送・税務署に持っていく、から1つ選びます', kc: '作成コーナーの画面ごとに、入れる数字を見ながら入力します', teishutsu: '出した日を書くと、来年このノートを開いたとき最初に出ます', nofu: '戻るお金・納めるお金を確かめます', hokan: '申告書の控えと、帳簿・書類をしまいます（保存の決まりがあります）' };
  const UI = { chapter: 'ippon-kojin', hanteiTitle: '所得税の確定申告が要る？（目安）', kojo: true, kazuButtons: [['business', '売上と経費を入れる'], ['kojo', '控除（医療費・ふるさと・住宅ローン）']] };
  SN.kits.kojin = SN.kojin = { id: 'kojin', nums, hantei, DOCS, docs, kcMap, IPPON, ippon, TAB, HINT, UI, chapter: UI.chapter };
})(typeof globalThis !== 'undefined' ? globalThis : this);
