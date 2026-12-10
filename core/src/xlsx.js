/* xlsx の最小限の読み取り（共有文字列・数値・インライン文字列） */
(function (G) {
  'use strict';
  const SN = G.SN = G.SN || {};
  const dec = (u8) => new TextDecoder().decode(u8);
  function unxml(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/_x000a_/gi, '\n'); }
  function xmlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  // <si> の本文（ふりがな rPh は除く）
  function siText(si) { return unxml((si.replace(/<rPh[\s\S]*?<\/rPh>/g, '').match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map((t) => t.replace(/^<t[^>]*>|<\/t>$/g, '')).join('')); }
  function parseSST(xml) { return (xml.match(/<si>[\s\S]*?<\/si>/g) || []).map(siText); }
  // シート名 → パス
  function sheetPaths(files) {
    const wb = dec(files['xl/workbook.xml']), rels = dec(files['xl/_rels/workbook.xml.rels']);
    const out = [];
    for (const m of wb.matchAll(/<sheet\b[^>]*name="([^"]*)"[^>]*r:id="([^"]*)"/g)) {
      const rel = rels.match(new RegExp('<Relationship[^>]*Id="' + m[2] + '"[^>]*Target="([^"]*)"')) || rels.match(new RegExp('<Relationship[^>]*Target="([^"]*)"[^>]*Id="' + m[2] + '"'));
      if (rel) out.push({ name: unxml(m[1]), path: 'xl/' + rel[1].replace(/^\/?xl\//, '').replace(/^\.\//, '') });
    }
    return out;
  }
  // → { 'B9': 値 }（数値は Number、文字は String）
  function readCells(xml, sst) {
    const cells = {};
    for (const m of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = m[1], body = m[2] || '';
      const r = (attrs.match(/\br="([A-Z]+\d+)"/) || [])[1]; if (!r) continue;
      const t = (attrs.match(/\bt="([^"]*)"/) || [])[1];
      let v;
      if (t === 'inlineStr') v = siText(body);
      else { const vm = body.match(/<v>([\s\S]*?)<\/v>/); if (!vm) continue; v = vm[1]; if (t === 's') v = sst[+v]; else if (t === 'str' || t === 'e') v = unxml(v); else if (t === 'b') v = v === '1'; else v = Number(v); }
      if (v === '' || v == null) continue;
      cells[r] = v;
    }
    return cells;
  }
  async function readWorkbook(u8) {
    const files = await SN.zip.unzip(u8);
    if (!files['xl/workbook.xml']) throw new Error('Excel（.xlsx）のファイルではありません');
    const sst = files['xl/sharedStrings.xml'] ? parseSST(dec(files['xl/sharedStrings.xml'])) : [];
    return { files, sheets: sheetPaths(files).map((s) => ({ name: s.name, cells: files[s.path] ? readCells(dec(files[s.path]), sst) : {} })) };
  }
  // シートの表 → 行の配列（列 A.. の文字）
  function cellsToRows(cells) {
    const rows = [];
    for (const [ref, v] of Object.entries(cells)) {
      const m = ref.match(/^([A-Z]+)(\d+)$/); let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
      const r = +m[2] - 1; (rows[r] = rows[r] || [])[c - 1] = v;
    }
    return rows.map((r) => (r || []).map((x) => x == null ? '' : x)).filter((r) => r.some((x) => x !== ''));
  }
  SN.xlsx = { readWorkbook, readCells, parseSST, siText, sheetPaths, unxml, xmlEsc, cellsToRows };
})(typeof globalThis !== 'undefined' ? globalThis : this);
