/* Structural accessibility and markup checks, plus a TRUE overflow pass with
   the page's horizontal clipping neutralised — so the report names the
   elements that actually stick out rather than the ones the clip is hiding.
   Audit tooling only; nothing here ships. */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { attach } = require('./cdp');

const EDGE =
  process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9560);
const BASE = `http://127.0.0.1:${process.env.AUDIT_PORT || 4321}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const WIDTHS = process.env.A11Y_WIDTHS
  ? process.env.A11Y_WIDTHS.split(',').map(Number)
  : [320, 390, 768, 1440];
const ROUTES = ['/', '/work/photoframes-studio'];

/* Waiting for `.hero` alone is not enough, and the way it fails is subtle.
   `Page.navigate` resolves when the navigation is STARTED, not when the new
   document exists — so for a moment the old document is still live, and a
   probe that only asks "is there a .hero?" is answered by the PREVIOUS page.
   It then measures while the real navigation commits underneath it, against a
   document that is by then empty.

   Caught at 390px about one run in three, reported as `H1-COUNT=0 NO-LANG
   NO-SKIP-LINK` — and `NO-LANG` is the giveaway, because the root layout
   always renders `<html lang="en">` and no page on this site can lack it.
   Checking `lang` and `readyState` first pins the measurement to a document
   that has actually arrived. */
const SETTLE = String.raw`(async () => {
  for (let i = 0; i < 200; i++) {
    const live = document.documentElement.lang === 'en' && document.readyState !== 'loading';
    if (live && (document.querySelector('.hero') || document.querySelector('.case'))) break;
    await new Promise(r => setTimeout(r, 100));
  }
  const lenis = window.__lenis;
  const goto = (y) => lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y);
  const step = window.innerHeight * 0.8;
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    goto(y);
    await new Promise(r => setTimeout(r, 80));
  }
  goto(0);
  await new Promise(r => setTimeout(r, 1200));
})()`;

/* The honest overflow test.

   `overflow-x: hidden` on <html> and `overflow-x: clip` on <body> are what
   keep a horizontal scrollbar off this page — which means that with them in
   place nothing can ever be MEASURED as overflowing, however far out it
   sticks. This lifts both for the duration of one measurement, records what
   genuinely crosses the viewport edge, and puts them back. */
const TRUE_OVERFLOW = String.raw`(() => {
  const html = document.documentElement;
  const body = document.body;
  const prev = [html.style.overflowX, body.style.overflowX];
  html.style.setProperty('overflow-x', 'visible', 'important');
  body.style.setProperty('overflow-x', 'visible', 'important');
  void html.offsetWidth; // force the lifted clip into the next measurement

  const vw = html.clientWidth;
  const out = {
    vw,
    scrollWidth: html.scrollWidth,
    overflowBy: Math.max(0, html.scrollWidth - vw),
    offenders: [],
  };

  const describe = (el) => {
    const cls = typeof el.className === 'string' && el.className
      ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };

  if (out.overflowBy > 0) {
    for (const el of document.querySelectorAll('body *')) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      if (s.position === 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right <= vw + 1 && r.left >= -1) continue;
      let clipped = false;
      for (let p = el.parentElement; p && p !== body; p = p.parentElement) {
        const ps = getComputedStyle(p);
        if (['hidden', 'clip', 'auto', 'scroll'].indexOf(ps.overflowX) !== -1) { clipped = true; break; }
        if (ps.getPropertyValue('mask-image') !== 'none') { clipped = true; break; }
        if (ps.position === 'fixed') { clipped = true; break; }
        if (ps.contain && ps.contain !== 'none') { clipped = true; break; }
      }
      if (clipped) continue;
      out.offenders.push({
        el: describe(el),
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
      });
      if (out.offenders.length > 20) break;
    }
  }

  html.style.overflowX = prev[0];
  body.style.overflowX = prev[1];
  return out;
})()`;

const A11Y = String.raw`(() => {
  const out = {
    duplicateIds: [], missingAlt: [], headings: [], headingJumps: [],
    unlabelledControls: [], badExternalRel: [], brokenImages: [],
    tabindexPositive: [], ariaBad: [], langMissing: false,
    h1Count: 0, skipLink: false,
  };

  const seen = new Map();
  for (const el of document.querySelectorAll('[id]')) {
    seen.set(el.id, (seen.get(el.id) || 0) + 1);
  }
  for (const pair of seen) if (pair[1] > 1) out.duplicateIds.push({ id: pair[0], count: pair[1] });

  for (const img of document.querySelectorAll('img')) {
    if (!img.hasAttribute('alt')) out.missingAlt.push(img.currentSrc || img.src || '(no src)');
    if (img.complete && img.naturalWidth === 0) out.brokenImages.push(img.currentSrc || img.src);
  }

  const hs = Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    .filter(function (h) {
      const s = getComputedStyle(h);
      return s.display !== 'none' && s.visibility !== 'hidden';
    });
  let prev = 0;
  for (const h of hs) {
    const level = Number(h.tagName[1]);
    const text = (h.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 55);
    out.headings.push(level + ': ' + text);
    if (prev && level > prev + 1) out.headingJumps.push('h' + prev + ' -> h' + level + ' at "' + text + '"');
    prev = level;
  }
  out.h1Count = hs.filter(function (h) { return h.tagName === 'H1'; }).length;

  const accName = function (el) {
    const byId = el.getAttribute('aria-labelledby')
      ? (document.getElementById(el.getAttribute('aria-labelledby')) || {}).textContent
      : '';
    return (el.getAttribute('aria-label') || byId || el.textContent || el.getAttribute('title') || '').trim();
  };

  for (const el of document.querySelectorAll('button, a[href], [role="button"]')) {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (!accName(el)) out.unlabelledControls.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 40));
  }

  for (const el of document.querySelectorAll('input, textarea, select')) {
    const labelled = (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) ||
      el.closest('label') || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
    if (!labelled) out.unlabelledControls.push('field:' + (el.name || el.type));
  }

  for (const a of document.querySelectorAll('a[target="_blank"]')) {
    const rel = (a.getAttribute('rel') || '').toLowerCase();
    if (rel.indexOf('noopener') === -1) out.badExternalRel.push(a.getAttribute('href'));
  }

  for (const el of document.querySelectorAll('[tabindex]')) {
    if (Number(el.getAttribute('tabindex')) > 0) {
      out.tabindexPositive.push(el.tagName.toLowerCase() + '[tabindex=' + el.getAttribute('tabindex') + ']');
    }
  }

  const refAttrs = ['aria-labelledby', 'aria-describedby', 'aria-controls'];
  for (const el of document.querySelectorAll('[aria-labelledby], [aria-describedby], [aria-controls]')) {
    for (const attr of refAttrs) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      for (const ref of v.split(/\s+/)) {
        if (ref && !document.getElementById(ref)) out.ariaBad.push(attr + '="' + ref + '" has no target');
      }
    }
  }

  out.langMissing = !document.documentElement.getAttribute('lang');
  out.skipLink = !!document.querySelector('a.skip-link');
  return out;
})()`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'edge-a11y-'));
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
  const rows = [];
  try {
    c = await attach(PORT);
    await c.send('Page.enable');
    await c.send('Runtime.enable');

    for (const route of ROUTES) {
      for (const width of WIDTHS) {
        const height = width <= 430 ? 780 : width <= 820 ? 1024 : 900;
        await c.send('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: width <= 820,
          screenWidth: width,
          screenHeight: height,
        });
        /* Retry a navigation that did not produce the site's own document.
           `Page.navigate` resolves when the navigation STARTS, and at 390px
           roughly one run in three went on to measure a document that was
           still arriving — reported as `H1-COUNT=0 NO-LANG NO-SKIP-LINK`,
           all three at once, which is the signature of an empty page rather
           than of an inaccessible one. `lang` is the reliable discriminator:
           the root layout hardcodes `<html lang="en">`, so no real page on
           this site can be missing it.

           A probe that cannot tell a clean page from a page that never
           loaded is worse than no probe, so this refuses to report rather
           than reporting a pass or a fail it cannot stand behind. */
        let arrived = false;
        for (let attempt = 0; attempt < 3 && !arrived; attempt += 1) {
          await c.send('Page.navigate', { url: BASE + route });
          await sleep(1500);
          await c.eval(SETTLE);
          arrived = await c.eval(
            `document.documentElement.lang === 'en' && !!(document.querySelector('.hero') || document.querySelector('.case'))`
          );
          if (!arrived) console.log(`  retrying ${route} @${width} — document never arrived`);
        }
        if (!arrived) {
          console.log(`${route.padEnd(26)} ${String(width).padStart(5)}  SKIPPED — document never arrived`);
          continue;
        }

        const overflow = await c.eval(TRUE_OVERFLOW);
        const a11y = await c.eval(A11Y);
        rows.push({ route, width, overflow, a11y });

        const flags = [];
        if (overflow.overflowBy > 0) {
          flags.push(
            `TRUE-OVERFLOW +${overflow.overflowBy} [${overflow.offenders.map((o) => `${o.el} ${o.left}..${o.right}`).join(' | ')}]`
          );
        }
        if (a11y.duplicateIds.length) flags.push('DUP-IDS:' + a11y.duplicateIds.map((d) => `${d.id}x${d.count}`).join(','));
        if (a11y.missingAlt.length) flags.push('NO-ALT:' + a11y.missingAlt.length);
        if (a11y.brokenImages.length) flags.push('BROKEN-IMG:' + a11y.brokenImages.join(','));
        if (a11y.headingJumps.length) flags.push('HEAD-JUMP:' + a11y.headingJumps.join(' / '));
        if (a11y.h1Count !== 1) flags.push('H1-COUNT=' + a11y.h1Count);
        if (a11y.unlabelledControls.length) flags.push('UNLABELLED:' + a11y.unlabelledControls.join(','));
        if (a11y.badExternalRel.length) flags.push('REL-MISSING:' + a11y.badExternalRel.join(','));
        if (a11y.tabindexPositive.length) flags.push('TABINDEX+:' + a11y.tabindexPositive.join(','));
        if (a11y.ariaBad.length) flags.push('ARIA:' + Array.from(new Set(a11y.ariaBad)).join(' | '));
        if (a11y.langMissing) flags.push('NO-LANG');
        if (!a11y.skipLink) flags.push('NO-SKIP-LINK');

        console.log(`${route.padEnd(26)} ${String(width).padStart(5)}  ${flags.length ? flags.join('  ') : 'clean'}`);
      }
    }
  } finally {
    c?.close();
    edge.kill();
  }

  fs.writeFileSync(path.join(__dirname, 'a11y.json'), JSON.stringify(rows, null, 2));
  console.log('\nwrote scripts/audit/a11y.json');
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
