/* 3つの道具に分けたことに合わせた画面の部分:
 *  - 申告ノート: v0.3 までのファイル（医療費・年末調整が入っている）を開いたときの案内、医療費ノートのファイルの取り込み
 *  - 医療費ノート: 申告ノートへ渡すファイルの保存
 *  - どの道具でも: ほかの道具で扱う記録も、消さずに残していることの案内 */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc; const TL = SN.tools;
  const $ = (s) => document.querySelector(s);
  const S = () => A.state();
  const tool = SN.tool.id;
  // ---- 申告ノート: 分かれたことの案内（v0.3 までのファイルだけ）
  function splitNotice() {
    const { V } = S(); if (tool !== 'shinkoku' || V.settings.split04) return '';
    const c = M.contents(V); if (!c.medical && !c.nencho) return '';
    const what = []; if (c.medical) what.push('医療費 ' + c.medical + '件'); if (c.nencho) what.push('年末調整の答え');
    return '<div class="card warnbox" id="split-notice" role="note"><h3>医療費と年末調整は、別のノートに分かれました</h3>' +
      '<p>この版から、医療費は' + E(TL.nm('iryouhi')) + '、年末調整は' + E(TL.nm('nenmatsu')) + 'で扱います。このノートに入っていた<b>' + E(what.join('・')) + 'は、消していません</b>。このファイルの中にそのまま残っています。</p><ul class="steps">' +
      (c.medical ? '<li>医療費控除の数字は、このノートの「作成コーナーの入力」にこれまでどおり出ます。</li><li>医療費を足したり直したりするときは、医療費ノートの「ファイルを開く」で、このノートを保存したファイルを開きます。</li>' : '') +
      (c.nencho ? '<li>年末調整は、年末調整ノートの「ファイルを開く」で、同じファイルを開くと続きからできます。</li>' : '') +
      '</ul><div class="row"><button class="btn" data-act="savejson">ファイルに保存（ほかのノートで開く用）</button><button class="btn sec" data-act="split04ok">分かった（この案内を閉じる）</button></div></div>';
  }
  // ---- 医療費ノート・年末調整ノート: ほかの道具の記録が入っているファイルのとき
  function otherNotice() {
    const { V } = S(); if (tool === 'shinkoku') return '';
    const c = M.contents(V); const w = []; const where = new Set();
    const has = (t) => SN.tools.hasTab(t);
    const add = (label, ...notes) => { w.push(label); for (const n of notes) where.add(n); };
    if (c.pension && tool !== 'nenkin') add('年金', 'nenkin');
    if (c.business && tool !== 'kojin') add('売上・経費', 'kojin');
    if ((c.salary || c.side) && !['nenkin', 'fukugyo'].includes(tool)) add('給与・副業', 'fukugyo');
    if (c.nencho && tool !== 'nenmatsu') add('年末調整', 'nenmatsu');
    if (c.medical && tool === 'nenmatsu') add('医療費', 'iryouhi');
    if ((c.furusato || c.housing) && !['fukugyo', 'kojin'].includes(tool)) add('ふるさと納税・住宅ローン', 'fukugyo');
    if (!w.length) return '';
    return '<p class="muted" id="other-notice">このファイルには、' + E(w.join('・')) + 'の記録も入っています。このノートでは使いませんが、消さずに残しています（' + E(Array.from(where).map((k) => TL.nm(k)).join('・')) + 'で開くと見られます）。</p>';
  }
  // ---- 申告ノート: 医療費控除（医療費ノートのファイルを取り込む）
  function medCard() {
    const { V, Y, P } = S(); const f = A.F(true);
    let h = '<div class="card noprint" id="medin"><h3>医療費控除</h3>';
    if (SN.steps.hasMed(f)) {
      const t = SN.medical.totals(V, Y, P); const s = SN.tax.sogo(Y, V, P); const d = SN.medical.deduction(Y, t.net, s.value);
      h += '<p>医療費ノートから取り込んだ医療費: <b>' + (f.medical.length + f.transport.length) + '件</b>' + (f.selfmed.length ? '（市販薬 ' + f.selfmed.length + '件は別）' : '') + '。医療費の合計（戻るお金を引いた額） <b>' + U.yen(t.net) + '</b>' + (d.deduction != null ? '、医療費で差し引ける額 <b>' + U.yen(d.deduction) + '</b>' : '') + '。</p><p class="muted">下の入力順ガイドの「医療費控除」の所に、この数字が出ます。直すときは医療費ノートで直して、もう一度取り込みます。</p>' +
        '<div class="row"><button class="btn sec" data-act="medimport">医療費ノートのファイルを取り込み直す</button></div>';
    } else if (f.noMedical) {
      h += '<p>今年は医療費控除を受けない、にしています。</p><div class="row"><button class="btn sec" data-act="nomed">取り消す</button><button class="btn sec" data-act="medimport">医療費ノートのファイルを取り込む</button></div>';
    } else {
      h += '<p>医療費控除を受けるなら、医療費は' + E(TL.nm('iryouhi')) + '（別の道具）でまとめます。そこで保存したファイルを、ここで取り込みます。</p>' +
        '<div class="row"><button class="btn" data-act="medimport">医療費ノートのファイルを取り込む</button><button class="btn sec" data-act="nomed">医療費控除は受けない</button></div>';
    }
    return h + '<div id="medin-msg"></div></div>';
  }
  // ---- 医療費ノート: 申告ノートへ渡す
  function handoffCard() {
    return '<div class="card" id="handoff"><h3>確定申告のノートで使うとき</h3><p>医療費控除のために確定申告をする人は、このノートを「ファイルに保存」して、' + E(TL.nm('nenkin')) + '・' + E(TL.nm('fukugyo')) + '・' + E(TL.nm('kojin')) + 'の「医療費ノートのファイルを取り込む」で読み込みます。医療費控除の数字がそのまま入ります。</p>' +
      '<button class="btn sec" data-act="savejson">ファイルに保存（確定申告のノートで取り込む用）</button></div>';
  }
  // ---- 医療費ノート・年末調整ノート: 「出したあと」の画面が無いので、鍵（出し終わったら変えないように）は設定に置く
  function lockCard() {
    const f = A.F(false); const on = f && f.locked;
    return '<div class="card" id="lockcard"><h3>出し終わったら鍵をかける</h3><p class="muted">' + U.wareki(S().Y) + '分を、うっかり変えないようにします。外せばまた直せます。</p>' +
      (on ? '<p>🔒 鍵がかかっています。</p><button class="btn sec" data-act="unlock" data-lockok>鍵を外す</button>' : '<button class="btn sec" data-act="lock" data-lockok>鍵をかける</button>') + '</div>';
  }
  if (tool !== 'shinkoku') { const s0 = A.parts.settings; A.parts.settings = function () { const h = s0(); const i = h.indexOf('<div class="card" id="masking">'); return i < 0 ? h + lockCard() : h.slice(0, i) + lockCard() + h.slice(i); }; }
  const h0 = A.parts.home;
  A.parts.home = function () { const h = h0(); const add = splitNotice() + otherNotice(); return add ? h.replace('</h2>', '</h2>' + add) : h; };
  if (tool === 'iryouhi') { const f0 = A.parts.forms; A.parts.forms = function () { return f0() + handoffCard(); }; }
  if (tool === 'shinkoku') { const k0 = A.parts.kc; A.parts.kc = function () { const h = k0(); const f = A.F(true); const open = !(SN.steps.hasMed(f) || f.noMedical); const i = open ? h.indexOf('</h2>') + 5 : h.indexOf('<div id="guide"'); return i < 5 && open || i < 0 ? h + medCard() : h.slice(0, i) + medCard() + h.slice(i); }; }

  async function importMed(file) {
    const { Y, P } = S(); let other;
    try { other = M.load(SN.importer.decodeText(new Uint8Array(await file.arrayBuffer()))); } catch (e) { A.toast('読み込めませんでした: ' + e.message.split('\n')[0]); return; }
    const before = M.contents(other);
    if (!before.medical && !Object.values(other.filings[String(Y)] || {}).some((f) => f.noMedical)) { await A.ask('医療費が見つかりません', '<p>「' + E(file.name) + '」には、' + U.wareki(Y) + '分の医療費が入っていません。医療費ノートで、' + U.wareki(Y) + '分を入れてから保存したファイルを選んでください。</p>', [{ label: '分かった', value: 'ok' }]); return; }
    let res;
    try { res = A.mutate('医療費ノートの取り込み', () => { const r = M.importMedical(S().V, other, Y, P); S().V.settings.split04 = true; return r; }); } catch (e) { A.toast('取り込めませんでした: ' + e.message); return; }
    if (!res) return;
    A.render();
    if (res.none) { A.toast(U.wareki(Y) + '分の医療費は入っていませんでした'); return; }
    A.toast(res.noMedical ? '「今年は医療費控除を受けない」を取り込みました' : '医療費 ' + res.count + '件を取り込みました（前の分と入れ替え。元に戻すときは「戻る」）', 6000);
  }

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'split04ok') { A.mutate('案内を閉じる', () => { S().V.settings.split04 = true; }, { year: false }); A.render(); }
    else if (a === 'medimport') { $('#f-med').click(); }
  });
  (function () {
    if (!$('#f-med')) document.body.insertAdjacentHTML('beforeend', '<input type="file" id="f-med" accept=".json,application/json" hidden>');
    $('#f-med').addEventListener('change', async (ev) => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (f) await importMed(f); });
  })();
  SN.app6 = { splitNotice, otherNotice, medCard, importMed };
})(typeof globalThis !== 'undefined' ? globalThis : this);
