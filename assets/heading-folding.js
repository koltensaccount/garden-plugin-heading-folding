(function () {
  "use strict";

  var EXCLUDED_HEADING_ANCESTORS = "header,footer,aside,.dg-print-heading,.callout,nav,dialog";
  var EXCLUDED_SIBLING_SELECTOR = "footer,nav,aside,dialog,script,style,template,.dg-print-heading,.dg-nav-tools-footer,.dg-nav-tools-fallback,[role='contentinfo']";
  var CHEVRON_SVG = '<svg class="dg-fold-icon" aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>';
  var ACTIVE_SCROLL_THRESHOLD = 120;

  function boot() {
    var content = document.querySelector("main.content, .content");
    if (!content || content.classList.contains("canvas-page") || content.dgFolding) return;

    var entries = [];
    var contentObserver = null;
    var tocObserver = null;
    var contentRafId = 0;
    var tocRafId = 0;
    var isScanning = false;
    var destroyed = false;
    var labelCounter = 0;

    function level(node) {
      return node && /^H[1-6]$/.test(node.tagName) ? Number(node.tagName.slice(1)) : 0;
    }

    function nodesFor(heading) {
      var nodes = [];
      var headingLevel = level(heading);
      for (var node = heading.nextElementSibling; node; node = node.nextElementSibling) {
        if (level(node) && level(node) <= headingLevel) break;
        if (node.matches && node.matches(EXCLUDED_SIBLING_SELECTOR)) continue;
        nodes.push(node);
      }
      return nodes;
    }

    function extractLabel(heading) {
      var clone = heading.cloneNode(true);
      clone.querySelectorAll(".dg-fold-button, .header-anchor, a[aria-hidden='true']").forEach(function (el) {
        el.remove();
      });
      clone.querySelectorAll("a").forEach(function (anchor) {
        var text = (anchor.textContent || "").trim();
        if (text === "#" || text === "\u00b6" || text === "\u00a7") anchor.remove();
      });
      var cleaned = (clone.textContent || "").trim().replace(/\s+/g, " ");
      if (cleaned) return cleaned;
      var fallback = (heading.textContent || "").trim().replace(/\s+/g, " ");
      return fallback || "section";
    }

    function pruneDisconnected() {
      entries = entries.filter(function (entry) {
        return entry.heading.isConnected && content.contains(entry.heading);
      });
    }

    function apply() {
      if (destroyed) return;
      pruneDisconnected();
      content.querySelectorAll("[data-dg-fold-hidden]").forEach(function (node) {
        node.removeAttribute("data-dg-fold-hidden");
        node.removeAttribute("data-dg-fold-owner");
      });
      entries.forEach(function (entry) {
        entry.button.setAttribute("aria-expanded", String(!entry.closed));
        if (entry.closed) {
          nodesFor(entry.heading).forEach(function (node) {
            node.setAttribute("data-dg-fold-hidden", "");
            node.setAttribute("data-dg-fold-owner", entry.heading.id);
          });
        }
      });
      window.dispatchEvent(new Event("scroll"));
      document.dispatchEvent(new CustomEvent("dg:fold-change"));
    }

    function scan() {
      if (destroyed) return;
      isScanning = true;
      try {
        pruneDisconnected();
        content.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach(function (heading) {
          if (
            heading.closest(EXCLUDED_HEADING_ANCESTORS) ||
            heading.querySelector(":scope > .dg-fold-button") ||
            !nodesFor(heading).length
          ) {
            return;
          }

          var label = extractLabel(heading);
          var generatedId = false;
          if (!heading.id) {
            var number = entries.length + 1;
            while (document.getElementById("dg-fold-heading-" + number)) number++;
            heading.id = "dg-fold-heading-" + number;
            generatedId = true;
          }

          var labelSpan = document.createElement("span");
          labelSpan.className = "dg-fold-heading-text";
          while (heading.firstChild) {
            labelSpan.appendChild(heading.firstChild);
          }

          var addedAriaLabelledBy = false;
          if (!heading.hasAttribute("aria-label") && !heading.hasAttribute("aria-labelledby")) {
            labelCounter++;
            var labelId = "dg-fold-label-" + heading.id + "-" + labelCounter;
            while (document.getElementById(labelId)) {
              labelCounter++;
              labelId = "dg-fold-label-" + heading.id + "-" + labelCounter;
            }
            labelSpan.id = labelId;
            heading.setAttribute("aria-labelledby", labelId);
            addedAriaLabelledBy = true;
          }

          var button = document.createElement("button");
          button.type = "button";
          button.className = "dg-fold-button";
          button.setAttribute("aria-label", "Toggle section: " + label);
          button.setAttribute("aria-expanded", "true");
          button.innerHTML = CHEVRON_SVG;

          heading.classList.add("dg-fold-heading");
          heading.appendChild(button);
          heading.appendChild(labelSpan);

          var entry = {
            heading: heading,
            button: button,
            labelSpan: labelSpan,
            closed: false,
            label: label,
            generatedId: generatedId,
            addedAriaLabelledBy: addedAriaLabelledBy,
            onClick: null
          };

          entry.onClick = function () {
            entry.closed = !entry.closed;
            if (entry.closed) {
              var focused = document.activeElement;
              if (focused && nodesFor(heading).some(function (node) { return node.contains(focused); })) {
                button.focus({ preventScroll: true });
              }
            }
            apply();
          };

          button.addEventListener("click", entry.onClick);
          entries.push(entry);
        });
      } finally {
        if (contentObserver) contentObserver.takeRecords();
        isScanning = false;
      }
    }

    function reveal(target) {
      if (destroyed || !target || !content.contains(target)) return false;
      pruneDisconnected();
      var changed = false;
      entries.forEach(function (entry) {
        if (
          entry.closed &&
          (entry.heading === target ||
            nodesFor(entry.heading).some(function (node) {
              return node === target || node.contains(target);
            }))
        ) {
          entry.closed = false;
          changed = true;
        }
      });
      if (changed) apply();
      return changed;
    }

    function hashTarget(hash) {
      if (!hash || hash.charAt(0) !== "#") return null;
      try {
        return document.getElementById(decodeURIComponent(hash.slice(1)));
      } catch (_) {
        return null;
      }
    }

    function onHash(isBoot) {
      var target = hashTarget(location.hash);
      if (!target) return;
      var unfolded = reveal(target);
      if (!isBoot || unfolded) {
        window.requestAnimationFrame(function () {
          if (!destroyed) target.scrollIntoView({ block: "start" });
        });
      }
    }

    function onHashChange() {
      onHash(false);
    }

    function onDocumentClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      var targetEl = event.target instanceof Element
        ? event.target
        : event.target && event.target.parentElement;
      if (!targetEl) return;
      var link = targetEl.closest("a[href]");
      if (!link || link.hasAttribute("download")) return;
      var linkTarget = typeof link.target === "string"
        ? link.target
        : link.getAttribute("target") || "";
      if (linkTarget && linkTarget !== "_self") return;

      var rawHref = typeof link.href === "string" ? link.href : link.getAttribute("href");
      if (!rawHref) return;

      var hash = "";
      if (rawHref.charAt(0) === "#") {
        hash = rawHref;
      } else {
        var url;
        try {
          url = new URL(rawHref, location.href);
        } catch (_) {
          return;
        }
        if (
          url.origin === location.origin &&
          url.pathname === location.pathname &&
          url.search === location.search &&
          url.hash
        ) {
          hash = url.hash;
        }
      }

      if (!hash) return;
      var target = hashTarget(hash);
      if (!target) return;
      reveal(target);
      if (hash === location.hash) {
        window.requestAnimationFrame(function () {
          if (!destroyed) target.scrollIntoView({ block: "start" });
        });
      }
    }

    function onRevealTarget(event) {
      if (event.detail && typeof event.detail.id === "string") {
        reveal(document.getElementById(event.detail.id));
      }
    }

    var toc = document.querySelector(".toc-container");

    function correctFoldedActive() {
      tocRafId = 0;
      if (destroyed || !toc) return;
      var active = toc.querySelector('a.toc-active[href^="#"]');
      var target = active && hashTarget(active.getAttribute("href"));
      var owner = target && target.closest("[data-dg-fold-hidden]");
      if (!owner) return;

      while (owner) {
        target = document.getElementById(owner.getAttribute("data-dg-fold-owner"));
        owner = target && target.closest("[data-dg-fold-hidden]");
      }

      var tocLinks = Array.from(toc.querySelectorAll('a[href^="#"]'));
      var replacement = null;

      if (target && target.getBoundingClientRect().top <= ACTIVE_SCROLL_THRESHOLD) {
        replacement = tocLinks.find(function (link) {
          return hashTarget(link.getAttribute("href")) === target;
        });
      }

      if (!replacement) {
        var firstVisible = null;
        for (var i = 0; i < tocLinks.length; i++) {
          var el = hashTarget(tocLinks[i].getAttribute("href"));
          if (!el || el.closest("[data-dg-fold-hidden]")) continue;
          if (!firstVisible) firstVisible = tocLinks[i];
          if (el.getBoundingClientRect().top <= ACTIVE_SCROLL_THRESHOLD) {
            replacement = tocLinks[i];
          }
        }
        if (!replacement) replacement = firstVisible;
      }

      if (replacement && replacement !== active) {
        active.classList.remove("toc-active");
        replacement.classList.add("toc-active");
        if (tocObserver) tocObserver.takeRecords();
      }
    }

    function scheduleTocCorrection() {
      if (destroyed || tocRafId) return;
      tocRafId = window.requestAnimationFrame(correctFoldedActive);
    }

    function scheduleContentRescan() {
      if (destroyed || isScanning || contentRafId) return;
      contentRafId = window.requestAnimationFrame(function () {
        contentRafId = 0;
        if (destroyed) return;
        scan();
        apply();
      });
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (contentRafId) {
        window.cancelAnimationFrame(contentRafId);
        contentRafId = 0;
      }
      if (tocRafId) {
        window.cancelAnimationFrame(tocRafId);
        tocRafId = 0;
      }
      if (contentObserver) {
        contentObserver.disconnect();
        contentObserver = null;
      }
      if (tocObserver) {
        tocObserver.disconnect();
        tocObserver = null;
      }
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("dg:reveal-target", onRevealTarget);
      document.removeEventListener("dg:fold-change", correctFoldedActive);

      content.querySelectorAll("[data-dg-fold-hidden]").forEach(function (node) {
        node.removeAttribute("data-dg-fold-hidden");
        node.removeAttribute("data-dg-fold-owner");
      });

      entries.forEach(function (entry) {
        if (entry.onClick) entry.button.removeEventListener("click", entry.onClick);
        entry.button.remove();
        if (entry.labelSpan && entry.labelSpan.parentNode === entry.heading) {
          while (entry.labelSpan.firstChild) {
            entry.heading.insertBefore(entry.labelSpan.firstChild, entry.labelSpan);
          }
          entry.labelSpan.remove();
        }
        entry.heading.classList.remove("dg-fold-heading");
        if (entry.addedAriaLabelledBy) entry.heading.removeAttribute("aria-labelledby");
        if (entry.generatedId) entry.heading.removeAttribute("id");
      });
      entries.length = 0;
      delete content.dgFolding;
    }

    document.addEventListener("click", onDocumentClick, true);
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("dg:reveal-target", onRevealTarget);
    document.addEventListener("dg:fold-change", correctFoldedActive);

    content.dgFolding = { reveal: reveal, destroy: destroy };

    scan();
    onHash(true);

    if (toc) {
      tocObserver = new MutationObserver(scheduleTocCorrection);
      tocObserver.observe(toc, { subtree: true, attributes: true, attributeFilter: ["class"] });
    }

    contentObserver = new MutationObserver(function (records) {
      if (isScanning || destroyed) return;
      var relevant = records.some(function (record) {
        if (record.type !== "childList") return false;
        var changed = Array.from(record.addedNodes).concat(Array.from(record.removedNodes));
        return changed.some(function (node) {
          return node.nodeType === 1 && !node.classList.contains("dg-fold-button") && !node.classList.contains("dg-fold-heading-text");
        });
      });
      if (relevant) scheduleContentRescan();
    });
    contentObserver.observe(content, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
