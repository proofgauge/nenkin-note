/* 画面（ブラウザ用）の土台: 状態・保存・戻る/進む・前の状態・鍵・描画の共通部分。
 * データはこのパソコンのブラウザ（localStorage）と、保存したファイルにだけ残る。外部とは通信しない。 */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, HI = SN.history; const E = U.esc;
  const KEY = SN.tool.key, SNAP = SN.tool.slug + '.snapshots'; const TN = SN.tool.name;
  let V = null, Y = null, P = null, TAB = 'home'; let preview = null, intake = null, guideKind = null, welcomeRole = null;
  let H = HI.create(60); let dirty = false; let lastFile = null; let fileHandle = null; let fileName = ''; let lastSnapAt = 0; let fileErr = '';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function toast(msg, ms) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms || 3200); }
  function defaultYear() { const d = new Date(); return d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; }
  const F = (create) => (V && P ? M.filing(V, Y, P, create) : null);
  const locked = () => !!(V && P && HI.isLocked(V, Y, P));
  // ---- 変更はすべてここを通す（戻る・進むの記録、鍵、保存）
  function mutate(label, fn, opts) {
    opts = opts || {}; if (!V) return;
    if (opts.year !== false && locked()) { toast(U.wareki(Y) + '分は「提出済み」で鍵がかかっています。直すときは上の「鍵を外す」を押してください'); return false; }
    const before = JSON.stringify(V); let r;
    try { r = fn(); } catch (e) { V = reload(before); throw e; }
    if (JSON.stringify(V) !== before) { HI.record(H, before, label); dirty = true; save(); }
    updateTop(); return r;
  }
  function reload(s) { const v = M.load(s); return v; }
  function undo() { if (!HI.canUndo(H)) return; const e = HI.undo(H, JSON.stringify(V)); V = reload(e.state); fixSel(); dirty = true; save(); render(); toast(e.label + 'を戻しました'); }
  function redo() { if (!HI.canRedo(H)) return; const e = HI.redo(H, JSON.stringify(V)); V = reload(e.state); fixSel(); dirty = true; save(); render(); toast(e.label + 'をやり直しました'); }
  function fixSel() { if (!V) return; if (!M.person(V, P)) P = V.settings.filer && M.person(V, V.settings.filer) ? V.settings.filer : (V.people[0] && V.people[0].id) || null; M.useMask(V.settings.mask); }
  // 全体を入れ替える（ファイルを開く・前の状態に戻す・練習用）。これも「戻る」で戻せる
  function replaceAll(v, label) { const before = V ? JSON.stringify(V) : null; if (before) { snapshot('「' + label + '」の前'); HI.record(H, before, label); } V = v; Y = v.settings.year || defaultYear(); P = v.settings.filer && M.person(v, v.settings.filer) ? v.settings.filer : (v.people[0] && v.people[0].id) || null; M.useMask(v.settings.mask); dirty = true; preview = null; intake = null; save(); }
  // ---- 保存: このパソコン（自動）・前の状態（自動）・ファイル（自動または控え）
  let saveT = null;
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 120); }
  function saveNow() {
    clearTimeout(saveT); if (!V) { updateTop(); return; }
    try { localStorage.setItem(KEY, JSON.stringify(V)); } catch (e) { fileErr = 'このパソコンに保存できません。ファイルに保存してください'; }
    if (Date.now() - lastSnapAt > 5 * 60 * 1000) snapshot('自動');
    if (fileHandle) writeFileHandle();
    updateTop();
  }
  function snapshots() { try { return JSON.parse(localStorage.getItem(SNAP) || '[]'); } catch (e) { return []; } }
  function snapshot(label) {
    if (!V) return; lastSnapAt = Date.now();
    let list = HI.addSnapshot(snapshots(), { at: new Date().toISOString(), label: label || '自動', data: JSON.stringify(V), summary: summary(V) });
    for (let i = 0; i < 25; i++) { try { localStorage.setItem(SNAP, JSON.stringify(list)); return; } catch (e) { if (list.length <= 1) return; list = list.slice(0, -1); } }
  }
  function summary(v) { let n = 0; for (const y of Object.keys(v.filings)) for (const k of Object.keys(v.filings[y])) { const f = v.filings[y][k]; n += (f.medical || []).length + (f.transport || []).length + (f.selfmed || []).length; } return v.people.map((p) => p.label).join('・') + '／医療費など ' + n + '件'; }
  // ファイルへの自動保存（File System Access API。使えないブラウザでは「控え」をダウンロード）
  const fsOK = () => typeof G.showSaveFilePicker === 'function';
  async function chooseFile() {
    if (!fsOK()) { toast('このブラウザでは自動でファイルに保存できません。「控えを保存」を使ってください'); return; }
    try {
      const h = await G.showSaveFilePicker({ suggestedName: TN + '.json', types: [{ description: TN, accept: { 'application/json': ['.json'] } }] });
      fileHandle = h; fileName = h.name || TN + '.json'; await idbSet('file', h).catch(() => {}); await writeFileHandle(); render(); toast('これからは「' + fileName + '」に自動で保存します');
    } catch (e) { if (e && e.name !== 'AbortError') toast('保存先を選べませんでした: ' + e.message); }
  }
  async function writeFileHandle() {
    if (!fileHandle || !V) return;
    try {
      if (fileHandle.queryPermission && (await fileHandle.queryPermission({ mode: 'readwrite' })) !== 'granted') { fileErr = 'need'; updateTop(); return; }
      const w = await fileHandle.createWritable(); await w.write(JSON.stringify(V, null, 1)); await w.close();
      lastFile = new Date(); dirty = false; fileErr = ''; updateTop();
    } catch (e) { fileErr = 'ファイルに保存できませんでした（' + e.message + '）'; updateTop(); }
  }
  async function reconnectFile() { if (!fileHandle) return; try { if ((await fileHandle.requestPermission({ mode: 'readwrite' })) === 'granted') { fileErr = ''; await writeFileHandle(); toast('「' + fileName + '」につなぎ直しました'); } } catch (e) { toast(e.message); } }
  function stopFile() { fileHandle = null; fileName = ''; idbSet('file', null).catch(() => {}); render(); toast('ファイルへの自動保存をやめました'); }
  function idb() { return new Promise((res, rej) => { if (!G.indexedDB) return rej(new Error('no idb')); const r = indexedDB.open(SN.tool.slug, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function idbSet(k, v) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
  async function idbGet(k) { const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('kv', 'readonly'); const q = tx.objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
  async function restoreHandle() { try { const h = await idbGet('file'); if (h && h.createWritable) { fileHandle = h; fileName = h.name; const p = h.queryPermission ? await h.queryPermission({ mode: 'readwrite' }) : 'granted'; if (p !== 'granted') fileErr = 'need'; updateTop(); } } catch (e) { /* 使えない環境 */ } }
  function backup() { if (!V) return; dl(TN + '_' + U.todayISO() + '.json', JSON.stringify(V, null, 1), 'application/json'); lastFile = new Date(); dirty = false; updateTop(); toast('控えを保存しました（ダウンロード）'); }
  function dl(name, data, mime) { const b = new Blob([data], { type: mime }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  // 印刷用の別の画面（開けないときはファイルとして保存）
  function openDoc(html, name) { const b = new Blob([html], { type: 'text/html' }); const url = URL.createObjectURL(b); const w = G.open(url, '_blank'); if (!w) { dl(name, html, 'text/html'); toast('印刷用のファイルを保存しました。開いて印刷してください'); } else toast('印刷用の画面を開きました'); setTimeout(() => URL.revokeObjectURL(url), 60000); return !!w; }
  const hhmm = (d) => d.toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  function updateTop() {
    const u = $('#b-undo'), r = $('#b-redo');
    if (u) { u.disabled = !HI.canUndo(H); u.title = HI.canUndo(H) ? '戻る: ' + H.past[H.past.length - 1].label + '（Ctrl+Z）' : '戻せる操作はありません'; }
    if (r) { r.disabled = !HI.canRedo(H); r.title = HI.canRedo(H) ? '進む: ' + H.future[H.future.length - 1].label + '（Ctrl+Y）' : 'やり直せる操作はありません'; }
    const big = !!(V && V.settings.bigText); document.documentElement.classList.toggle('big', big); const bb = $('#b-big'); if (bb) bb.setAttribute('aria-pressed', String(big));
    const s = $('#savestate'); if (!s) return;
    if (!V) { s.textContent = ''; return; }
    let h = '<span>このパソコンに自動保存 ✓</span>';
    if (fileHandle) h += fileErr === 'need' ? ' <span class="warn">ファイル「' + E(fileName) + '」への保存を止めています</span> <button class="btn small" data-act="reconnect">つなぎ直す</button>' : fileErr ? ' <span class="warn">' + E(fileErr) + '</span>' : ' ／ ファイル「' + E(fileName) + '」に自動保存 ✓' + (lastFile ? ' ' + hhmm(lastFile) : '');
    else h += ' ／ ファイルの控え: ' + (lastFile ? hhmm(lastFile) : 'まだ') + (dirty ? ' <span class="warn">（そのあと変更あり）</span> <button class="btn small" data-act="backup">控えを保存</button>' : '');
    s.innerHTML = h;
  }
  // ---- 表示の部品
  function srcLinks(list) { list = (list || []).filter(Boolean); return list.length ? '<div class="src">出典: ' + list.map((s) => '<a href="' + E(s.url) + '" target="_blank" rel="noopener noreferrer">' + E(s.title) + '</a>' + (s.asOf ? '（' + E(s.asOf) + '）' : '')).join(' ／ ') + '</div>' : ''; }
  function ruleBox(id) { const r = SN.rules.rule(Y, id); if (!r) return ''; return '<details class="muted"><summary>決まり［' + E(r.id) + '］と出典</summary>' + E(r.text) + (r.status !== 'verified' ? ' <span class="yo">要確認</span> ' + E(r.unsure || '') : '') + srcLinks(r.sources.map((k) => SN.rules.source(Y, k))) + '</details>'; }
  function lvl(l) { return l === '要確認' ? '<span class="badge b-warn">要確認</span>' : l === '目安' ? '<span class="badge b-warn">目安</span>' : l === '確定' || l === '公式' ? '<span class="badge b-ok">' + l + '</span>' : '<span class="badge b-mut">' + E(l) + '</span>'; }
  function peopleOptions(sel) { return V.people.map((p) => '<option value="' + E(p.id) + '"' + (p.id === sel ? ' selected' : '') + '>' + E(p.label + (p.name && p.name !== p.label ? '（' + p.name + '）' : '')) + '</option>').join(''); }
  function yearsList() { const ys = new Set(Object.keys(V.filings).map(Number)); ys.add(defaultYear()); SN.rules.years().forEach((y) => ys.add(y)); ys.add(Math.max.apply(null, Array.from(ys)) + 1); return Array.from(ys).sort((a, b) => b - a); }
  const nameOf = (id) => { const p = M.person(V, id); return p ? (p.name || p.label) : ''; };
  const short = (id) => { const p = M.person(V, id); return p ? p.label : ''; };
  const T = (k) => SN.steps.term(k);
  // 行（右クリック・長押し・「操作」ボタンの対象）
  function rowAttrs(list, id, label) { return ' data-row="' + E(list) + ':' + E(id) + '" tabindex="0" aria-label="' + E(label) + '（右クリック・長押し・Shift+F10で操作）"'; }
  function opsBtn(list, id) { return '<button class="btn small sec" data-ops="' + E(list) + ':' + E(id) + '" aria-haspopup="menu">操作 ▾</button>'; }
  // ---- 描画
  function renderTop() {
    const w = $('#who');
    if (!V || !V.people.length) { w.innerHTML = ''; $('#tabs').innerHTML = ''; $('#tabs').style.display = 'none'; updateTop(); return; }
    const rs = SN.rules.get(Y);
    w.innerHTML = '<label class="row" style="margin:0"><span>だれの分</span><select id="sel-filer" aria-label="申告する人">' + peopleOptions(P) + '</select></label><label class="row" style="margin:0"><span>何年分</span><select id="sel-year" aria-label="年">' + yearsList().map((y) => '<option value="' + y + '"' + (y === Y ? ' selected' : '') + '>' + U.wareki(y) + '分（' + y + '）</option>').join('') + '</select></label>';
    $('#ruleinfo').textContent = ' · 規則: ' + (rs ? rs.label + '（確認日 ' + rs.verifiedOn + '）' : U.wareki(Y) + '分は未収録');
    const tabs = SN.steps.visibleTabs(V, F(false)); const lab = Object.fromEntries(SN.steps.TABS);
    const nav = $('#tabs'); nav.style.display = ''; nav.innerHTML = tabs.map((t) => '<button data-tab="' + t + '"' + (t === TAB ? ' aria-current="page"' : '') + '>' + E(lab[t]) + '</button>').join('');
    updateTop();
  }
  function renderLock() { const b = $('#lockbar'); b.innerHTML = V && locked() ? '🔒 ' + E(nameOf(P)) + 'さんの' + U.wareki(Y) + '分は「提出済み」で鍵がかかっています（変更できません）。 <button class="btn small" data-act="unlock" data-lockok>鍵を外す</button>' : ''; }
  function render() {
    renderTop(); renderLock(); const m = $('#main');
    if (!V || !V.people.length) { m.innerHTML = SN.app.parts.welcome(); return; }
    if (!SN.tools.hasTab(TAB)) TAB = 'home';
    const fn = SN.app.parts[TAB] || SN.app.parts.home;
    m.innerHTML = fn();
    if (locked()) $$('#main .yr input, #main .yr select, #main .yr textarea, #main .yr button:not([data-lockok])').forEach((el) => { el.disabled = true; });
    if (SN.app.after) SN.app.after();
  }
  function setTab(t) {
    const o = SN.tools.whereTab(t);
    if (o) { ask('この画面は' + SN.tools.nm(o.id) + 'にあります', '<p>' + E(o.what) + 'は、別の道具' + E(SN.tools.nm(o.id)) + 'でします。このノートの中身はそのまま使えます（保存したファイルを' + E(SN.tools.nm(o.id)) + 'の「ファイルを開く」で開きます）。</p>', [{ label: '分かった', value: 'ok' }]); return; }
    TAB = t; render(); G.scrollTo(0, 0); const h = $('#main h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  // ---- 小さな確認画面（3つ以上の選び方があるとき・まとめて消すとき）
  function ask(title, bodyHTML, buttons) {
    return new Promise((resolve) => {
      const d = $('#dlg'); $('#dlg-t').textContent = title; $('#dlg-b').innerHTML = bodyHTML;
      $('#dlg-btns').innerHTML = buttons.map((b, i) => '<button class="btn' + (b.sec ? ' sec' : '') + (b.ng ? ' ng' : '') + '" value="' + E(b.value) + '"' + (i === 0 ? ' autofocus' : '') + '>' + E(b.label) + '</button>').join('');
      const done = () => { d.removeEventListener('close', done); const v = d.returnValue; const form = {}; $$('#dlg-b input, #dlg-b select').forEach((el) => { if (el.type === 'checkbox') { if (el.checked) (form[el.name] = form[el.name] || []).push(el.value); } else if (el.type === 'radio') { if (el.checked) form[el.name] = el.value; } else form[el.name || el.id] = el.value; }); resolve(v && v !== 'cancel' ? { value: v, form } : null); };
      d.returnValue = ''; d.addEventListener('close', done); d.showModal();
    });
  }
  G.SNApp = { get V() { return V; }, get Y() { return Y; }, get P() { return P; }, get H() { return H; }, render: () => render(), setTab: (t) => setTab(t) };
  SN.app = {
    E, $, $$, toast, save, saveNow, dl, F, nameOf, short, srcLinks, ruleBox, lvl, peopleOptions, render, setTab, defaultYear, KEY, SNAP, T, rowAttrs, opsBtn, ask, openDoc,
    mutate, undo, redo, replaceAll, snapshot, snapshots, backup, chooseFile, reconnectFile, stopFile, restoreHandle, fsOK, locked, updateTop,
    kcFlag: () => SN.tool.id === 'iryouhi' ? 'kcMedDone' : 'guidePrinted',
    state: () => ({ V, Y, P, TAB }), isDirty: () => dirty, fileInfo: () => ({ handle: !!fileHandle, name: fileName, lastFile, err: fileErr }),
    set: (o) => { if ('V' in o) V = o.V; if ('Y' in o) Y = o.Y; if ('P' in o) P = o.P; if ('preview' in o) preview = o.preview; if ('intake' in o) intake = o.intake; if ('guideKind' in o) guideKind = o.guideKind; if ('welcomeRole' in o) welcomeRole = o.welcomeRole; if ('TAB' in o) TAB = o.TAB; },
    getPreview: () => preview, getIntake: () => intake, getGuideKind: () => guideKind, getWelcomeRole: () => welcomeRole,
    loadLocal: () => { try { const s = localStorage.getItem(KEY); return s ? M.load(s) : null; } catch (e) { return null; } },
    parts: {}
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
