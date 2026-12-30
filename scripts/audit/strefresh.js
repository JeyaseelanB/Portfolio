/* Isolates the intermittent `Cannot read properties of undefined (reading
 * 'end')` thrown from inside ScrollTrigger's own refresh.
 *
 * stbug.js could not reproduce it: a plain load and settle is clean 15 times
 * out of 15. It only appears in the full responsive audit, which does two
 * things stbug does not — it scrolls the whole document, and it resizes the
 * viewport between runs. This narrows which of those is responsible by
 * running each in isolation, with the full stack captured rather than the
 * console's truncated line. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9720);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4323}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WAIT = String.raw`(async () => {
  for (let i = 0; i < 150; i++) {
    if (document.documentElement.lang === 'en' && document.querySelector('.hero')) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
})()`;

const SCROLL_THROUGH = String.raw`(async () => {
  const lenis = window.__lenis;
  const goto = (y) => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
  const step = window.innerHeight * 0.8;
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    goto(y);
    await new Promise(r => setTimeout(r, 90));
  }
  goto(document.documentElement.scrollHeight);
  await new Promise(r => setTimeout(r, 400));
  goto(0);
  await new Promise(r => setTimeout(r, 1200));
})()`;

const COUNT_TRIGGERS = String.raw`(() => {
  try {
    const ST = window.ScrollTrigger || (window.gsap && window.gsap.core && null);
    return { n: -1 };
  } catch (e) { return { n: -2 }; }
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-stref-'));
  const edge = spawn(
    EDGE,
    ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' }
  );

  const widths = (process.env.ST_WIDTHS || '480,1536,3840').split(',').map(Number);
  const runs = Number(process.env.RUNS || 9);
  const modes = (process.env.ST_MODES || 'scroll,resize,both').split(',');

  let c;
  const tally = {};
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

    for (const mode of modes) {
      tally[mode] = { runs: 0, failed: 0, sample: '' };
      for (let i = 0; i < runs; i += 1) {
        const w = widths[i % widths.length];
        const h = w <= 430 ? 780 : w <= 820 ? 1024 : w <= 1366 ? 800 : 1080;

        /* The resize half: arrive at a DIFFERENT width, then change to the
           target one after the page is up. That is what the responsive audit
           does between consecutive widths. */
        const startW = mode === 'resize' || mode === 'both' ? (w === 480 ? 1440 : 480) : w;
        await c.send('Emulation.setDeviceMetricsOverride', {
          width: startW, height: h, deviceScaleFactor: 1, mobile: startW <= 820,
          screenWidth: startW, screenHeight: h,
        });

        errors.length = 0;
        /* `churn` reproduces what the responsive audit actually does between
           consecutive widths: resize the LIVE page and navigate straight over
           the top of it, with no blank document in between. The other modes
           clear to about:blank first, which tears the old page down cleanly —
           and are clean. */
        if (mode !== 'churn') {
          await c.send('Page.navigate', { url: 'about:blank' });
          await sleep(120);
        }
        await c.send('Page.navigate', { url: `${BASE}/` });
        await c.eval(WAIT);
        await sleep(1400);

        if (mode === 'resize' || mode === 'both' || mode === 'touch') {
          await c.send('Emulation.setDeviceMetricsOverride', {
            width: w, height: h, deviceScaleFactor: 1, mobile: w <= 820,
            screenWidth: w, screenHeight: h,
          });
          /* The piece the other modes were missing, and the only thing the
             responsive audit does that they did not: it flips touch
             emulation with the width. That changes what
             `(pointer: fine) and (hover: hover)` answers on a LIVE page,
             which is the query every pointer-gated effect in this project is
             mounted behind — so the whole interactive layer tears down and
             rebuilds while ScrollTrigger is mid-refresh. */
          if (mode === 'touch') {
            await c.send('Emulation.setTouchEmulationEnabled', { enabled: w <= 820 });
            await c.send('Emulation.setEmitTouchEventsForMouse', {
              enabled: w <= 820,
              configuration: w <= 820 ? 'mobile' : 'desktop',
            });
          }
          await sleep(900);
        }
        if (mode === 'scroll' || mode === 'both') {
          await c.eval(SCROLL_THROUGH);
        }
        await sleep(400);

        tally[mode].runs += 1;
        if (errors.length) {
          tally[mode].failed += 1;
          if (!tally[mode].sample) tally[mode].sample = errors[0];
        }
        console.log(`${mode.padEnd(7)} run ${String(i + 1).padStart(2)} @${String(w).padStart(4)}  errors=${errors.length}`);
      }
    }

    void COUNT_TRIGGERS;
  } finally {
    c?.close();
    edge.kill();
  }

  console.log('\n--- summary ---');
  for (const [mode, t] of Object.entries(tally)) {
    console.log(`${mode.padEnd(7)} ${t.failed}/${t.runs} runs threw`);
    if (t.sample) console.log(t.sample.split('\n').slice(0, 8).join('\n'));
  }
  fs.writeFileSync(path.join(__dirname, 'strefresh.json'), JSON.stringify(tally, null, 2));
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
