/* 手引き・年末調整の画面と、各画面の「この画面の読み方」ボタン、「簡潔版／詳しい版」の切り替え */
(function (G) {
  'use strict';
  const SN = G.SN; const U = SN.util, M = SN.model, A = SN.app, TB = SN.tebiki; const E = U.esc;
  const $ = (s) => document.querySelector(s);
  const S = () => A.state();
  const tb = { ch: null, sec: null, q: '', kcCh: null };
  const modeOf = () => { const v = S().V; return v && v.settings && v.settings.guideDetail === 'long' ? 'long' : 'short'; };
  function setMode(m) {
    const v = S().V; if (!v) return; v.settings.guideDetail = m === 'long' ? 'long' : 'short'; A.save();
    const d = $('#dlg'); if (d && d.open && d.dataset.tbsec) { showSec(d.dataset.tbsec, true); return; }
    A.render();
    A.toast(m === 'long' ? '「詳しい版」にしました（押す所・よくある間違いまで出ます）' : '「簡潔版」にしました（要点だけ出ます）');
  }
  function modeBar() {
    const m = modeOf();
    return '<div class="seg noprint" role="group" aria-label="説明の長さ"><button type="button" class="segb" data-act="tbmode" data-mode="short" aria-pressed="' + (m === 'short') + '"><b>簡潔版</b><small>要点だけ</small></button><button type="button" class="segb" data-act="tbmode" data-mode="long" aria-pressed="' + (m === 'long') + '"><b>詳しい版</b><small>押す所・よくある間違いまで</small></button></div>';
  }
  // ---- 手引きの画面
  function tebiki() {
    const { V, Y, P } = S(); const all = TB.chapters(V, Y, P); const m = modeOf();
    const ids = [all.yomikata].concat(all.mine, all.others).map((c) => c.id);
    if (!tb.ch || !ids.includes(tb.ch)) tb.ch = (all.mine[0] || all.others[0]).id;
    const btn = (c) => '<button type="button" class="tocb" data-act="tbch" data-ch="' + E(c.id) + '"' + (c.id === tb.ch ? ' aria-current="true"' : '') + '>' + E(c.t) + '</button>';
    let h = '<h2>手引き</h2><div class="noprint"><p>申告などの進め方を、やさしい言葉でまとめました。どれも国の資料（出典）にもとづきます。</p>' + modeBar() +
      '<label class="tb-q"><span class="l">さがす（言葉を入れると、その言葉がある所が出ます）</span><input id="tb-q" type="search" autocomplete="off" placeholder="例: 扶養、10万円、収支内訳書" value="' + E(tb.q) + '"></label><div id="tb-results" aria-live="polite">' + resultsHTML() + '</div></div>';
    h += '<div class="tb-layout"><nav class="tb-toc noprint" aria-label="手引きの章"><p class="l">あなたに関係する手引き</p>' + all.mine.map(btn).join('') + (all.others.length ? '<p class="l">ほかの手引き</p>' + all.others.map(btn).join('') : '') + '<p class="l">画面の説明</p>' + btn(all.yomikata) + '</nav>';
    h += '<div id="tb-body"><p class="noprint row"><button class="btn" data-act="tbprint" data-lockok>この章を印刷（' + (m === 'long' ? '詳しい版' : '簡潔版') + '）</button></p>' + TB.chapterHTML(V, Y, P, tb.ch, m, { query: tb.ch === 'yougo' ? tb.q : '' }) + '</div></div>';
    return h;
  }
  function resultsHTML() {
    if (!tb.q.trim()) return '';
    const { V, Y, P } = S(); const r = TB.search(V, Y, P, tb.q);
    if (!r.length) return '<p class="muted">「' + E(tb.q) + '」は見つかりませんでした。言葉を短くしてみてください。</p>';
    return '<p><b>' + r.length + '件</b> 見つかりました。押すと、その説明へ移ります。</p><ul class="tb-hits">' + r.slice(0, 30).map((x) => '<li><button type="button" class="linkb" data-act="tbgo" data-ch="' + E(x.ch) + '" data-sec="' + E(x.sec || '') + '"><b>' + E(x.title) + '</b>（' + E(x.chTitle) + '）</button><div class="muted">' + E(x.snippet) + '</div></li>').join('') + '</ul>';
  }
  function go(ch, sec) {
    tb.ch = ch; tb.sec = sec || null; if (S().TAB !== 'tebiki') A.setTab('tebiki'); else A.render();
    if (sec) { const el = document.getElementById('tb-' + sec); if (el) { el.classList.add('tb-hi'); el.scrollIntoView({ block: 'start' }); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } }
  }
  // ---- 「この画面の読み方」（その場で開く小さな画面）
  function showSec(id, keep) {
    const { V, Y, P } = S(); const hit = TB.find(V, Y, P, id); if (!hit) return;
    const m = modeOf(); const c = TB.ctx(V, Y, P);
    const body = modeBar() + TB.secHTML(hit.sec, m, c).replace(/<h3>[\s\S]*?<\/h3>/, '') + '<p class="row"><button type="button" class="btn sec" data-act="tbgo" data-ch="' + E(hit.ch.id) + '" data-sec="' + E(id) + '">手引きで続きを読む</button></p>';
    const d = $('#dlg');
    if (keep && d.open) { $('#dlg-b').innerHTML = body; return; }
    d.dataset.tbsec = id;
    A.ask(hit.sec.t, body, [{ label: '閉じる', value: 'close' }]).then(() => { delete d.dataset.tbsec; });
  }
  function injectHowto() {
    const { V, TAB } = S(); if (!V || !V.people.length) return;
    const h2 = $('#main h2'); if (!h2 || document.getElementById('howto')) return;
    const id = TB.forTab(TAB);
    h2.insertAdjacentHTML('afterend', '<p class="noprint howto-row"><button type="button" id="howto" class="btn sec howto" data-act="tbhowto" data-sec="' + E(id) + '">？ この画面の読み方</button></p>');
  }
  // ---- 年末調整の画面（会社員）
  function nencho() {
    const { V, Y, P } = S(); const f = A.F(true); const n = f.nencho || { answers: {}, done: false }; const a = n.answers || {};
    const plan = TB.nenchoPlan(a);
    let h = '<h2>年末調整（会社でする年末の手続き）' + U.wareki(Y) + '分</h2><div class="yr">';
    h += '<div class="card"><h3>1. 当てはまる物に ✓ を付けてください</h3><p class="muted">分からない物は空けておいてかまいません。あとで変えられます。</p><div class="nq">' + TB.NQ.map(([k, l]) => '<label class="nqrow"><input type="checkbox" data-nq="' + k + '"' + (a[k] ? ' checked' : '') + '> ' + E(l) + '</label>').join('') + '</div></div>';
    h += '<div class="card hi" id="nencho-plan"><h3>2. 勤務先に出す申告書</h3><ol class="nplan">' + plan.forms.map((x) => '<li><b>' + E(x.name) + '</b><div>' + E(x.why) + '</div><button type="button" class="btn sec small" data-act="tbhowsec" data-sec="' + E(x.sec) + '">書き方を見る</button></li>').join('') + '</ol>';
    h += '<h3>3. そろえる証明書</h3>' + (plan.certs.length ? '<ul class="ncerts">' + plan.certs.map((x) => '<li>□ ' + E(x) + '</li>').join('') + '</ul>' : '<p>今の答えでは、添える証明書はありません。</p>');
    h += '<p class="muted">締め切りは勤務先が決めます。勤務先の案内を確かめてください。</p>';
    h += '<div class="row noprint"><button class="btn" data-act="print" data-lockok>この一覧を印刷する</button>' + (n.done ? '<span class="badge b-ok">勤務先に出しました</span><button class="btn sec" data-act="tbnenchodone">「出した」を取り消す</button>' : '<button class="btn" data-act="tbnenchodone">勤務先に出した</button>') + '</div></div>';
    h += '<div class="card noprint"><h3>年末調整で済まない人</h3><p>医療費控除・ふるさと納税（6団体以上など）・住宅ローン控除の1年目は、年末調整ではできず確定申告です。</p>' + (SN.tool.id === 'nenmatsu' ? '<p>確定申告の準備は' + E(SN.tools.nm('shinkoku')) + '、医療費の集計は' + E(SN.tools.nm('iryouhi')) + '（どちらも別の道具）でできます。</p>' : '') + '<div class="row"><button class="btn sec" data-act="tbhowsec" data-sec="nc-not">くわしく見る</button>' + (SN.steps.visibleTabs(V, f).includes('flow') ? '<button class="btn sec" data-tab="flow">「' + E(Object.fromEntries(SN.steps.TABS).flow) + '」で確かめる</button>' : '') + '</div></div>';
    h += '<div class="card noprint"><h3>' + E(SN.rules.fill(S().Y, '{{年分}}')) + 'で変わった点</h3><p>基礎控除が上がり（合計所得489万円以下は104万円）、扶養に入れられる家族の所得の条件が62万円以下（給与だけなら年収136万円以下）になりました。</p><button class="btn sec" data-act="tbhowsec" data-sec="nc-changes">くわしく見る</button></div>';
    return h + '</div>';
  }
  // ---- 作成コーナーの入力（kc）: 手引きの作成コーナーの章を、立場に合わせて出す
  function kc() {
    const { V, Y, P } = S(); const f = A.F(true); const role = V.settings.role; const m = modeOf();
    const list = [];
    if (SN.tool.id === 'iryouhi') list.push(['kc-medical', '医療費控除']);
    else {
      if (role === 'pension' || role === 'helper' || f.profile.pension) list.push(['kc-pension', '年金']);
      if (role === 'business' || f.profile.business || f.business) list.push(['kc-business', '個人事業']);
      if (!list.length) list.push(['kc-pension', '年金']);
    }
    if (!tb.kcCh || !list.some((x) => x[0] === tb.kcCh)) tb.kcCh = list[0][0];
    let h = '<h2>' + A.T('kc') + 'の入力</h2><div class="noprint"><p>国の作成コーナーで、<b>どの画面で、何を押して、どの数字を入れるか</b>を順番に並べました。印刷して、横に置きながら進めてください。</p><div class="row"><button class="btn" data-act="printkc" data-lockok>印刷する</button>' + (f[A.kcFlag()] ? '<span class="badge b-ok">印刷済み</span>' : '<button class="btn sec" data-act="kcdone" data-lockok>画面で見るので済みにする</button>') + '</div>' + modeBar();
    if (list.length > 1) h += '<div class="row" role="group" aria-label="どの手順">' + list.map(([id, l]) => '<button type="button" class="btn ' + (id === tb.kcCh ? '' : 'sec') + '" data-act="tbkc" data-ch="' + id + '" aria-pressed="' + (id === tb.kcCh) + '">' + E(l) + '</button>').join('') + '</div>';
    h += '</div>';
    h += '<div id="guide" class="card">' + TB.chapterHTML(V, Y, P, tb.kcCh, m) + '</div>';
    return h;
  }
  Object.assign(A.parts, { tebiki, nencho, kc });
  const prevAfter = A.after; A.after = function () { if (prevAfter) prevAfter(); injectHowto(); };
  SN.app5 = { tb, showSec, go, modeOf, modeBarHTML: modeBar };

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('button[data-act]'); if (!t) return;
    const a = t.dataset.act;
    if (a === 'tbmode') { ev.preventDefault(); setMode(t.dataset.mode); }
    else if (a === 'tbch') { tb.ch = t.dataset.ch; tb.sec = null; A.render(); const b = $('#tb-body h2'); if (b) { b.setAttribute('tabindex', '-1'); b.focus(); } }
    else if (a === 'tbgo') { ev.preventDefault(); const d = $('#dlg'); if (d.open) d.close('close'); go(t.dataset.ch, t.dataset.sec); }
    else if (a === 'tbhowto' || a === 'tbhowsec') showSec(t.dataset.sec);
    else if (a === 'tbprint') G.print();
    else if (a === 'tbclear') { tb.q = ''; A.render(); }
    else if (a === 'tbkc') { tb.kcCh = t.dataset.ch; A.render(); }
    else if (a === 'tbnenchodone') { const f = A.F(true); const on = !(f.nencho && f.nencho.done); A.mutate(on ? '「年末調整の申告書を出した」' : '「年末調整の申告書を出した」の取り消し', () => { const g = A.F(true); g.nencho = g.nencho || { answers: {}, done: false }; g.nencho.done = on; }); A.render(); A.toast(on ? '「勤務先に出した」にしました' : '「出した」を取り消しました'); }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target; if (!el.dataset || !el.dataset.nq) return;
    const k = el.dataset.nq; const on = el.checked;
    A.mutate('年末調整の質問の答え', () => { const g = A.F(true); g.nencho = g.nencho || { answers: {}, done: false }; g.nencho.answers = Object.assign({}, g.nencho.answers, { [k]: on }); });
    A.render(); const back = document.querySelector('[data-nq="' + k + '"]'); if (back) back.focus();
  });
  document.addEventListener('input', (ev) => {
    if (ev.target.id !== 'tb-q') return; tb.q = ev.target.value; const r = $('#tb-results'); if (r) r.innerHTML = resultsHTML();
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
