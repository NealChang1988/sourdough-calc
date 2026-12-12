import { footerRelated, homeFeatured, navModel, searchEntries } from "./catalog.mjs";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderHeader(lang, currentPath) {
  const nav = navModel(lang);
  let lastMenu = -1;
  nav.items.forEach((item, index) => {
    if (item.type === "menu") lastMenu = index;
  });
  const items = nav.items
    .map((item, index) => {
      if (item.type === "link") {
        const current = item.href === currentPath ? ` aria-current="page"` : "";
        return `<a class="nav-direct" href="${escapeHtml(item.href)}"${current}>${escapeHtml(item.label)}</a>`;
      }
      const groups = item.groups.map((group) => ({
        title: group.title,
        links: group.links.map((link) => ({
          ...link,
          current: link.href === currentPath,
        })),
      }));
      const blocks = groups
        .map((group) => {
          const heading = group.title ? `<h3>${escapeHtml(group.title)}</h3>` : "";
          const links = group.links
            .map((link) => {
              const current = link.current ? ` aria-current="page"` : "";
              return `<a href="${escapeHtml(link.href)}"${current}>${escapeHtml(link.label)}</a>`;
            })
            .join("");
          return `${heading}${links}`;
        })
        .join("");
      const align = index === lastMenu ? " align-end" : "";
      return `<details class="nav-group${align}"><summary class="nav-label">${escapeHtml(item.label)}</summary><div class="nav-panel">${blocks}</div></details>`;
    })
    .join("");
  return `<header class="site-header">
<a class="brand" href="${escapeHtml(nav.home)}">${escapeHtml(nav.brand)}</a>
<button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-drawer">☰ Menu</button>
<div id="site-drawer" class="drawer">
<form class="tool-search" role="search">
<label for="tool-search">Search tools</label>
<input id="tool-search" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="Search tools…">
<ul id="tool-search-results" class="tool-search-results" role="listbox" hidden></ul>
</form>
<nav class="site-nav" aria-label="Tools">${items}</nav>
</div>
</header>`;
}

export function renderToolCorner(options = {}) {
  const units = options.units === false
    ? ""
    : `<button type="button" data-set-unit="us" aria-pressed="true">US (oz, °F)</button>
<button type="button" class="secondary" data-set-unit="metric" aria-pressed="false">Metric (g, °C)</button>
`;
  return `<div class="tool-corner">
<p class="save-note">Settings are saved automatically on this device.</p>
<div class="actions">
${units}<button type="button" id="clear-inputs" class="secondary">Clear</button>
<button type="button" id="reset-defaults" class="secondary">Reset defaults</button>
</div>
</div>`;
}

export function shareToolSection() {
  return `<section class="share-tool"><h2>Share this tool</h2><div class="actions">
<button type="button" class="secondary share" data-network="pinterest">Pinterest</button>
<button type="button" class="secondary share" data-network="facebook">Facebook</button>
<button type="button" class="secondary share" data-network="reddit">Reddit</button>
<button type="button" class="secondary" id="native-share" hidden>Share</button>
</div></section>`;
}

export function liftShare(inner) {
  const social = shareToolSection();
  const marker = '<textarea id="recipe-text" hidden readonly></textarea>';
  const at = inner.indexOf(marker);
  const actionsOpen = '<div class="actions">';
  const actionsAt = at < 0 ? -1 : inner.lastIndexOf(actionsOpen, at);
  if (actionsAt < 0) {
    return `${inner}<section class="take-recipe"><h2>Take this recipe</h2><div class="actions"><button type="button" id="copy-recipe">Copy recipe</button><button type="button" id="copy-link" class="secondary">Copy link with these numbers</button><button type="button" id="print-page" class="secondary">Print</button></div></section>${social}`;
  }
  const actionsEnd = inner.indexOf("</div>", actionsAt);
  const actionsInner = `${inner.slice(actionsAt + actionsOpen.length, actionsEnd)}<button type="button" id="copy-link" class="secondary">Copy link with these numbers</button>`;
  const between = inner.slice(actionsEnd + "</div>".length, at);
  let rest = inner.slice(at + marker.length);
  const closeMatch = rest.match(/^(\s*<\/section>)/);
  const close = closeMatch ? closeMatch[1] : "";
  if (closeMatch) rest = rest.slice(closeMatch[1].length);
  const lifted = `${between}${close}<section class="take-recipe"><h2>Take this recipe</h2><div class="actions">${actionsInner}</div>${marker}</section>${social}`;
  return inner.slice(0, actionsAt) + lifted + rest;
}

export function renderHomeFeatured(lang) {
  const cards = homeFeatured(lang)
    .map((item) => `<a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`)
    .join("");
  return `<section class="featured-grid" aria-label="Featured tools">${cards}</section>`;
}

export function renderHomeDirectory(lang) {
  const nav = navModel(lang);
  return `<div class="directory">${nav.items
    .map((item) => {
      if (item.type === "link") {
        return `<section class="directory-group"><h2><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></h2></section>`;
      }
      const body = item.groups
        .map((group) => {
          const heading = group.title ? `<h3>${escapeHtml(group.title)}</h3>` : "";
          const links = `<ul class="link-list">${group.links
            .map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`)
            .join("")}</ul>`;
          return `${heading}${links}`;
        })
        .join("");
      const titleLink = item.groups[0]?.links[0];
      const heading = titleLink
        ? `<a href="${escapeHtml(titleLink.href)}">${escapeHtml(item.label)}</a>`
        : escapeHtml(item.label);
      return `<section class="directory-group"><h2>${heading}</h2>${body}</section>`;
    })
    .join("")}</div>`;
}

export function renderSearchIndex(lang) {
  const json = JSON.stringify(searchEntries(lang)).replaceAll("<", "\\u003c");
  return `<script type="application/json" id="search-index">${json}</script>\n<script type="module" src="/assets/prefs.js"></script>`;
}

export function relatedItems(page) {
  return footerRelated(page);
}
