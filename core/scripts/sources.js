#!/usr/bin/env node
/* rules/<年>.json から SOURCES.md を作る（出典の一覧。npm run sources） */
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./paths.js'); const SN = P.SN; const root = P.ROOT;
const L = ['# 出典（SOURCES）', '', P.tool.name + 'の決まり・日付・振り分けは、すべて ' + (require('path').relative(P.ROOT, require('path').join(P.CORE, 'rules')).split(require('path').sep).join('/') || 'rules') + '/<年>.json に出典つきで書いてあります。この一覧はそこから自動で作っています（' + "'npm run sources'" + '）。', '「要確認」の物は、出典に書かれていない・はっきりしない点があるため、ノートでは判定せず確かめる先を示します。', ''];
for (const y of SN.rules.years()) {
  const rs = SN.rules.get(y);
  L.push('## ' + rs.label + '（' + y + '年分） — 確認日 ' + rs.verifiedOn, '', rs.note || '', '', '### 決まり', '', '| ID | 内容 | 状態 | 出典 |', '|---|---|---|---|');
  for (const r of rs.rules) L.push('| ' + r.id + ' | ' + r.title + (r.params ? '（' + Object.entries(r.params).map(([k, v]) => k + '=' + v).join(', ') + '）' : '') + ' | ' + (r.status === 'verified' ? '確認済み' : '要確認: ' + (r.unsure || '')) + ' | ' + r.sources.join(', ') + ' |');
  L.push('', '### 日付', '', '| ID | こと | 日付 | 種類 | 出典 |', '|---|---|---|---|---|');
  for (const d of rs.dates) L.push('| ' + d.id + ' | ' + d.title + ' | ' + (d.date ? d.date + (d.dateEnd ? '〜' + d.dateEnd : '') : '—') + ' | ' + d.kind + ' | ' + d.source + ' |');
  L.push('', '### 年末調整か確定申告か', '', '| ID | 行き先 | 出典 |', '|---|---|---|');
  for (const f of rs.flow) L.push('| ' + f.id + '（' + f.label + '） | ' + f.route + ' | ' + f.sources.join(', ') + ' |');
  if (rs.forms && rs.forms.some((f) => SN.tools.hasForm(f.id))) { L.push('', '### 国の様式（同梱かリンクか）', '', '| 様式 | 扱い | 理由 | 出典 |', '|---|---|---|---|'); for (const f of rs.forms.filter((x) => SN.tools.hasForm(x.id))) L.push('| ' + f.name + ' | ' + (f.kind === 'bundled' ? '加工して同梱' : 'リンクだけ') + ' | ' + f.why + ' | ' + f.source + ' |'); }
  if (rs.kcGuide) { L.push('', '### 作成コーナーの入力順ガイド', '', '基にした物: ' + rs.kcGuide.basisYear + '（' + rs.kcGuide.basis + '）。' + (rs.kcGuide.note || ''), '', '| 画面 | 出典 |', '|---|---|'); for (const sc of rs.kcGuide.screens) L.push('| ' + sc.title + ' | ' + (sc.source || rs.kcGuide.basis) + ' |'); }
  L.push('', '### 出典の一覧', '', '| キー | 題名 | URL | 確かめ方 |', '|---|---|---|---|');
  for (const [k, s] of Object.entries(rs.sources)) L.push('| ' + k + ' | ' + s.title + (s.asOf ? '（' + s.asOf + '）' : '') + ' | ' + s.url + ' | ' + (s.via || '国税庁などのページで直接') + ' |');
  L.push('');
}
if (P.tool.nta && SN.template) L.push('## 同梱している様式', '', '- 国税庁「医療費集計フォーム」Ver.3.1 と「セルフメディケーション税制の明細書」を加工して同梱（公共データ利用規約 第1.0版）。加工の内容は NOTICE.md。', '  - ' + SN.template.meta.source, '  - ' + SN.template.meta.file + '（取得 ' + SN.template.meta.retrievedOn + '、SHA-256 ' + SN.template.meta.originalSha256 + '）', '- 国税庁ホームページ 利用規約: https://www.nta.go.jp/chuijiko/copy.htm', '- 公共データ利用規約（第1.0版）: https://www.digital.go.jp/resources/open_data/public_data_license_v1.0', '');
fs.writeFileSync(path.join(root, 'SOURCES.md'), L.join('\n'));
console.log('書き出しました: SOURCES.md');
