/* What is 404ing, and what is the case-study label doing outside the
   viewport. Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9399);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-404-'));
  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${dir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Network.enable');

    const bad = [];
    c.on((msg) => {
      if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
        bad.push(`${msg.params.response.status} ${msg.params.response.url}`);
      }
      if (msg.method === 'Network.loadingFailed') {
        bad.push(`FAILED ${msg.params.errorText}`);
      }
    });

    for (const [route, w, h] of [
      ['/', 320, 780],
      ['/work/xtra-construction', 1280, 800],
      ['/work/photoframes-studio', 600, 1024],
    ]) {
      bad.length = 0;
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w <= 820,
        screenWidth: w,
        screenHeight: h,
      });
      await c.send('Page.navigate', { url: BASE + route });
      await sleep(2000);
      await c.eval(String.raw`(async () => {
        const step = window.innerHeight * 0.8;
        for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise(r => setTimeout(r, 80));
        }
        window.scrollTo(0, 0);
        await new Promise(r => setTimeout(r, 300));
      })()`);
      console.log(`\n${route} @${w}`);
      console.log('  bad responses:', bad.length ? [...new Set(bad)] : 'none');

      const label = await c.eval(String.raw`(() => {
        const els = [...document.querySelectorAll('.case__block-label')];
        return els.map((el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return {
            text: (el.textContent || '').trim().slice(0, 18),
            left: Math.round(r.left),
            right: Math.round(r.right),
            w: Math.round(r.width),
            writingMode: s.writingMode,
            position: s.position,
            parent: el.parentElement.className,
            parentOverflow: getComputedStyle(el.parentElement).overflowX,
          };
        });
      })()`);
      if (label.length) console.log('  case__block-label:', JSON.stringify(label, null, 1));
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
