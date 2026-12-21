import { NextResponse, type NextRequest } from "next/server";

// Nama cookie disalin dari lib/server/session (middleware berjalan di edge runtime).
const REFRESH_COOKIE = "pu_refresh";

/**
 * Hanya halaman akun yang butuh login. Halaman lain (beli karcis, cek/isi saldo, karcis) publik.
 * Validasi token tetap di backend.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = Boolean(req.cookies.get(REFRESH_COOKIE)?.value);

  if (pathname.startsWith("/akun") && !hasSession) {
    const url = new URL("/masuk", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (pathname === "/masuk" && hasSession) return NextResponse.redirect(new URL("/akun", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/akun/:path*", "/masuk"],
};
