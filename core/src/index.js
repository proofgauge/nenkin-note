/* Node 用の読み込み口（テスト・スクリプト用）。ブラウザでは build.js が同じファイルを1つのHTMLに埋め込む */
'use strict';
const path = require('path');
const fs = require('fs');
const ORDER = ['tool', 'util', 'zip', 'guard', 'xlsx', 'rules', 'model', 'medical', 'importer', 'tax', 'ocr', 'steps', 'forms', 'history', 'checklist', 'flow', 'guides', 'tebiki', 'kojo', 'nenkin', 'fukugyo', 'kojin', 'guide-nenkin', 'guide-fukugyo', 'guide-kojin', 'demo'];
for (const m of ORDER) require(path.join(__dirname, m + '.js'));
const SN = globalThis.SN;
const rulesDir = path.join(__dirname, '..', 'rules');
for (const f of fs.readdirSync(rulesDir).filter((x) => /^\d{4}\.json$/.test(x)).sort()) SN.rules.register(JSON.parse(fs.readFileSync(path.join(rulesDir, f), 'utf8')));
// 国税庁の様式（加工物）は、医療費ノートの core にだけある
const tdir = path.join(__dirname, '..', 'templates');
if (fs.existsSync(path.join(tdir, 'iryouhi_form_v3.1.json'))) {
  SN.template = JSON.parse(fs.readFileSync(path.join(tdir, 'iryouhi_form_v3.1.json'), 'utf8'));
  SN.assets = { selfmed: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(tdir, 'selfmed_meisai_r04.jpg')).toString('base64') };
}
SN.ORDER = ORDER;
module.exports = SN;
