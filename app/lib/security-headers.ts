export type SecurityHeaderOptions = {
  nonce: string;
  environment: string;
  pathname: string;
  hasSessionCookie: boolean;
  status?: number;
};

const AUTH_PATHS = new Set(["/sign-in", "/sign-out", "/verify"]);

export function createCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

export function buildContentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
  ].join("; ");
}

export function shouldDisableCache(
  pathname: string,
  hasSessionCookie: boolean,
  status = 200,
): boolean {
  if (status >= 300 && status < 400) {
    return true;
  }
  if (pathname.startsWith("/api/")) {
    return true;
  }
  if (AUTH_PATHS.has(pathname) || pathname.startsWith("/api/auth")) {
    return true;
  }
  if (
    pathname === "/pending" ||
    pathname.startsWith("/enroll/") ||
    pathname.startsWith("/communities/") ||
    pathname.startsWith("/platform") ||
    pathname.startsWith("/vendors")
  ) {
    return true;
  }
  return hasSessionCookie;
}

export function applySecurityHeaders(
  headers: Headers,
  options: SecurityHeaderOptions,
): Headers {
  headers.set("Content-Security-Policy", buildContentSecurityPolicy(options.nonce));
  headers.set("X-Frame-Options", "DENY");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (options.environment !== "local") {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  if (
    shouldDisableCache(
      options.pathname,
      options.hasSessionCookie,
      options.status ?? 200,
    )
  ) {
    headers.set("Cache-Control", "no-store");
  }
  return headers;
}

export function hasSessionCookie(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  return /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/.test(cookie);
}

export function withSecurityHeaders(
  response: Response,
  request: Request,
  environment: string,
  nonce: string,
): Response {
  const headers = applySecurityHeaders(new Headers(response.headers), {
    nonce,
    environment,
    pathname: new URL(request.url).pathname,
    hasSessionCookie: hasSessionCookie(request),
    status: response.status,
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
