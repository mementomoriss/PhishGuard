interface PolicyOptions {
  nonce: string;
  isDevelopment: boolean;
}

/**
 * Production needs neither 'unsafe-inline' nor 'unsafe-eval'. Development does:
 * React uses eval for readable stack traces and the dev overlay injects styles.
 *
 * There is no upgrade-insecure-requests: every resource is same-origin already,
 * and the directive would break a plain http:// visit from the local network.
 */
export function buildContentSecurityPolicy({ nonce, isDevelopment }: PolicyOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDevelopment ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", isDevelopment ? "'unsafe-inline'" : `'nonce-${nonce}'`],
    // Remote images are never allowed, so a tracking pixel could not load even
    // if email markup reached the page by mistake.
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(isDevelopment ? ["ws:"] : [])],
    "object-src": ["'none'"],
    "frame-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
