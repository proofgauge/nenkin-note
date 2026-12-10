/* 3つの道具（申告ノート・医療費ノート・年末調整ノート）の違いを、ここ1か所にまとめる。
 * 計算・画面の部品・保存の形は3つで共通。どの道具のファイルも、ほかの道具で開ける（見せる画面だけが違う）。
 * ブラウザでは build.js が先頭に globalThis.SN_TOOL = '<道具>' を入れる。Node では SN.useTool(id) で切り替える。 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const COMMON_YOUGO = ['確定申告', '還付申告', '源泉徴収票', '収入', '所得', '控除', '確定申告書等作成コーナー', 'e-Tax', 'マイナポータル'];
  const TOOLS = {
    shinkoku: {
      id: 'shinkoku', name: '申告ノート', logo: '申', slug: 'shinkoku-note', version: '0.5.0', key: 'shinkoku-note.v1',
      what: 'どのノートを使えばいいか',
      intro: '確定申告の準備を、目的に合わせた5つのノートに分けました。このページで、あなたに合うノートが分かります。',
      roles: ['pension'],
      roleLabel: { pension: 'ノートを選ぶ' }, roleHelp: { pension: '' },
      tabs: ['home', 'settings'],
      tabLabel: { home: 'ノートを選ぶ' },
      chapters: [],
      forms: [],
      yougoIn: [],
      datesIn: [],
      nta: false
    },
    iryouhi: {
      id: 'iryouhi', name: '医療費ノート', logo: '医', slug: 'iryouhi-note', version: '0.1.2', key: 'iryouhi-note.v1',
      what: '医療費控除の準備',
      intro: '1年の医療費をまとめて、医療費控除の準備をするノートです。',
      roles: ['self', 'helper'],
      roleLabel: { self: '自分や家族の医療費をまとめる', helper: '親の医療費をまとめるのを手伝う' },
      roleHelp: { self: '領収書を入れると、医療費控除の数字と国の様式が出ます', helper: '親の領収書をまとめ、手伝う人用の手順書を出します' },
      tabs: ['home', 'medical', 'forms', 'kc', 'guides', 'tebiki', 'settings'],
      tabLabel: { kc: '作成コーナーの入力' },
      chapters: ['iryou', 'kc-medical', 'henko', 'yougo', 'karenda'],
      forms: ['iryou-shukei', 'selfmed-meisai', 'iryou-meisai'],
      yougoIn: COMMON_YOUGO.concat(['合計所得金額', '総所得金額等', '医療費控除', 'セルフメディケーション税制', '補填される金額', '年末調整']),
      datesIn: ['iryou-notice', 'mnp-iryou', 'receipts-keep', 'refund-start', 'filing-period'],
      nta: true
    },
    nenmatsu: {
      id: 'nenmatsu', name: '年末調整ノート', logo: '年', slug: 'nenmatsu-note', version: '0.1.2', key: 'nenmatsu-note.v1',
      what: '会社員の年末調整',
      intro: '会社員の年末調整で、勤務先に出す申告書と、そろえる証明書を確かめるノートです。',
      roles: ['employee'],
      roleLabel: { employee: '会社員' }, roleHelp: {},
      tabs: ['home', 'nencho', 'flow', 'schedule', 'tebiki', 'settings'],
      tabLabel: { flow: '確定申告も要る？', schedule: '期限' },
      chapters: ['nencho', 'henko', 'yougo', 'karenda'],
      forms: [],
      yougoIn: ['確定申告', '年末調整', '源泉徴収票', '源泉徴収税額', '収入', '所得', '合計所得金額', '控除', '基礎控除', '給与所得控除', '扶養控除', '特定扶養親族', '特定親族特別控除', '配偶者控除', '配偶者特別控除', '所得金額調整控除', '社会保険料控除', '生命保険料控除', '地震保険料控除', '医療費控除', 'ワンストップ特例', 'マイナポータル'],
      datesIn: ['salary-slip', 'life-ins', 'quake-ins', 'kokunen', 'housing-2nd', 'nencho-certs', 'nencho-submit', 'nencho-dec'],
      nta: false
    },
    fukugyo: {
      id: 'fukugyo', name: '副業ノート', logo: '副', slug: 'fukugyo-note', version: '0.1.0', key: 'fukugyo-note.v1',
      what: '会社員の副業の確定申告',
      intro: '会社員が副業の収入を得たときの確定申告を、手引きを見ながら8つの段で終わらせるノートです。ふるさと納税・住宅ローン控除・医療費もここで扱えます。',
      roles: ['employee'],
      roleLabel: { employee: '会社員（副業の収入がある）' },
      roleHelp: { employee: '給与の源泉徴収票と副業の収入を入れると、申告が要るか・何を出すかが分かります' },
      tabs: ['home', 'ippon', 'work', 'kojo', 'docs', 'kc', 'result', 'tebiki', 'schedule', 'settings'],
      tabLabel: { work: '給与と副業', kojo: '控除（医療費・ふるさと・住宅ローン）', docs: '書類', kc: '作成コーナー', result: '出したあと', schedule: '期限' },
      chapters: ['ippon-fukugyo', 'fk-shorui', 'fk-keihi', 'fk-jumin', 'fk-kojo', 'iryou', 'kc-medical', 'fk-nencho', 'fk-machigai', 'fk-faq', 'fk-soudan', 'henko', 'yougo', 'karenda'],
      forms: [],
      yougoOut: ['公的年金等控除', '公的年金等の源泉徴収票', '扶養親族等申告書', '特定扶養親族', '特定親族特別控除', '配偶者特別控除', '申告不要制度', '収支内訳書', '青色申告', '開業届', '棚卸高'],
      datesOut: ['nenkin-etax-reg', 'pension-slip', 'socins-notice', 'kaigyo-deadline', 'aoiro-deadline', 'iryou-notice', 'mnp-iryou'],
      nta: false
    },
    kojin: {
      id: 'kojin', name: '個人事業ノート', logo: '事', slug: 'kojin-jigyo-note', version: '0.1.0', key: 'kojin-jigyo-note.v1',
      what: '個人事業（白色申告）の確定申告',
      intro: '個人事業の人が、売上と経費をまとめて、白色申告の確定申告を8つの段で終わらせるノートです。収支内訳書の転記メモも作れます。',
      roles: ['business'],
      roleLabel: { business: '個人事業をしている（白色申告）' },
      roleHelp: { business: '売上と経費を入れると、収支内訳書の欄ごとの合計と、作成コーナーに入れる数字が出ます' },
      tabs: ['home', 'ippon', 'business', 'kojo', 'docs', 'kc', 'forms', 'result', 'tebiki', 'schedule', 'settings'],
      tabLabel: { business: '売上と経費', kojo: '控除（医療費・ふるさと・住宅ローン）', docs: '書類', kc: '作成コーナー', forms: '収支内訳書のメモ', result: '出したあと', schedule: '期限' },
      chapters: ['ippon-kojin', 'kj-shorui', 'kj-kaigyo', 'kc-business', 'jigyou', 'kj-keihi', 'kj-kojo', 'iryou', 'kc-medical', 'kj-machigai', 'kj-faq', 'kj-soudan', 'henko', 'yougo', 'karenda'],
      forms: ['shushi'],
      yougoOut: ['公的年金等控除', '公的年金等の源泉徴収票', '扶養親族等申告書', '特定扶養親族', '特定親族特別控除', '配偶者特別控除', '申告不要制度', '給与所得控除', '所得金額調整控除'],
      datesOut: ['nenkin-etax-reg', 'pension-slip', 'socins-notice', 'nencho-certs', 'nencho-submit', 'nencho-dec', 'salary-slip', 'kokunen', 'iryou-notice', 'mnp-iryou'],
      nta: false
    },
    nenkin: {
      id: 'nenkin', name: '年金ノート', logo: '金', slug: 'nenkin-note', version: '0.1.1', key: 'nenkin-note.v1',
      what: '年金をもらう人の確定申告',
      intro: '年金をもらう人（退職した年・働きながらの人も）の確定申告を、手引きを見ながら8つの段で終わらせるノートです。',
      roles: ['pension', 'helper'],
      roleLabel: { pension: '年金をもらっている（自分の分）', helper: '親の申告を手伝う' },
      roleHelp: { pension: '源泉徴収票を写すと、申告が要るか・何を出すかが分かります', helper: '親の書類と数字をまとめ、一緒に作成コーナーで作ります' },
      tabs: ['home', 'ippon', 'pension', 'work', 'docs', 'kc', 'result', 'tebiki', 'schedule', 'settings'],
      tabLabel: { docs: '書類', kc: '作成コーナー', result: '出したあと', schedule: '期限' },
      chapters: ['ippon-nenkin', 'nk-shorui', 'nk-taishoku', 'nk-shigoto', 'nk-fuyou', 'nk-hoken', 'iryou', 'kc-medical', 'nk-tetsudau', 'nk-machigai', 'nk-faq', 'nk-soudan', 'henko', 'yougo', 'karenda'],
      forms: [],
      yougoOut: ['特定扶養親族', '特定親族特別控除', 'セルフメディケーション税制', '収支内訳書', '青色申告', '白色申告', '開業届'],
      datesOut: ['nencho-certs', 'nencho-submit', 'nencho-dec', 'kaigyo-deadline', 'aoiro-deadline', 'housing-2nd', 'kokunen'],
      nta: false
    }
  };
  // その画面がどの道具にあるか（ほかの道具の画面へのリンクを押したときの案内に使う）
  const HOME_OF = { ippon: 'nenkin', work: 'fukugyo', kojo: 'fukugyo', medical: 'iryouhi', nencho: 'nenmatsu', pension: 'nenkin', business: 'kojin', docs: 'nenkin', result: 'nenkin', guides: 'iryouhi', forms: 'kojin', kc: 'nenkin', flow: 'nenmatsu', schedule: 'nenkin' };
  function useTool(id) { if (!TOOLS[id]) throw new Error('道具がありません: ' + id); SN.tool = TOOLS[id]; return SN.tool; }
  const T = () => SN.tool;
  function hasTab(tab) { return T().tabs.includes(tab); }
  function hasChapter(id) { return id === 'yomikata' || T().chapters.includes(id); }
  function hasForm(id) { return T().forms.includes(id); }
  function hasDate(id) { const t = T(); return t.datesIn ? t.datesIn.includes(id) : !(t.datesOut || []).includes(id); }
  function hasTerm(w) { const t = T(); return t.yougoIn ? t.yougoIn.includes(w) : !(t.yougoOut || []).includes(w); }
  function whereTab(tab) { if (hasTab(tab)) return null; const o = TOOLS[HOME_OF[tab] || 'shinkoku']; return o.id === T().id ? null : o; }
  // 道具の名前を「」で囲んで返す（本文用）
  function nm(id) { return '「' + TOOLS[id].name + '」'; }
  SN.TOOLS = TOOLS; SN.useTool = useTool;
  SN.tools = { hasTab, hasChapter, hasForm, hasDate, hasTerm, whereTab, nm, HOME_OF };
  useTool(G.SN_TOOL && TOOLS[G.SN_TOOL] ? G.SN_TOOL : 'shinkoku');
})(typeof globalThis !== 'undefined' ? globalThis : this);
