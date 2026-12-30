const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');
const EDGE = process.env.EDGE_PATH || 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe';
const PORT = 9401;
const BASE = 'http://127.0.0.1:4321';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-ch-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 600, height: 1024, deviceScaleFactor: 1, mobile: true, screenWidth: 600, screenHeight: 1024 });
    await c.send('Page.navigate', { url: `${BASE}/work/photoframes-studio` });
    await sleep(2500);
    const out = await c.eval(String.raw`(() => {
      const el = [...document.querySelectorAll('.case__block-label')].find(e => e.getBoundingClientRect().width > window.innerWidth);
      if (!el) return 'none wider than viewport';
      const chain = [];
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const r = n.getBoundingClientRect();
        const s = getComputedStyle(n);
        chain.push({
          el: n.tagName.toLowerCase() + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).join('.') : ''),
          left: Math.round(r.left), right: Math.round(r.right), w: Math.round(r.width),
          display: s.display, gtc: s.gridTemplateColumns, padding: s.padding, margin: s.margin,
          maxW: s.maxWidth, overflowX: s.overflowX,
        });
      }
      return { vw: window.innerWidth, chain };
    })()`);
    console.log(JSON.stringify(out, null, 1));
  } finally { c?.close(); edge.kill(); }
})().catch((e) => { console.error(e); process.exit(1); });
