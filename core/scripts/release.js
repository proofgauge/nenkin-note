#!/usr/bin/env node
/* 配布用の zip を作る: release/<道具>-v<version>.zip
 * 中身: <道具の名前>.html（1ファイル・ダブルクリックで動く）、使い方.txt、LICENSE、（国税庁の様式を入れた道具だけ）NOTICE.md、tool.json の zip に書いた例など */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const P = require('./paths.js'); const { ROOT, SN, tool, conf } = P;
cp.execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit', env: Object.assign({}, process.env, { NOTE_ROOT: ROOT }) });
const rd = (p) => fs.readFileSync(path.join(ROOT, p));
const crlf = (s) => '\uFEFF' + s.replace(/\r?\n/g, '\r\n');
const dir = tool.slug + '-v' + P.version + '/';
const files = [
  { name: dir + tool.name + '.html', data: fs.readFileSync(P.htmlOut) },
  { name: dir + '使い方.txt', data: crlf(rd('docs/使い方.txt').toString('utf8')) },
  { name: dir + 'LICENSE', data: rd('LICENSE') }
];
if (tool.nta) files.push({ name: dir + 'NOTICE.md', data: rd('NOTICE.md') });
for (const [from, to] of conf.zip || []) files.push({ name: dir + to, data: /\.txt$/.test(from) ? crlf(rd(from).toString('utf8')) : rd(from) });
fs.mkdirSync(path.join(ROOT, 'release'), { recursive: true });
const out = path.join(ROOT, 'release', P.zipName);
fs.writeFileSync(out, SN.zip.zip(files));
console.log('書き出しました: release/' + P.zipName + '（' + Math.round(fs.statSync(out).size / 1024) + 'KB）');
