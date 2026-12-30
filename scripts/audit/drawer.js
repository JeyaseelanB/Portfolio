/* The drawer and the scroll lock, tested against the lock's actual contract.

   Three earlier versions of this probe measured nothing useful.
   `window.scrollBy` is a programmatic scroll, which no lock can or should
   cancel. `Input.dispatchMouseEvent{type:'mouseWheel'}` is dropped while
   touch emulation is on. And `Input.synthesizeScrollGesture` does not move
   the page in this headless configuration at all — verified by swiping with
   no lock held and measuring 0px.

   So this tests the mechanism rather than the symptom, which is both
   deterministic and the thing that is actually in question:

     - the lock cancels `wheel` and `touchmove` over the page  (defaultPrevented)
     - it does NOT cancel them over an opted-in region         (the drawer)
     - `touch-action` resolves to `none` over the page and `pan-y` on the
       drawer, which is the cascade half of the same question
     - the drawer's contents are all inside its scrollable range
     - opening and closing holds the reader's scroll position

   Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9388);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PROBE = String.raw`(async () => {
  const nav = document.querySelector('.header__nav');
  const main = document.querySelector('.app__main');
  const burger = document.querySelector('.header__hamburger');

  window.scrollTo(0, 600);
  await new Promise((r) => setTimeout(r, 400));
  const before = Math.round(window.scrollY);

  /* A cancelable event of each kind at a target, reporting whether the
     lock's handlers cancelled it. This is precisely what the lock does. */
  const fire = (target, type) => {
    const Ctor = type === 'wheel' ? WheelEvent : TouchEvent;
    let event;
    try {
      event = type === 'wheel'
        ? new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 120 })
        : new TouchEvent('touchmove', { bubbles: true, cancelable: true });
    } catch {
      return 'unsupported';
    }
    target.dispatchEvent(event);
    return event.defaultPrevented;
  };

  const pageTarget = main.querySelector('p, h2, div') || main;

  const unlocked = {
    wheel: fire(pageTarget, 'wheel'),
    touchmove: fire(pageTarget, 'touchmove'),
  };

  burger.click();
  await new Promise((r) => setTimeout(r, 800));
  const atOpen = Math.round(window.scrollY);

  const panelTarget = nav.querySelector('.header__nav-link') || nav;
  const locked = {
    pageWheel: fire(pageTarget, 'wheel'),
    pageTouchmove: fire(pageTarget, 'touchmove'),
    panelWheel: fire(panelTarget, 'wheel'),
    panelTouchmove: fire(panelTarget, 'touchmove'),
    rootAttr: document.documentElement.hasAttribute('data-scroll-locked'),
    mainTouchAction: getComputedStyle(main).touchAction,
    navTouchAction: getComputedStyle(nav).touchAction,
    navOverflowY: getComputedStyle(nav).overflowY,
    navOverscroll: getComputedStyle(nav).overscrollBehaviorY,
  };

  /* Does the panel actually scroll, and does everything in it fall inside
     the range that scrolling can reach? */
  const needsScroll = nav.scrollHeight > nav.clientHeight + 1;
  nav.scrollTop = nav.scrollHeight;
  await new Promise((r) => setTimeout(r, 120));
  const scrolledTo = Math.round(nav.scrollTop);
  nav.scrollTop = 0;

  const items = [
    ...nav.querySelectorAll('.header__nav-link'),
    ...nav.querySelectorAll('.header__nav-actions a, .header__nav-actions button'),
  ];
  const navTop = nav.getBoundingClientRect().top;
  const outOfReach = items
    .map((el) => {
      const r = el.getBoundingClientRect();
      const top = r.top - navTop + nav.scrollTop;
      return {
        label: (el.textContent || '').trim().slice(0, 14),
        top: Math.round(top),
        h: Math.round(r.height),
      };
    })
    .filter((it) => it.top < -1 || it.top + it.h > nav.scrollHeight + 1);

  nav.querySelector('.header__nav-close').click();
  await new Promise((r) => setTimeout(r, 800));

  return {
    before,
    atOpen,
    afterClose: Math.round(window.scrollY),
    stillLocked: document.documentElement.hasAttribute('data-scroll-locked'),
    unlocked,
    locked,
    needsScroll,
    scrolledTo,
    itemCount: items.length,
    outOfReach,
  };
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-dr-'));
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

    for (const [w, h, label] of [
      [390, 780, 'portrait'],
      [740, 360, 'landscape'],
      [320, 568, 'small portrait'],
      [820, 1024, 'tablet'],
    ]) {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: true,
        screenWidth: w,
        screenHeight: h,
      });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      await c.send('Page.navigate', { url: `${BASE}/` });
      await sleep(2800);

      const r = await c.eval(PROBE);
      const ok = (b) => (b ? 'OK' : 'FAIL');

      console.log(`\n${label} ${w}x${h}`);
      /* Lenis cancels every `wheel` on the page whether or not a lock is
         held — that is how it drives the scroll — so a cancelled wheel here
         says nothing about the lock. `touchmove` is the one that is Lenis-
         neutral (it runs with syncTouch off), so that is the signal. */
      console.log(
        `  before the lock: wheel=${r.unlocked.wheel} (Lenis owns this) touchmove=${r.unlocked.touchmove}  ${ok(
          r.unlocked.touchmove === false
        )}`
      );
      console.log(`  lock engaged on open ...... ${r.locked.rootAttr} ${ok(r.locked.rootAttr)}`);
      console.log(
        `  page gestures refused ..... wheel=${r.locked.pageWheel} touchmove=${r.locked.pageTouchmove}  ${ok(
          r.locked.pageWheel === true && r.locked.pageTouchmove === true
        )}`
      );
      console.log(
        `  panel gestures allowed .... wheel=${r.locked.panelWheel} touchmove=${r.locked.panelTouchmove}  ${ok(
          r.locked.panelWheel === false && r.locked.panelTouchmove === false
        )} (wheel needs data-lenis-prevent, touchmove needs the lock exemption)`
      );
      console.log(
        `  touch-action main/nav ..... ${r.locked.mainTouchAction} / ${r.locked.navTouchAction}  ${ok(
          r.locked.mainTouchAction === 'none' && r.locked.navTouchAction === 'pan-y'
        )}`
      );
      console.log(
        `  panel scrolling ........... overflow-y=${r.locked.navOverflowY} overscroll=${r.locked.navOverscroll} needsScroll=${r.needsScroll} reached=${r.scrolledTo}px  ${ok(
          r.locked.navOverflowY === 'auto' && (!r.needsScroll || r.scrolledTo > 0)
        )}`
      );
      console.log(
        `  all ${r.itemCount} items in reach .... ${r.outOfReach.length === 0 ? 'OK' : 'FAIL ' + JSON.stringify(r.outOfReach)}`
      );
      console.log(
        `  held place ${r.before} -> ${r.atOpen} -> ${r.afterClose}  ${ok(
          r.before === r.atOpen && r.atOpen === r.afterClose
        )}`
      );
      console.log(`  lock released on close .... ${!r.stillLocked} ${ok(!r.stillLocked)}`);
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
