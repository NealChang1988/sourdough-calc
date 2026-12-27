export const GA_MEASUREMENT_ID = "G-P5QNY1XHKT";

export const REFERRER_POLICY = "strict-origin";

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' https://www.googletagmanager.com",
  "style-src 'self'",
  "img-src 'self' data: https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://www.google.com https://*.analytics.google.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://www.google.com https://*.analytics.google.com",
  "manifest-src 'self'",
  "worker-src 'self'",
].join("; ");

export const SECURITY_HEADERS = {
  "Referrer-Policy": REFERRER_POLICY,
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
};

export function renderHeadersFile() {
  return `/*
  Referrer-Policy: ${REFERRER_POLICY}
  Content-Security-Policy: ${CONTENT_SECURITY_POLICY}
`;
}

export function applySecurityHeaders(headers) {
  headers.set("Referrer-Policy", REFERRER_POLICY);
  headers.set("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  return headers;
}
