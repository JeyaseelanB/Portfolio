/* Final verification of the specific fixes, measured rather than asserted.
   Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9480);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const AWAIT = String.raw`(async () => {
  for (let i = 0; i < 120; i += 1) {
    if (document.querySelector('.hero')) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
})()`;

/* Scrolls to a section and waits for the lazy chunk behind it to commit.
   Every section below the hero is its own chunk with a height placeholder,
   so an element queried the instant after the scroll is an element that does
   not exist yet — which is how the first run of this probe reported every
   contact field as `null`. */
const TO = (id, settle = '') => String.raw`(async () => {
  const goto = (y) =>
    window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
  for (let pass = 0; pass < 2; pass += 1) {
    const el = document.getElementById('${id}');
    if (!el) return false;
    goto(Math.max(0, el.getBoundingClientRect().top + window.scrollY - 80));
    await new Promise((r) => setTimeout(r, 900));
  }
  const want = ${JSON.stringify(settle)};
  if (want) {
    for (let i = 0; i < 60; i += 1) {
      if (document.querySelector(want)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return true;
})()`;

const ok = (b) => (b ? 'PASS' : 'FAIL');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-vf-'));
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

    const phone = async () => {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: 390,
        height: 780,
        deviceScaleFactor: 1,
        mobile: true,
        screenWidth: 390,
        screenHeight: 780,
      });
      await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    };

    /* ── 1. the contact form under a thumb ──────────────────────────── */
    console.log('\n── 1. contact form on a touch device (390px) ──');
    await phone();
    await c.send('Page.navigate', { url: `${BASE}/` });
    await c.eval(AWAIT);
    await c.eval(TO('contact', '#name'));
    console.log(
      await c.eval(String.raw`(() => {
        const read = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return { h: Math.round(r.height), fontPx: Math.round(parseFloat(s.fontSize)) };
        };
        const name = read('#name'), email = read('#email'), msg = read('#message');
        const submit = read('.contact__submit');
        return {
          name, email, message: msg, submit,
          verdict:
            name && name.h >= 44 && name.fontPx >= 16 &&
            email && email.h >= 44 && email.fontPx >= 16 &&
            msg && msg.fontPx >= 16 && submit && submit.h >= 43
              ? 'PASS' : 'FAIL',
        };
      })()`)
    );

    /* ── 2. pinch-zoom is not disabled ──────────────────────────────── */
    console.log('\n── 2. pinch-zoom left alone ──');
    const vp = await c.eval(
      `(document.querySelector('meta[name="viewport"]') || {}).content || '(none)'`
    );
    console.log(
      `  viewport meta: ${vp}\n  no user-scalable=no / maximum-scale: ${ok(
        !/user-scalable\s*=\s*no/i.test(vp) && !/maximum-scale/i.test(vp)
      )}`
    );

    /* ── 3. reduced motion renders a finished page ──────────────────── */
    console.log('\n── 3. prefers-reduced-motion ──');
    await c.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
    await c.send('Page.navigate', { url: `${BASE}/` });
    await c.eval(AWAIT);
    await sleep(2500);
    await c.eval(String.raw`(async () => {
      const goto = (y) => window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) { goto(y); await new Promise(r => setTimeout(r, 80)); }
      goto(0); await new Promise(r => setTimeout(r, 600));
    })()`);
    console.log(
      await c.eval(String.raw`(() => {
        const ids = ['home', 'about', 'skills', 'work', 'experience', 'contact'];
        const hidden = [];
        for (const id of ids) {
          const el = document.getElementById(id);
          if (!el) { hidden.push(id + ':missing'); continue; }
          const r = el.getBoundingClientRect();
          if (r.height < 100) hidden.push(id + ':h' + Math.round(r.height));
        }
        /* Anything still sitting at opacity 0 under this query is content a
           reduced-motion visitor can never see — the exact failure mode of a
           from-state with no animation left to undo it. */
        const invisible = [...document.querySelectorAll('[data-reveal], [data-sk], [data-wk], [data-hero]')]
          .filter((el) => {
            const s = getComputedStyle(el);
            return Number(s.opacity) < 0.05 || s.visibility === 'hidden';
          })
          .map((el) => el.className || el.tagName)
          .slice(0, 8);
        return { sectionsTooShort: hidden, stillInvisible: invisible, docHeight: document.documentElement.scrollHeight };
      })()`)
    );

    /* ── 4. keyboard reaches the drawer ─────────────────────────────── */
    console.log('\n── 4. keyboard through the mobile drawer ──');
    await c.send('Emulation.setEmulatedMedia', { features: [] });
    await c.send('Page.navigate', { url: `${BASE}/` });
    await c.eval(AWAIT);
    await sleep(1200);
    await c.eval(`document.querySelector('.header__hamburger').click()`);
    await sleep(700);
    const tabbed = [];
    for (let i = 0; i < 12; i += 1) {
      await c.send('Input.dispatchKeyEvent', {
        type: 'rawKeyDown',
        key: 'Tab',
        code: 'Tab',
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
      });
      await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' });
      tabbed.push(
        await c.eval(
          `(() => { const a = document.activeElement; return a ? (a.className || a.tagName).toString().slice(0, 34) : 'none'; })()`
        )
      );
    }
    const insideDrawer = await c.eval(
      `!!document.activeElement.closest('.header__nav')`
    );
    console.log('  focus walk:', [...new Set(tabbed)].join(' -> '));
    console.log(`  reached the drawer's controls: ${ok(tabbed.some((t) => t.includes('nav') || t.includes('btn')))}`);
    console.log(`  focus still inside the drawer after 12 tabs: ${insideDrawer}`);

    /* Escape closes it, and focus goes back to the control that opened it. */
    await c.send('Input.dispatchKeyEvent', {
      type: 'rawKeyDown',
      key: 'Escape',
      code: 'Escape',
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
    await sleep(600);
    console.log(
      await c.eval(String.raw`(() => ({
        drawerClosed: !document.querySelector('.header__nav').classList.contains('header__nav--open'),
        lockReleased: !document.documentElement.hasAttribute('data-scroll-locked'),
        focusReturned: document.activeElement.classList.contains('header__hamburger'),
      }))()`)
    );

    /* ── 5. the orbit survives its entrance at every width ──────────── */
    console.log('\n── 5. orbit node placement ──');
    for (const w of [320, 360, 390, 414, 430, 560, 768, 1024, 1440]) {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: 800,
        deviceScaleFactor: 1,
        mobile: w <= 820,
        screenWidth: w,
        screenHeight: 800,
      });
      await c.send('Page.navigate', { url: `${BASE}/` });
      await c.eval(AWAIT);
      await c.eval(TO('skills', '.sk-orbit__node'));
      await sleep(1200);
      const r = await c.eval(String.raw`(() => {
        const nodes = [...document.querySelectorAll('.sk-orbit__node')];
        const st = document.querySelector('.sk-orbit__stage').getBoundingClientRect();
        const pts = nodes.map((n) => {
          const b = n.getBoundingClientRect();
          return [Math.round(b.left - st.left), Math.round(b.top - st.top), Math.round(b.width)];
        });
        const distinct = new Set(pts.map((p) => p[0] + ',' + p[1])).size;
        let overlaps = 0;
        for (let i = 0; i < pts.length; i++)
          for (let j = i + 1; j < pts.length; j++)
            if (Math.abs(pts[i][0] - pts[j][0]) < pts[i][2] * 0.7 && Math.abs(pts[i][1] - pts[j][1]) < pts[i][2] * 0.7)
              overlaps++;
        return { count: nodes.length, distinct, overlaps };
      })()`);
      console.log(
        `  ${String(w).padStart(5)}  ${r.distinct}/${r.count} distinct positions, ${r.overlaps} overlapping pairs  ${ok(r.distinct === r.count && r.overlaps === 0)}`
      );
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
