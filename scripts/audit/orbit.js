/* Focused probes: the orbit's parked layout, and the mobile drawer.
   Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9377);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-orb-'));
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

    const viewport = async (width, height) => {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor: 1,
        mobile: width <= 820,
        screenWidth: width,
        screenHeight: height,
      });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: width <= 820 });
    };

    console.log('=== orbit node placement ===');
    for (const width of [320, 390, 430, 600, 768]) {
      await viewport(width, 780);
      await c.send('Page.navigate', { url: `${BASE}/#skills` });
      await sleep(3200);
      const r = await c.eval(String.raw`(() => {
        const stage = document.querySelector('.sk-orbit__stage');
        const nodes = [...document.querySelectorAll('.sk-orbit__node')];
        const sb = stage.getBoundingClientRect();
        return {
          live: stage.hasAttribute('data-live'),
          stage: [Math.round(stage.clientWidth), Math.round(stage.clientHeight)],
          nodes: nodes.map((n) => {
            const r = n.getBoundingClientRect();
            const s = getComputedStyle(n);
            return {
              offX: Math.round(r.left - sb.left),
              offY: Math.round(r.top - sb.top),
              transform: s.transform === 'none' ? 'none' : s.transform.replace(/\s+/g, ''),
            };
          }),
        };
      })()`);
      const distinct = new Set(r.nodes.map((n) => `${n.offX},${n.offY}`)).size;
      console.log(
        `  ${String(width).padStart(4)} live=${r.live ? 'Y' : 'N'} stage=${r.stage.join('x')} distinctPositions=${distinct}/6`
      );
      if (distinct < 6) {
        for (const n of r.nodes) console.log(`        at ${n.offX},${n.offY}  ${n.transform}`);
      }
    }

    console.log('\n=== mobile drawer 390x780 ===');
    await viewport(390, 780);
    await c.send('Page.navigate', { url: `${BASE}/` });
    await sleep(2500);
    console.log(
      await c.eval(String.raw`(async () => {
        window.scrollTo(0, 400);
        await new Promise(r => setTimeout(r, 500));
        const before = window.scrollY;
        document.querySelector('.header__hamburger').click();
        await new Promise(r => setTimeout(r, 700));
        window.scrollBy(0, 800);
        await new Promise(r => setTimeout(r, 500));
        const nav = document.querySelector('.header__nav');
        const box = nav.getBoundingClientRect();
        const last = document.querySelector('.header__nav-actions')?.lastElementChild;
        const lb = last ? last.getBoundingClientRect() : null;
        return {
          open: nav.classList.contains('header__nav--open'),
          bodyOverflow: document.body.style.overflow || '(none)',
          htmlScrollLocked: document.documentElement.hasAttribute('data-scroll-locked'),
          backgroundMovedBy: window.scrollY - before,
          navOverflowY: getComputedStyle(nav).overflowY,
          navContentOverflow: nav.scrollHeight - Math.ceil(box.height),
          lastActionReachable: lb ? lb.bottom <= window.innerHeight + 1 : null,
        };
      })()`)
    );

    console.log('\n=== mobile drawer landscape 740x360 ===');
    await viewport(740, 360);
    await c.send('Page.navigate', { url: `${BASE}/` });
    await sleep(2500);
    console.log(
      await c.eval(String.raw`(async () => {
        document.querySelector('.header__hamburger').click();
        await new Promise(r => setTimeout(r, 700));
        const nav = document.querySelector('.header__nav');
        const box = nav.getBoundingClientRect();
        const last = document.querySelector('.header__nav-actions')?.lastElementChild;
        const lb = last ? last.getBoundingClientRect() : null;
        const links = [...document.querySelectorAll('.header__nav-link')].map(a => Math.round(a.getBoundingClientRect().bottom));
        return {
          viewportH: window.innerHeight,
          navHeight: Math.round(box.height),
          navScrollHeight: nav.scrollHeight,
          overflowsBy: nav.scrollHeight - Math.ceil(box.height),
          navOverflowY: getComputedStyle(nav).overflowY,
          linkBottoms: links,
          lastActionBottom: lb ? Math.round(lb.bottom) : null,
          lastActionReachable: lb ? lb.bottom <= window.innerHeight + 1 : null,
        };
      })()`)
    );
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
