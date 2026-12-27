'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

const note = id => ({ id, people: [{ id: 'A', label: 'A' }], settings: {}, filings: {} });
const tick = () => new Promise(resolve => setImmediate(resolve));

function session() {
  const nodes = new Map(), records = new Map(), writes = [], events = {};
  function el(key) {
    if (!nodes.has(key)) nodes.set(key, {
      classList: { toggle() {}, add() {}, remove() {} }, style: {}, setAttribute() {},
      addEventListener(name, fn) { this[name] = fn; }, click() {}, appendChild() {}
    });
    return nodes.get(key);
  }
  const SN = {
    tool: { key: 'test', slug: 'test', name: 'test' },
    model: { useMask() {}, load: JSON.parse },
    util: { esc: String, todayISO: () => '2000-01-01' },
    history: { create: () => ({}), record() {}, isLocked: () => false,
      canUndo: () => false, canRedo: () => false, addSnapshot: (items, entry) => [entry, ...items] },
    importer: { decodeText: bytes => new TextDecoder().decode(bytes) }
  };
  const win = {
    SN, Blob, URL: { createObjectURL: () => 'blob:test' }, setTimeout() {}, clearTimeout() {},
    addEventListener(name, fn) { events[name] = fn; },
    document: { querySelector: el, querySelectorAll: () => [], documentElement: el('root'),
      addEventListener() {}, createElement: el, body: el('body') },
    localStorage: { getItem: k => records.get(k) ?? null, setItem: (k, v) => records.set(k, v),
      removeItem: k => records.delete(k) },
    showSaveFilePicker: async () => ({
      name: 'target.json',
      async createWritable() {
        let bytes;
        return { async write(data) { bytes = data; }, async close() { writes.push(JSON.parse(bytes)); } };
      }
    })
  };
  const load = name => runInNewContext(readFileSync(require.resolve('../core/app/' + name), 'utf8'), win);
  load('app.js');
  const A = SN.app;
  A.parts.welcome = () => '';
  A.setTab = A.render = () => {};
  A.ask = async () => ({ value: 'ok' });
  load('app4.js');

  // Let the test decide when the read completes, independent of wall time.
  function pending(id, input = '#f-json', name = 'test.json') {
    let finish, fail;
    const bytes = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
    const done = el(input).change({ target: { files: [{ name, arrayBuffer: () => bytes }] } });
    return { done, resolve: () => finish(new TextEncoder().encode(JSON.stringify(note(id)))), fail };
  }
  return { A, SN, win, el, records, writes, events, pending };
}

test('消去前に始めた読み込みでノートや履歴を復活させず、消去後の新規読込は許可する', async () => {
  const { A, records, pending } = session();
  A.set({ V: note('first') }); A.saveNow();
  const earlier = pending('delayed');
  await A.act('wipe');
  earlier.resolve(); await earlier.done;
  assert.equal(A.state().V, null);
  assert.equal(records.size, 0);
  const fresh = pending('fresh');
  fresh.resolve(); await fresh.done;
  assert.equal(JSON.parse(records.get(A.KEY)).id, 'fresh');
});

test('先に選んだファイルが後から届いても新しい選択を置き換えない', async () => {
  const { A, pending } = session();
  let dialogs = 0;
  A.ask = async () => { dialogs++; return { value: 'replace' }; };
  const first = pending('first'), second = pending('second');
  second.resolve(); await second.done;
  first.resolve(); await first.done;
  assert.equal(A.state().V.id, 'second');
  assert.equal(dialogs, 0);
});

test('確認中に切り替えた場合も古い答えは適用しない', async () => {
  const { A, pending } = session();
  A.set({ V: note('first') });
  let confirm;
  A.ask = () => new Promise(resolve => { confirm = resolve; });
  const file = pending('delayed');
  file.resolve(); await tick();
  A.set({ V: note('new') });
  confirm({ value: 'replace' }); await file.done;
  assert.equal(A.state().V.id, 'new');
});

test('ファイル解析中の切り替えで古いプレビューを残さない', async () => {
  const { SN, A, pending } = session();
  let resume;
  SN.xlsx = { readWorkbook: () => new Promise(resolve => { resume = resolve; }) };
  A.set({ V: note('old') });
  const file = pending('book', '#f-any', 'test.xlsx');
  file.resolve(); await tick();
  A.set({ V: note('new') });
  resume({ sheets: [] }); await file.done;
  assert.equal(A.getPreview(), null);
});

test('読めないファイルを知らせて元のノートを保つ', async () => {
  const { A, pending, el } = session();
  A.set({ V: note('original') });
  const file = pending('bad');
  file.fail(new Error('read')); await file.done;
  assert.equal(A.state().V.id, 'original');
  assert.match(el('#toast').textContent, /読み込めません/);
});

test('履歴の容量不足を知らせ、入れ替え時にも保存済みと案内しない', async () => {
  const { A, win, el, pending, records } = session();
  A.set({ V: note('old') });
  win.localStorage.setItem = () => { throw new Error('quota'); };
  await A.act('snapnow');
  assert.match(el('#toast').textContent, /保存できません/);
  let description;
  A.ask = async (_, message) => { description = message; return null; };
  const file = pending('new');
  file.resolve(); await file.done;
  assert.match(description, /保存できません/);
  assert.equal(records.size, 0);
  assert.equal(A.state().V.id, 'old');
});

test('控えのダウンロードでは接続中の別ファイルの書き込みを確定扱いしない', async () => {
  const { A, el, events, writes } = session();
  A.set({ V: { ...note('old'), people: [] } });
  await A.chooseFile();
  const previous = A.fileInfo().lastFile;
  A.mutate('edit', () => { A.state().V.id = 'new'; });
  A.backup();
  assert.deepEqual(writes.map(row => row.id), ['old']);
  assert.equal(A.fileInfo().lastFile, previous);
  assert.doesNotMatch(el('#savestate').innerHTML, /保存済み/);
  let warned = false;
  events.beforeunload({ preventDefault() { warned = true; } });
  assert.equal(warned, true);
});

test('ダウンロード時に端末の保留分を保存し、保存できない場合は警告を保つ', () => {
  const { A, win, records, el } = session();
  A.set({ V: note('old') });
  A.mutate('edit', () => { A.state().V.id = 'new'; });
  A.backup();
  assert.equal(JSON.parse(records.get(A.KEY)).id, 'new');
  assert.equal(A.isDirty(), false);
  assert.match(el('#savestate').innerHTML, /ダウンロード開始/);
  win.localStorage.setItem = () => { throw new Error('quota'); };
  A.mutate('edit', () => { A.state().V.id = 'unsaved'; });
  A.backup();
  assert.equal(A.isDirty(), true);
  assert.match(el('#savestate').innerHTML, /保存できません/);
  assert.equal(JSON.parse(records.get(A.KEY)).id, 'new');
});
