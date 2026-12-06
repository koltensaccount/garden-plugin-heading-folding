# Validation

## Standalone checks

Run locally with Node 22+ and Playwright Chromium:

- `npm ci`
- `npm run check` (verifies `garden-plugin.json`, `package.json`, declared asset paths, required repo files, `screenshot.png`, and JS syntax)
- `npm test` (Playwright Chromium browser suite covering all core behaviors and regressions):
  - Clean heading accessible names (CDP `Accessibility.getFullAXTree`) and exact `heading.textContent` including anchor links
  - Keyboard toggling (`Space` and `Enter`), `aria-expanded`, and focus rescue when collapsing a section containing focus
  - Nested parent/child fold state preservation and `h1` through `h6` hierarchy ownership
  - Table of Contents active-link correction when scrolled into a folded section, without falsely activating offscreen folded sections
  - Auto-expansion on TOC clicks, in-page `#anchor` links, `hashchange`, and `dg:reveal-target`, plus preserving browser scroll restoration on initial load when no section is folded
  - Safe handling of malformed `href`s, SVG links, and `target="_blank"` clicks with zero page or console errors
  - Print expansion (`@media print`) preserving inner `display: flex` and intentional `display: none` elements while hiding fold toggles and keeping screen state intact
  - Support for both `main.content` and non-`<main>` `.content` containers
  - Preservation of trailing landmarks (`footer`, `.dg-nav-tools-footer`, `nav`, `dialog`, `script`) and exclusion of header/footer/aside/callout/nav/dialog/empty headings and Canvas pages
  - Dynamic content updates via `MutationObserver` (new headings, content appended to initially empty headings, content appended inside folded sections), idempotent double-initialization, and full `content.dgFolding.destroy()` teardown
  - Light and Dark theme WCAG 1.4.11 resting button contrast (>= 3:1), touch hit-target sizing (>= 44x44 px), guarded `:hover` on touch devices, and zero horizontal overflow at `1600px`, `1100px`, `390px`, and `320px` viewports

## Upstream Digital Garden integration

Initial release compatibility was validated against upstream Digital Garden commit `80a33ffa6cb198ecf733e5944b4a60510970e3b0` (registry commit `ed1b497a4cd584721edf51e7c1a3ef9481229818`) alongside companion Digital Garden plugins, with no core source modifications required.

## Screenshot

`screenshot.png` was captured in headless Chromium from a synthetic sample Digital Garden note showing expanded and collapsed nested sections alongside the Table of Contents.

## Known scope and limits

- Standalone Playwright tests target Chromium/Chrome/Edge; Safari/WebKit, Firefox, physical iOS/iPadOS touch hardware, VoiceOver, and physical OS print dialogs were not verified in CI.
- Assumes Digital Garden's `main.content` or `.content` container structure; headings inside `<header>`, `<footer>`, `<aside>`, `<nav>`, `<dialog>`, callouts (`.callout`), print headings (`.dg-print-heading`), Canvas pages (`.canvas-page`), and empty headings without following section content are intentionally not given fold buttons.
- Disabling or uninstalling the plugin requires rebuilding and reloading the site.
