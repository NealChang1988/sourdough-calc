import { staticRedirects } from "./catalog.mjs";
import { applySecurityHeaders } from "./headers.mjs";

export const CANONICAL_HOST = "doughcalc.app";
export const NOINDEX = "noindex";

export const PREVIEW_ROBOTS = `User-agent: *
Disallow: /
`;

const REDIRECTS = new Map();
for (const rule of staticRedirects()) {
  if (REDIRECTS.has(rule.from)) throw new Error(`duplicate static redirect ${rule.from}`);
  REDIRECTS.set(rule.from, rule);
}

export function requestHost(requestUrl) {
  return new URL(requestUrl).hostname.toLowerCase().replace(/\.$/, "");
}

export function isCanonicalOrigin(requestUrl) {
  const url = new URL(requestUrl);
  return url.protocol === "https:" && url.hostname === CANONICAL_HOST && url.port === "";
}

export function canonicalUrl(requestUrl) {
  const url = new URL(requestUrl);
  url.protocol = "https:";
  url.hostname = CANONICAL_HOST;
  url.port = "";
  return url.href;
}

function sameHostUrl(requestUrl, pathname) {
  const url = new URL(requestUrl);
  url.pathname = pathname;
  return url.href;
}

function enforcesCanonicalHost(env) {
  return env?.ENFORCE_CANONICAL_HOST === "1";
}

export function chineseFallback(pathname) {
  if (
    pathname === "/zh-cn" ||
    pathname === "/zh-cn/" ||
    pathname.startsWith("/zh-cn/") ||
    pathname === "/zh-tw" ||
    pathname === "/zh-tw/" ||
    pathname.startsWith("/zh-tw/")
  ) {
    return { to: "/en/", status: 301 };
  }
  return null;
}

function isPreview(env) {
  return env?.NOINDEX === "1";
}

function withSecurityHeaders(response, extra) {
  const headers = applySecurityHeaders(new Headers(response.headers));
  if (extra) {
    for (const [name, value] of Object.entries(extra)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function withNoindex(response) {
  return withSecurityHeaders(response, { "X-Robots-Tag": NOINDEX });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (enforcesCanonicalHost(env) && !isCanonicalOrigin(request.url)) {
      return withSecurityHeaders(
        new Response(null, {
          status: 301,
          headers: { Location: canonicalUrl(request.url) },
        }),
      );
    }

    const redirect = REDIRECTS.get(url.pathname) || chineseFallback(url.pathname);
    if (redirect) {
      const response = new Response(null, {
        status: redirect.status,
        headers: { Location: sameHostUrl(request.url, redirect.to) },
      });
      return isPreview(env) ? withNoindex(response) : withSecurityHeaders(response);
    }

    if (isPreview(env) && url.pathname === "/robots.txt") {
      return withNoindex(
        new Response(PREVIEW_ROBOTS, {
          status: 200,
          headers: {
            "content-type": "text/plain; charset=utf-8",
          },
        }),
      );
    }

    const asset = await env.ASSETS.fetch(request);
    return isPreview(env) ? withNoindex(asset) : withSecurityHeaders(asset);
  },
};
