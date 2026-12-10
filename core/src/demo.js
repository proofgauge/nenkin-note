/* 架空の家族（練習用）: 年金を受け取る母・父と、手伝う娘。年末調整ノートでは架空の会社員。実在の人・病院・会社ではありません */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  function build() {
    if (SN.tool && SN.tool.id === 'nenmatsu') return worker();
    if (SN.tool && SN.tool.id === 'nenkin') return retired();
    if (SN.tool && SN.tool.id === 'fukugyo') return sidejob();
    if (SN.tool && SN.tool.id === 'kojin') return shop();
    const M = SN.model; const v = M.newVault();
    const ume = M.addPerson(v, { label: '母', name: '試験 梅子', relation: 'self', birthYear: 1950 });
    const ich = M.addPerson(v, { label: '父', name: '試験 一郎', relation: 'spouse', birthYear: 1948 });
    const sak = M.addPerson(v, { label: 'さくら', name: '試験 さくら', relation: 'child', birthYear: 1978 });
    // 去年（2025年分）: 出して、戻った
    const f25 = M.filing(v, 2025, ume.id, true);
    f25.profile = { pension: true, salary: false, business: false, medical: true, housing: false, hasMyna: true, device: 'pc', submit: 'etax' };
    f25.documents = [
      M.docRecord({ kind: '公的年金等の源泉徴収票', owner: ume.id, issuer: '日本年金機構', form: 'paper', location: '居間の棚・青いファイル', received: '2026-01-20' }),
      M.docRecord({ kind: '医療費の領収書', owner: ume.id, issuer: '病院・薬局', form: 'paper', location: '台所の引き出し・茶封筒「医療費」', received: '2026-01-31' }),
      M.docRecord({ kind: '社会保険料の納付済額のお知らせ', owner: ume.id, issuer: 'みどり市（架空）', form: 'paper', location: '居間の棚・青いファイル', received: '2026-01-25' }),
      M.docRecord({ kind: '生命保険料控除証明書', owner: ume.id, issuer: 'さくら生命（架空）', form: 'paper', location: '居間の棚・青いファイル', received: '2025-10-25' })
    ];
    f25.pension = [M.pensionRecord({ issuer: '日本年金機構', paid: 1980000, withheld: 12300, socIns: 186000 })];
    [['試験 梅子', 'みどり整形外科（架空）', ['treat'], 48200, 0, '2025-03-10'], ['試験 梅子', 'ひかり薬局（架空）', ['drug'], 21600, 0, '2025-03-10'], ['試験 一郎', 'みどり市民病院（架空）', ['treat'], 96500, 30000, '2025-07-02']].forEach((r) => M.addMedical(v, 2025, ume.id, { patient: r[0] === '試験 梅子' ? ume.id : ich.id, payee: r[1], cats: r[2], paid: r[3], reimbursed: r[4], date: r[5] }));
    f25.result = { method: 'e-Tax（作成コーナー）', filedOn: '2026-02-20', refund: 11800, memo: '3月下旬に振り込まれた' };
    // 今年（2026年分）: 去年から引き継いで入力中
    const f26 = M.filing(v, 2026, ume.id, true);
    f26.documents.forEach((d) => { if (d.kind === '生命保険料控除証明書') d.received = '2026-10-23'; });
    f26.pension[0].paid = 1990000; f26.pension[0].withheld = 12500; f26.pension[0].socIns = 188000;
    const med = [
      [ume, 'みどり整形外科（架空）', ['treat'], 3200, '2026-01-15'], [ume, 'みどり整形外科（架空）', ['treat'], 3200, '2026-02-12'], [ume, 'ひかり薬局（架空）', ['drug'], 1850, '2026-02-12'],
      [ume, 'あおば歯科医院（架空）', ['treat'], 12400, '2026-04-08'], [ich, 'みどり市民病院（架空）', ['treat'], 82300, '2026-06-20'], [ich, 'ひかり薬局（架空）', ['drug'], 6400, '2026-06-20'],
      [ich, 'デイサービスこもれび（架空）', ['care'], 18600, '2026-09-30'], [ume, 'みどり整形外科（架空）', ['treat'], 3200, '2026-11-11']
    ];
    med.forEach((r) => M.addMedical(v, 2026, ume.id, { patient: r[0].id, payee: r[1], cats: r[2], paid: r[3], date: r[4] }));
    M.addMedical(v, 2026, ume.id, { patient: ich.id, payee: 'みどり市民病院（架空）', cats: ['treat'], paid: 54000, reimbursed: 20000, date: '2026-08-05', note: '入院。保険から2万円' });
    M.addTransport(v, 2026, ume.id, { patient: ume.id, facility: 'みどり整形外科（架空）', carrier: 'みどりバス（架空）', mode: 'bus', fare: 230, roundTrip: true, times: 3, date: '2026-11-11' });
    M.addTransport(v, 2026, ume.id, { patient: ich.id, facility: 'みどり市民病院（架空）', carrier: 'JR', mode: 'train', fare: 310, roundTrip: true, times: 4, date: '2026-08-05' });
    M.addTransport(v, 2026, ume.id, { patient: ich.id, facility: 'みどり市民病院（架空）', carrier: 'タクシー', mode: 'taxi', fare: 1800, roundTrip: false, times: 1, date: '2026-06-20', note: '雨で' });
    f26.socialIns = [M.socInsRecord({ kind: 'koki', how: 'direct', amount: 42000, note: '口座振替の分' })];
    f26.sogo = 890000; // 架空の値（実際の総所得金額等は源泉徴収票・作成コーナーで確かめる）
    f26.otherIncome = 0;
    f26.memo = 'さくらが2月に一緒に作成コーナーで入力する';
    f26.selfmed.push(M.selfmedRecord(v, 2026, { payee: 'ひかり薬局（架空）', drug: 'かぜ薬（架空）', paid: 2980, date: '2026-01-20' }));
    f26.selfmed.push(M.selfmedRecord(v, 2026, { payee: 'ひかり薬局（架空）', drug: '湿布（架空）', paid: 1480, date: '2026-03-02' }));
    f26.selfmedEffort = { kinds: ['tokutei'], issuer: 'みどり市（架空）' };
    v.settings = Object.assign(M.defaultSettings(), { year: 2026, filer: ume.id, role: 'pension', split04: true });
    if (SN.tool && SN.tool.id === 'iryouhi') {
      // 医療費ノートの練習: 医療費の記録だけにする（年金などは申告ノートの物）
      v.settings.role = 'self';
      for (const y of Object.keys(v.filings)) for (const k of Object.keys(v.filings[y])) { const f = v.filings[y][k]; f.pension = []; f.socialIns = []; f.documents = f.documents.filter((d) => /医療費/.test(d.kind)); f.profile.pension = false; }
      f26.sogoManual = true; f26.memo = 'さくらが2月に一緒に医療費を入れる';
    }
    return v;
  }
  // 年末調整ノートの練習: 架空の会社員（配偶者はパート、生命保険と地震保険）
  function worker() {
    const M = SN.model; const v = M.newVault();
    const me = M.addPerson(v, { label: 'わたし', name: '試験 太郎', relation: 'self', birthYear: 1984 });
    M.addPerson(v, { label: '妻', name: '試験 若葉', relation: 'spouse', birthYear: 1986 });
    const f = M.filing(v, 2026, me.id, true);
    f.profile.salary = true; f.profile.medical = false;
    f.nencho = { answers: { spouse: true, life: true, quake: true }, done: false };
    f.memo = '会社の締め切りは総務の案内で確かめる';
    v.settings = Object.assign(M.defaultSettings(), { year: 2026, filer: me.id, role: 'employee', split04: true });
    return v;
  }
  // 年金ノートの練習: 6月に退職して年金生活に入った父（給与＋年金・年末調整なし）、年金とパートの母、手伝う娘（すべて架空）
  function retired() {
    const M = SN.model; const v = M.newVault();
    const chichi = M.addPerson(v, { label: '父', name: '試験 健一', relation: 'parent', birthYear: 1961 });
    const haha = M.addPerson(v, { label: '母', name: '試験 和子', relation: 'parent', birthYear: 1963 });
    const f = M.filing(v, 2026, chichi.id, true);
    f.profile.pension = true; f.profile.salary = true; f.pensionAllWithheld = true;
    f.pension = [M.pensionRecord({ issuer: '日本年金機構', paid: 1200000, withheld: 8000, socIns: 60000 })];
    f.salaries = [{ id: 'w-demo1', payer: '試験工業（架空）', paid: 2800000, afterDed: null, withheld: 52000, socialIns: 410000, nencho: 'none' }];
    f.retired = { thisYear: true, shinkoku: 'yes' };
    f.socialIns = [M.socInsRecord({ kind: 'kokuho', how: 'direct', amount: 98000, note: '退職後の国民健康保険（口座振替）' })];
    [['みどり市民病院（架空）', ['treat'], 64000, '2026-08-05'], ['ひかり薬局（架空）', ['drug'], 9800, '2026-08-05'], ['あおば歯科医院（架空）', ['treat'], 38500, '2026-10-14']].forEach((r) => M.addMedical(v, 2026, chichi.id, { patient: chichi.id, payee: r[0], cats: r[1], paid: r[2], date: r[3] }));
    f.documents = [M.docRecord({ kind: '公的年金等の源泉徴収票', owner: chichi.id, issuer: '日本年金機構', form: 'paper', location: '' }), M.docRecord({ kind: '給与所得の源泉徴収票', owner: chichi.id, issuer: '試験工業（架空）', form: 'paper', location: '' })];
    f.memo = 'さくら（娘）が2月に父と一緒に作成コーナーで入力する';
    const g = M.filing(v, 2026, haha.id, true);
    g.profile.pension = true; g.profile.salary = true; g.pensionAllWithheld = true;
    g.pension = [M.pensionRecord({ issuer: '日本年金機構', paid: 780000, withheld: 0, socIns: 0 })];
    g.salaries = [{ id: 'w-demo2', payer: 'みどりスーパー（架空）', paid: 1050000, afterDed: null, withheld: 3000, socialIns: 0, nencho: 'done' }];
    v.settings = Object.assign(M.defaultSettings(), { year: 2026, filer: chichi.id, role: 'helper', split04: true });
    return v;
  }

  // 副業ノートの練習: 副業でライティングをする会社員、少額の副業の会社員、パートと内職の人（すべて架空）
  function sidejob() {
    const M = SN.model; const U = SN.util; const v = M.newVault();
    const a = M.addPerson(v, { label: 'わたし', name: '試験 花子', relation: 'self', birthYear: 1990 });
    const b = M.addPerson(v, { label: '友だち（少額）', name: '試験 太郎', relation: 'self', birthYear: 1985 });
    const c = M.addPerson(v, { label: '友だち（パートと内職）', name: '試験 桃子', relation: 'self', birthYear: 1980 });
    const mk = (p, fn) => { const f = M.filing(v, 2026, p.id, true); f.profile.salary = true; f.profile.medical = true; fn(f); return f; };
    mk(a, (f) => {
      f.salaries = [{ id: 'w-demoA', payer: '試験商事（架空）', paid: 4200000, afterDed: null, withheld: 98000, socialIns: 620000, nencho: 'done' }];
      f.zatsuWork = [{ id: 'z-demoA', payer: 'みどり出版（架空）', kind: 'gyomu', income: 480000, expense: 60000, withheld: 48000, useMin: false }];
      f.furusato = [{ id: 'u-demoA1', city: 'あおぞら町（架空）', amount: 30000, onestop: false }, { id: 'u-demoA2', city: 'ひかり村（架空）', amount: 20000, onestop: false }, { id: 'u-demoA3', city: 'みどり市（架空）', amount: 40000, onestop: false }];
      f.housing = 'second'; f.juminHow = 'self';
      f.documents = [M.docRecord({ kind: '給与所得の源泉徴収票', owner: a.id, issuer: '試験商事（架空）', form: 'paper', location: '' })];
      f.memo = '副業は雑所得（業務）として入れる。住民税は「自分で納付」を選ぶ';
    });
    mk(b, (f) => {
      f.salaries = [{ id: 'w-demoB', payer: 'あおば電機（架空）', paid: 5000000, afterDed: null, withheld: 140000, socialIns: 730000, nencho: 'done' }];
      f.zatsuWork = [{ id: 'z-demoB', payer: 'フリマ・ハンドメイド販売（架空）', kind: 'gyomu', income: 150000, expense: 40000, withheld: 0, useMin: false }];
      f.furusato = [{ id: 'u-demoB1', city: 'ひかり村（架空）', amount: 30000, onestop: true }, { id: 'u-demoB2', city: 'あおぞら町（架空）', amount: 20000, onestop: true }];
    });
    mk(c, (f) => {
      f.salaries = [{ id: 'w-demoC', payer: 'みどりスーパー（架空）', paid: 400000, afterDed: null, withheld: 0, socialIns: 0, nencho: 'none' }];
      f.zatsuWork = [{ id: 'z-demoC', payer: 'さくら内職センター（架空）', kind: 'kanai', income: 500000, expense: 10000, withheld: 0, useMin: true }];
      f.housing = 'first';
      M.addMedical(v, 2026, c.id, { patient: c.id, payee: 'みどり整形外科（架空）', cats: ['treat'], paid: 126000, reimbursed: 0, date: '2026-05-12' });
    });
    v.settings = Object.assign(M.defaultSettings(), { year: 2026, filer: a.id, role: 'employee', split04: true });
    return v;
  }
  // 個人事業ノートの練習: ふつうの事業、売上が少ない事業、ふるさと納税と住宅ローン1年目がある事業（すべて架空）
  function shop() {
    const M = SN.model; const U = SN.util; const v = M.newVault();
    const a = M.addPerson(v, { label: 'わたし', name: '試験 一朗', relation: 'self', birthYear: 1980 });
    const b = M.addPerson(v, { label: '友だち（少額）', name: '試験 里子', relation: 'self', birthYear: 1992 });
    const c = M.addPerson(v, { label: '友だち（控除あり）', name: '試験 大地', relation: 'self', birthYear: 1975 });
    const biz = (inc, exp, note) => ({ year: 2026, income: inc.map(([account, amount], i) => ({ id: 'bi-' + i, account, amount })), expenses: exp.map(([account, amount], i) => ({ id: 'be-' + i, account, amount })), allocation_note: note || '', map: {} });
    const mk = (p, fn) => { const f = M.filing(v, 2026, p.id, true); f.profile.business = true; f.profile.salary = false; f.profile.medical = true; fn(f); return f; };
    mk(a, (f) => { f.business = biz([['売上', 3200000], ['雑収入', 8000]], [['通信費', 96000], ['地代家賃', 360000], ['外注費', 520000], ['消耗品費', 140000], ['旅費交通費', 72000], ['ソフトウェア利用料', 62000]], '家賃は仕事部屋の分として30%（架空の例）');
      f.socialIns = [M.socInsRecord({ kind: 'kokuho', how: 'direct', amount: 210000, note: '国民健康保険（口座振替）' })];
      f.documents = [M.docRecord({ kind: '売上・経費の記録（帳簿・明細ノートなど）', owner: a.id, issuer: '', form: 'paper', location: '' })]; });
    mk(b, (f) => { f.business = biz([['売上', 800000]], [['通信費', 36000], ['消耗品費', 48000], ['旅費交通費', 20000]], ''); });
    mk(c, (f) => { f.business = biz([['売上', 4800000]], [['仕入高', 1500000], ['地代家賃', 600000], ['水道光熱費', 120000], ['通信費', 84000], ['消耗品費', 90000]], '');
      f.furusato = [{ id: 'u-demoC1', city: 'あおぞら町（架空）', amount: 50000, onestop: false }, { id: 'u-demoC2', city: 'ひかり村（架空）', amount: 30000, onestop: false }]; f.housing = 'first';
      M.addMedical(v, 2026, c.id, { patient: c.id, payee: 'みどり市民病院（架空）', cats: ['treat'], paid: 180000, reimbursed: 0, date: '2026-09-02' }); });
    v.settings = Object.assign(M.defaultSettings(), { year: 2026, filer: a.id, role: 'business', split04: true });
    return v;
  }
  SN.demo = { build };
})(typeof globalThis !== 'undefined' ? globalThis : this);
