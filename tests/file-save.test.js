'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { readFileSync } = require('node:fs');
const base = require('../core/src/index.js');
const code = readFileSync(require.resolve('../core/app/app.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
function session() {
  const SN = { ...base };
  const entries = new Map(), elements = new Map(), writes = [];
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      classList: { toggle() {}, add() {}, remove() {} }, style: {}, setAttribute() {}
    });
    return elements.get(id);
  };
  const handle = {
    name: 'personal.json',
    queryPermission: async () => 'granted',
    createWritable: async () => {
      let payload;
      return {
        async write(text) { payload = JSON.parse(text); },
        async close() { writes.push(payload); },
        async abort() { payload = null; }
      };
    }
  };
  const win = {
    SN, setTimeout() {}, clearTimeout() {}, showSaveFilePicker: async () => handle,
    document: { querySelector: element, querySelectorAll: () => [], documentElement: element('root') },
    localStorage: { getItem: k => entries.get(k), setItem: (k,v) => entries.set(k,v) }
  };
  runInNewContext(code, win);
  const A = SN.app;
  A.parts.welcome = () => '';
  const note = id => Object.assign(SN.model.newVault(), { fixture: id });
  A.set({ V: note('original') });
  return { win, A, handle, writes, entries, note, element };
}

test('練習・読込・復元で置き換えたデータは元のファイルに書かない', async () => {
  const { A, writes, entries, note } = session();
  await A.chooseFile();
  A.replaceAll(note('another'), '別のノート');
  A.saveNow();
  await tick();
  assert.deepEqual(writes.map(v => v.fixture), ['original']);
  assert.equal(JSON.parse(entries.get(A.KEY)).fixture, 'another');
  assert.equal(A.fileInfo().handle, false);
  assert.equal(A.fileInfo().lastFile, null);
});

test('消去時は保存先と元に戻す履歴も解放する', async () => {
  const { A, note } = session();
  A.replaceAll(note('another'), '別のノート');
  await A.chooseFile();
  A.set({ V: null, P: null, Y: null });
  assert.equal(A.fileInfo().handle, false);
  assert.equal(A.isDirty(), false);
  A.undo();
  assert.equal(A.state().V, null);
});

test('保存先を選んでいる間に別のデータに切り替えても接続しない', async () => {
  const { A, handle, writes, win, note } = session();
  let resolve;
  win.showSaveFilePicker = () => new Promise(r => { resolve = r; });
  const pending = A.chooseFile();
  A.set({ V: note('later') });
  resolve(handle);
  await pending;
  assert.equal(writes.length, 0);
  assert.equal(A.fileInfo().handle, false);
});

test('書込み中の切替では前のファイルを閉じて確定しない', async () => {
  const { A, handle, note } = session();
  let proceed, aborts = 0, commits = 0;
  handle.createWritable = async () => ({
    write: () => new Promise(r => { proceed = r; }),
    close: async () => { commits++; },
    abort: async () => { aborts++; }
  });
  const choosing = A.chooseFile();
  await tick();
  A.replaceAll(note('later'), '切替');
  proceed();
  await choosing;
  assert.equal(aborts, 1);
  assert.equal(commits, 0);
  assert.equal(A.isDirty(), true);
});

test('短時間に変更が重なっても一番新しいデータで確定する', async () => {
  const { A, handle, writes } = session();
  await A.chooseFile();
  let proceed;
  handle.queryPermission = () => new Promise(r => { proceed = r; });
  A.state().V.fixture = 'old';
  A.saveNow();
  await tick();
  A.state().V.fixture = 'new';
  A.saveNow();
  handle.queryPermission = async () => 'granted';
  proceed('granted');
  await tick();
  assert.deepEqual(writes.map(v => v.fixture), ['original', 'new']);
});

test('ファイルへの保存が失敗したら成功と表示せず書込みを破棄する', async () => {
  const { A, handle, element } = session();
  let aborts = 0;
  handle.createWritable = async () => ({
    async write() { throw new Error('容量不足'); },
    async abort() { aborts++; }
  });
  await A.chooseFile();
  assert.equal(aborts, 1);
  assert.match(A.fileInfo().err, /容量不足/);
  assert.equal(A.fileInfo().lastFile, null);
  assert.doesNotMatch(element('#savestate').innerHTML, /保存済み/);
});

test('ブラウザの保存失敗はファイルの保存結果と分けて表示する', async () => {
  const { A, win, element } = session();
  const ok = win.localStorage.setItem;
  win.localStorage.setItem = () => { throw new Error('quota'); };
  A.saveNow();
  await A.chooseFile();
  assert.match(element('#savestate').innerHTML, /このパソコンに保存できません/);
  assert.doesNotMatch(element('#savestate').innerHTML, /このパソコンに自動保存 ✓/);
  win.localStorage.setItem = ok;
  A.saveNow();
  assert.match(element('#savestate').innerHTML, /このパソコンに自動保存 ✓/);
});
