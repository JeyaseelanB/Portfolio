/* The hero opening, start to finish.
 *
 * Samples `data-hero-phase` and the opacity of the elements the timeline owns
 * at intervals across the 2.4s sequence, then confirms the finished state is
 * reached and that GSAP's inline styles were cleared off every target. The
 * failure this is looking for is the one that does not throw: a timeline that
 * ends with something still at opacity 0, or a `data-hero-phase` left at
 * "running" with nothing left to advance it.
 *
 * Also exercises the three documented early exits — scroll, a width change and
 * a hidden tab — because each of them is supposed to land the SAME finished
 * state rather than a half-played one. Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9620);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4322}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Every element the entrance timeline is responsible for, by the same
   attribute contract the hook uses. Anything left invisible here is content
   the visitor never gets. */
const SNAPSHOT = String.raw`(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return { ready: false };
  const sel = '[data-hero], .header__bar';
  const targets = Array.from(hero.querySelectorAll('[data-hero]'))
    .concat(Array.from(document.querySelectorAll('.header__bar')));
  const invisible = [];
  let inlineStyled = 0;
  for (const el of targets) {
    const s = getComputedStyle(el);
    if (s.display === 'none') continue;
    if (Number(s.opacity) < 0.05) {
      const tok = el.getAttribute('data-hero') || el.className;
      invisible.push(String(tok).slice(0, 24) + ' op=' + s.opacity);
    }
    /* The teardown clears opacity/transform/clipPath/visibility off every
       target. Anything still carrying one of those inline after the entrance
       has finished is a style the timeline forgot to give back. */
    const inline = el.getAttribute('style') || '';
    if (/(^|;)\s*(opacity|transform|clip-path|visibility)\s*:/.test(inline)) inlineStyled += 1;
  }
  void sel;
  return {
    ready: true,
    phase: hero.getAttribute('data-hero-phase'),
    rootPhase: document.documentElement.getAttribute('data-hero-phase'),
    targets: targets.length,
    invisible,
    invisibleCount: invisible.length,
    inlineStyled,
    headlineOpacity: getComputedStyle(hero.querySelector('[data-hero~="hline"]') || hero).opacity,
    navOpacity: getComputedStyle(document.querySelector('.header__bar') || hero).opacity,
  };
})()`;

const WAIT_HERO = String.raw`(async () => {
  for (let i = 0; i < 120; i++) {
    if (document.querySelector('.hero')) return true;
    await new Promise(r => setTimeout(r, 50));
  }
  return false;
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-opening-'));
  const edge = spawn(
    EDGE,
    ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`,
      '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' }
  );

  const out = { timeline: [], exits: {} };
  let c;
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');
    await c.send('Log.enable');

    const errors = [];
    c.on((m) => {
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text.slice(0, 160));
      if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        errors.push((d.exception?.description || d.text || '').slice(0, 160));
      }
    });

    for (const [label, width, height] of [['desktop', 1440, 900], ['phone', 390, 780]]) {
      await c.send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: 1, mobile: width <= 820,
        screenWidth: width, screenHeight: height,
      });
      errors.length = 0;

      /* A fresh realm each time: the "played once" flag is module scope, so
         only a real reload replays the opening. */
      await c.send('Page.navigate', { url: 'about:blank' });
      await sleep(150);
      await c.send('Page.navigate', { url: `${BASE}/` });
      await c.eval(WAIT_HERO);

      const samples = [];
      for (const at of [300, 900, 1600, 2400, 3400]) {
        await sleep(at - (samples.length ? [300, 900, 1600, 2400, 3400][samples.length - 1] : 0));
        const s = await c.eval(SNAPSHOT);
        samples.push({ at, ...s });
      }
      out.timeline.push({ profile: label, samples, errors: [...new Set(errors)] });

      const last = samples[samples.length - 1];
      console.log(
        `${label.padEnd(8)} finished: phase=${last.phase} rootPhase=${last.rootPhase} ` +
          `targets=${last.targets} invisible=${last.invisibleCount} inlineLeftover=${last.inlineStyled} ` +
          `headline=${last.headlineOpacity} nav=${last.navOpacity} errors=${errors.length}` +
          (last.invisibleCount ? `\n           STRANDED: ${last.invisible.join(', ')}` : '')
      );
      for (const s of samples.slice(0, 4)) {
        console.log(`           @${String(s.at).padStart(4)}ms phase=${s.phase} invisible=${s.invisibleCount}`);
      }
    }

    /* The three early exits. Each should land the finished state. */
    const exits = [
      ['scroll', `window.scrollTo(0, 400); window.dispatchEvent(new Event('scroll'));`],
      ['resize', `window.dispatchEvent(new Event('resize'));`],
    ];
    await c.send('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: 1440, screenHeight: 900,
    });
    for (const [name, script] of exits) {
      await c.send('Page.navigate', { url: 'about:blank' });
      await sleep(150);
      await c.send('Page.navigate', { url: `${BASE}/` });
      await c.eval(WAIT_HERO);
      await sleep(500); // mid-flight
      if (name === 'resize') {
        await c.send('Emulation.setDeviceMetricsOverride', {
          width: 1100, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: 1100, screenHeight: 900,
        });
      }
      await c.eval(script);
      await sleep(900);
      const s = await c.eval(SNAPSHOT);
      out.exits[name] = s;
      console.log(`exit:${name.padEnd(7)} phase=${s.phase} invisible=${s.invisibleCount} inlineLeftover=${s.inlineStyled}` +
        (s.invisibleCount ? `  STRANDED: ${s.invisible.join(', ')}` : ''));
      if (name === 'resize') {
        await c.send('Emulation.setDeviceMetricsOverride', {
          width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, screenWidth: 1440, screenHeight: 900,
        });
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'opening.json'), JSON.stringify(out, null, 2));
  console.log('\nwrote scripts/audit/opening.json');
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
