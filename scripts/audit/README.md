# Responsive audit tooling

Author: Jeyaseelan B

Drives headless Edge over the DevTools protocol and takes real measurements
against the exported site. Nothing in here ships; it exists so that claims
about responsiveness can be checked rather than asserted.

No dependencies — `cdp.js` is a ~200-line WebSocket + CDP client, because
adding `puppeteer` to a repo with no tooling dependencies for this would be
the larger change.

## Running

```bash
npm run build                      # the probes read ./out
node scripts/audit/serve.js 4321   # in another shell, leave it running
node scripts/audit/audit.js        # then any probe below
```

On Git Bash, prefix a run that passes a route with `MSYS_NO_PATHCONV=1` —
otherwise it rewrites `/` in `AUDIT_ROUTES` into a Windows path.

## The probes

| file | what it answers |
|---|---|
| `audit.js` | Every route at every target width: horizontal overflow and what causes it, sections that rendered to nothing, console errors, controls under 44px. Writes `report.json`. |
| `drawer.js` | The mobile navigation drawer: does the lock hold, does the panel still scroll, is every item reachable, is the reader's scroll position kept. |
| `hero.js` | The opening animation under the resizes a phone actually produces — an address bar retracting, a keyboard opening, a real rotation. |
| `verify.js` | The contact form under a thumb, pinch-zoom, reduced motion, keyboard access through the drawer, orbit node placement. |
| `stbug.js` | Repeated loads, watching for the page collapsing to one viewport. |
| `shots.js` | Screenshots of each section at several widths, into `shots/`. |
| `net404.js`, `find404.js` | What, if anything, is failing to load. |

`AUDIT_WIDTHS`, `AUDIT_ROUTES`, `AUDIT_PORT`, `CDP_PORT` and `EDGE_PATH`
override the defaults in each.

## Things these probes got wrong before they got them right

Worth keeping, because each one made the tooling report a healthy page as
broken or a broken page as healthy:

- **`window.scrollTo` does not scroll this page.** Lenis re-applies its own
  target every frame. Every probe goes through `window.__lenis.scrollTo`
  instead. The first screenshot run produced seventeen pictures of the top of
  the hero.
- **Measure at rest.** `getBoundingClientRect()` includes transforms, so an
  element mid-reveal reports a box bigger than its layout box — which is how
  a 600px viewport appeared to contain a 607px label.
- **A blank page has no overflow.** Five of sixteen widths once passed
  because the app chunk had not arrived. Every measurement is now gated on
  the shell having actually mounted.
- **`Input.dispatchMouseEvent{type:'mouseWheel'}` is dropped under touch
  emulation**, and `Input.synthesizeScrollGesture` moves nothing in this
  headless configuration. The drawer probe dispatches cancelable events and
  reads `defaultPrevented`, which is the lock's actual contract.
- **Lenis cancels every `wheel` on the page**, lock or no lock, so a
  cancelled wheel proves nothing about the lock. `touchmove` is the signal.
