#!/usr/bin/env node
/* 練習用（架空）の JSON を examples/ に作り、要点を表示する。道具ごとに中身が違う（tool.json）。
 * 申告ノートでは、医療費ノートで作ったファイルの例（取り込みの確かめ用）も作る。 */
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./paths.js'); const SN = P.SN; const root = P.ROOT;
// 決まった出力にするため、id を順番の番号に置き換える
function stable(v) {
  let n = 0; const map = new Map(); const fix = (o) => { if (Array.isArray(o)) return o.map(fix); if (o && typeof o === 'object') { const r = {}; for (const k of Object.keys(o)) { let x = o[k]; if (['id', 'patient', 'owner', 'filer', 'docId'].includes(k) && typeof x === 'string') { if (!map.has(x)) map.set(x, x[0] + (++n)); x = map.get(x); } r[k] = fix(x); } return r; } return o; };
  const fv = fix(v); const filings = {}; for (const y of Object.keys(fv.filings)) { filings[y] = {}; for (const k of Object.keys(fv.filings[y])) filings[y][map.get(k)] = fv.filings[y][k]; } fv.filings = filings; fv.id = 'v-demo';
  return fv;
}
const write = (name, v) => fs.writeFileSync(path.join(root, 'examples', name), JSON.stringify(stable(v), null, 1) + '\n');
const v = SN.demo.build(); write('demo-household.json', v);
const fv = stable(v); const fid = fv.settings.filer; const Y = 2026;
console.log(P.tool.name + ' の練習用データ: examples/demo-household.json');
if (P.tool.id !== 'nenmatsu') {
  const t = SN.medical.totals(fv, Y, fid);
  console.log('2026年分 医療費: 支払 ' + t.paid + ' / 補填 ' + t.reimbursed + ' / 差引 ' + t.net);
}
if (P.tool.id === 'shinkoku') {
  SN.useTool('iryouhi'); const w = SN.demo.build(); SN.useTool('shinkoku');
  write('iryouhi-note-example.json', w);
  console.log('医療費ノートで作ったファイルの例: examples/iryouhi-note-example.json');
}
if (P.tool.id === 'nenmatsu') console.log('年末調整の答え: ' + JSON.stringify(fv.filings[String(Y)][fid].nencho.answers));
