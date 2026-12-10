/* 間違って消えないように: 戻る・進む（何段でも）、自動で取っておく「前の状態」 */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  // 戻る・進む。state はノート全体の JSON 文字列
  function create(cap) { return { past: [], future: [], cap: cap || 50 }; }
  function record(h, before, label) { if (h.past.length && h.past[h.past.length - 1].state === before && h.past[h.past.length - 1].label === label) return; h.past.push({ label, state: before }); if (h.past.length > h.cap) h.past.shift(); h.future = []; }
  function canUndo(h) { return h.past.length > 0; }
  function canRedo(h) { return h.future.length > 0; }
  function undo(h, current) { const e = h.past.pop(); if (!e) return null; h.future.push({ label: e.label, state: current }); return e; }
  function redo(h, current) { const e = h.future.pop(); if (!e) return null; h.past.push({ label: e.label, state: current }); return e; }
  // 前の状態（スナップショット）: 最近の20個と、日ごとの1個（30日分）
  const dayOf = (iso) => String(iso).slice(0, 10);
  function addSnapshot(list, snap, opts) {
    opts = Object.assign({ recent: 20, days: 30 }, opts); list = (list || []).slice();
    if (list.length && list[0].data === snap.data) return list;
    const s = Object.assign({}, snap); if (!list.some((x) => x.daily && dayOf(x.at) === dayOf(s.at))) s.daily = true;
    list.unshift(s);
    const keep = new Set(); let n = 0; const days = new Set();
    for (const x of list) { if (n < opts.recent) { keep.add(x); n++; } }
    for (const x of list) if (x.daily && !days.has(dayOf(x.at)) && days.size < opts.days) { days.add(dayOf(x.at)); keep.add(x); }
    return list.filter((x) => keep.has(x));
  }
  function isLocked(v, year, filerId) { const f = SN.model.filing(v, year, filerId, false); return !!(f && f.locked); }
  SN.history = { create, record, canUndo, canRedo, undo, redo, addSnapshot, isLocked };
})(typeof globalThis !== 'undefined' ? globalThis : this);
