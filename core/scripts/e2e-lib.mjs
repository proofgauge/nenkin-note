// e2e の共通部分: 配布 zip を日本語・空白入りの場所に展開し、ヘッドレス Chrome（CDP直接・依存なし）で file:// として開く
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const PATHS = require('./paths.js');
export const SN = PATHS.SN; export const TOOL = PATHS.tool;
export const root = PATHS.ROOT; export const core = PATHS.CORE;
export const ver = PATHS.version;
export { sleep };
const chrome = process.env.CHROME || 'google-chrome';
export const shots = path.join(root, 'docs', 'screenshots');
export async function setup(tag) {
  fs.mkdirSync(shots, { recursive: true });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), TOOL.slug + '-' + tag + '-'));
  const base = path.join(work, TOOL.name + ' 検証 フォルダ'); fs.mkdirSync(base);
  const zipPath = path.join(root, 'release', PATHS.zipName);
  if (!fs.existsSync(zipPath)) { console.error('先に npm run release を実行してください'); process.exit(2); }
  const files = await SN.zip.unzip(new Uint8Array(fs.readFileSync(zipPath)));
  for (const [name, data] of Object.entries(files)) { const p = path.join(base, name); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); }
  const dir = path.join(base, TOOL.slug + '-v' + ver);
  const html = path.join(dir, TOOL.name + '.html');
  const dlDir = path.join(work, 'downloads'); fs.mkdirSync(dlDir);
  return { work, dir, html, fileURL: pathToFileURL(html).href, dlDir };
}
async function waitForDebugger(inst, timeoutMs) {
  const deadline = Date.now() + timeoutMs; let last = '（まだ一度も応答なし）';
  while (Date.now() < deadline) {
    if (inst.spawnError) return { ok: false, why: 'Chrome を起動できませんでした: ' + inst.spawnError.message };
    if (inst.exit) return { ok: false, why: 'Chrome が途中で終了しました（終了コード ' + inst.exit.code + '）' };
    try { const r = await fetch('http://127.0.0.1:' + inst.port + '/json/version'); const v = await r.json(); if (v && v.webSocketDebuggerUrl) return { ok: true }; } catch (e) { last = (e.cause && e.cause.code) || e.message; }
    await sleep(250);
  }
  return { ok: false, why: 'デバッグ用ポートが応答しませんでした: ' + last };
}
export function stopChrome(inst) { if (!inst || !inst.proc) return; try { process.kill(-inst.proc.pid, 'SIGKILL'); } catch (e) { try { inst.proc.kill('SIGKILL'); } catch (e2) { /* */ } } try { inst.proc.stderr.destroy(); } catch (e) { /* */ } inst.proc.unref(); }
export async function launch(work) {
  const failures = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const port = 9333 + Math.floor(Math.random() * 500);
    const inst = { port, spawnError: null, exit: null, stderr: '' };
    inst.proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + path.join(work, 'profile-' + attempt), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], detached: true });
    inst.proc.on('error', (e) => { inst.spawnError = e; }); inst.proc.on('exit', (code, signal) => { inst.exit = { code, signal }; }); inst.proc.stderr.on('data', (d) => { inst.stderr = (inst.stderr + d).slice(-2000); });
    const w = await waitForDebugger(inst, +(process.env.E2E_STARTUP_TIMEOUT_MS || 30000));
    if (w.ok) return inst;
    failures.push(w.why); stopChrome(inst);
  }
  const err = new Error('Chrome を起動できませんでした（e2e は実行できていません）: ' + failures.join(' / ')); err.startup = true; throw err;
}
// ページにつなぎ、操作用の道具を返す
export async function connect(inst, env) {
  let target;
  for (let i = 0; i < 40 && !target; i++) { try { const r = await fetch('http://127.0.0.1:' + inst.port + '/json/list'); target = (await r.json()).find((t) => t.type === 'page'); } catch (e) { /* */ } if (!target) await sleep(250); }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const pending = new Map(); const st = { errors: [], requests: [], failed: new Map(), responded: new Set(), violations: [], dialogs: [] };
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); return; }
    if (d.method === 'Runtime.exceptionThrown') st.errors.push(d.params.exceptionDetails.exception ? d.params.exceptionDetails.exception.description : d.params.exceptionDetails.text);
    if (d.method === 'Network.requestWillBeSent') st.requests.push({ id: d.params.requestId, url: d.params.request.url, method: d.params.request.method });
    if (d.method === 'Network.loadingFailed') st.failed.set(d.params.requestId, d.params.blockedReason || d.params.errorText);
    if (d.method === 'Network.responseReceived') st.responded.add(d.params.requestId);
    if (d.method === 'Log.entryAdded' && /Content Security Policy|violates/i.test(d.params.entry.text)) st.violations.push(d.params.entry.text);
    if (d.method === 'Page.javascriptDialogOpening') { st.dialogs.push(d.params); send('Page.handleJavaScriptDialog', { accept: true }); }
  });
  const send = (method, params) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const J = JSON.stringify;
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 160) + ' → ' + J(r.result.exceptionDetails).slice(0, 500)); return r.result.result.value; };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Log.enable'); await send('DOM.enable');
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: env.dlDir });
  await send('Emulation.setDeviceMetricsOverride', { width: 1180, height: 900, deviceScaleFactor: 1, mobile: false });
  // 印刷・別の画面は、記録だけして実際には開かない
  const stub = () => ev('window.print=()=>{window.__printed=(window.__printed||0)+1}; window.__opened=[]; window.open=(u)=>{window.__opened.push(u); return {}}; true');
  const open = async () => { await send('Page.navigate', { url: env.fileURL }); await sleep(1200); await stub(); };
  const click = (sel) => ev('(()=>{const e=document.querySelector(' + J(sel) + '); if(!e) throw new Error("no " + ' + J(sel) + '); e.click(); return true})()');
  const exists = (sel) => ev('!!document.querySelector(' + J(sel) + ')');
  const setVal = (sel, v, evt) => ev('(()=>{const e=document.querySelector(' + J(sel) + '); if(!e) throw new Error("no " + ' + J(sel) + '); e.value=' + J(v) + '; e.dispatchEvent(new Event("input",{bubbles:true})); e.dispatchEvent(new Event(' + J(evt || 'change') + ',{bubbles:true})); return true})()');
  const check = (sel, on) => ev('(()=>{const e=document.querySelector(' + J(sel) + '); if(!e) throw new Error("no " + ' + J(sel) + '); e.checked=' + (on ? 'true' : 'false') + '; e.dispatchEvent(new Event("change",{bubbles:true})); return true})()');
  const text = (sel) => ev('(document.querySelector(' + J(sel || 'main') + ')||{}).textContent||""');
  const setFile = async (sel, file) => { const r = await send('Runtime.evaluate', { expression: 'document.querySelector(' + J(sel) + ')' }); await send('DOM.setFileInputFiles', { files: [file], objectId: r.result.result.objectId }); await sleep(700); };
  const waitFile = async (pred, ms = 8000) => { for (let t = 0; t < ms; t += 150) { const f = fs.readdirSync(env.dlDir).filter((x) => !x.endsWith('.crdownload')).find(pred); if (f) { await sleep(150); return path.join(env.dlDir, f); } await sleep(150); } return null; };
  const tab = async (t) => { await click('#tabs [data-tab=' + t + ']'); await sleep(150); };
  const hideToast = () => ev('document.querySelector("#toast").classList.remove("show"); true');
  const toast = () => text('#toast');
  const shot = async (name, full) => { await hideToast(); await sleep(250); const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full }); fs.writeFileSync(path.join(shots, name + '.png'), Buffer.from(r.result.data, 'base64')); };
  // 本物のキー入力（CDP）
  const key = async (k, opts) => { opts = opts || {}; const mod = (opts.ctrl ? 2 : 0) | (opts.shift ? 8 : 0); const code = opts.code || k; const vk = opts.vk || 0; await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, modifiers: mod, windowsVirtualKeyCode: vk }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, modifiers: mod, windowsVirtualKeyCode: vk }); await sleep(120); };
  const focus = (sel) => ev('(()=>{const e=document.querySelector(' + J(sel) + '); e.focus(); return document.activeElement===e})()');
  const rect = (sel) => ev('(()=>{const r=document.querySelector(' + J(sel) + ').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
  const rightClick = async (sel) => { await ev('document.querySelector(' + J(sel) + ').scrollIntoView({block:"center"}); true'); const p = await rect(sel); await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y }); await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'right', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'right', clickCount: 1 }); await sleep(200); };
  const longPress = async (sel) => { await ev('document.querySelector(' + J(sel) + ').scrollIntoView({block:"center"}); true'); const p = await rect(sel); await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }); await sleep(900); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(200); };
  const dlg = async (value) => { await ev('(()=>{const b=[...document.querySelectorAll("#dlg-btns button")].find(b=>b.value===' + J(value) + '); if(!b) throw new Error("no dialog button ' + value + '"); b.click(); return true})()'); await sleep(250); };
  const isLocal = (u) => /^(file|blob|data|about):/.test(u);
  const external = () => st.requests.filter((r) => !isLocal(r.url));
  return { ws, send, ev, open, click, exists, setVal, check, text, setFile, waitFile, tab, shot, key, focus, rightClick, longPress, dlg, toast, hideToast, st, external, J };
}
export function reporter() {
  const checks = []; const ok = (name, cond, extra) => { checks.push([name, !!cond, extra]); return !!cond; };
  const done = () => { let bad = 0; for (const [n, c, x] of checks) { console.log((c ? 'OK  ' : 'NG  ') + n + (c || x == null ? '' : '  → ' + String(x).slice(0, 400))); if (!c) bad++; } console.log('\n' + (checks.length - bad) + '/' + checks.length + ' OK' + (bad ? '（' + bad + '件 NG）' : '')); if (bad) process.exitCode = 1; return { total: checks.length, bad }; };
  return { ok, done, checks };
}

// 免責: どの画面でも下に1か所だけ。年分と時点は規則ファイルから入る
export async function mensekiCheck(b, ok) {
  const g = await b.ev('(()=>{const d=document.querySelectorAll("#menseki, details.menseki"); const t=d.length?d[0].textContent:""; const lab=(SN.rules.get(SN.rules.years().slice(-1)[0])||{}).label||""; return {n:d.length,t,lab}})()');
  const t = g.t;
  ok('免責: 画面の下に1か所（現状のまま・絶対はない・国税庁の最新・個別の相談ではない・申告は本人の責任・損害の責任を負わない・公的機関と無関係・いつの制度か）',
    g.n === 1 && /現状のまま/.test(t) && /絶対はありません/.test(t) && /国税庁の最新/.test(t) && /税理士/.test(t) && /申告する人の責任/.test(t) && /責任を負いません/.test(t) && /加算税/.test(t) && /公的機関とは関係ありません/.test(t) && new RegExp(g.lab + '（\\d{4}年\\d{1,2}月時点）の制度にもとづいて').test(t), t.slice(0, 200));
}
