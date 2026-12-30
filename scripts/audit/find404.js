const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');
const PORT = 9407;
const BASE = 'http://127.0.0.1:4321';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-f4-'));
  const edge = spawn(process.env.EDGE_PATH, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + dir, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable'); await c.send('Runtime.enable'); await c.send('Network.enable');
    const bad = [];
    c.on((m) => {
      if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) bad.push(m.params.response.status + ' ' + m.params.response.url);
      if (m.method === 'Network.loadingFailed') bad.push('FAILED ' + m.params.errorText + ' ' + (m.params.requestId||''));
    });
    for (const w of [320, 375, 600, 820, 1440]) {
      bad.length = 0;
      await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: w <= 820, screenWidth: w, screenHeight: 800 });
      await c.send('Page.navigate', { url: BASE + '/' });
      await sleep(2000);
      await c.eval('(async()=>{const s=innerHeight*0.8;for(let y=0;y<document.documentElement.scrollHeight;y+=s){scrollTo(0,y);await new Promise(r=>setTimeout(r,80));}scrollTo(0,0);await new Promise(r=>setTimeout(r,800));})()');
      console.log(w, bad.length ? [...new Set(bad)] : 'clean');
    }
  } finally { c?.close(); edge.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
