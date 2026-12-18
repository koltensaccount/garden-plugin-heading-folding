# Heading Folding

Heading Folding lets readers collapse and expand heading sections in Digital Garden while keeping table of contents links, anchor links, and printed output working.

![Heading Folding in a Digital Garden](screenshot.png)

## What it does

- **Add fold toggles to headings.** Places a chevron button beside each heading from `h1` through `h6` that has content beneath it. Clicking the button folds everything down to the next heading of the same or higher level.
- **Preserve nested fold state.** Collapsing a parent heading remembers which nested subheadings were already folded when you reopen the parent.
- **Expand targets on navigation.** Clicking a table of contents entry, following an internal `#section` link, or opening a shared heading URL unfolds any closed parent sections and scrolls to the target.
- **Keep active heading tracking accurate.** Folding a section you have scrolled into moves table of contents highlighting to the visible folded parent heading instead of activating offscreen sections.
- **Expand all sections when printing.** Printing or saving a note as a PDF reveals all folded sections, hides the chevron buttons on paper, preserves inner layouts, and leaves your on-screen fold state unchanged.
- **Use native accessible controls.** Renders a native `<button>` that responds to `Tab`, `Enter`, and `Space`, keeps screen-reader heading names intact, maintains `aria-expanded` state and focus outlines, and leaves heading text selectable and heading links clickable.

## Installation

Heading Folding requires a Digital Garden site with `garden-plugin.json` plugin support. The plugin works without configuration after install.

1. In Obsidian, open Settings, go to Digital Garden, then Plugins, and select Manage plugins.
2. Install Heading Folding from the community gallery, or choose Install from GitHub and enter `koltensaccount/garden-plugin-heading-folding`.
3. Save your settings and let Digital Garden rebuild.

## FAQ

### Are there any settings to configure?

No. Heading Folding runs with no settings, sidebar controls, or footer buttons.

### Do folded sections stay collapsed after refreshing the page?

No. Fold state applies only to the current page view and resets when you reload or open another note. The plugin writes nothing to `localStorage` or cookies.

### Why do some headings not show a fold chevron?

The plugin adds fold toggles only to content headings inside standard notes that have content underneath. Page title headers, empty headings, Canvas pages, navigation menus, sidebars, footers, dialogs, and headings inside callouts stay untouched.

### Can I still click links inside a heading or select heading text?

Yes. Only the chevron button toggles folding, so links, anchor IDs, and text selection inside headings work as usual.

### What happens when someone prints a note with folded sections?

Print styles expand all folded sections and hide the chevron toggles on paper while preserving flex, grid, and hidden elements. On-screen fold state does not change.

## Development

Development requires Node.js 22 or newer:

```sh
npm ci
npm run check
npm test
```

Tests run with Node's test runner and `playwright-core` using Chrome, Edge, or Playwright Chromium. Set `CHROME_PATH` to pick a browser binary. Continuous integration runs on Ubuntu with Chrome. Detailed verification notes live in [VALIDATION.md](VALIDATION.md).

## License

MIT, copyright 2026 koltensaccount.
