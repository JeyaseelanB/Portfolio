/* The opening animation on a phone.

   The case this exists for: a mobile browser fires `resize` when its address
   bar retracts or its keyboard opens, and the entrance used to treat any
   resize as "the composition changed, land the finished state now" — so the
   opening was cut off mid-sentence on the devices it was written for. The
   guard is a width comparison now, so a height-only change is ignored and a
   real orientation change still ends it.

   Audit tooling only. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9412);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* The whole shell is a client-only dynamic import, so there is no `.hero` in
   the document for the first few hundred milliseconds. Everything below waits
   for it rather than assuming it. */
const AWAIT_HERO = String.raw`(async () => {
  for (let i = 0; i < 120; i += 1) {
    const hero = document.querySelector('.hero');
    if (hero && hero.getAttribute('data-hero-phase')) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
})()`;

const STATE = String.raw`(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return { phase: 'not-mounted' };
  const probe = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      opacity: Number(s.opacity).toFixed(2),
      h: Math.round(r.height),
      moved: s.transform !== 'none' && s.transform !== 'matrix(1, 0, 0, 1, 0, 0)',
    };
  };
  return {
    phase: hero.getAttribute('data-hero-phase'),
    headline: probe('.hero__hl-inner'),
    portrait: probe('.hero-portrait__cut'),
    cta: probe('[data-hero~="cta"]'),
    stat: probe('[data-hero~="stat"]'),
    social: probe('[data-hero~="social"]'),
    bar: probe('.header__bar'),
    marquee: probe('[data-hero~="marquee"]'),
  };
})()`;

const allSettled = (s) =>
  s.phase === 'done' &&
  ['headline', 'portrait', 'cta', 'stat', 'social', 'bar', 'marquee'].every((k) => {
    const p = s[k];
    return p === null || (Number(p.opacity) >= 0.99 && !p.moved);
  });

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-hero-'));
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

    const metrics = (w, h) =>
      c.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w <= 820,
        screenWidth: w,
        screenHeight: h,
      });

    const scenarios = [
      {
        name: 'phone, address bar retracts mid-opening (390: 780 -> 720)',
        w: 390,
        h: 780,
        at: 400,
        then: [390, 720],
      },
      {
        name: 'phone, keyboard-sized height change (375: 812 -> 500)',
        w: 375,
        h: 812,
        at: 600,
        then: [375, 500],
      },
      {
        name: 'phone, real rotation mid-opening (390x780 -> 780x390)',
        w: 390,
        h: 780,
        at: 500,
        then: [780, 390],
      },
      { name: 'phone, undisturbed (390x780)', w: 390, h: 780, at: null, then: null },
      { name: 'desktop, undisturbed (1440x900)', w: 1440, h: 900, at: null, then: null },
    ];

    const only = process.env.ONLY ? scenarios.filter((x) => x.name.includes(process.env.ONLY)) : scenarios;
    for (const s of only) {
      await metrics(s.w, s.h);
      /* A fresh profile per run would be cleanest; clearing the key the
         opening uses to remember it has played is cheaper and is the same
         thing from the hero's point of view. */
      await c.eval('try { sessionStorage.clear(); } catch {}');
      await c.send('Page.navigate', { url: `${BASE}/` });

      const mounted = await c.eval(AWAIT_HERO);
      if (!mounted) {
        console.log(`\n${s.name}\n  hero never mounted — PROBE BROKEN`);
        continue;
      }

      if (s.at !== null) {
        /* Measured from the point the timeline actually starts, not from
           navigation: the shell is a dynamic import, so the opening begins a
           few hundred milliseconds after the document does. */
        await sleep(s.at);
        await metrics(s.then[0], s.then[1]);
        const mid = await c.eval(STATE);
        await sleep(3200);
        const end = await c.eval(STATE);
        console.log(`\n${s.name}`);
        console.log(`  at the moment of the resize: phase=${mid.phase}`);
        console.log(`  3.2s later:                  phase=${end.phase}`);
        console.log(
          `  everything visible and at rest: ${allSettled(end) ? 'YES' : 'NO ' + JSON.stringify(end)}`
        );
      } else {
        await sleep(7000);
        const end = await c.eval(STATE);
        console.log(`\n${s.name}`);
        console.log(`  phase=${end.phase}`);
        console.log(
          `  everything visible and at rest: ${allSettled(end) ? 'YES' : 'NO ' + JSON.stringify(end)}`
        );
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
