/* Behavioural probes for the things a static measurement cannot see: the
   custom cursor's visibility gate while the navigation drawer holds a scroll
   lock, the drawer's own lock/release cycle, duplicate form submission, and
   anchor landing. Driven at a narrow width with a FINE pointer, which is the
   combination the drawer and the custom cursor both exist at — a desktop
   window under 900px wide. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9570);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WAIT_SHELL = String.raw`(async () => {
  for (let i = 0; i < 120; i++) {
    if (document.querySelector('.hero') || document.querySelector('.case')) return true;
    await new Promise(r => setTimeout(r, 100));
  }
  return false;
})()`;

/* Reports what a visitor would actually SEE as a pointer: whether the native
   cursor has been taken away, and what opacity each custom layer is painted
   at. "none of the above" is the failure state — no native cursor and no
   custom one drawn. */
const CURSOR_STATE = String.raw`(() => {
  const html = document.documentElement;
  const dot = document.querySelector('.cursor-dot');
  const shape = document.querySelector('.cursor-ring__shape');
  const num = (el) => el ? Number(getComputedStyle(el).opacity) : null;
  return {
    customMounted: !!document.querySelector('.cursor-root'),
    nativeHidden: html.hasAttribute('data-custom-cursor'),
    scrollLocked: html.hasAttribute('data-scroll-locked'),
    dotOpacity: num(dot),
    ringOpacity: num(shape),
    bodyCursor: getComputedStyle(document.body).cursor,
  };
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-behave-'));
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

  const results = {};
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');

    /* 860px: the drawer breakpoint is max-width 900, so the hamburger is the
       only navigation here — but the pointer is left as a real mouse, which
       is what a half-screen desktop window is. `mobile: false` and no touch
       emulation keeps `(pointer: fine)` and `(hover: hover)` matching, so the
       custom cursor mounts. */
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 860,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
      screenWidth: 860,
      screenHeight: 900,
    });

    await c.send('Page.navigate', { url: `${BASE}/` });
    await c.eval(WAIT_SHELL);
    await sleep(2800); // let the opening finish and the cursor gate settle

    // A real pointer move, so the cursor store reports `inside: true`.
    await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 430, y: 500, buttons: 0 });
    await sleep(600);

    results.cursorBeforeDrawer = await c.eval(CURSOR_STATE);

    // Open the drawer.
    const opened = await c.eval(`(() => {
      const btn = document.querySelector('.header__hamburger');
      if (!btn) return 'no hamburger';
      btn.click();
      return 'clicked';
    })()`);
    await sleep(900);
    results.drawerOpened = opened;
    results.cursorDuringDrawer = await c.eval(CURSOR_STATE);
    results.drawerVisible = await c.eval(
      `!!document.querySelector('.header__nav--open') && getComputedStyle(document.querySelector('.header__nav')).visibility`
    );

    /* Does the lock actually hold the page? Ask Lenis to travel and see
       whether it moved. */
    results.scrollHeldWhileOpen = await c.eval(`(async () => {
      const before = window.scrollY;
      const lenis = window.__lenis;
      if (lenis) lenis.scrollTo(900, { immediate: true, force: true });
      else window.scrollTo(0, 900);
      await new Promise(r => setTimeout(r, 400));
      return { before, after: window.scrollY, held: Math.abs(window.scrollY - before) < 5 };
    })()`);

    // Close via Escape and confirm the lock is released and the cursor returns.
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(900);
    await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 420, y: 480, buttons: 0 });
    await sleep(700);
    results.cursorAfterDrawer = await c.eval(CURSOR_STATE);
    results.focusAfterEscape = await c.eval(
      `document.activeElement ? document.activeElement.className || document.activeElement.tagName : '(none)'`
    );

    /* The scroll-to-top control and anchor landing, at a normal desktop size. */
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
      screenWidth: 1440, screenHeight: 900,
    });
    await c.send('Page.navigate', { url: `${BASE}/#skills` });
    await c.eval(WAIT_SHELL);
    await sleep(4000);
    results.hashLanding = await c.eval(`(() => {
      const el = document.getElementById('skills');
      if (!el) return 'no #skills element';
      const r = el.getBoundingClientRect();
      return { topOffset: Math.round(r.top), scrollY: Math.round(window.scrollY), landedOnSection: Math.abs(r.top) < 140 };
    })()`);

    /* Contact form: can it be submitted twice? The handler sets 'sending' and
       then 'sent' in the same tick, so the disabled state never commits —
       this checks whether the button is still enabled right after a submit. */
    results.formDoubleSubmit = await c.eval(`(async () => {
      const form = document.querySelector('.contact__form');
      if (!form) return 'no form';
      const btn = form.querySelector('button[type="submit"]');
      const name = form.querySelector('#name');
      const email = form.querySelector('#email');
      const msg = form.querySelector('#message');
      if (!btn || !name) return 'no controls';
      const setVal = (el, v) => {
        const setter = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set;
        setter.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      setVal(name, 'Probe'); setVal(email, 'probe@example.com'); setVal(msg, 'hello');
      await new Promise(r => setTimeout(r, 200));
      /* Submit without letting the mailto: actually navigate the page. */
      let navigations = 0;
      const guard = (e) => { navigations++; e.preventDefault(); };
      form.addEventListener('submit', guard);
      form.requestSubmit(btn);
      await new Promise(r => setTimeout(r, 50));
      const disabledRightAfter = btn.disabled;
      const labelRightAfter = btn.textContent.trim();
      form.removeEventListener('submit', guard);
      return { navigations, disabledRightAfter, labelRightAfter };
    })()`);

    results.footerYear = await c.eval(
      `(document.querySelector('.footer__legal, .footer') || {}).textContent?.match(/20\\d\\d/)?.[0] || '(not found)'`
    );

    /* An invalid slug under a static export. */
    await c.send('Page.navigate', { url: `${BASE}/work/not-a-real-project` });
    await sleep(2500);
    results.invalidSlug = await c.eval(`({
      title: document.title,
      bodyText: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 120),
      hasCase: !!document.querySelector('.case'),
    })`);

  } finally {
    c?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'behaviour.json'), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
