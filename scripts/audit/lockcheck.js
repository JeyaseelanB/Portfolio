/* Does the drawer's scroll lock hold against REAL input?
 *
 * behaviour.js asked Lenis to travel with `force: true`, which is the one call
 * documented to override a stopped Lenis — so a page that moves under it is
 * not a page with a broken lock. This drives actual wheel and key events
 * through the browser instead, which is what a visitor has.
 *
 * Also renders the exported 404 document, which the local static server would
 * otherwise answer with its own plain-text "not found" rather than the page
 * Netlify serves. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9580);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4322}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WAIT_SHELL = String.raw`(async () => {
  for (let i = 0; i < 120; i++) {
    if (document.querySelector('.hero') || document.querySelector('.case')) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-lock-'));
  const edge = spawn(
    EDGE,
    ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' }
  );

  const out = {};
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');

    /* A touch phone, which is what the drawer is actually for. */
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 390, height: 780, deviceScaleFactor: 1, mobile: true,
      screenWidth: 390, screenHeight: 780,
    });
    await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });

    await c.send('Page.navigate', { url: `${BASE}/` });
    await c.eval(WAIT_SHELL);
    await sleep(3200);

    // Travel a little way down first, so "held" is distinguishable from "at top".
    await c.eval(`window.__lenis ? window.__lenis.scrollTo(1200, { immediate: true, force: true }) : window.scrollTo(0, 1200)`);
    await sleep(700);
    out.beforeOpen = await c.eval('Math.round(window.scrollY)');

    await c.eval(`document.querySelector('.header__hamburger').click()`);
    await sleep(800);
    out.locked = await c.eval(`document.documentElement.hasAttribute('data-scroll-locked')`);
    out.touchActionWhileOpen = await c.eval(
      `getComputedStyle(document.querySelector('.app__main')).touchAction`
    );

    /* Real wheel events over the page body, away from the drawer panel. */
    for (let i = 0; i < 6; i += 1) {
      await c.send('Input.dispatchMouseEvent', {
        type: 'mouseWheel', x: 195, y: 700, deltaX: 0, deltaY: 220, buttons: 0,
      });
      await sleep(90);
    }
    await sleep(600);
    out.afterWheel = await c.eval('Math.round(window.scrollY)');

    /* Real keyboard paging, with focus on the document rather than a control. */
    await c.eval(`document.activeElement && document.activeElement.blur()`);
    for (const key of ['PageDown', 'ArrowDown', 'End']) {
      await c.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown', key, code: key,
        windowsVirtualKeyCode: key === 'PageDown' ? 34 : key === 'ArrowDown' ? 40 : 35,
      });
      await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key });
      await sleep(150);
    }
    await sleep(600);
    out.afterKeys = await c.eval('Math.round(window.scrollY)');

    out.heldAgainstRealInput =
      Math.abs(out.afterWheel - out.beforeOpen) < 5 && Math.abs(out.afterKeys - out.beforeOpen) < 5;

    /* Close, and confirm the page scrolls again — a lock that never releases
       is the worse half of this bug. */
    await c.eval(`document.querySelector('.header__nav-close').click()`);
    await sleep(800);
    out.lockedAfterClose = await c.eval(`document.documentElement.hasAttribute('data-scroll-locked')`);
    await c.send('Input.dispatchMouseEvent', {
      type: 'mouseWheel', x: 195, y: 500, deltaX: 0, deltaY: 400, buttons: 0,
    });
    await sleep(900);
    out.afterCloseScroll = await c.eval('Math.round(window.scrollY)');
    out.scrollsAgainAfterClose = Math.abs(out.afterCloseScroll - out.beforeOpen) > 20;

    /* The exported 404 document, loaded directly. */
    await c.send('Page.navigate', { url: `${BASE}/404.html` });
    await sleep(2500);
    out.notFoundPage = await c.eval(`({
      title: document.title,
      text: document.body.innerText.replace(/\\s+/g, ' ').trim().slice(0, 160),
      hasLinkHome: !!document.querySelector('a[href="/"], a[href="/#work"]'),
    })`);
  } finally {
    c?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'lockcheck.json'), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
