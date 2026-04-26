import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();

  // CSRF protection
  if (["POST", "PUT", "DELETE", "PATCH"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const host = request.headers.get("host");

    let isValidOrigin = false;
    let isValidReferer = false;

    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        isValidOrigin = originHost === host;
      } catch {
        isValidOrigin = false;
      }
    }

    if (referer && host) {
      try {
        const refererHost = new URL(referer).host;
        isValidReferer = refererHost === host;
      } catch {
        isValidReferer = false;
      }
    }

    if (!isValidOrigin && !isValidReferer) {
      return NextResponse.json(
        { error: "Invalid origin or referer" },
        { status: 403 }
      );
    }
  }

  // CSP headers
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";

  // R2/MinIO の公開オリジンを img-src に許可する。
  // 本番 (Cloudflare R2) は https なので 'https:' で既にカバーされるが、
  // ローカル開発 (MinIO http://localhost:9000) のために明示が必要。
  let r2Origin = "";
  if (process.env.R2_PUBLIC_URL) {
    try {
      r2Origin = new URL(process.env.R2_PUBLIC_URL).origin;
    } catch {
      // 不正な URL は無視
    }
  }

  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""};
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data: https:${r2Origin ? ` ${r2Origin}` : ""};
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    upgrade-insecure-requests;
  `
    .replace(/\s{2,}/g, " ")
    .trim();

  // Protected routes
  const protectedPaths = ["/upload", "/profile", "/settings"];
  const isProtectedPath = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path)
  );

  if (isProtectedPath) {
    const session = await auth();
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  const response = NextResponse.next({
    request: { headers: new Headers([...request.headers, ["x-request-id", requestId]]) },
  });
  response.headers.set("Content-Security-Policy", cspHeader);
  response.headers.set("X-Nonce", nonce);
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
