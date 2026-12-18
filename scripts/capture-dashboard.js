// Author: Victor Ibhafidon in collaboration with Muse
// Captures a real dashboard screenshot for the README.
// Usage: start the app (npm start), then run: node scripts/capture-dashboard.js
// Env: APP_URL (default http://127.0.0.1:3000), CHROME_BIN (path to Chromium).
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:3000';
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'dashboard.png');
const DEBUG_PORT = 9333;

function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (fs.existsSync(cache)) {
    for (const dir of fs.readdirSync(cache).sort().reverse()) {
      const candidates = [
        path.join(cache, dir, 'chrome-linux64', 'chrome'),
        path.join(cache, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
      ];
      for (const c of candidates) if (fs.existsSync(c)) return c;
    }
  }
  return 'chromium';
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const chrome = spawn(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--window-size=1600,1000', 'about:blank',
  ], { stdio: 'ignore' });
  try {
    let targets;
    for (let i = 0; i < 50; i++) {
      try {
        targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json();
        if (targets.length) break;
      } catch { /* not up yet */ }
      await sleep(200);
    }
    const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    };
    const send = (method, params = {}) => new Promise((res) => {
      const myId = ++id;
      pending.set(myId, res);
      ws.send(JSON.stringify({ id: myId, method, params }));
    });
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: APP_URL });
    await sleep(1500);
    // Demo credentials are prefilled in the demo login form.
    await send('Runtime.evaluate', { expression: "document.getElementById('loginBtn').click()" });
    await sleep(2500);
    const check = await send('Runtime.evaluate', {
      expression: "JSON.stringify({appVisible:!document.getElementById('app').classList.contains('hidden'),title:document.getElementById('pageTitle').textContent,text:document.getElementById('content').innerText.slice(0,120)})",
      returnByValue: true,
    });
    const state = JSON.parse(check.result.result.value);
    if (!state.appVisible) throw new Error('Dashboard did not load after demo login: ' + JSON.stringify(state));
    console.log('Dashboard state:', state);
    const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, Buffer.from(shot.result.data, 'base64'));
    console.log('Saved', OUT, fs.statSync(OUT).size, 'bytes');
    ws.close();
  } finally {
    chrome.kill();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
