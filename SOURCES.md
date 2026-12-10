# 出典（SOURCES）

年金ノートの決まり・日付・振り分けは、すべて core/rules/<年>.json に出典つきで書いてあります。この一覧はそこから自動で作っています（'npm run sources'）。
「要確認」の物は、出典に書かれていない・はっきりしない点があるため、ノートでは判定せず確かめる先を示します。

## 令和8年分（2026年分） — 確認日 2026-12-09

令和8年分の確定申告書等作成コーナー・医療費集計フォームの新版は2027年1月以降に国税庁が公開します。公開後に見直します。

### 決まり

| ID | 内容 | 状態 | 出典 |
|---|---|---|---|
| M-001 | 医療費控除の額（floor=100000, lowIncomeLimit=2000000, lowIncomeRate=0.05, max=2000000） | 確認済み | NTA-1120 |
| M-002 | 補填される金額は、その給付の目的となった医療費が限度 | 確認済み | NTA-1120 |
| M-003 | セルフメディケーション税制は選択制で、医療費集計フォームは使えない | 確認済み | NTA-1120, NTA-SHUKEI |
| M-004 | 通院の交通費は公共交通機関が原則 | 確認済み | NTA-1122 |
| M-005 | おむつ代は医師の『おむつ使用証明書』が必要 | 確認済み | NTA-1122 |
| M-006 | 介護保険の居宅サービスは医療系などの部分が対象 | 確認済み | NTA-1127 |
| M-007 | 領収書の保管 | 要確認: 期限後に提出した場合の起点はこのツールでは判定しません。保管期限は『目安』として長めに表示します。 | NTA-1120, NTA-IRYOU-INPUT |
| M-008 | マイナポータルの医療費通知情報は、ファイルとして取り出せない | 確認済み | MYNA-4998, MYNA-4997, NTA-MNP |
| F-001 | 医療費集計フォーム Ver.3.1 の入力ルール（version=3.1, maxRows=995, nameMax=10, payeeMax=20, amountMax=999999999） | 確認済み | NTA-SHUKEI |
| P-001 | 公的年金等に係る確定申告不要制度（pensionMax=4000000, otherIncomeMax=200000） | 確認済み | NTA-FUYOU, NTA-R8-PENSION |
| P-002 | 還付申告は翌年1月1日から5年間 | 確認済み | NTA-2030 |
| P-003 | 公的年金には年末調整がない | 確認済み | NTA-KOUREI |
| P-004 | 公的年金等控除額と、年金の雑所得（tables=[object Object], otherIncomeColumns=10000000,20000000, example=[object Object]） | 確認済み | NTA-1600, NTA-ARAMASHI-NENKIN |
| P-005 | 総所得金額等（このノートで足し合わせる範囲） | 要確認: 株式・土地などの分離課税の所得、青色申告特別控除、損失の繰越しなどは入れていません。当てはまる人は作成コーナーの計算で確かめてください。 | NTA-1120, NTA-1600 |
| S-001 | セルフメディケーション税制の控除額（floor=12000, max=88000） | 確認済み | NTA-1129, NTA-1131 |
| B-001 | 収支内訳書（一般用）の欄（lines=1,①,売上（収入）金額,売上,売上高,売上金額,収入,事業収入,売上（収入）金額,2,②,家事消費,家事消費,自家消費,3,③,その他の収入,その他の収入,雑収入,雑収益,5,⑤,期首商品（製品）棚卸高,期首棚卸高,期首商品棚卸高,6,⑥,仕入金額（製品製造原価）,仕入,仕入高,仕入金額,製品製造原価,8,⑧,期末商品（製品）棚卸高,期末棚卸高,期末商品棚卸高,11,⑪,給料賃金,給料賃金,給料,給与,賃金,アルバイト代,12,⑫,外注工賃,外注工賃,外注費,外注,13,⑬,減価償却費,減価償却費,14,⑭,貸倒金,貸倒金,貸倒損失,15,⑮,地代家賃,地代家賃,家賃,地代,賃借料,16,⑯,利子割引料,利子割引料,支払利息,利息,i,イ,租税公課,租税公課,税金,印紙税,ro,ロ,荷造運賃,荷造運賃,送料,運賃,発送費,ha,ハ,水道光熱費,水道光熱費,光熱費,電気代,水道代,ガス代,ni,ニ,旅費交通費,旅費交通費,交通費,旅費,ho,ホ,通信費,通信費,電話代,インターネット代,he,ヘ,広告宣伝費,広告宣伝費,広告費,宣伝費,to,ト,接待交際費,接待交際費,交際費,接待費,chi,チ,損害保険料,損害保険料,保険料,ri,リ,修繕費,修繕費,修理代,nu,ヌ,消耗品費,消耗品費,消耗品,事務用品費,ru,ル,福利厚生費,福利厚生費,re,レ,雑費,雑費, freeSlots=ヲ,ワ,カ,ヨ,タ） | 確認済み | NTA-SHUSHI-FORM |
| N-001 | 基礎控除（令和8年分）（brackets=4890000,1040000,6550000,670000,23500000,620000,24000000,480000,24500000,320000,25000000,160000,,0, salaryOnly=6655556,1040000,8500000,670000,25450000,620000） | 確認済み | NTA-1199, NENCHO-R8-CHANGES |
| N-002 | 給与所得控除の最低額（令和8年分）（minimum=740000） | 確認済み | NTA-1410, NENCHO-R8-CHANGES |
| N-003 | 扶養親族などの所得の条件（令和8年分）（dependent=620000, dependentSalary=1360000, tokuteiMin=620000, tokuteiMax=1230000, spouseSpecialMax=1330000, student=890000） | 確認済み | NTA-1180, NENCHO-R8-CHANGES, NENCHO-R8-KOJO |
| N-004 | 特定親族特別控除（max=630000） | 確認済み | NTA-1177, NENCHO-R8-KOJO |
| N-005 | 年末調整の対象 | 確認済み | NTA-2665 |
| N-006 | 給与所得者で確定申告が必要な人 | 確認済み | NTA-1900, NTA-NENCHO-KAKUTEI |
| N-007 | 開業の届出と青色申告の申請 | 確認済み | NTA-2090, NTA-2070 |
| N-008 | 青色申告特別控除と白色の記帳 | 確認済み | NTA-2072, NTA-2080 |
| N-009 | 給与所得控除額と給与所得の金額（令和8年分）（table=2200000,fixed,740000,3600000,rate,0.3,80000,6600000,rate,0.2,440000,8500000,rate,0.1,1100000,,fixed,1950000, special=741000,zero,2191000,minus,740000,2193000,flat,1451000,2196000,flat,1453000,2200000,flat,1456000, round4000Below=6600000） | 要確認: 660万円未満は別表第五の表と1,000円未満の違いが出ることがあります。源泉徴収票の「給与所得控除後の金額」が書いてあればそれが正しい額です。 | NTA-1410, NENCHO-R8-CHANGES |
| P-006 | 所得金額調整控除（給与と年金の両方がある人）（cap=100000, base=100000） | 確認済み | KC-CHOSEI, NTA-1411 |
| P-007 | 公的年金等に係る申告不要制度の3つの条件（pensionMax=4000000, otherIncomeMax=200000） | 確認済み | KC-FUYOU-SEIDO, NTA-1600 |
| P-008 | 家内労働者等の必要経費の最低保障（令和8年分は69万円）（minimum=690000, withSalaryNone=true） | 要確認: 案内の本文は令和7年分（65万円）。令和8年分は最低額を69万円に読み替えて計算しているので、令和8年分の案内で確かめる | NENCHO-R8-CHANGES, KC-SILVER, KC-KANAI, KC-KANAI-NYURYOKU |
| K-001 | 給与所得者が確定申告をしなければならない場合（副業など）（salaryMax=20000000, otherIncomeMax=200000, selfMax=1500000） | 確認済み | NTA-1900, KC-KYUYO-HITSUYO |
| K-002 | ふるさと納税: ワンストップ特例と寄附金控除（maxCities=5, floor=2000, limitRate=0.4, deadlineMonthDay=01-10） | 要確認: 期限の1月10日は自治体の案内で確かめる。住民税の控除額はこのノートでは計算しない | NTA-1155, SOUMU-FURU-NAGARE, KC-FURU-NYURYOKU, FURU-1007 |
| K-003 | 住宅ローン控除（1年目）の確定申告と必要書類（） | 要確認: 控除の要件・限度額は住宅の種類と入居年で違う。作成コーナーの入力と国税庁の案内で確かめる | NTA-1211-1, NTA-KURASHI-HOME, KC-JUTAKU, NTA-1210 |
| K-004 | 業務に係る雑所得の書類の保存（recordMin=3000000, years=5） | 確認済み | NTA-2080-COPY, KC-SHIRO-KICHO |
| K-005 | 副業分の住民税の徴収方法（） | 要確認: 例外の扱いは市区町村ごとに違う | KC-JUMIN-CHOSHU, ETAX-FAQ-JUMIN, CITY-FUTSU-BUNKYO, NTA-TEBIKI-JUMIN |
| K-006 | 事業所得と業務に係る雑所得の区分（ref=3000000） | 要確認: 通達の本文を直接確認できていない（検索の要約）。国税庁の案内で確かめる | NTA-ZATSU-KUBUN, KC-JIGYO, KC-ZATSU-KEISAN |

### 日付

| ID | こと | 日付 | 種類 | 出典 |
|---|---|---|---|---|
| refund-start | 還付申告（税金が戻るだけの申告）を出せるようになる | 2027-01-01 | 公式 | NTA-2030 |
| nenkin-etax-reg | ねんきんネットで源泉徴収票の『電子送付』を登録しておく（マイナポータル連携で自動入力したい人） | 2027-01-08 | 目安 | NTA-MNP |
| pension-slip | 公的年金等の源泉徴収票が届く | 2027-01-31 | 目安 | SHOTOKU-226 |
| salary-slip | 給与の源泉徴収票が届く | 2027-01-31 | 目安 | SHOTOKU-226 |
| socins-notice | 介護保険料・後期高齢者医療保険料・国民健康保険料の『納付済額』の通知 | — | 要確認 | NTA-1130 |
| iryou-notice | 健康保険の『医療費のお知らせ』（医療費通知） | — | 要確認 | NTA-IRYOU-INPUT |
| mnp-iryou | マイナポータルで1年分の医療費通知情報が取れるようになる | 2027-02-09 | 公式 | NTA-MNP |
| filing-period | 令和8年分の確定申告の期間（相談と受付） | 2027-02-16〜2027-03-15 | 公式 | NTA-KAIJO |
| life-ins | 生命保険料控除証明書が届く（年末調整・確定申告用） | 2026-10-20 | 目安 | INS-DATES |
| quake-ins | 地震保険料控除証明書が届く | 2026-10-15 | 目安 | INS-DATES |
| kokunen | 国民年金保険料の控除証明書が届く | 2026-11-05 | 目安 | NENKIN-KOJO |
| housing-2nd | 住宅ローン控除（2年目以降）の申告書が税務署から届く | 2026-11-20 | 目安 | NTA-NENCHO-FORMS |
| receipts-keep | 令和8年分の医療費の領収書を保管しておく期間のめやす | 2032-03-15 | 目安 | NTA-1120 |
| nencho-certs | 年末調整に使う控除証明書（生命保険・地震保険・国民年金など）が届きそろう | 2026-11-10 | 目安 | NENCHO-R8-KOJO |
| nencho-submit | 年末調整の申告書を勤務先へ出す | — | 要確認 | NENCHO-R8 |
| nencho-dec | 年末調整（その年最後の給与などで1年分の税金を精算） | 2026-12-01〜2026-12-31 | 目安 | NENCHO-R8-CHANGES |
| kaigyo-deadline | 令和8年に開業した人の開業届（個人事業の開廃業等届出書）の期限 | 2027-03-15 | 公式 | NTA-2090 |
| aoiro-deadline | 令和9年分から青色申告にしたい人の申請（青色申告承認申請書）の期限 | 2027-03-15 | 公式 | NTA-2090 |
| onestop-deadline | ふるさと納税のワンストップ特例の申請書が、寄附先の自治体に届く期限 | 2027-01-10 | 目安 | FURU-1007 |
| furusato-cert | ふるさと納税の寄附金受領証明書が届く（確定申告に使う） | — | 要確認 | SOUMU-FURU-NAGARE |
| housing-loan-cert | 住宅ローンの年末残高等証明書が金融機関から届く（1年目は確定申告に使う） | — | 要確認 | NTA-1211-1 |

### 年末調整か確定申告か

| ID | 行き先 | 出典 |
|---|---|---|
| iryou（医療費控除） | kakutei | NTA-NENCHO-KAKUTEI, NTA-1120 |
| furusato（ふるさと納税（寄附金控除）） | depends | NTA-1155 |
| housing1（住宅ローン控除（1年目）） | kakutei | NTA-1210, NTA-NENCHO-FORMS |
| housing2（住宅ローン控除（2年目以降）） | nencho | NTA-NENCHO-FORMS |
| hoken（生命保険料・地震保険料・社会保険料・小規模企業共済等掛金（iDeCoなど）） | nencho | NTA-1140, NTA-1145, NTA-1130 |
| fuyou（配偶者・扶養・障害者などの控除） | nencho | NTA-NENCHO-FORMS |
| other20（給与の収入が2,000万円を超える／給与以外の所得が20万円を超える など） | kakutei | NTA-1900 |
| pension（公的年金（年末調整はありません）） | pension | NTA-KOUREI, NTA-FUYOU |

### 作成コーナーの入力順ガイド

基にした物: 令和7年分（NTA-R7-NENKIN-GUIDE）。令和8年分の作成コーナーは2027年1月以降に公開されます。画面の名前や順番が変わることがあります。

| 画面 | 出典 |
|---|---|
| 作成開始 | NTA-R7-NENKIN-GUIDE |
| 「申告する所得の選択等」画面 | NTA-R7-NENKIN-GUIDE |
| 「収入・所得の入力」画面 | NTA-R7-NENKIN-GUIDE |
| 「公的年金等の入力」画面 | NTA-R7-NENKIN-GUIDE |
| 「控除の入力（1/2）」画面 | NTA-R7-NENKIN-GUIDE |
| 「控除の入力（2/2）」画面 | NTA-R7-NENKIN-GUIDE |
| 「計算結果の確認」画面 | NTA-R7-NENKIN-GUIDE |
| 「財産債務調書、住民税等に関する事項」画面 | NTA-R7-NENKIN-GUIDE |
| 「基本情報の入力」画面 | NTA-R7-NENKIN-GUIDE |
| 「マイナンバーの入力」画面 | NTA-R7-NENKIN-GUIDE |
| 送信または印刷 | NTA-R7-NENKIN-GUIDE |

### 出典の一覧

| キー | 題名 | URL | 確かめ方 |
|---|---|---|---|
| NTA-1120 | No.1120 医療費を支払ったとき（医療費控除）（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1120.htm | 国税庁などのページで直接 |
| NTA-1122 | No.1122 医療費控除の対象となる医療費（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1122.htm | 国税庁などのページで直接 |
| NTA-1127 | No.1127 医療費控除の対象となる介護保険制度下での居宅サービス等の対価 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1127.htm | 国税庁などのページで直接 |
| NTA-1130 | No.1130 社会保険料控除（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1130.htm | 国税庁などのページで直接 |
| NTA-2030 | No.2030 還付申告（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2030.htm | 国税庁などのページで直接 |
| NTA-1155 | No.1155 ふるさと納税（寄附金控除） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1155.htm | 国税庁などのページで直接 |
| NTA-1210 | No.1210 マイホームの取得等と所得税の税額控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1210.htm | 国税庁などのページで直接 |
| NTA-1900 | No.1900 給与所得者で確定申告が必要な人 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1900.htm | 国税庁などのページで直接 |
| NTA-1140 | No.1140 生命保険料控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1140.htm | 国税庁などのページで直接 |
| NTA-1145 | No.1145 地震保険料控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1145.htm | 国税庁などのページで直接 |
| NTA-NENCHO-KAKUTEI | 年末調整のしかた 第13 給与所得者の確定申告（令和8年版） | https://www.nta.go.jp/publication/pamph/gensen/aramashi2026/pdf/15.pdf | 国税庁などのページで直接 |
| NTA-NENCHO-FORMS | 各種申告書・記載例（扶養控除等申告書など） | https://www.nta.go.jp/users/gensen/nencho/shinkokusyo/ | 国税庁などのページで直接 |
| NTA-KOUREI | 高齢者と税（年金と税） | https://www.nta.go.jp/publication/pamph/koho/kurashi/html/03_1.htm | 国税庁などのページで直接 |
| NTA-FUYOU | 公的年金等に係る申告不要制度について（確定申告書等作成コーナー） | https://www.keisan.nta.go.jp/r1yokuaru/cat2/cat21/cat214/cid049.html | 国税庁などのページで直接 |
| NTA-R8-PENSION | 公的年金等を受給されている方へ（令和8年分） | https://www.nta.go.jp/publication/pamph/koho/campaign/r8/Dec/02.htm | 国税庁などのページで直接 |
| NTA-IRYOU-INPUT | 入力方法の選択（医療費控除）（確定申告書等作成コーナー） | https://www.keisan.nta.go.jp/r7yokuaru/ocat2/ocat22/cid102.html | 国税庁などのページで直接 |
| NTA-SHUKEI | 医療費集計フォームのダウンロード（令和8年分 確定申告特集） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tokushu/keisubetsu/iryou-shuukei.htm | 国税庁などのページで直接 |
| NTA-IRYOU-TOKUSHU | 医療費控除を受ける方へ（令和8年分 確定申告特集） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tokushu/keisubetsu/iryou-koujo.htm | 国税庁などのページで直接 |
| NTA-MNP | マイナポータルと連携した所得税確定申告手続 | https://www.nta.go.jp/taxes/tetsuzuki/mynumberinfo/mnp_junbi/kakutei.htm | 国税庁などのページで直接 |
| NTA-KAIJO | 令和8年分確定申告期の確定申告会場のお知らせ | https://www.nta.go.jp/information/other/data/r08/kakushin_kaijo/index.htm | 国税庁などのページで直接 |
| NTA-PC-GUIDE | パソコンご利用ガイド 確定申告書等作成コーナー（令和7年分） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/kakutei/pdf/r07/sakukonatebiki/pc.pdf | 国税庁などのページで直接 |
| NTA-PREV-DATA | 昨年作成コーナーを利用した際に保存したデータを利用する方法 | https://www.keisan.nta.go.jp/r6yokuaru/cat1/cat15/cid119.html | 国税庁などのページで直接 |
| ETAX-PIN | マイナンバーカードのパスワードはコンビニ等で初期化できます（e-Tax） | https://www.e-tax.nta.go.jp/topics/2025/topics_20250226.htm | 国税庁などのページで直接 |
| NTA-GENSEN-FAQ | 源泉所得税関係に関するFAQ（マイナンバー） | https://www.nta.go.jp/taxes/tetsuzuki/mynumberinfo/FAQ/gensen_qa.htm | 国税庁などのページで直接 |
| NENKIN-MNP | 確定申告・年末調整に必要な通知書をマイナポータルで受け取る（日本年金機構） | https://www.nenkin.go.jp/denshibenri_kojin/denshisofu_kojin/mynaportal.html | 国税庁などのページで直接 |
| NENKIN-KOJO | 控除証明書の送付時期はいつですか（日本年金機構） | https://www.nenkin.go.jp/section/faq/kokunen/seido/kojoshomei/20141031-02.html | 国税庁などのページで直接 |
| MYNA-4998 | 医療費通知情報データ（XMLファイル）はどのように取得できますか（マイナポータル） | https://faq.myna.go.jp/faq/show/4998?category_id=200&site_domain=default | 国税庁などのページで直接 |
| MYNA-4997 | 画面やPDFの医療費通知情報を医療費控除の添付書類として使えるか（マイナポータル） | https://faq.myna.go.jp/faq/show/4997?category_id=18&site_domain=default | 国税庁などのページで直接 |
| MYNA-7116 | マイナポータル連携で家族の医療費通知情報を取得する方法（マイナポータル） | https://faq.myna.go.jp/faq/show/7116?category_id=8&site_domain=default | 国税庁などのページで直接 |
| SHOTOKU-226 | 所得税法 第226条（源泉徴収票）e-Gov法令検索 | https://laws.e-gov.go.jp/law/340AC0000000033 | 国税庁などのページで直接 |
| GUIDE-OYA | 親の確定申告を子どもが代わりに頼むとき（小松公認会計士・税理士事務所、令和8年10月28日） | https://komatsu-taxoffice.com/blog/article-oya-kakutei-shinkoku-dairi.html | 国税庁などのページで直接 |
| INS-DATES | 保険料控除証明書はいつ届く？（民間の解説・目安） | https://nen-cho.com/guide/koujo-shoumeisho/ | 国税庁などのページで直接 |
| NTA-1600 | No.1600 公的年金等の課税関係（国税庁タックスアンサー）（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1600.htm | 国税庁などのページで直接 |
| NTA-ARAMASHI-NENKIN | 源泉徴収のあらまし（令和8年版）第4 公的年金等の源泉徴収事務（公的年金等控除額の表） | https://www.nta.go.jp/publication/pamph/gensen/aramashi2026/pdf/06.pdf | 国税庁などのページで直接 |
| NTA-1129 | No.1129 特定一般用医薬品等購入費を支払ったとき（セルフメディケーション税制）（令和8年4月1日現在法令等） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1129.htm | 国税庁などのページで直接 |
| NTA-1131 | No.1131 セルフメディケーション税制と通常の医療費控除との選択適用 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1131.htm | 国税庁などのページで直接 |
| NTA-YOSHIKI-R07 | 確定申告書等の様式・手引き等（令和7年分） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/syotoku/r07.htm | 国税庁などのページで直接 |
| NTA-SELFMED-FORM | セルフメディケーション税制の明細書（様式） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/yoshiki/016.pdf | 国税庁などのページで直接 |
| NTA-SHUSHI-FORM | 収支内訳書（一般用）【令和5年分以降用】（様式） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/yoshiki/01/shinkokusho/pdf/r07/05.pdf | 国税庁などのページで直接 |
| NTA-SHUSHI-KC | 確定申告書等作成コーナーで収支内訳書が作れます（令和7年分の案内） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tebiki/2025/pdf/034.pdf | 国税庁などのページで直接 |
| NTA-R7-NENKIN-GUIDE | 所得が「年金のみ」の方の場合の確定申告書作成の入力例（確定申告書等作成コーナー、令和7年分） | https://www.keisan.nta.go.jp/r7/tebiki/syotoku/r7syotoku01.pdf | 国税庁などのページで直接 |
| NTA-COPY | 国税庁 利用規約・免責事項・著作権（公共データ利用規約 第1.0版に準拠） | https://www.nta.go.jp/chuijiko/copy.htm | 国税庁などのページで直接 |
| EGOV-MYNUMBER-CD | 個人番号、個人番号カード、特定個人情報の提供等に関する命令 第5条（検査用数字を算出する算式）e-Gov法令検索 | https://laws.e-gov.go.jp/law/426M60000008085 | 国税庁などのページで直接 |
| NTA-1199 | No.1199 基礎控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1199.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1410 | No.1410 給与所得控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1410.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1177 | No.1177 特定親族特別控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1177.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1180 | No.1180 扶養控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1180.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1191 | No.1191 配偶者控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1191.htm | web.archive.org の写し（2026-12-06）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1195 | No.1195 配偶者特別控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1195.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-1411 | No.1411 所得金額調整控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1411.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-2090 | No.2090 新たに事業を始めたときの届出など | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2090.htm | web.archive.org の写し（2026-08-20）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-2070 | No.2070 青色申告制度 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2070.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-2072 | No.2072 青色申告特別控除 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2072.htm | web.archive.org の写し（2026-12-03）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-2080 | No.2080 白色申告者の記帳・帳簿等保存制度 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2080.htm | web.archive.org の写し（2026-10-27）で確認。国税庁サイトが確認時に応答しなかったため |
| NTA-2665 | No.2665 年末調整の対象となる人 | https://www.nta.go.jp/taxes/shiraberu/taxanswer/gensen/2665.htm | web.archive.org の写し（2026-12-08）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-R8 | 令和8年分 年末調整のしかた（目次・各種申告書の記載例） | https://www.nta.go.jp/publication/pamph/gensen/nencho2026/01.htm | web.archive.org の写し（2026-12-08）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-R8-CHANGES | 令和8年分 年末調整のしかた Ⅰ 昨年と比べて変わった点（基礎控除の引上げ等） | https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/102.pdf | web.archive.org の写し（2026-12-08）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-R8-KOJO | 令和8年分 各種控除について（給与所得者用） | https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/302.pdf | web.archive.org の写し（2026-11-10）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-R8-CHUI | 年末調整を受ける際の注意事項（令和8年分） | https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/303.pdf | web.archive.org の写し（2026-12-04）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-R8-KISO-REI | 令和8年分 給与所得者の基礎控除申告書兼配偶者控除等申告書兼特定親族特別控除申告書兼所得金額調整控除申告書の記載例 | https://www.nta.go.jp/publication/pamph/gensen/nencho2026/pdf/305.pdf | web.archive.org の写し（2026-12-05）で確認。国税庁サイトが確認時に応答しなかったため |
| NENCHO-TOP | 年末調整がよくわかるページ（令和8年分） | https://www.nta.go.jp/users/gensen/nencho/index.htm | web.archive.org の写し（2026-12-08）で確認。国税庁サイトが確認時に応答しなかったため |
| KISO-R8-QA | 令和8年度税制改正（所得税の基礎控除の引上げ等関係）Q&A（令和8年5月） | https://www.nta.go.jp/users/gensen/2026kiso/pdf/0026005-024.pdf | web.archive.org の写し（2026-11-24）で確認。国税庁サイトが確認時に応答しなかったため |
| KC-R7-BIZ | 決算書・収支内訳書を作成した後に所得税の確定申告書を作成する場合の操作手順（確定申告書等作成コーナー、令和7年分） | https://www.keisan.nta.go.jp/r7/tebiki/syotoku/r7syotoku02.pdf | 国税庁などのページで直接 |
| KC-R7-SHUSHI | 収支内訳書作成（白色申告）編 操作手順（確定申告書等作成コーナー、令和7年分） | https://www.keisan.nta.go.jp/r7/tebiki/kessan/r7kessan02.pdf | 国税庁などのページで直接 |
| KC-R7-AO | 決算書作成（青色申告）編 操作手順（確定申告書等作成コーナー、令和7年分） | https://www.keisan.nta.go.jp/r7/tebiki/kessan/r7kessan01.pdf | 国税庁などのページで直接 |
| NTA-1910 | No.1910 中途退職で年末調整を受けていないとき | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1910.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す |
| NTA-1420 | No.1420 退職金を受け取ったとき（退職所得） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1420.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す |
| NTA-TEBIKI-NOFU | 納付の方法（令和7年分 確定申告の手引き） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tebiki/2025/02/2_04.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す |
| NTA-TEBIKI-TEISHUTSU | 申告書の提出方法（令和7年分 確定申告の手引き） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tebiki/2025/02/2_03.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す |
| NTA-QA-KANPU | 確定申告期に多いお問合せ事項Q&A【税金の還付】 | https://www.nta.go.jp/taxes/shiraberu/shinkoku/qa/11.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す |
| NTA-SOUDAN | 税についての相談窓口 | https://www.nta.go.jp/taxes/shiraberu/shirabekata/9200.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す（要約のみ。番号の選び方は要確認） |
| NTA-TEBIKI-JUMIN | お知らせ（公的年金等の申告不要と住民税の申告。令和7年分 確定申告の手引き） | https://www.nta.go.jp/taxes/shiraberu/shinkoku/tebiki/2025/01/1_12.htm | 検索エンジンが保持していた本文の写しで確認（2026-12-10）。国税庁サイトが2026年12月9日から一時停止中のため。再開後に確かめ直す（要約のみ） |
| KC-FUYOU-SEIDO | 公的年金等に係る申告不要制度について（確定申告書等作成コーナー よくある質問） | https://www.keisan.nta.go.jp/r6yokuaru_sp/scat2/scat21/scat214/scid094.html | 国税庁などのページで直接 |
| KC-CHOSEI | 所得金額調整控除とは（確定申告書等作成コーナー よくある質問） | https://www.keisan.nta.go.jp/r6yokuaru_sp/socat1/scid0224.html | 国税庁などのページで直接 |
| KC-KYUYO | 給料、賃金、賞与などの収入がある場合（作成コーナー よくある質問、令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru/cat2/cat21/cat21e/cid443.html | 国税庁などのページで直接 |
| KC-TAISHOKU | 退職金の収入がある場合（作成コーナー よくある質問、令和6年分） | https://www.keisan.nta.go.jp/r6yokuaru/cat2/cat21/cat21e/cid458.html | 国税庁などのページで直接 |
| KC-SILVER | 業務に該当しますか（作成コーナー よくある質問、令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/socat2/socat21/scid218.html | 国税庁などのページで直接 |
| KC-ZATSU-GYOMU | 雑所得（業務）とは（作成コーナー よくある質問、令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru/kessansyo/sonota/cid029.html | 国税庁などのページで直接 |
| KC-KAIGO | 妻の公的年金から特別徴収される介護保険料などの社会保険料（作成コーナー よくある質問、令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru/cat2/cat22/cat222/cid039.html | 国税庁などのページで直接 |
| KC-KOUKI | 後期高齢者医療制度の保険料に係る社会保険料控除（作成コーナー よくある質問、令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru/cat2/cat22/cat222/cid040.html | 国税庁などのページで直接 |
| KC-ETAX-SEND | e-Tax送信を行う方法（作成コーナー よくある質問） | https://www.keisan.nta.go.jp/r1yokuaru/ocat1/cid436.html | 国税庁などのページで直接 |
| KC-DAIRI | 代理送信を行う方法（マイナンバーカード）（作成コーナー よくある質問、令和6年分） | https://www.keisan.nta.go.jp/r6yokuaru_sp/zoyokobetu/scid2090.html | 国税庁などのページで直接 |
| NENKIN-GENSEN-MIKATA | 令和7年分 公的年金等の源泉徴収票（見方の説明）（日本年金機構） | https://www.nenkin.go.jp/service/jukyu/tuutisyo/gensen/20251223.html | 国税庁などのページで直接 |
| NENKIN-GENSEN-LOST | 公的年金等の源泉徴収票をなくしたとき（日本年金機構） | https://www.nenkin.go.jp/service/jukyu/tetsuduki/rourei/jukyu/20140421-29.html | 国税庁などのページで直接 |
| NENKIN-FUYOU | 令和9年分「公的年金等の受給者の扶養親族等申告書」の紙の提出方法（日本年金機構） | https://www.nenkin.go.jp/service/jukyu/tetsuduki/rourei/jukyu/fuyo/2027fuyoukami.html | 国税庁などのページで直接 |
| NENKIN-FUYOU-FAQ | 扶養親族等申告書が送付されてきたが、必ず提出は必要か（日本年金機構 Q&A） | https://www.nenkin.go.jp/section/faq/jukyu/jukyushatodoke/rourei/fuyoushinkoku/teishutsu/20140421-01.html | 国税庁などのページで直接 |
| KC-KYUYO-HITSUYO | 【作成コーナー】給与所得者で確定申告が必要な人とは（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat213/scid1534.html | 国税庁などのページで直接 |
| KC-KYUYO-MIKAN | 【作成コーナー】年末調整未済の方が源泉徴収票に記載された控除を入力する方法（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat213/scid1535.html | 国税庁などのページで直接 |
| KC-KYUYO-ARU | 【作成コーナー】給料、賃金、賞与などの収入がある場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat21e/scid002.html | 国税庁などのページで直接 |
| KC-NET-TORIHIKI | 【作成コーナー】ネットオークションやフリーマーケットアプリなどを利用した個人取引による収入がある場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat21e/scid1517.html | 国税庁などのページで直接 |
| KC-GENKOU | 【作成コーナー】原稿料、講演料、印税、放送出演料などの収入がある場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat21e/scid1514.html | 国税庁などのページで直接 |
| KC-ZATSU | 【作成コーナー】雑所得とは（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat214/scid1537.html | 国税庁などのページで直接 |
| KC-ZATSU-KEISAN | 【作成コーナー】雑所得の計算方法（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat214/scid1538.html | 国税庁などのページで直接 |
| KC-KANAI | 【作成コーナー】家内労働者等の必要経費の特例（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat214/scid1544.html | 国税庁などのページで直接 |
| KC-KANAI-NYURYOKU | 【作成コーナー】家内労働者等の必要経費の特例の適用を受けるための入力方法（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat214/scid2506.html | 国税庁などのページで直接 |
| KC-JUTAKU | 【作成コーナー】住宅をローンで購入した場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat22/cat22d/scid1573.html | 国税庁などのページで直接 |
| KC-IRYO-NYURYOKU | 【作成コーナー】医療費や医薬品の購入費を支払った場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat22/cat22d/scid1564.html | 国税庁などのページで直接 |
| KC-FURU-NYURYOKU | 【作成コーナー】ふるさと納税をした場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat22/cat22d/scid1572.html | 国税庁などのページで直接 |
| KC-FURU-TOKUSAN | 【作成コーナー】ふるさと納税の謝礼として特産品を受け取った場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat21e/scid1509.html | 国税庁などのページで直接 |
| KC-JUMIN-ZEI | 【作成コーナー】市町村民税・都道府県民税を支払った場合（控除の対象にならない）（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat22/cat22d/scid1574.html | 国税庁などのページで直接 |
| KC-MACHIGAI | 【作成コーナー】申告の内容を間違えていた場合の手続（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat20/scid053.html | 国税庁などのページで直接 |
| KC-JIGYO | 【作成コーナー】事業所得とは（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat210/scid1521.html | 国税庁などのページで直接 |
| KC-JIGYO-KEISAN | 【作成コーナー】事業所得の計算方法（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/cat2/cat21/cat210/scid1522.html | 国税庁などのページで直接 |
| KC-SHIRO-KICHO | 【作成コーナー】白色申告者の記帳・帳簿等保存制度（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/aoiroshinkoku/sonota/scid1772.html | 国税庁などのページで直接 |
| KC-SHUSHI-2 | 【作成コーナー】2つ以上の収支内訳書を作成する場合（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/aoiroshinkoku/sonota/scid1774.html | 国税庁などのページで直接 |
| KC-JUMIN-CHOSHU | 【作成コーナー】住民税の徴収方法の選択（令和７年分申告）（令和7年分） | https://www.keisan.nta.go.jp/r7yokuaru_sp/socat1/scid0144.html | 検索結果に載った本文で確認（ページ自体は直接開いていません） |
| ETAX-FAQ-JUMIN | e-Tax・作成コーナー よくある質問「作成コーナーで『住民税等に関する事項』を入力したい」 | https://www.e-tax.nta.go.jp/toiawase/faq/nyuryoku/21.htm | 検索結果に載った本文で確認 |
| SOUMU-FURU-NAGARE | 総務省 ふるさと納税の流れ（ワンストップ特例は確定申告が不要な給与所得者等で5団体以内） | https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/furusato/mechanism/procedure.html | 検索結果に載った本文で確認 |
| FURU-1007 | ワンストップ特例申請書の提出期限は寄附の翌年1月10日必着（自治体の案内の一例） | https://www.city.kagoshima.lg.jp/faq-kurashi/shiminzei/q169.html | 検索結果に載った本文で確認（自治体の案内） |
| NTA-1211-1 | No.1211-1 住宅の新築等をし、令和4年以降に居住の用に供した場合（住宅借入金等特別控除） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1211-1.htm | 検索結果に載った本文で確認（国税庁は503） |
| NTA-KURASHI-HOME | 国税庁 暮らしの税情報「マイホームを持ったとき」（確定申告の際に必要な書類） | https://www.nta.go.jp/publication/pamph/koho/kurashi/html/05_1.htm | 検索結果に載った本文で確認（国税庁は503） |
| NTA-2080-COPY | No.2080 白色申告者の記帳・帳簿等保存制度（業務に係る雑所得は前々年の収入が300万円を超えると書類を5年保存） | https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/2080.htm | 検索結果に載った本文で確認（国税庁は503） |
| NTA-ZATSU-KUBUN | 所得税基本通達の一部改正（事業所得と業務に係る雑所得の区分。令和4年10月） | https://www.nta.go.jp/law/tsutatsu/kihon/shotoku/kaisei/221007/pdf/02.pdf | 検索結果の要約で確認（本文は読んでいません） |
| CITY-JUMIN-SAITAMA | さいたま市「副業の所得が20万円以下の場合でも申告は必要ですか？」（市の案内の一例。住民税は20万円以下でも原則申告） | https://www.city.saitama.lg.jp/001/153/004/002/001/002/p094059.html | 検索結果に載った本文で確認（市の案内の一例。住んでいる市区町村で確かめる） |
| CITY-FUTSU-BUNKYO | 文京区「副業がある場合の徴収方法について」（第二表の「自分で納付」。例外あり） | https://www.city.bunkyo.lg.jp/b008/p000363.html | 検索結果に載った本文で確認（区の案内の一例） |
