/* 控除（医療費・ふるさと納税・住宅ローン控除の1年目）: 副業ノートと個人事業ノートで共通に使う
 * 決まりの数字は rules/<年>.json（K-002 ふるさと納税・K-003 住宅ローン控除）から読む。個別の相談には答えない（当てはめるだけ）。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const R = () => SN.rules; const yen = (n) => n == null ? '（未入力）' : SN.util.yen(n);
  const src = (year, keys) => keys.map((k) => R().source(year, k)).filter(Boolean);
  const HOUSING = { first: '今年から受ける（1年目）', second: 'すでに受けている（2年目以降）', none: '住宅ローン控除は関係ない' };

  // ふるさと納税: 寄附の合計と、寄附金控除（所得から引く額）の目安
  function furusato(v, year, filerId) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling();
    const list = (f.furusato || []).filter((x) => x.amount != null);
    const total = list.reduce((a, x) => a + x.amount, 0);
    const rule = R().rule(year, 'K-002'); const P = rule ? rule.params : { floor: 2000, limitRate: 0.4, maxCities: 5 };
    const sg = SN.tax.sogo(year, v, filerId);
    const limit = sg.value != null ? Math.floor(sg.value * P.limitRate) : null;
    const deduction = limit != null && total ? Math.max(0, Math.min(total, limit) - P.floor) : (total ? null : 0);
    return { list, count: list.length, total, limit, deduction, within: list.length <= P.maxCities, allOnestop: list.length > 0 && list.every((x) => x.onestop), maxCities: P.maxCities, floor: P.floor, sogo: sg, sources: src(year, ['NTA-1155', 'SOUMU-FURU-NAGARE', 'KC-FURU-NYURYOKU']) };
  }
  const housing = (f) => (f && f.housing) || null;
  // 共通の書類（ふるさと・住宅ローン・医療費・保険料・マイナンバーカード・口座）
  const DOCS = [
    { id: 'furusato-cert', name: '寄附金受領証明書（ふるさと納税）', look: '寄附先の自治体が出す紙か電子の証明書。寄附した日・金額が書いてある。ワンストップ特例の申請書だけ出した人でも、確定申告をするときは要る。', from: '寄附した自治体から。届く時期・方法は自治体によって違う（ポータルサイトの画面から出せることもある）。', lost: '寄附した自治体、または寄附に使ったサイトに問い合わせる。', src: ['NTA-1155', 'SOUMU-FURU-NAGARE', 'KC-FURU-NYURYOKU'], cond: (n) => (n.f.furusato || []).length > 0 },
    { id: 'housing-zan', name: '住宅借入金等の年末残高等証明書（住宅ローン控除の1年目）', look: '金融機関が出す、年末のローン残高が書いてある紙。', from: '金融機関から、秋〜年明けに郵送で届く。「適用申請書」を出した調書方式の金融機関では要らない場合がある（金融機関に確かめる）。', lost: '金融機関の窓口か電話で、再発行を頼む。', src: ['NTA-1211-1', 'NTA-KURASHI-HOME', 'KC-JUTAKU'], cond: (n) => n.f.housing === 'first' },
    { id: 'housing-keiyaku', name: '家屋の登記事項証明書・売買契約書か工事請負契約書の写し（住宅ローン控除の1年目）', look: '登記事項証明書は法務局が出す書類。契約書は購入のときに交わした書類。', from: '購入時にもらった書類。登記事項証明書は法務局（計算明細書に不動産番号を書けば付けなくてよい）。', lost: '不動産会社・施工会社に聞く。登記事項証明書は法務局で取れる。', src: ['NTA-1211-1', 'NTA-KURASHI-HOME', 'KC-JUTAKU'], cond: (n) => n.f.housing === 'first' },
    { id: 'iryou', name: '医療費の領収書か「医療費のお知らせ」（医療費控除を受けるとき）', look: '病院・薬局の領収書。健康保険から届く「医療費のお知らせ」も使える。', from: '病院・薬局・健康保険。', lost: '病院・薬局に頼んで領収証明を出してもらえる場合がある（要確認）。医療費ノートにまとめると、ここに取り込めます。', src: ['NTA-1120', 'NTA-IRYOU-INPUT'], cond: (n) => (n.f.medical || []).length + (n.f.transport || []).length > 0 },
    { id: 'seiho', name: '生命保険料控除証明書・地震保険料控除証明書（年末調整で出していない分）', look: '保険会社から届くはがきや封書。「控除証明書」と書いてある。', from: '保険会社から、10〜11月ごろ。', lost: '保険会社に頼んで、もう一度出してもらう。', src: ['NTA-1140', 'NTA-1145', 'INS-DATES'], cond: () => false },
    { id: 'card', name: 'マイナンバーカード（e-Tax で出すとき）', look: '顔写真つきのカード。e-Tax で送るときに、スマホで読み取る。', from: '住んでいる市区町村で作る。', lost: '市区町村の窓口へ。暗証番号を忘れたときの直し方は e-Tax の案内に。', src: ['ETAX-PIN', 'NTA-MNP'], cond: () => true },
    { id: 'kouza', name: '税金を戻してもらう口座が分かる物（通帳など）', look: '本人の口座の通帳やキャッシュカード。口座番号は作成コーナーの画面に直接入れる（このノートには書かない）。', from: '手元の物。', lost: '銀行に確かめる。', src: ['NTA-2030'], cond: () => true }
  ];
  // 作成コーナーの対応表の後ろ半分（控除・住民税・計算結果・マイナンバー・送信）
  function kcTail(v, year, filerId, opt) {
    const f = SN.model.filing(v, year, filerId, false) || SN.model.blankFiling(); opt = opt || {}; const out = [];
    const ded = [];
    const direct = f.socialIns.filter((s) => s.how === 'direct' && s.amount != null); if (direct.length) ded.push(['社会保険料控除（自分で払った分）', direct.map((s) => SN.model.SOCINS[s.kind] + ' ' + yen(s.amount)).join('、')]);
    if (f.medical.length || f.transport.length) { const t = SN.medical.totals(v, year, filerId); ded.push(['医療費控除', '払った額 ' + yen(t.paid) + '・戻るお金 ' + yen(t.reimbursed) + '（医療費集計フォームを読み込むか、合計を入れる）']); }
    const fu = furusato(v, year, filerId);
    if (fu.count) ded.push(['寄附金控除（ふるさと納税）', '寄附の合計 ' + yen(fu.total) + '（' + fu.count + '件。ワンストップ特例の申請書を出した分も、確定申告をするときは全部入れる）']);
    if (f.housing === 'first') ded.push(['住宅借入金等特別控除（1年目）', '「住宅をローンで購入した場合」の画面で、年末残高等証明書・契約書の数字を入れる（このノートは控除額を計算しません）']);
    if (opt.afterSalary) ded.push(['給与から引かれた保険料', '給与の入力で入っているので、ここでは足さない']);
    if (!ded.length) ded.push(['（入れる控除はまだありません）', opt.afterSalary ? '年末調整で済んだ控除は、給与の源泉徴収票の数字に入っているので、ここで足しません' : '自分で払った保険料（国民健康保険・国民年金など）や生命保険料の控除は、「控除」の画面と「書類」の画面で確かめて入れます']);
    out.push({ screen: '「控除の入力（1/2）」画面', press: '社会保険料控除・生命保険料控除・医療費控除・寄附金控除などを入れる。', rows: ded, src: ['NTA-R7-NENKIN-GUIDE', 'KC-IRYO-NYURYOKU', 'KC-FURU-NYURYOKU', 'KC-JUTAKU'], yo: (f.housing === 'first' || fu.count) ? '寄附金控除と住宅ローン控除の画面の場所は、{{年分}}の作成コーナーで確かめてください。' : '' });
    out.push({ screen: '「控除の入力（2/2）」画面', press: '配偶者・扶養・障害者の控除などを入れる。', rows: [['配偶者控除など', '年末調整で出した内容と同じにする（手引き「年末調整で出した控除を、確定申告でも入れる」）']], src: ['NTA-R7-NENKIN-GUIDE', 'NTA-1191'] });
    if (opt.jumin) out.push(opt.jumin);
    out.push({ screen: '「計算結果の確認」画面', press: '還付なら「還付方法等の入力」、納付なら「納付方法等の入力」へ。', rows: [['このノートの目安（1年の所得の合計）', yen(SN.tax.sogo(year, v, filerId).value)]], src: ['NTA-R7-NENKIN-GUIDE'] });
    out.push({ screen: '「マイナンバーの入力」画面', press: 'マイナンバーはこの画面で直接入れる（このノートには書かない）。', rows: [], src: ['NTA-R7-NENKIN-GUIDE'] });
    out.push({ screen: '送信または印刷', press: 'e-Tax なら送信して「送信結果の確認」。紙で出すなら「申告書等印刷」。', rows: [], src: ['NTA-R7-NENKIN-GUIDE', 'NTA-TEBIKI-TEISHUTSU'] });
    return out;
  }
  function fillAll(year, out) { const F = (x) => SN.rules.fill(year, x); return out.map((x) => Object.assign({}, x, { screen: F(x.screen), press: F(x.press), yo: F(x.yo), rows: x.rows.map(([a, b]) => [F(a), F(b)]) })); }
  SN.kojo = { HOUSING, furusato, housing, DOCS, kcTail, fillAll, src };
})(typeof globalThis !== 'undefined' ? globalThis : this);
