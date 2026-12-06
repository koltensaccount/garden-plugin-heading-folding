# Heading Folding

Let readers collapse and expand sections under headings in your Digital Garden, while keeping Table of Contents links, anchor links, and printing working cleanly.

![Heading Folding in a Digital Garden](screenshot.png)

## What it does

- **Clean collapsible sections:** Adds a small chevron toggle beside each heading (`h1` to `h6`) that has content underneath. Clicking it folds everything down to the next heading of the same or higher level.
- **Preserves nested folds:** Collapsing a parent heading remembers whether any nested subheadings inside it were already folded when you reopen the parent.
- **Auto-expands for links and URLs:** Clicking a Table of Contents entry, an internal `#section` link, or opening a shared heading URL automatically unfolds any closed parent sections and scrolls to the target.
- **Keeps Table of Contents highlighting accurate:** If you fold a section you have scrolled into, Table of Contents highlighting moves cleanly to the visible folded parent heading without falsely activating offscreen sections.
- **Always expands when printing:** Printing or saving a note as a PDF automatically reveals all folded sections and hides the chevron buttons on paper, while preserving inner layouts and leaving your on-screen fold state unchanged.
- **Accessible by design:** Uses a native `<button>` (`Tab`, `Enter`, or `Space`), keeps screen-reader heading names clean, preserves `aria-expanded` state and focus outlines, and leaves heading text selectable and heading links clickable.

## Installation

Requires a Digital Garden site with plugin support (`garden-plugin.json`). No configuration or settings are required; the plugin works automatically once installed.

1. In Obsidian, open **Settings > Digital Garden > Plugins > Manage plugins**.
2. Install **Heading Folding** from the community gallery, or choose **Install from GitHub** and enter `koltensaccount/garden-plugin-heading-folding`.
3. Save your settings and let your Digital Garden rebuild.

## FAQ

**Are there any settings to configure?**
No. Heading Folding works out of the box with no extra settings, sidebars, or footer controls.

**Do folded sections stay collapsed after refreshing the page?**
No. Fold state applies only to the current page view and resets when you reload or navigate to another note. Nothing is written to `localStorage` or cookies.

**Why do some headings not show a fold chevron?**
Fold toggles are only added to content headings inside standard notes that actually have content underneath. Page title headers, empty headings, Canvas pages, navigation menus, sidebars, footers, dialogs, and headings inside callouts are left untouched.

**Can I still click links inside a heading or select heading text?**
Yes. Only the small chevron button toggles folding, so normal links, anchor IDs, and text selection on the heading itself behave as usual.

**What happens when someone prints a note with folded sections?**
Print styles automatically expand all folded sections and hide the chevron toggles on paper while preserving flex, grid, and intentionally hidden elements, and leaving your on-screen fold state unchanged.

## Development

Requires Node 22+:

```sh
npm ci
npm run check
npm test
```

Tests run with Node's built-in test runner and `playwright-core` using an installed Chrome, Edge, or Playwright Chromium binary (`CHROME_PATH` overrides browser lookup). CI runs on Ubuntu with Chrome. Detailed verification notes are in [VALIDATION.md](VALIDATION.md).

## License

MIT, copyright 2026 koltensaccount.
