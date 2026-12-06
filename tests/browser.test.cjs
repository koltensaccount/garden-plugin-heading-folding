const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "garden-plugin.json"), "utf8"));

function findPlaywrightChromium() {
  try {
    const pwPath = chromium.executablePath();
    if (pwPath && fs.existsSync(pwPath)) return pwPath;
  } catch (_) {
    // Fall through to cache scan.
  }
  const cacheDirs = [
    path.join(os.homedir(), "Library", "Caches", "ms-playwright"),
    path.join(os.homedir(), ".cache", "ms-playwright")
  ];
  for (const cacheDir of cacheDirs) {
    if (!fs.existsSync(cacheDir)) continue;
    const entries = fs.readdirSync(cacheDir).filter(name => /^chromium-\d+$/.test(name)).sort().reverse();
    for (const entry of entries) {
      const candidates = [
        path.join(cacheDir, entry, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
        path.join(cacheDir, entry, "chrome-mac-x64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
        path.join(cacheDir, entry, "chrome-linux", "chrome"),
        path.join(cacheDir, entry, "chrome-linux64", "chrome")
      ];
      const found = candidates.find(file => fs.existsSync(file));
      if (found) return found;
    }
  }
  return null;
}

function resolveBrowserExecutable() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const systemCandidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser"
  ];
  return systemCandidates.find(file => fs.existsSync(file)) || findPlaywrightChromium();
}

const chrome = resolveBrowserExecutable();

function fixture(url) {
  const query = new URL(url, "http://localhost").searchParams;
  const isCanvas = query.has("canvas");
  const isDivContent = query.has("divContent");
  const themeClass = query.get("theme") === "light" ? "theme-light" : "theme-dark";
  const bodyClass = isCanvas ? "canvas-page" : "";
  const containerTag = isDivContent ? "div" : "main";
  const nav = query.has("noNav")
    ? ""
    : '<div><div class="filetree-wrapper"><nav class="filetree-sidebar"><h2>Garden</h2><a href="/second/">Another note</a></nav></div></div>';

  return `<!doctype html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fixture note</title>
  <style>
    .theme-dark {
      --background-primary: #151719;
      --background-secondary: #202428;
      --text-normal: #f4f4f4;
      --text-muted: #888888;
      --interactive-accent: #8fbbaa;
      --background-modifier-hover: rgba(255, 255, 255, 0.08);
    }
    .theme-light {
      --background-primary: #fafafa;
      --background-secondary: #eeeeee;
      --text-normal: #171717;
      --text-muted: #767676;
      --interactive-accent: #367662;
      --background-modifier-hover: rgba(0, 0, 0, 0.06);
    }
    body {
      margin: 0;
      background: var(--background-primary);
      color: var(--text-normal);
      font-family: Arial, sans-serif;
      font-size: 18px;
      line-height: 1.5;
    }
    .filetree-wrapper {
      position: fixed;
      left: 0;
      top: 0;
      width: 260px;
      height: 100vh;
      display: flex;
      background: var(--background-secondary);
      z-index: 10;
    }
    .filetree-sidebar {
      width: 100%;
      box-sizing: border-box;
      padding: 20px;
    }
    .sidebar {
      position: fixed;
      right: 0;
      top: 0;
      width: 300px;
      height: 100vh;
      display: flex;
    }
    .sidebar-container {
      width: 100%;
      padding: 20px;
      box-sizing: border-box;
    }
    .toc-container {
      max-height: 70vh;
      overflow: auto;
    }
    main.content, .content {
      margin: 0 324px 0 284px;
      max-width: 700px;
      padding-top: 30px;
    }
    .flex-box { display: flex; gap: 12px; }
    .hidden-widget { display: none; }
    @media (max-width: 1400px) {
      .sidebar { display: none; }
      main.content, .content { margin-right: 20px; }
      .filetree-wrapper { width: 250px; }
    }
    @media (max-width: 999px) {
      .filetree-wrapper { display: none; }
      main.content, .content { margin: 20px; }
    }
  </style>
  ${(manifest.styles || []).map(file => `<link rel="stylesheet" href="/${file}">`).join("")}
  ${(manifest.scripts || []).map(file => `<script defer src="/${file}"></script>`).join("")}
</head>
<body class="${themeClass}">
  ${nav}
  <${containerTag} class="content ${bodyClass}">
    <header><h1>Fixture note</h1></header>
    <h1 id="chapter">Chapter</h1>
    <p>Introductory text <a href="https://example.com/reference">Reference</a>.
      <a id="bad-link" href="http://[invalid]">Malformed</a>
      <a id="blank-link" href="#nested" target="_blank">Blank target</a>
      <svg width="20" height="20" viewBox="0 0 20 20"><a id="svg-link" href="#nested"><rect width="20" height="20" fill="currentColor"></rect></a></svg>
    </p>
    <h2 id="first"><a class="header-anchor" href="#first">#</a> First section</h2>
    <p id="first-body">${"Readable paragraphs fill this section and make scroll position measurable. ".repeat(60)}</p>
    <div id="first-flex" class="flex-box"><span>Flex A</span><span>Flex B</span></div>
    <div id="first-hidden" class="hidden-widget">Should stay hidden in print</div>
    <button id="inner-focusable" type="button">Inner action</button>
    <h3 id="nested">Nested heading</h3>
    <p id="nested-body">Nested section text.</p>
    <div class="callout"><h3>Callout heading</h3><p>Callout body</p></div>
    <h2 id="empty-heading">Empty heading</h2>
    <h2 id="second">Second section</h2>
    <p id="second-body">${"Second section content and conclusions. ".repeat(120)}</p>
    <h2>Auto ID heading</h2>
    <p id="auto-id-body">Auto ID body.</p>
    <footer class="dg-nav-tools-footer" id="shared-footer"><button type="button">Footer tool</button></footer>
  </${containerTag}>
  <aside>
    <div class="sidebar" id="page-panel">
      <div class="sidebar-container">
        <div class="toc-title-container">Contents</div>
        <div class="toc-container">
          <nav class="toc">
            <ol>
              <li>
                <a href="#chapter">Chapter</a>
                <ol>
                  <li>
                    <a href="#first">First section</a>
                    <ol>
                      <li><a href="#nested">Nested heading</a></li>
                    </ol>
                  </li>
                  <li><a href="#second">Second section</a></li>
                </ol>
              </li>
            </ol>
          </nav>
        </div>
      </div>
    </div>
  </aside>
  <script>
    function coreActive() {
      const links = [...document.querySelectorAll('.toc-container a')];
      let current = links[0];
      for (const link of links) {
        const target = document.getElementById(link.hash.slice(1));
        if (target && target.getBoundingClientRect().top <= 100) current = link;
      }
      links.forEach(link => link.classList.toggle('toc-active', link === current));
    }
    window.addEventListener('scroll', coreActive, { passive: true });
    coreActive();
  </script>
</body>
</html>`;
}

function relativeLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function parseRgb(str) {
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert(m, "Expected rgb() color, got: " + str);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function contrastRatio(fgStr, bgStr) {
  const l1 = relativeLuminance(...parseRgb(fgStr));
  const l2 = relativeLuminance(...parseRgb(bgStr));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (/^\/(assets|styles)\//.test(url.pathname)) {
      const file = path.join(root, url.pathname);
      res.setHeader("Content-Type", file.endsWith(".js") ? "text/javascript" : "text/css");
      res.end(fs.readFileSync(file));
    } else {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(fixture(req.url));
    }
  });
  return new Promise(resolve => server.listen(0, "127.0.0.1", () => {
    resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
  }));
}

test("heading folding full feature, accessibility, lifecycle, and regression suite", { timeout: 60000 }, async () => {
  assert(chrome, "Install Chrome/Edge/Playwright Chromium or set CHROME_PATH");
  const { server, base } = await startServer();
  const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"] });
  const errors = [];

  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    page.on("pageerror", error => errors.push("pageerror: " + error.message));
    page.on("console", msg => {
      if (msg.type() === "error") errors.push("console.error: " + msg.text());
    });

    await page.goto(base);

    // 1. Clean heading accessible name and DOM textContent (including anchor link stripping)
    const cdp = await page.context().newCDPSession(page);
    const axTree = await cdp.send("Accessibility.getFullAXTree");
    const headingNodes = axTree.nodes.filter(n => n.role && n.role.value === "heading");
    const firstAx = headingNodes.find(n => n.name && n.name.value.includes("First section"));
    assert(firstAx, "Expected AX heading node for First section");
    assert.equal(firstAx.name.value.includes("Toggle section"), false, "Heading AccName must not include button label");
    assert.equal(await page.locator("#first > .dg-fold-button").getAttribute("aria-label"), "Toggle section: First section");
    assert.equal(await page.locator("#first > .dg-fold-button").getAttribute("title"), null, "Redundant title tooltip must not be set");
    assert.equal(await page.locator("#chapter").textContent(), "Chapter", "heading.textContent must not contain fallback glyph");

    // 2. Exclusions: header h1, callout h3, empty heading, and trailing footer landmark
    assert.equal(await page.locator("header h1 > .dg-fold-button").count(), 0);
    assert.equal(await page.locator(".callout h3 > .dg-fold-button").count(), 0);
    assert.equal(await page.locator("#empty-heading > .dg-fold-button").count(), 0);
    assert.equal(await page.locator("#dg-fold-heading-1").count() + await page.locator("h2[id^='dg-fold-heading-']").count() > 0, true, "Auto-ID assigned to heading without id");

    // Folding the final heading must NOT hide trailing footer landmark
    const autoBtn = page.locator("h2[id^='dg-fold-heading-'] > .dg-fold-button");
    await autoBtn.click();
    assert.equal(await page.locator("#auto-id-body").isVisible(), false);
    assert.equal(await page.locator("#shared-footer").isVisible(), true, "Trailing footer must stay visible when last heading folds");
    await autoBtn.click();

    // 3. Keyboard Space & Enter toggling + offscreen TOC active-link accuracy
    const fold = page.locator("#first > .dg-fold-button");
    await fold.focus();
    await page.keyboard.press("Space");
    await page.waitForTimeout(50);
    assert.equal(await fold.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#first-body").isVisible(), false);
    assert.equal(await page.locator("#second").isVisible(), true);
    // At scrollY = 0, #first is below the active threshold, so #chapter must stay active
    assert.equal(await page.locator(".toc-container a.toc-active").getAttribute("href"), "#chapter");

    // Enter re-expands
    await page.keyboard.press("Enter");
    assert.equal(await fold.getAttribute("aria-expanded"), "true");
    assert.equal(await page.locator("#first-body").isVisible(), true);

    // When scrolled into #nested (with #first above threshold) and then folding #first, TOC active moves cleanly to #first
    await page.evaluate(() => {
      document.getElementById("first").scrollIntoView({ block: "start" });
      window.dispatchEvent(new Event("scroll"));
    });
    await page.waitForTimeout(50);
    await page.evaluate(() => document.querySelector("#first > .dg-fold-button").click());
    await page.waitForTimeout(50);
    assert.equal(await page.locator(".toc-container a.toc-active").getAttribute("href"), "#first");

    // 4. Focus rescue when collapsing a section containing activeElement
    await fold.click(); // expand
    await page.locator("#inner-focusable").focus();
    await page.evaluate(() => document.querySelector("#first > .dg-fold-button").click());
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#first > .dg-fold-button")), true, "Focus must move to fold button when focused descendant is folded");

    // 5. Auto-expansion via TOC click, hashchange, dg:reveal-target, and SVG link
    await page.locator('.toc-container a[href="#nested"]').click();
    assert.equal(await page.locator("#nested").isVisible(), true);

    await fold.click();
    await page.evaluate(() => document.dispatchEvent(new CustomEvent("dg:reveal-target", { detail: { id: "nested" } })));
    assert.equal(await page.locator("#nested").isVisible(), true);

    await page.evaluate(() => { window.location.hash = "#chapter"; });
    await fold.click();
    await page.evaluate(() => { window.location.hash = "#nested"; });
    await page.waitForTimeout(50);
    assert.equal(await page.locator("#nested").isVisible(), true);

    // Malformed href, target="_blank", and SVG link safety
    await fold.click();
    await page.evaluate(() => {
      const bad = document.getElementById("bad-link");
      bad.addEventListener("click", e => e.preventDefault(), { once: true });
      bad.click();
    });
    await page.evaluate(() => {
      const a = document.getElementById("blank-link");
      a.addEventListener("click", e => e.preventDefault(), { once: true });
      a.click();
    });
    assert.equal(await page.locator("#nested").isVisible(), false, "Malformed or _blank link must not unfold section");
    await page.locator("#svg-link").click();
    assert.equal(await page.locator("#nested").isVisible(), true, "SVG internal hash link should unfold target");

    // 6. @media print reveals folded content while preserving flex & display:none
    await fold.click();
    await page.emulateMedia({ media: "print" });
    assert.equal(await page.locator("#first-body").isVisible(), true);
    assert.equal(await page.locator("#first-flex").evaluate(el => getComputedStyle(el).display), "flex", "Print must preserve inner display:flex");
    assert.equal(await page.locator("#first-hidden").evaluate(el => getComputedStyle(el).display), "none", "Print must preserve intentional display:none");
    assert.equal(await fold.isVisible(), false, "Fold buttons must be hidden in print");
    await page.emulateMedia({ media: "screen" });
    assert.equal(await fold.getAttribute("aria-expanded"), "false");
    assert.equal(await page.locator("#first-body").isVisible(), false);

    // 7. Nested fold preservation & H1 hierarchy
    await fold.click(); // open #first
    await page.locator("#nested > .dg-fold-button").click();
    await fold.click();
    await fold.click();
    assert.equal(await page.locator("#nested-body").isVisible(), false, "Nested closed state survives parent fold");
    await page.locator("#chapter > .dg-fold-button").click();
    assert.equal(await page.locator("#second").isVisible(), false, "H1 owns nested H2/H3 sections");
    await page.locator("#chapter > .dg-fold-button").click();
    assert.equal(await page.locator("#second").isVisible(), true);
    assert.equal(await page.locator("#nested-body").isVisible(), false);

    // 8. Dynamic content via MutationObserver: new heading, content after empty heading, content inside folded section
    await page.evaluate(() => {
      const heading = document.createElement("h2");
      heading.id = "dynamic";
      heading.textContent = "Dynamic";
      const text = document.createElement("p");
      text.textContent = "Dynamic content";
      document.querySelector("main.content").append(heading, text);

      const emptyP = document.createElement("p");
      emptyP.id = "empty-now-filled";
      emptyP.textContent = "Filled later";
      document.getElementById("empty-heading").after(emptyP);

      const foldedP = document.createElement("p");
      foldedP.id = "added-while-folded";
      foldedP.textContent = "Added inside folded nested heading";
      document.getElementById("nested-body").after(foldedP);
    });
    await page.waitForSelector("#dynamic > .dg-fold-button");
    await page.waitForSelector("#empty-heading > .dg-fold-button");
    assert.equal(await page.locator("#added-while-folded").isVisible(), false, "Nodes appended into folded section must be hidden");

    // 9. Idempotent double-initialization
    for (const file of manifest.scripts || []) await page.addScriptTag({ url: base + "/" + file });
    assert.equal(await page.locator("#first > .dg-fold-button").count(), 1);

    // 10. destroy() teardown restores clean DOM
    await page.evaluate(() => document.querySelector("main.content").dgFolding.destroy());
    assert.equal(await page.locator(".dg-fold-button").count(), 0);
    assert.equal(await page.locator("[data-dg-fold-hidden]").count(), 0);
    assert.equal(await page.evaluate(() => document.querySelector("main.content").dgFolding), undefined);
    assert.equal(await page.locator("#first").getAttribute("aria-labelledby"), null);

    // 11. Boot with #hash does NOT override browser scroll position when nothing is folded
    await page.goto(base + "/?bootHash#chapter");
    await page.evaluate(() => window.scrollTo(0, 800));
    await page.evaluate(() => document.querySelector("main.content").dgFolding.destroy());
    for (const file of manifest.scripts || []) await page.addScriptTag({ url: base + "/" + file });
    await page.waitForTimeout(80);
    assert(await page.evaluate(() => window.scrollY >= 700), "Boot onHash must not override scroll when nothing was unfolded");

    // 12. Non-<main> <div class="content"> container support
    await page.goto(base + "/?divContent");
    await page.locator("#first > .dg-fold-button").click();
    assert.equal(await page.locator("#first-body").isVisible(), false, "div.content folding must hide content");

    // 13. Canvas page exclusion
    await page.goto(base + "/?canvas");
    assert.equal(await page.locator(".dg-fold-button").count(), 0);

    // 14. Dark and Light theme WCAG 1.4.11 resting button contrast (>= 3:1)
    for (const theme of ["dark", "light"]) {
      await page.goto(base + "/?theme=" + theme);
      const { fg, bg } = await page.evaluate(() => {
        const btn = document.querySelector("#first > .dg-fold-button");
        return {
          fg: getComputedStyle(btn).color,
          bg: getComputedStyle(document.body).backgroundColor
        };
      });
      const ratio = contrastRatio(fg, bg);
      assert(ratio >= 3.0, `${theme} theme resting button contrast ${ratio.toFixed(2)}:1 is below 3:1`);
    }

    // 15. Responsive overflow check across 1600, 1100, 390, and 320px
    await page.goto(base);
    for (const width of [1600, 1100, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(50);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
        false,
        "Horizontal overflow at " + width + "px"
      );
    }

    // 16. Touch ergonomics: >= 44px effective hit box via ::after and no sticky :hover
    const touchContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const touchPage = await touchContext.newPage();
    touchPage.on("pageerror", error => errors.push("touch pageerror: " + error.message));
    await touchPage.goto(base);
    const hitBox = await touchPage.evaluate(() => {
      const btn = document.querySelector("#first > .dg-fold-button");
      const rect = btn.getBoundingClientRect();
      const after = getComputedStyle(btn, "::after");
      return {
        width: rect.width + Math.abs(parseFloat(after.left)) + Math.abs(parseFloat(after.right)),
        height: rect.height + Math.abs(parseFloat(after.top)) + Math.abs(parseFloat(after.bottom))
      };
    });
    assert(hitBox.width >= 44 && hitBox.height >= 44, `Touch hit box ${hitBox.width}x${hitBox.height} < 44x44`);
    await touchPage.locator("#first > .dg-fold-button").tap();
    const bgAfterTap = await touchPage.locator("#first > .dg-fold-button").evaluate(el => getComputedStyle(el).backgroundColor);
    assert.equal(bgAfterTap, "rgba(0, 0, 0, 0)", "Touch tap must not leave sticky hover background");
    await touchContext.close();

    assert.deepEqual(errors, [], "Expected zero page/console errors");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});
