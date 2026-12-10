/* 共通の中身（core）と、道具ごとのリポジトリ（root）の場所。
 * 申告ノートのリポジトリでは core = root。医療費ノート・年末調整ノートでは、共通の中身を core/ に写して使う（core/README.md）。 */
'use strict';
const fs = require('fs'), path = require('path');
const CORE = path.join(__dirname, '..');
const ROOT = process.env.NOTE_ROOT ? path.resolve(process.env.NOTE_ROOT) : (path.basename(CORE) === 'core' ? path.join(CORE, '..') : CORE);
const conf = JSON.parse(fs.readFileSync(path.join(ROOT, 'tool.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
globalThis.SN_TOOL = conf.tool;
const SN = require(path.join(CORE, 'src', 'index.js'));
SN.useTool(conf.tool);
const tool = SN.tool;
module.exports = { CORE, ROOT, conf, pkg, SN, tool, version: pkg.version, htmlOut: path.join(ROOT, 'site', tool.slug + '.html'), zipName: tool.slug + '-v' + pkg.version + '.zip' };
