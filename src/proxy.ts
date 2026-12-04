import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

const intl = createMiddleware(routing);

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isSensitiveOrderPath(pathname: string): boolean {
  return /\/(?:ne\/)?(?:order|pay)\//.test(pathname);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin is English-only and never localized. Guard it before next-intl.
  if (isAdminPath(pathname)) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const session = await verifySession(
      request.cookies.get(SESSION_COOKIE)?.value
    );

    if (!session) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  }

  const response = intl(request);

  // Order links carry an access token in the query string. Never leak it via
  // the Referer header to Cloudinary, OpenStreetMap or any other origin.
  if (isSensitiveOrderPath(pathname)) {
    response.headers.set("Referrer-Policy", "no-referrer");
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
