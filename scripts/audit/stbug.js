/* Reproduce and characterise the ScrollTrigger.refresh() exception that
   collapses the home page to one viewport. Captures the full stack rather
   than the truncated console line. Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9460);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-st-'));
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

    const errors = [];
    c.on((m) => {
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        errors.push(d.exception?.description || d.text || JSON.stringify(d));
      }
    });

    let failures = 0;
    const runs = Number(process.env.RUNS || 10);
    for (let i = 0; i < runs; i += 1) {
      const widths = process.env.ST_WIDTHS
        ? process.env.ST_WIDTHS.split(',').map(Number)
        : [360, 768, 1024, 1366, 1440, 1920];
      const w = widths[i % widths.length];
      const h = w <= 430 ? 780 : w <= 820 ? 1024 : w <= 1366 ? 800 : 1080;
      errors.length = 0;
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w <= 820,
        screenWidth: w,
        screenHeight: h,
      });
      await c.send('Page.navigate', { url: `${BASE}/` });
      await sleep(3500);
      const docH = await c.eval('document.documentElement.scrollHeight');
      const collapsed = docH <= h + 10;
      if (collapsed || errors.length) failures += 1;
      console.log(
        `run ${String(i + 1).padStart(2)} @${String(w).padStart(4)}  docHeight=${String(docH).padStart(6)} ${collapsed ? 'COLLAPSED' : 'ok'}  errors=${errors.length}`
      );
      if (errors.length && i < 3) console.log(errors[0].split('\n').slice(0, 10).join('\n'));
    }
    console.log(`\n${failures}/${runs} runs failed`);
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
