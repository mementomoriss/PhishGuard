import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "@/lib/security/csp";

/**
 * Adds a Content-Security-Policy with a fresh nonce to every page request.
 *
 * Next.js reads the nonce from the request header while rendering and puts it on
 * its own scripts, which is why the policy is set on the request as well as on
 * the response.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const policy = buildContentSecurityPolicy({
    nonce,
    isDevelopment: process.env.NODE_ENV === "development",
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    // The upload is left out on purpose: a request body that passes through the
    // proxy is buffered and cut off at 10 MB.
    //
    // The Next.js guide also skips requests with a `Purpose: prefetch` header.
    // Chrome sends that header when it prerenders an address typed by the user,
    // and the page would then be shown without any policy.
    "/((?!api/analyze$|_next/static/|_next/image$|icon\\.svg$).*)",
  ],
};
