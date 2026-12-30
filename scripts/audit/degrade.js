/* Does the content survive when the motion does?
 *
 * Three degraded conditions, because the brief asks that essential content stay
 * visible and functional even if the animation layer fails:
 *
 *   reduced   prefers-reduced-motion: reduce — no Lenis, no reveal observer,
 *             no hero timeline, no custom cursor
 *   nojs      JavaScript disabled outright
 *   noanim    JavaScript on, but the reveal observer's flag stripped off
 *             <html> after it has armed — i.e. the stylesheet is hiding
 *             elements and nothing is left to reveal them
 *
 * Reports how much text each route actually renders and whether anything is
 * left stranded at opacity 0. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9610);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4322}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MEASURE = String.raw`(() => {
  const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
  const hidden = [];
  for (const el of document.querySelectorAll('[data-reveal], [data-hero], .hero, section[id]')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (s.display === 'none') continue;
    if (Number(s.opacity) < 0.05 || s.visibility === 'hidden') {
      const cls = typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '';
      hidden.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + cls) + ' op=' + s.opacity);
    }
    void r;
  }
  return {
    chars: text.length,
    words: text ? text.split(' ').length : 0,
    sections: document.querySelectorAll('section[id]').length,
    headings: document.querySelectorAll('h1,h2,h3').length,
    links: document.querySelectorAll('a[href]').length,
    stranded: hidden.slice(0, 12),
    strandedCount: hidden.length,
    sample: text.slice(0, 110),
  };
})()`;

const WAIT = String.raw`(async () => {
  for (let i = 0; i < 100; i++) {
    if (document.querySelector('.hero') || document.querySelector('.case') || document.querySelector('.nf')) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
})()`;

const ROUTES = ['/', '/work/photoframes-studio', '/404.html'];

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-degrade-'));
  const edge = spawn(
    EDGE,
    ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' }
  );

  const rows = [];
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 1280, height: 900, deviceScaleFactor: 1, mobile: false,
      screenWidth: 1280, screenHeight: 900,
    });

    for (const mode of ['normal', 'reduced', 'nojs', 'noanim']) {
      await c.send('Emulation.setEmulatedMedia', {
        features: mode === 'reduced' ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [],
      });
      await c.send('Emulation.setScriptExecutionDisabled', { value: mode === 'nojs' });

      for (const route of ROUTES) {
        await c.send('Page.navigate', { url: BASE + route });
        if (mode === 'nojs') {
          await sleep(1200);
        } else {
          await c.eval(WAIT);
          /* Long enough for the hero's opening to have FINISHED, not merely
             started. The timeline runs ~2.35s and is gated behind a webfont
             wait of up to 0.9s, so a 2.6s sample caught it mid-flight and
             reported its from-states — elements legitimately at opacity 0
             with a running timeline still to reveal them — as stranded
             content. The question this probe is asking is what is left hidden
             when there is nothing left to show it, which can only be asked
             after the animation layer has had its turn. */
          await sleep(5000);
          if (mode === 'noanim') {
            /* Strip the flag the reveal stylesheet keys off, as though the
               observer had armed and then died. Anything still hidden after
               this is hidden with nothing left to show it. */
            await c.eval(`document.documentElement.removeAttribute('data-rv')`);
            await sleep(400);
          }
        }
        const m = await c.eval(MEASURE);
        rows.push({ mode, route, ...m });
        console.log(
          `${mode.padEnd(7)} ${route.padEnd(26)} words=${String(m.words).padStart(5)}  sections=${m.sections}  h=${m.headings}  links=${String(m.links).padStart(3)}  stranded=${m.strandedCount}${m.strandedCount ? ' [' + m.stranded.join(', ') + ']' : ''}`
        );
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'degrade.json'), JSON.stringify(rows, null, 2));
  console.log('\nwrote scripts/audit/degrade.json');
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
