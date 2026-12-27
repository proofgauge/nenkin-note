/* 操作の受け付け: ボタン・入力・右クリック（長押し・Shift+F10）・キーボード・ファイル・起動 */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app; const E = U.esc;
  const S = () => A.state(); const $ = A.$, $$ = A.$$;
  const num = (v) => { if (v === '' || v == null) return null; const n = U.parseYen(v); if (n == null) throw new Error('数字で入れてください: ' + v); return n; };
  function msg(sel, html) { const e = $(sel); if (e) e.innerHTML = html; }
  const FIELDS = { medical: ['payee', 'note'], transport: ['facility', 'carrier', 'note'], selfmed: ['payee', 'drug', 'note'], documents: ['issuer', 'location', 'note'], pension: ['issuer', 'note'], socialIns: ['note'], bizIncome: ['account'], bizExpense: ['account'] };
  function findItem(list, id) { const f = A.F(false); if (!f) return null; const arr = M.getList(f, list); return arr ? arr.find((x) => x.id === id) : null; }
  // ---- 行の操作（右クリック・長押し・「操作」ボタン、どれからでも同じ）
  async function rowAction(kind, list, id) {
    const { V, Y, P } = S(); const it = findItem(list, id); if (!it) return;
    const desc = M.describe(list, it);
    if (kind === 'delete') { A.mutate(desc + 'の削除', () => M.softDelete(V, Y, P, list, id)); A.render(); A.toast(desc + 'を消しました（上の「戻る」か、設定のゴミ箱で戻せます）', 4500); return; }
    if (kind === 'dup') { A.mutate(desc + 'の複製', () => M.duplicate(V, Y, P, list, id)); A.render(); A.toast(desc + 'を複製しました'); return; }
    if (kind === 'cat') {
      const r = await A.ask('区分を直す', '<p>' + E(desc) + '</p><div class="cats">' + M.CATS.map((c) => '<label><input type="checkbox" name="c" value="' + c + '"' + (it.cats && it.cats[c] ? ' checked' : '') + '>' + M.CAT_LABEL[c] + '</label>').join('') + '</div>', [{ label: 'これにする', value: 'ok' }, { label: 'やめる', value: 'cancel', sec: true }]);
      if (!r) return; const cats = r.form.c || []; if (!cats.length) { A.toast('区分を1つ以上選んでください'); return; }
      A.mutate(desc + 'の区分の変更', () => { const x = findItem(list, id); x.cats = M.normCats(cats); x.catGuessed = false; }); A.render(); A.toast('区分を直しました'); return;
    }
    if (kind === 'who') {
      const key = list === 'documents' ? 'owner' : 'patient';
      const r = await A.ask('だれの分かを変える', '<p>' + E(desc) + '</p><label><span class="l">だれの分</span><select name="who">' + A.peopleOptions(it[key] || P) + '</select></label>', [{ label: 'これにする', value: 'ok' }, { label: 'やめる', value: 'cancel', sec: true }]);
      if (!r) return; A.mutate(desc + 'のだれの分かの変更', () => { findItem(list, id)[key] = r.form.who; }); A.render(); A.toast(A.short(r.form.who) + 'さんの分にしました'); return;
    }
    if (kind === 'maskrow') {
      const fs = (FIELDS[list] || []).filter((k) => it[k]);
      if (!fs.length) { A.toast('伏せられる文字がありません'); return; }
      const r = await A.ask('この行の文字を伏せる', '<p>どの欄を、どう伏せますか。</p><label><span class="l">欄</span><select name="field">' + fs.map((k) => '<option value="' + k + '">' + E(it[k]).slice(0, 40) + '</option>').join('') + '</select></label><label><span class="l">伏せ方</span><select name="mode"><option value="all">全部伏せる</option><option value="keep2">下2桁を残して伏せる</option><option value="keep4">下4桁を残して伏せる</option></select></label>', [{ label: '伏せる', value: 'ok' }, { label: '伏せない', value: 'cancel', sec: true }]);
      if (!r) return; A.mutate('文字を伏せる', () => { const x = findItem(list, id); x[r.form.field] = SN.guard.maskPart(x[r.form.field], r.form.mode); }); A.render(); A.toast('伏せました'); return;
    }
  }
  // 選んだ文字を伏せる（入力欄の中・行の中の文字）
  let lastSel = null;
  function captureSel() {
    const el = document.activeElement;
    if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.selectionStart != null && el.selectionEnd > el.selectionStart) return { kind: 'input', el, start: el.selectionStart, end: el.selectionEnd, text: el.value.slice(el.selectionStart, el.selectionEnd) };
    const s = G.getSelection && G.getSelection(); const t = s ? String(s) : '';
    if (t.trim()) { const n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); const row = n && n.closest && n.closest('[data-row]'); if (row) return { kind: 'row', row: row.dataset.row, text: t }; }
    return null;
  }
  function maskSel(sel, mode) {
    if (!sel || mode === 'none') return;
    if (sel.kind === 'input') { const el = sel.el; el.value = SN.guard.maskRange(el.value, sel.start, sel.end, mode); el.dispatchEvent(new Event('change', { bubbles: true })); A.toast('選んだ文字を伏せました'); return; }
    const [list, id] = sel.row.split(':'); const it = findItem(list, id); if (!it) return;
    const k = (FIELDS[list] || []).find((f) => it[f] && String(it[f]).includes(sel.text));
    if (!k) { A.toast('選んだ文字が見つかりませんでした。「操作」→「この行の文字を伏せる」を使ってください'); return; }
    A.mutate('選んだ文字を伏せる', () => { const x = findItem(list, id); const i = String(x[k]).indexOf(sel.text); x[k] = SN.guard.maskRange(x[k], i, i + sel.text.length, mode); }); A.render(); A.toast('選んだ文字を伏せました');
  }
  // ---- メニュー（右クリック・長押し・Shift+F10・メニューキー・「操作」ボタン）
  let menuOpenAt = 0, menuReturn = null;
  function openMenu(x, y, ctx) {
    const m = $('#ctx'); const items = [];
    if (ctx.sel) { items.push('<div class="hd">選んだ文字「' + E(ctx.sel.text.slice(0, 16)) + (ctx.sel.text.length > 16 ? '…' : '') + '」を伏せる</div>'); [['all', 'この番号を全部伏せる'], ['keep2', '下2桁を残して伏せる'], ['keep4', '下4桁を残して伏せる'], ['none', '伏せない']].forEach(([k, l]) => items.push('<button role="menuitem" data-m-mask="' + k + '">' + l + '</button>')); }
    if (ctx.row) {
      const [list] = ctx.row.split(':'); if (items.length) items.push('<div class="sep"></div>');
      if (list === 'medical') items.push('<button role="menuitem" data-m-row="cat">分類（区分）を直す</button>');
      if (['medical', 'transport', 'selfmed', 'documents'].includes(list)) items.push('<button role="menuitem" data-m-row="who">だれの分かを変える</button>');
      items.push('<button role="menuitem" data-m-row="dup">複製する</button>');
      if (FIELDS[list] && FIELDS[list].length) items.push('<button role="menuitem" data-m-row="maskrow">この行の文字を伏せる…</button>');
      items.push('<button role="menuitem" data-m-row="delete">削除する（ゴミ箱へ・戻せます）</button>');
    }
    if (!items.length) return false;
    items.push('<div class="sep"></div><button role="menuitem" data-m-close>閉じる</button>');
    m.innerHTML = items.join(''); m.hidden = false; m._ctx = ctx; menuReturn = document.activeElement;
    const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(4, Math.min(x, G.innerWidth - w - 4)) + 'px'; m.style.top = Math.max(4, Math.min(y, G.innerHeight - h - 4)) + 'px';
    menuOpenAt = Date.now(); const first = m.querySelector('button'); if (first) first.focus(); return true;
  }
  function closeMenu(back) { const m = $('#ctx'); if (m.hidden) return; m.hidden = true; m.innerHTML = ''; if (back && menuReturn && document.contains(menuReturn)) menuReturn.focus(); }
  function ctxFor(target) {
    if (!target || !target.closest || !target.closest('#main')) return null;
    const rowEl = target.closest('[data-row]'); let sel = captureSel();
    if (!sel && rightSel && Date.now() - rightSel.at < 1500) sel = rightSel;
    if (!rowEl && !sel) return null; return { row: rowEl ? rowEl.dataset.row : (sel && sel.kind === 'row' ? sel.row : null), sel };
  }
  // 右ボタンを押した瞬間の選択を覚えておく（押した場所によっては選択が外れるため）
  let rightSel = null;
  document.addEventListener('mousedown', (ev) => { if (ev.button === 2) { const s = captureSel(); rightSel = s ? Object.assign(s, { at: Date.now() }) : null; } }, true);
  document.addEventListener('contextmenu', (ev) => { if (Date.now() - lpOpenAt < 1500) { ev.preventDefault(); return; } const c = ctxFor(ev.target); if (!c) return; ev.preventDefault(); openMenu(ev.clientX, ev.clientY, c); });
  // 長押し（タッチ・ペン）
  let lp = null, lpOpenAt = 0;
  document.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'mouse') return; const t = ev.target; lp = { x: ev.clientX, y: ev.clientY, t: setTimeout(() => { const c = ctxFor(t); if (c && openMenu(lp.x, lp.y, c)) lpOpenAt = Date.now(); lp = null; }, 600) }; });
  const cancelLp = (ev) => { if (!lp) return; if (ev.type === 'pointermove' && Math.hypot(ev.clientX - lp.x, ev.clientY - lp.y) < 10) return; clearTimeout(lp.t); lp = null; };
  ['pointerup', 'pointercancel', 'pointermove'].forEach((n) => document.addEventListener(n, cancelLp));
  document.addEventListener('mousedown', (ev) => { const m = $('#ctx'); if (!m.hidden && !m.contains(ev.target) && Date.now() - lpOpenAt > 1500) closeMenu(false); });
  // ---- キーボード
  document.addEventListener('keydown', (ev) => {
    const m = $('#ctx');
    if (!m.hidden) {
      const bs = $$('#ctx button'); const i = bs.indexOf(document.activeElement);
      if (ev.key === 'Escape') { ev.preventDefault(); closeMenu(true); return; }
      if (ev.key === 'ArrowDown') { ev.preventDefault(); bs[(i + 1) % bs.length].focus(); return; }
      if (ev.key === 'ArrowUp') { ev.preventDefault(); bs[(i - 1 + bs.length) % bs.length].focus(); return; }
      if (ev.key === 'Tab') { ev.preventDefault(); bs[(i + (ev.shiftKey ? -1 : 1) + bs.length) % bs.length].focus(); return; }
    }
    if ((ev.shiftKey && ev.key === 'F10') || ev.key === 'ContextMenu') {
      const t = document.activeElement; const c = ctxFor(t); if (!c) return; ev.preventDefault();
      const r = t.getBoundingClientRect(); openMenu(r.left + 8, r.bottom + 2, c); return;
    }
    const inText = ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA') && !['checkbox', 'radio'].includes(ev.target.type);
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !inText) {
      const k = ev.key.toLowerCase();
      if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); A.undo(); return; }
      if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); A.redo(); return; }
    }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('a[data-tab-go]')) { ev.preventDefault(); A.setTab(ev.target.dataset.tabGo); }
  });
  document.addEventListener('selectionchange', () => { const s = captureSel(); if (s) lastSel = s; });
  // ---- ボタン
  async function act(name, el) {
    let { V, Y, P } = S();
    switch (name) {
      case 'undo': return A.undo();
      case 'redo': return A.redo();
      case 'start': {
        const role = A.getWelcomeRole() || SN.tool.roles[0]; const tool = SN.tool.id;
        const label = ($('#w-label').value || '').trim() || (role === 'helper' ? '母' : 'わたし'), nm = ($('#w-name').value || '').trim(); const by = $('#w-birth') ? parseInt(U.toHalf($('#w-birth').value), 10) : NaN;
        V = M.newVault(); V.settings.role = role; M.useMask(V.settings.mask);
        const p = M.addPerson(V, { label, name: nm, relation: role === 'helper' ? 'parent' : 'self', birthYear: by > 1900 && by < 2100 ? by : null }); Y = A.defaultYear();
        const f = M.filing(V, Y, p.id, true); const pr = f.profile;
        pr.pension = (tool === 'shinkoku' || tool === 'nenkin') && (role === 'pension' || role === 'helper'); pr.salary = role === 'employee'; pr.business = role === 'business'; pr.medical = tool !== 'nenmatsu';
        const add = (kind, issuer) => f.documents.push(M.docRecord({ kind, issuer, owner: p.id, form: 'paper', location: '' }));
        if (pr.pension) { add('公的年金等の源泉徴収票', '日本年金機構'); f.pension.push(M.pensionRecord({ issuer: '日本年金機構' })); add('社会保険料の納付済額のお知らせ', '市区町村'); }
        if (pr.salary) add('給与所得の源泉徴収票', '勤め先');
        if (pr.business) { add('売上・経費の記録（帳簿・明細ノートなど）', ''); f.business = { year: Y, income: [], expenses: [], allocation_note: '', map: {} }; }
        if (tool === 'iryouhi') { add('医療費の領収書', '病院・薬局'); add('医療費のお知らせ', '健康保険'); }
        if (tool === 'nenmatsu') { f.nencho = { answers: {}, done: false }; }
        V.settings.year = Y; V.settings.filer = p.id; A.set({ V, Y, P: p.id, welcomeRole: null }); A.saveNow(); A.snapshot('はじめたとき'); A.setTab('home'); return;
      }
      case 'demo': { const v = SN.demo.build(); if (V && V.people.length) A.replaceAll(v, '練習用の家族を開く'); else { A.set({ V: v, Y: v.settings.year, P: v.settings.filer }); M.useMask(v.settings.mask); A.saveNow(); } A.setTab('home'); A.toast('練習用の家族（架空）を開きました' + (S().V !== null ? '。元に戻すときは「戻る」' : '')); return; }
      case 'newyear': A.mutate(U.wareki(Y) + '分を始める', () => M.filing(V, Y, P, true), { year: false }); A.render(); A.toast(U.wareki(Y) + '分を始めました'); return;
      case 'bigtext': if (!V) { document.documentElement.classList.toggle('big'); return; } A.mutate('文字の大きさの変更', () => { V.settings.bigText = !V.settings.bigText; }, { year: false }); A.render(); return;
      case 'savejson': case 'backup': return A.backup();
      case 'open': $('#f-json').click(); return;
      case 'file': $('#f-any').click(); return;
      case 'prevform': $('#f-prev').click(); return;
      case 'bizfile': $('#f-biz').click(); return;
      case 'print': if (SN.tool.id === 'iryouhi' && A.state().TAB === 'guides' && A.F(false) && !A.F(false).medGuidePrinted && !A.locked()) { A.mutate('手順書の印刷', () => { A.F(true).medGuidePrinted = true; }); A.render(); } G.print(); return;
      case 'printkc': if (!A.locked()) A.mutate('入力順ガイドの印刷', () => { A.F(true)[A.kcFlag()] = true; }); A.render(); G.print(); return;
      case 'nomed': { const on = !A.F(true).noMedical; A.mutate(on ? '「医療費の申告をしない」' : '「医療費の申告をしない」の取り消し', () => { A.F(true).noMedical = on; }); A.render(); A.toast(on ? '今年は医療費の申告をしない、にしました' : '医療費を入れられるように戻しました'); return; }
      case 'gomedform': { const e = document.getElementById('m-payee'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus(); } return; }
      case 'docsame': { const ds = A.F(true).documents; const left = ds.filter((d) => !d.location); if (!left.length) { A.toast('置き場所はもう全部決まっています'); return; } const first = (ds.find((d) => d.location) || {}).location || '';
        A.ask('空いている置き場所をうめる', '<p>置き場所が空いている書類 ' + left.length + 'つを、同じ場所にします。</p><label><span class="l">置き場所</span><input name="place" data-mask value="' + U.esc(first) + '" placeholder="例: 仏壇の引き出し"></label>', [{ label: 'この場所にする', value: 'ok' }, { label: 'やめる', value: 'cancel', sec: true }]).then((r) => { const v = r && r.value === 'ok' ? String(r.form.place || '').trim() : ''; if (!v) return; A.mutate('置き場所' + left.length + 'つの記入', () => { for (const d of A.F(true).documents) if (!d.location) d.location = v; }); A.render(); A.toast(left.length + 'つの書類の置き場所を「' + v + '」にしました'); }); return; }
      case 'kcdone': A.mutate('入力順ガイドを済みにする', () => { A.F(true)[A.kcFlag()] = true; }); A.render(); return;
      case 'wipe': { const r = await A.ask('このパソコンから消しますか？', '<p>このパソコンのブラウザから、このノートの中身と「前の状態」をすべて消します。保存したファイルは消えません。</p>', [{ label: '消す', value: 'ok', ng: true }, { label: 'やめる', value: 'cancel', sec: true }]); if (!r || r.value !== 'ok') return; if (!A.clearLocal()) return; A.set({ V: null, Y: null, P: null, preview: null, intake: null }); A.render(); A.toast('このパソコンから消しました'); return; }
      case 'addmed': {
        const cats = $$('input[name=m-cat]:checked').map((c) => c.value);
        try {
          const payee = $('#m-payee').value.trim(); if (!payee) throw new Error('病院・薬局の名前を入れてください');
          const rec = { patient: $('#m-patient').value, payee, paid: $('#m-paid').value, reimbursed: $('#m-reimb').value, date: $('#m-date').value.trim(), cats, note: $('#m-note').value.trim() };
          M.medicalRecord(V, Y, rec);
          const m = A.mutate(payee + ' ' + U.yen(U.parseYen(rec.paid)) + 'の追加', () => M.addMedical(V, Y, P, rec)); if (!m) return;
          const keepDate = $('#m-date').value, keepP = $('#m-patient').value; A.render(); $('#m-date').value = keepDate; $('#m-patient').value = keepP; $('#m-payee').focus(); A.toast('追加しました: ' + m.payee + ' ' + U.yen(m.paid));
        } catch (e) { msg('#m-msg', '<div class="err">' + E(e.message) + '</div>'); }
        return;
      }
      case 'addtr': try { const rec = { patient: $('#t-patient').value, facility: $('#t-fac').value.trim(), mode: $('#t-mode').value, carrier: $('#t-carrier').value.trim(), fare: $('#t-fare').value, times: $('#t-times').value, date: $('#t-date').value.trim(), roundTrip: $('#t-round').checked, taxiNecessary: $('#t-taxi').checked }; M.transportRecord(V, Y, rec); A.mutate('交通費の追加', () => M.addTransport(V, Y, P, rec)); A.render(); A.toast('交通費を追加しました'); } catch (e) { msg('#t-msg', '<div class="err">' + E(e.message) + '</div>'); } return;
      case 'addsm': try { const rec = M.selfmedRecord(V, Y, { payee: $('#q-payee').value.trim(), drug: $('#q-drug').value.trim(), paid: $('#q-paid').value, date: $('#q-date').value.trim(), reimbursed: $('#q-reimb').value }); A.mutate((rec.drug || rec.payee) + ' ' + U.yen(rec.paid) + 'の追加', () => { A.F(true).selfmed.push(rec); M.rememberPayee(V, rec.payee); }); A.render(); A.toast('市販薬を追加しました'); } catch (e) { msg('#q-msg', '<div class="err">' + E(e.message) + '</div>'); } return;
      case 'addpen': A.mutate('源泉徴収票の追加', () => A.F(true).pension.push(M.pensionRecord({ issuer: '' }))); A.render(); return;
      case 'addsoc': try { const rec = M.socInsRecord({ kind: $('#s-kind').value, how: 'direct', amount: $('#s-amount').value }); A.mutate(M.SOCINS[rec.kind] + 'の追加', () => A.F(true).socialIns.push(rec)); A.render(); } catch (e) { A.toast(e.message); } return;
      case 'adddoc': A.mutate($('#d-kind').value + 'の追加', () => A.F(true).documents.push(M.docRecord({ kind: $('#d-kind').value, owner: P }))); A.render(); return;
      case 'addperson': try { const l = $('#np-label').value.trim(); if (!l) throw new Error('呼び名を入れてください'); A.mutate(l + 'さんの追加', () => M.addPerson(V, { label: l, name: $('#np-name').value.trim(), relation: 'other' }), { year: false }); A.render(); A.toast('追加しました: ' + l); } catch (e) { A.toast(e.message); } return;
      case 'addbiz': try { const acc = $('#b-acc').value.trim(); const amt = num($('#b-amt').value); if (!acc || amt == null) throw new Error('科目と金額を入れてください'); const kind = $('#b-kind').value; A.mutate(acc + ' ' + U.yen(amt) + 'の追加', () => { const f = A.F(true); f.profile.business = true; M.getList(f, kind === 'income' ? 'bizIncome' : 'bizExpense').push({ id: U.uid('b'), account: SN.guard.clean(acc, V.settings.mask), amount: amt }); if (!f.business.year) f.business.year = Y; }); A.render(); A.toast('追加しました'); } catch (e) { msg('#b-msg', '<div class="err">' + E(e.message) + '</div>'); } return;
      case 'readpaste': A.set({ preview: SN.importer.previewText(V, Y, P, $('#paste').value) }); msg('#preview', A.previewHTML()); return;
      case 'commit': { const pv = A.getPreview(); A.snapshot('取り込む前'); const r = A.mutate('取り込み（' + pv.items.filter((i) => i.ok).length + '件など）', () => SN.importer.commit(V, Y, P, pv)); A.set({ preview: null }); A.render(); if (r) A.toast(r.added + '件を入れました' + (r.dup ? '（同じ物 ' + r.dup + '件は入れませんでした）' : '')); return; }
      case 'cancelpv': A.set({ preview: null }); A.render(); return;
      case 'intake-ok': {
        const it = A.getIntake(); const cats = $$('input[name=i-cat]:checked').map((c) => c.value);
        try {
          const payee = $('#i-payee').value.trim(); if (!payee) throw new Error('病院・薬局の名前を入れてください');
          const rec = { patient: $('#i-patient').value, payee, paid: $('#i-paid').value, reimbursed: $('#i-reimb').value, date: $('#i-date').value.trim(), cats, catGuessed: false };
          M.medicalRecord(V, Y, rec);
          if (!A.mutate(payee + ' ' + U.yen(U.parseYen(rec.paid)) + 'の追加', () => M.addMedical(V, Y, P, rec))) return;
          it.added++; it.i++; A.render(); const n = $('#i-date') || $('#intake'); if (n) n.focus();
        } catch (e) { msg('#i-msg', '<div class="err">' + E(e.message) + '</div>'); }
        return;
      }
      case 'intake-skip': { const it = A.getIntake(); it.skipped++; it.i++; A.render(); const n = $('#i-date') || $('#intake'); if (n) n.focus(); return; }
      case 'intake-close': A.set({ intake: null }); A.render(); return;
      case 'xlsx': {
        try { const fr = SN.medical.formRows(V, Y, P); if (!fr.rows.length) { msg('#xlsx-msg', '<div class="warn">まだ医療費がありません</div>'); return; }
          const x = SN.medical.buildXLSX(SN.template, fr.rows); const nm = (A.nameOf(P) || '').replace(/[\\/:*?"<>|\s]/g, '');
          A.dl('医療費集計フォーム_' + U.wareki(Y) + '分_' + nm + '.xlsx', x, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          if (!A.locked() && !A.F(true).medExported) A.mutate('医療費集計フォームの書き出し', () => { A.F(true).medExported = true; });
          msg('#xlsx-msg', '<div class="okmsg">' + fr.rows.length + '行を入れて保存しました。作成コーナーの医療費控除で「医療費集計フォームを読み込む」を選び、このファイルを指定します。<br><span class="yo">要確認</span> ' + E(U.wareki(Y)) + '分の作成コーナーで読み込めるかは、公開後に確かめてください（様式 Ver.' + SN.medical.FORM.version + '）。</div>' + fr.warnings.map((w) => '<div class="warn">' + E(w) + '</div>').join(''));
        } catch (e) { msg('#xlsx-msg', '<div class="err">' + E(e.message) + '</div>'); }
        return;
      }
      case 'smform': { const f = A.F(false); if (!f || !f.selfmed.length) { A.toast('先に市販薬を入れてください（医療費の画面のいちばん下）'); return; } A.openDoc(SN.forms.selfmedHTML(V, Y, P, SN.assets.selfmed), 'セルフメディケーション税制の明細書_' + U.wareki(Y) + '分.html'); return; }
      case 'shushimemo': A.openDoc(SN.forms.shushiMemoHTML(V, Y, P), '収支内訳書の転記メモ_' + U.wareki(Y) + '分.html'); return;
      case 'ics': { const c = SN.checklist.items(V, Y, P); const r = SN.checklist.ics(c.items, Y, A.nameOf(P)); A.dl(SN.tool.name + '_予定_' + U.wareki(Y) + '分.ics', r.text, 'text/calendar'); A.toast(r.count + '件をカレンダー用ファイルにしました'); return; }
      case 'lock': A.mutate(U.wareki(Y) + '分の鍵かけ', () => { const f = A.F(true); f.locked = true; if (!f.result.filedOn) f.result.filedOn = U.todayISO(); }, { year: false }); A.render(); A.toast('鍵をかけました。この年の分は変更できません'); return;
      case 'unlock': A.mutate(U.wareki(Y) + '分の鍵外し', () => { A.F(true).locked = false; }, { year: false }); A.render(); A.toast('鍵を外しました'); return;
      case 'remask': { const n = A.mutate('番号の伏せ直し', () => SN.guard.applyDeep({ people: V.people, filings: V.filings, payees: V.payees }, V.settings.mask), { year: false }); A.render(); A.toast(n ? n + 'か所を伏せました' : '伏せる所はありませんでした'); return; }
      case 'choosefile': return A.chooseFile();
      case 'stopfile': return A.stopFile();
      case 'reconnect': return A.reconnectFile();
      case 'snapnow': {
        const saved = A.snapshot('手で取っておいた'); A.render();
        A.toast(saved ? 'いまの状態を取っておきました' : '前の状態を保存できませんでした。「控えを保存」でファイルに残してください');
        return;
      }
      case 'emptytrash': { const n = (V.trash || []).length; const r = await A.ask('ゴミ箱を空にしますか？', '<p>ゴミ箱の ' + n + '件を消します。すぐなら「戻る」で戻せます。</p>', [{ label: '空にする', value: 'ok', ng: true }, { label: 'やめる', value: 'cancel', sec: true }]); if (!r) return; A.mutate('ゴミ箱を空にする（' + n + '件）', () => { V.trash = []; }, { year: false }); A.render(); return; }
      case 'maskmenu': { const s = lastSel && (lastSel.kind === 'row' || document.contains(lastSel.el)) ? lastSel : null; if (!s) { A.toast('伏せたい文字を選んでから押してください（入力欄の中や、一覧の行の中）'); return; } const r = el.getBoundingClientRect(); openMenu(r.left, r.bottom + 2, { sel: s, row: null }); return; }
    }
  }
  document.addEventListener('click', (ev) => {
    const mi = ev.target.closest('#ctx button');
    if (mi) { const ctx = $('#ctx')._ctx; closeMenu(true); if (mi.dataset.mMask) maskSel(ctx.sel, mi.dataset.mMask); else if (mi.dataset.mRow) { const [list, id] = ctx.row.split(':'); rowAction(mi.dataset.mRow, list, id); } return; }
    const t = ev.target.closest('button, [data-tab], a[data-tab-go]'); if (!t) return;
    const st = S(); const f = st.V && st.P ? A.F(false) : null;
    if (t.dataset.tab) return A.setTab(t.dataset.tab);
    if (t.dataset.tabGo) { ev.preventDefault(); const g = t.dataset.goto; A.setTab(t.dataset.tabGo); if (g) { const el = document.getElementById(g); if (el) el.scrollIntoView({ block: 'nearest' }); } return; }
    if (t.dataset.role != null && !st.V) { A.set({ welcomeRole: t.dataset.role || null }); A.render(); const i = $('#w-label'); if (i) i.focus(); return; }
    if (t.dataset.act) return act(t.dataset.act, t);
    if (t.dataset.ops) { const [list, id] = t.dataset.ops.split(':'); const r = t.getBoundingClientRect(); openMenu(r.left, r.bottom + 2, { row: t.dataset.ops, sel: null }); return; }
    if (t.dataset.restore) { const tr = (st.V.trash || []).find((x) => x.id === t.dataset.restore); const d = tr ? M.describe(tr.list, tr.item) : ''; A.mutate(d + 'をゴミ箱から戻す', () => M.restore(st.V, t.dataset.restore), { year: false }); A.render(); A.toast(d + 'を元の場所に戻しました'); return; }
    if (t.dataset.snap != null) { const s = A.snapshots()[+t.dataset.snap]; if (!s) return; A.replaceAll(M.load(s.data), new Date(s.at).toLocaleString('ja-JP') + 'の状態に戻す'); A.render(); A.toast(new Date(s.at).toLocaleString('ja-JP') + 'の状態に戻しました。やめるときは「戻る」'); return; }
    if (t.dataset.recv) { const d = f.documents.find((x) => x.id === t.dataset.recv); A.mutate(d.kind + 'の受け取り', () => { d.received = U.todayISO(); }); A.render(); A.toast('受け取った日を記録しました'); return; }
    if (t.dataset.unrecv) { const d = f.documents.find((x) => x.id === t.dataset.unrecv); A.mutate(d.kind + 'の受け取りの取り消し', () => { d.received = null; }); A.render(); return; }
  });
  // 「選んだ文字を伏せる」ボタンは押しても選んだ文字が外れないように
  document.addEventListener('mousedown', (ev) => { if (ev.target.closest('[data-act=maskmenu]')) ev.preventDefault(); });
  // ---- 入力
  function maskInput(el) {
    const { V } = S(); if (!V || !el.matches('[data-mask]')) return;
    const r = SN.guard.apply(el.value, V.settings.mask); const n = el.nextElementSibling && el.nextElementSibling.classList && el.nextElementSibling.classList.contains('gmsg') ? el.nextElementSibling : null;
    if (r.hits.length && r.text !== el.value) { el.value = r.text; const m = n || document.createElement('div'); m.className = 'okmsg gmsg'; m.textContent = '番号らしきものを伏せました（伏せ方は「設定」で変えられます）'; if (!n) el.insertAdjacentElement('afterend', m); }
  }
  document.addEventListener('change', (ev) => {
    const el = ev.target; const st = S(); const { V, Y, P } = st;
    if (!V) return;
    if (el.id === 'sel-filer') { V.settings.filer = el.value; A.set({ P: el.value, preview: null, intake: null }); A.save(); A.render(); return; }
    if (el.id === 'sel-year') { V.settings.year = +el.value; A.set({ Y: +el.value, preview: null, intake: null }); A.save(); A.render(); return; }
    if (el.name === 'gk') { A.set({ guideKind: el.value }); A.render(); return; }
    if (el.matches('input:not([type=checkbox]):not([type=radio]), textarea')) maskInput(el);
    try {
      if (el.dataset.maskType) { A.mutate('番号の伏せ方の変更', () => { V.settings.mask[el.dataset.maskType] = el.value; M.useMask(V.settings.mask); }, { year: false }); A.toast(SN.guard.TYPE_LABEL[el.dataset.maskType] + '：' + SN.guard.MODE_LABEL[el.value]); return; }
      if (el.name === 'role') { A.mutate('使う人の変更', () => { V.settings.role = el.value; }, { year: false }); A.render(); return; }
      if (el.id === 'showall') { A.mutate('画面の数の変更', () => { V.settings.showAll = el.checked; }, { year: false }); A.render(); return; }
      if (el.id === 'bigtext') { A.mutate('文字の大きさの変更', () => { V.settings.bigText = el.checked; }, { year: false }); A.render(); return; }
      const per = el.closest('[data-person]'); if (per && el.dataset.pp) { const p = M.person(V, per.dataset.person); A.mutate((p.label || '') + 'さんの' + ({ label: '呼び名', name: '氏名', relation: '続柄', birthYear: '生まれた年' }[el.dataset.pp]) + 'の変更', () => { p[el.dataset.pp] = el.dataset.pp === 'birthYear' ? (parseInt(U.toHalf(el.value), 10) || null) : el.value; }, { year: false }); A.toast('保存しました'); return; }
      if (el.dataset.personBirth) { const p = M.person(V, el.dataset.personBirth); A.mutate('生まれた年の変更', () => { p.birthYear = parseInt(U.toHalf(el.value), 10) || null; }, { year: false }); A.render(); return; }
      if (A.locked()) { A.toast(U.wareki(Y) + '分は鍵がかかっています'); A.render(); return; }
      const f = A.F(true);
      if (el.id === 'sogo') { A.mutate('所得の合計の変更', () => { f.sogo = num(el.value); f.sogoManual = el.value !== ''; }); A.render(); return; }
      if (el.id === 'other-income') { A.mutate('年金以外の所得の変更', () => { f.otherIncome = num(el.value); }); A.render(); return; }
      const pen = el.closest('[data-pen]'); if (pen && el.dataset.pk) { const n = f.pension.find((x) => x.id === pen.dataset.pen); A.mutate('源泉徴収票の' + ({ issuer: '支払者', paid: '支払金額', withheld: '源泉徴収税額', socIns: '社会保険料の金額' }[el.dataset.pk]) + 'の変更', () => { n[el.dataset.pk] = el.dataset.pk === 'issuer' ? el.value : num(el.value); }); A.toast('保存しました'); return; }
      const doc = el.closest('[data-doc]'); if (doc && el.dataset.dk) { const d = f.documents.find((x) => x.id === doc.dataset.doc); A.mutate(d.kind + 'の' + ({ owner: 'だれの', issuer: '出す所', form: '形', location: '置き場所' }[el.dataset.dk]) + 'の変更', () => { d[el.dataset.dk] = el.value; }); A.toast('保存しました'); return; }
      if (el.dataset.prof) { A.mutate('あてはまる物の変更', () => { f.profile[el.dataset.prof] = el.checked; if (el.dataset.prof === 'business' && el.checked && !f.business) f.business = { year: Y, income: [], expenses: [], allocation_note: '', map: {} }; }); A.render(); return; }
      if (el.dataset.rk) { const k = el.dataset.rk; A.mutate('出したあとの記録の変更', () => { f.result[k] = k === 'refund' ? num(el.value) : k === 'filedOn' ? (el.value ? U.parseDate(el.value, Y + 1) || el.value : null) : el.value; }); A.toast('保存しました'); return; }
      if (el.dataset.fk) { A.mutate('メモの変更', () => { f[el.dataset.fk] = el.value; }); return; }
      if (el.dataset.eff) { A.mutate('取組の変更', () => { const k = f.selfmedEffort.kinds; const i = k.indexOf(el.dataset.eff); if (el.checked && i < 0) k.push(el.dataset.eff); if (!el.checked && i >= 0) k.splice(i, 1); }); return; }
      if (el.id === 'q-issuer') { A.mutate('取組の書類を出した所の変更', () => { f.selfmedEffort.issuer = el.value; }); return; }
      if (el.dataset.bizmap != null) { A.mutate(el.dataset.bizmap + 'の欄の変更', () => { f.business.map = f.business.map || {}; if (el.value) f.business.map[el.dataset.bizmap] = el.value; else delete f.business.map[el.dataset.bizmap]; }); A.render(); return; }
      if (el.id === 'b-note') { A.mutate('分け方のメモの変更', () => { f.business.allocation_note = el.value; }); return; }
      if (el.name === 'fl-work' || el.dataset.fl || el.dataset.fln || el.dataset.fls) {
        A.mutate('年末調整の質問の変更', () => { const a = f.flowAnswers = f.flowAnswers || {}; if (el.name === 'fl-work') a.work = el.value; if (el.dataset.fl) a[el.dataset.fl] = el.checked; if (el.dataset.fln) a[el.dataset.fln] = num(el.value); if (el.dataset.fls) a[el.dataset.fls] = el.value; }); A.render(); return;
      }
    } catch (e) { A.toast(e.message); }
  });
  document.addEventListener('input', (ev) => { const el = ev.target; if (el.id === 'm-payee') { const g = SN.importer.guessCategory(el.value); if (g) $$('input[name=m-cat]').forEach((c) => { c.checked = c.value === g; }); } });
  // ---- ファイル
  async function readFile(inp) {
    const file = inp.files[0]; inp.value = '';
    if (!file) return null;
    const current = A.beginRead();
    try {
      const bytes = await file.arrayBuffer();
      return current() ? { name: file.name, u8: new Uint8Array(bytes), current } : null;
    } catch (e) {
      if (current()) A.toast('ファイルを読み込めませんでした。もう一度選んでください');
      return null;
    }
  }
  // 別のノートを開く: 先に「前の状態」を取り、合わせるか入れ替えるかを聞く
  async function openNote(v2, name, current) {
    const { V } = S();
    if (!V || !V.people.length) { A.set({ V: v2, Y: v2.settings.year || A.defaultYear(), P: v2.settings.filer && M.person(v2, v2.settings.filer) ? v2.settings.filer : v2.people[0] && v2.people[0].id }); M.useMask(v2.settings.mask); A.saveNow(); A.snapshot('開いたとき'); A.setTab('home'); A.toast('開きました: ' + name); return; }
    const saved = A.snapshot('「' + name + '」を開く前');
    const notice = saved ? 'いまのノートは「前の状態」に取っておきました。' :
      '前の状態を保存できませんでした。現在の入力を残すには「やめる」を押して「控えを保存」を使ってください。';
    const r = await A.ask('別のノートを開きます', '<p>「' + E(name) + '」を開きます。' + notice + '</p><ul><li><b>合わせる</b>: いまのノートに、ファイルの記録を足します（同じ記録は二重に入れません）。</li><li><b>入れ替える</b>: いまのノートを閉じて、ファイルの中身にします。</li></ul>', [{ label: '合わせる', value: 'merge' }, { label: '入れ替える', value: 'replace', sec: true }, { label: 'やめる', value: 'cancel', sec: true }]);
    if (!r || !current()) return;
    if (r.value === 'merge') { const res = A.mutate('「' + name + '」と合わせる', () => M.merge(V, v2), { year: false }); A.render(); A.toast(res.added + '件を足しました。やめるときは「戻る」'); return; }
    A.replaceAll(v2, '「' + name + '」を開く'); A.setTab('home'); A.toast('開きました: ' + name + '。元のノートに戻すときは「戻る」');
  }
  function startIntakeFromJSON(pv) {
    const items = pv.items.filter((i) => i.ok).map((i) => ({ name: '', thumb: null, lines: [], cand: { date: i.rec.date, paid: i.rec.paid, payee: i.rec.payee, patient: i.rec.patient, cats: M.CATS.filter((c) => i.rec.cats[c]), reimbursed: i.rec.reimbursed } }));
    const rest = Object.assign({}, pv, { items: [] }); const hasRest = (rest.transport || []).length || (rest.documents || []).length || rest.business;
    A.set({ intake: items.length ? { kind: 'json', items, i: 0, added: 0, skipped: 0, masked: pv.masked || 0 } : null, preview: hasRest ? rest : (items.length ? null : pv) });
  }
  function boot() {
    $('#f-json').addEventListener('change', async (ev) => {
      const r = await readFile(ev.target); if (!r || !r.current()) return;
      try {
        const v = M.load(SN.importer.decodeText(r.u8));
        await openNote(v, r.name, r.current);
        if (v.maskedOnLoad && S().V === v) A.toast('開きました。番号らしきもの ' + v.maskedOnLoad + 'か所を伏せました');
      } catch (e) { A.toast('開けません: ' + e.message.split('\n')[0]); }
    });
    $('#f-any').addEventListener('change', async (ev) => {
      const r = await readFile(ev.target); if (!r || !r.current()) return; const { V, Y, P } = S(); let pv;
      try {
        if (/\.json$/i.test(r.name)) {
          const txt = SN.importer.decodeText(r.u8); let obj = null; try { obj = JSON.parse(txt); } catch (e) { /* 下で知らせる */ }
          if (obj && SN.ocr.isOcr(obj)) { let masked = 0; const items = SN.ocr.candidates(obj, Y).map((c) => { c.lines = c.lines.map((l) => { const m = SN.guard.apply(l, V.settings.mask); masked += m.hits.length; return m.text; }); if (c.cand) { c.cand.payee = SN.guard.clean(c.cand.payee, V.settings.mask); } return c; }); A.set({ intake: { kind: 'ocr', items, i: 0, added: 0, skipped: 0, masked }, preview: null }); A.render(); const n = $('#intake'); if (n) n.scrollIntoView(); return; }
          if (obj && obj.app === 'shinkoku-note') { await openNote(M.load(obj), r.name, r.current); return; }
          pv = SN.importer.previewJSON(V, Y, P, txt); if (!pv.error) { startIntakeFromJSON(pv); A.render(); const n = $('#intake') || $('#preview'); if (n) n.scrollIntoView(); return; }
        } else if (/\.xlsx$/i.test(r.name)) {
          const wb = await SN.xlsx.readWorkbook(r.u8);
          if (!r.current()) return;
          if (wb.sheets.some((s) => s.name === SN.medical.FORM.sheet)) {
            const parsed = await SN.medical.parseForm(r.u8);
            if (!r.current()) return;
            pv = SN.importer.previewForm(V, Y, P, parsed);
          }
          else pv = SN.importer.previewText(V, Y, P, SN.xlsx.cellsToRows(wb.sheets[0].cells).map((row) => row.map((c) => typeof c === 'number' && c > 20000 && c < 80000 ? U.serialToISO(c) : String(c)).join('\t')).join('\n'));
        } else pv = SN.importer.previewText(V, Y, P, SN.importer.decodeText(r.u8));
      } catch (e) { pv = { items: [], error: e.message }; }
      if (!r.current()) return;
      A.set({ preview: pv }); const el = $('#preview'); if (el) el.innerHTML = A.previewHTML();
    });
    $('#f-biz').addEventListener('change', async (ev) => { const r = await readFile(ev.target); if (!r || !r.current()) return; const { V, Y, P } = S(); const pv = SN.importer.previewJSON(V, Y, P, SN.importer.decodeText(r.u8)); A.set({ preview: pv.error ? pv : Object.assign({}, pv, { items: [], transport: [], documents: [] }) }); const el = $('#preview'); if (el) el.innerHTML = A.previewHTML(); });
    $('#f-prev').addEventListener('change', async (ev) => {
      const r = await readFile(ev.target); if (!r || !r.current()) return; const { V, Y, P } = S();
      try { const parsed = await SN.medical.parseForm(r.u8); if (!r.current()) return; const ys = parsed.rows.map((x) => x.date && +x.date.slice(0, 4)).filter(Boolean);
        const same = ys.filter((y) => y === Y).length;
        if (same && same >= ys.length / 2) { A.set({ preview: SN.importer.previewForm(V, Y, P, parsed) }); $('#preview').innerHTML = A.previewHTML(); return; }
        const n = A.mutate('去年の病院・薬局の名前を覚える', () => SN.importer.learnPayees(V, parsed), { year: false }); A.render(); A.toast('去年の病院・薬局など ' + n + '件を覚えました。入れるときに候補に出ます');
      } catch (e) { if (!r.current()) return; A.set({ preview: { items: [], error: e.message } }); $('#preview').innerHTML = A.previewHTML(); }
    });
    G.addEventListener('beforeunload', (ev) => { if (A.isDirty() && S().V) { A.saveNow(); ev.preventDefault(); ev.returnValue = ''; } });
    const v = A.loadLocal();
    if (v && v.people.length) { A.set({ V: v, Y: v.settings.year || A.defaultYear(), P: v.settings.filer && M.person(v, v.settings.filer) ? v.settings.filer : v.people[0].id }); M.useMask(v.settings.mask); A.snapshot('開いたとき'); }
    A.restoreHandle().then(() => A.updateTop());
    A.setTab('home');
  }
  SN.app.act = act; SN.app.rowAction = rowAction; SN.app.openMenu = openMenu; SN.app.maskSel = maskSel;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
