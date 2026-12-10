#!/usr/bin/env node
/* app/template.html に CSS・JS・規則ファイル・医療費集計フォームのひな形を埋め込み、1ファイルで動く site/shinkoku-note.html を作る（ネットワーク不要・依存なし） */
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./paths.js'); const root = P.CORE; const tool = P.tool;
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const SRC = ['src/tool.js', 'src/util.js', 'src/zip.js', 'src/guard.js', 'src/xlsx.js', 'src/rules.js', 'src/model.js', 'src/medical.js', 'src/importer.js', 'src/tax.js', 'src/ocr.js', 'src/steps.js', 'src/forms.js', 'src/history.js', 'src/checklist.js', 'src/flow.js', 'src/guides.js', 'src/tebiki.js', 'src/kojo.js', 'src/nenkin.js', 'src/fukugyo.js', 'src/kojin.js', 'src/guide-nenkin.js', 'src/guide-fukugyo.js', 'src/guide-kojin.js', 'src/demo.js'];
const APP = fs.readdirSync(path.join(root, 'app')).filter((x) => /^app\d*\.js$/.test(x)).sort((a, b) => (parseInt(a.slice(3)) || 1) - (parseInt(b.slice(3)) || 1)).map((x) => 'app/' + x);
const safe = (s) => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const rules = fs.readdirSync(path.join(root, 'rules')).filter((x) => /^\d{4}\.json$/.test(x)).sort();
// 画面の上に出す「令和8年分（2026年分）対応」（いちばん新しい規則ファイルから）
const LAST = JSON.parse(fs.readFileSync(path.join(root, 'rules', rules[rules.length - 1]), 'utf8')); const YEARLABEL = LAST.label + '（' + LAST.taxYear + '年分）対応'; const YEARSHORT = LAST.label + '対応';
// 国税庁の様式（加工物）は、それを使う道具（医療費ノート）にだけ入れる
const data = rules.map((r) => '/* ---- rules/' + r + ' ---- */\nSN.rules.register(' + JSON.stringify(JSON.parse(read('rules/' + r))) + ');').join('\n') + (!tool.nta ? '' :
  '\n/* ---- templates/iryouhi_form_v3.1.json（国税庁 医療費集計フォーム Ver.3.1 を加工。NOTICE.md 参照） ---- */\nSN.template = ' + JSON.stringify(JSON.parse(read('templates/iryouhi_form_v3.1.json'))) + ';' +
  '\n/* ---- templates/selfmed_meisai_r04.jpg（国税庁 セルフメディケーション税制の明細書の画像を縮小。NOTICE.md 参照） ---- */\nSN.assets = { selfmed: "data:image/jpeg;base64,' + fs.readFileSync(path.join(root, 'templates', 'selfmed_meisai_r04.jpg')).toString('base64') + '" };');
const code = SRC.map((p) => '/* ---- ' + p + ' ---- */\n' + read(p)).join('\n');
const head = 'globalThis.SN_TOOL = ' + JSON.stringify(tool.id) + '; globalThis.SN_VERSION = ' + JSON.stringify(P.version) + ';\n';
const js = safe(head + code + '\n' + data + '\n' + APP.map((p) => '/* ---- ' + p + ' ---- */\n' + read(p)).join('\n'));
const html = read('app/template.html').replace(/\{\{NAME\}\}/g, tool.name).replace(/\{\{LOGO\}\}/g, tool.logo).replace(/\{\{WHAT\}\}/g, tool.what).replace(/\{\{VERSION\}\}/g, P.version).replace(/\{\{TOOL\}\}/g, tool.id).replace(/\{\{YEARLABEL\}\}/g, YEARLABEL).replace(/\{\{YEARSHORT\}\}/g, YEARSHORT)
  .replace('/*STYLE*/', () => read('app/style.css')).replace('/*SCRIPTS*/', () => js);
// module 読み込み・fetch・XHR は使わない（file:// で開いても動くように。通信もしない）
if (/type=["']module["']/.test(html) || /\bfetch\s*\(|XMLHttpRequest|sendBeacon|importScripts|new\s+WebSocket|EventSource/.test(code + APP.map(read).join('\n'))) { console.error('通信や file:// で動かなくなるおそれのある記述があります（module / fetch / XHR / WebSocket）'); process.exit(1); }
if (/<(script|link|img|iframe|object|embed)[^>]+(src|href)=["']?https?:/i.test(html)) { console.error('外部リソースへの参照があります'); process.exit(1); }
const out = P.htmlOut; const rel = path.relative(P.ROOT, out);
if (process.argv.includes('--check')) {
  const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
  if (cur !== html) { console.error(rel + ' が古いです。npm run build を実行してください'); process.exit(1); }
  console.log(rel + ' は最新です'); process.exit(0);
}
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log('書き出しました: ' + rel + '（' + Math.round(html.length / 1024) + 'KB）');
