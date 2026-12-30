/* Responsive audit: walks every route at every target width in headless Edge
   and reports real measurements — document overflow and the elements causing
   it, console errors, undersized touch targets, and sections that rendered to
   nothing. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const PORT = Number(process.env.CDP_PORT || 9333);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;

const WIDTHS = process.env.AUDIT_WIDTHS
  ? process.env.AUDIT_WIDTHS.split(',').map(Number)
  : [320, 360, 375, 390, 414, 430, 600, 768, 820, 1024, 1280, 1366, 1440, 1920, 2560, 3840];

const ROUTES = process.env.AUDIT_ROUTES
  ? process.env.AUDIT_ROUTES.split(',')
  : ['/', '/work/photoframes-studio'];

const heightFor = (w) => (w <= 430 ? 780 : w <= 820 ? 1024 : w <= 1366 ? 800 : 1080);

/* Runs in the page. Returns everything measurable in one round trip, so the
   audit costs one evaluate per width rather than a dozen. */
const PROBE = String.raw`(() => {
  const doc = document.documentElement;
  const vw = window.innerWidth;
  const out = {
    scrollWidth: doc.scrollWidth,
    clientWidth: doc.clientWidth,
    scrollHeight: doc.scrollHeight,
    overflowBy: Math.max(0, doc.scrollWidth - doc.clientWidth),
    offenders: [],
    tinyTargets: [],
    invisibleSections: [],
  };

  const describe = (el) => {
    const id = el.id ? '#' + el.id : '';
    const cls =
      typeof el.className === 'string' && el.className
        ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
        : '';
    return el.tagName.toLowerCase() + id + cls;
  };

  /* Which elements actually stick out past the viewport edges. Walks
     everything, then skips what an ancestor already clips — an overflow
     container is allowed to hold wide content — and anything fixed, which is
     chrome measured against the viewport rather than the document. */
  for (const el of document.querySelectorAll('body *')) {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    if (style.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right <= vw + 1 && r.left >= -1) continue;

    let clipped = false;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const ps = getComputedStyle(p);
      const ox = ps.overflowX;
      if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') {
        clipped = true;
        break;
      }
      if (ps.getPropertyValue('mask-image') !== 'none') {
        clipped = true;
        break;
      }
      /* Chrome measured against the viewport rather than the document, and
         anything the author has explicitly contained. The cursor layer is
         both: a fixed, fully contained box whose click-ripple child sits at
         the origin before the first pointer move, which this reported at
         every desktop width as an element 35px off the left edge. It cannot
         contribute to document overflow and never could. */
      if (ps.position === 'fixed') {
        clipped = true;
        break;
      }
      if (ps.contain && ps.contain !== 'none') {
        clipped = true;
        break;
      }
    }
    if (clipped) continue;

    out.offenders.push({
      el: describe(el),
      left: Math.round(r.left),
      right: Math.round(r.right),
      width: Math.round(r.width),
    });
    if (out.offenders.length > 25) break;
  }

  /* Interactive controls smaller than a comfortable finger. */
  for (const el of document.querySelectorAll(
    'a[href], button, [role="button"], input, textarea, select'
  )) {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') continue;
    /* The skip link is a keyboard affordance: it is parked off-screen until
       it is FOCUSED, and it is never reachable by a finger at all. Sizing it
       for a thumb would be sizing something nobody can touch. */
    if (el.classList.contains('skip-link')) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.width >= 44 && r.height >= 44) continue;
    out.tinyTargets.push({ el: describe(el), w: Math.round(r.width), h: Math.round(r.height) });
    if (out.tinyTargets.length > 40) break;
  }

  /* A section that rendered to nothing is what an animation from-state with
     no animation left to undo it looks like from the outside. */
  for (const el of document.querySelectorAll('section[id]')) {
    const r = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    if (r.height < 40 || style.opacity === '0' || style.visibility === 'hidden') {
      out.invisibleSections.push({
        el: '#' + el.id,
        h: Math.round(r.height),
        opacity: style.opacity,
      });
    }
  }

  return out;
})()`;

/* Did the page actually render?

   Five of sixteen widths in an earlier run reported a document exactly one
   viewport tall and a lone 404 in the console — i.e. an app chunk had failed
   to arrive and the whole interactive shell was missing. Those widths were
   recorded as "ok" because an empty page has no overflow. A probe that
   cannot tell a clean page from a page that never loaded is worse than no
   probe, so every measurement below is gated on this. */
const DID_RENDER = String.raw`(async () => {
  for (let i = 0; i < 100; i += 1) {
    if (document.querySelector('.hero') || document.querySelector('.case')) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
})()`;

const SCROLL_THROUGH = String.raw`(async () => {
  /* Lenis owns the scroll position: it re-applies its own target every frame,
     so a plain window.scrollTo is undone before the next step and the page
     never actually travels. Asking Lenis directly is the only way to move a
     page it is driving. */
  const lenis = window.__lenis;
  const goto = (y) => {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  };

  const step = window.innerHeight * 0.8;
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    goto(y);
    await new Promise((r) => setTimeout(r, 90));
  }
  goto(document.documentElement.scrollHeight);
  await new Promise((r) => setTimeout(r, 400));
  goto(0);

  /* Let everything settle before anything is measured.

     Without this the probe ran while the reveal animations were still in
     flight, and getBoundingClientRect() includes transforms — so an element
     mid-way through a scaled reveal reported a box wider than its own layout
     box. That is where "case__block-label is 607px wide in a 600px viewport"
     came from: re-measured at rest, nothing on that page is wider than the
     viewport at all. A probe that cannot tell a transform from a layout fault
     is a probe that reports layout faults that do not exist. */
  await new Promise((r) => setTimeout(r, 1200));
  const running = document.getAnimations
    ? document.getAnimations().filter((a) => a.playState === 'running' && a.effect)
    : [];
  // Infinite loops (the marquee, the status pulse) never finish, so only the
  // finite ones are waited on, and only briefly.
  await Promise.race([
    Promise.allSettled(
      running
        .filter((a) => {
          const t = a.effect.getComputedTiming();
          return t.iterations !== Infinity;
        })
        .map((a) => a.finished)
    ),
    new Promise((r) => setTimeout(r, 1500)),
  ]);
})()`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-audit-'));
  const edge = spawn(
    EDGE,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--hide-scrollbars',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const results = [];
  let client;
  try {
    client = await attach(PORT);
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Log.enable');

    const consoleErrors = [];
    client.on((msg) => {
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        consoleErrors.push(msg.params.entry.text.slice(0, 1200));
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        consoleErrors.push((d.exception?.description || d.text || '').slice(0, 1200));
      }
    });

    for (const route of ROUTES) {
      for (const width of WIDTHS) {
        const height = heightFor(width);
        const mobile = width <= 820;
        consoleErrors.length = 0;

        await client.send('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: 1,
          mobile,
          screenWidth: width,
          screenHeight: height,
        });
        await client.send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
        await client.send('Emulation.setEmitTouchEventsForMouse', {
          enabled: mobile,
          configuration: mobile ? 'mobile' : 'desktop',
        });

        /* Retry a navigation that did not produce a page. The local static
           server occasionally drops a chunk request, and a measurement taken
           against a shell that never mounted is a measurement of nothing. */
        let rendered = false;
        for (let attempt = 0; attempt < 3 && !rendered; attempt += 1) {
          await client.send('Page.navigate', { url: BASE + route });
          await sleep(1600);
          rendered = await client.eval(DID_RENDER);
          if (!rendered) console.log(`  retrying ${route} @${width} — shell did not mount`);
        }
        if (!rendered) {
          console.log(`${route.padEnd(30)} ${String(width).padStart(5)}  SKIPPED — never rendered`);
          continue;
        }
        process.stdout.write(`  …${route} ${width} loaded
`);

        /* Scroll the whole page so every lazy chunk commits and every
           ScrollTrigger fires, then come back to the top. Overflow caused by
           a section that only exists after its reveal is exactly what a
           first-paint-only probe misses. */
        await client.eval(SCROLL_THROUGH);

        const probe = await client.eval(PROBE);
        results.push({ route, width, ...probe, consoleErrors: [...new Set(consoleErrors)] });

        const flag = probe.overflowBy > 0 ? `OVERFLOW +${probe.overflowBy}` : 'ok';
        console.log(
          `${route.padEnd(30)} ${String(width).padStart(5)}  ${flag}` +
            (probe.invisibleSections.length
              ? `  INVISIBLE:${probe.invisibleSections.map((s) => s.el).join(',')}`
              : '') +
            (probe.offenders.length ? `  culprits:${probe.offenders.length}` : '') +
            (consoleErrors.length ? `  ERRORS:${consoleErrors.length}` : '')
        );
      }
    }
  } finally {
    client?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(results, null, 2));
  console.log('\nwrote scripts/audit/report.json');
})().catch((err) => {
  console.error('AUDIT FAILED:', err);
  process.exit(1);
});
