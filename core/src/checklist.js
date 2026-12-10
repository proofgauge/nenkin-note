/* 届く書類と期限のチェックリスト（＋カレンダー用 .ics） */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  function flags(f) { const p = (f && f.profile) || {}; return { all: true, pension: !!p.pension, salary: !!p.salary, medical: p.medical !== false, housing: !!p.housing, business: !!(p.business || (f && f.business)) }; }
  function items(v, year, filerId, today) {
    today = today || SN.util.todayISO();
    const rs = SN.rules.get(year); if (!rs) return { missing: SN.rules.missing(year), items: [] };
    const f = SN.model.filing(v, year, filerId, false); const fl = flags(f); const docs = (f && f.documents) || [];
    const out = [];
    for (const d of rs.dates) {
      if (!d.for.some((k) => fl[k])) continue;
      if (SN.tools && !SN.tools.hasDate(d.id)) continue;
      const doc = d.docKind ? docs.find((x) => x.kind === d.docKind) : null;
      let status;
      if (doc && doc.received) status = 'done';
      else if (!d.date) status = 'unknown';
      else if ((d.dateEnd || d.date) < today) status = d.docKind ? (doc ? 'late' : 'ifany') : 'past';
      else if (d.date <= today) status = 'now';
      else status = 'future';
      const src = SN.rules.source(year, d.source);
      out.push({ id: d.id, title: d.title, date: d.date, dateEnd: d.dateEnd || null, kind: d.kind, note: d.note || '', docKind: d.docKind || null, doc, status, source: src });
    }
    // 書類の表にあるのに日付表にない物（寄附金の受領証など）
    for (const doc of docs) if (!out.some((o) => o.doc === doc)) out.push({ id: 'doc-' + doc.id, title: doc.kind + (doc.issuer ? '（' + doc.issuer + '）' : ''), date: null, kind: '要確認', note: '届く時期は発行元によって違います', docKind: doc.kind, doc, status: doc.received ? 'done' : 'unknown', source: null });
    out.sort((a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : (a.date || '9999') > (b.date || '9999') ? 1 : 0);
    return { items: out };
  }
  const STATUS = { done: '受け取り済み', unknown: '時期は要確認', late: 'もう届いているはず（まだなら発行元へ）', ifany: '該当する人には届いているはず', past: '済み（日付が過ぎました）', now: '今の時期', future: 'これから' };
  // ---- .ics
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function fold(line) {
    const enc = new TextEncoder(); const out = []; let cur = '', n = 0;
    for (const ch of Array.from(line)) { const b = enc.encode(ch).length; if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; } cur += ch; n += b; }
    out.push(cur); return out.join('\r\n ');
  }
  const ymd = (iso) => iso.replace(/-/g, '');
  function nextDay(iso) { const [y, m, d] = iso.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + 1)); return t.getUTCFullYear() + SN.util.pad(t.getUTCMonth() + 1) + SN.util.pad(t.getUTCDate()); }
  function ics(list, year, who) {
    const rs = SN.rules.get(year); const stamp = ymd((rs && rs.verifiedOn) || '2026-12-09') + 'T000000Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + (SN.tool ? SN.tool.slug : 'shinkoku-note') + '//JA', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + icsEsc((SN.tool ? SN.tool.name : '申告ノート') + ' ' + SN.util.wareki(year) + '分' + (who ? '（' + who + '）' : ''))];
    let n = 0;
    for (const it of list) {
      if (!it.date || it.status === 'done') continue; n++;
      const desc = [it.kind === '公式' ? '国税庁などが公表している日付です。' : 'めやすの日付です（' + it.kind + '）。', it.note, it.source ? '出典: ' + it.source.title + ' ' + it.source.url : ''].filter(Boolean).join('\n');
      L.push('BEGIN:VEVENT', 'UID:' + it.id + '-' + year + '@' + (SN.tool ? SN.tool.slug : 'shinkoku-note') + '.invalid', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + ymd(it.date), 'DTEND;VALUE=DATE:' + nextDay(it.dateEnd || it.date), 'SUMMARY:' + icsEsc((it.kind === '公式' ? '' : '［' + it.kind + '］') + it.title), 'DESCRIPTION:' + icsEsc(desc), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P1D', 'DESCRIPTION:' + icsEsc(it.title), 'END:VALARM', 'END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return { text: L.map(fold).join('\r\n') + '\r\n', count: n };
  }
  SN.checklist = { items, ics, STATUS, fold };
})(typeof globalThis !== 'undefined' ? globalThis : this);
