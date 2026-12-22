import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  apiBaseUrl,
  backendUnreachable,
  clearSessionCookies,
  clientHeaders,
  isSessionEnded,
  refreshTokens,
  setSessionCookies,
  type TokenPair,
} from "@/lib/server/session";
import { routeKind } from "@/lib/server/routes";

/**
 * Proxy browser -> backend Park-On: `/api/backend/v1/...` diteruskan ke `${PARKON_API_URL}/v1/...`.
 * - Hanya path di `routes.ts` yang boleh lewat.
 * - Jalur publik diteruskan tanpa cookie/token.
 * - Jalur akun: token akses dari cookie; kedaluwarsa -> refresh (diserialkan) lalu ulangi sekali.
 *   Refresh ditolak -> cookie dihapus, balas 401 `session_expired`.
 */
const FORWARD_REQUEST_HEADERS = ["content-type", "accept", "accept-language"];
const FORWARD_RESPONSE_HEADERS = ["content-type", "x-request-id"];
const MAX_BODY = 16 * 1024;

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const joined = path.map(encodeURIComponent).join("/");
  const kind = routeKind(joined);
  if (!kind) {
    return NextResponse.json({ code: "not_found", message: "Endpoint tidak tersedia" }, { status: 404 });
  }
  const target = `${apiBaseUrl()}/${joined}${req.nextUrl.search}`;

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  if (body && body.byteLength > MAX_BODY) {
    return NextResponse.json({ code: "invalid_body", message: "Isi permintaan terlalu besar" }, { status: 413 });
  }
  const headers = new Headers(clientHeaders(req));
  for (const h of FORWARD_REQUEST_HEADERS) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }

  let access: string | undefined;
  let renewed: TokenPair | undefined;
  const refresh = kind === "user" ? req.cookies.get(REFRESH_COOKIE)?.value : undefined;

  const renew = async (): Promise<NextResponse | undefined> => {
    if (!refresh) return sessionExpired();
    const r = await refreshTokens(refresh);
    if (r.ok) {
      renewed = r.tokens;
      access = r.tokens.access_token;
      return undefined;
    }
    if (isSessionEnded(r)) return sessionExpired();
    return NextResponse.json(r.body, { status: r.status });
  };

  if (kind === "user") {
    access = req.cookies.get(ACCESS_COOKIE)?.value;
    if (!access && !refresh) return sessionExpired();
    if (!access) {
      const fail = await renew();
      if (fail) return fail;
    }
  }

  const send = async () => {
    if (access) headers.set("authorization", `Bearer ${access}`);
    return fetch(target, { method: req.method, headers, body, cache: "no-store", redirect: "manual" });
  };

  let upstream: Response;
  try {
    upstream = await send();
    if (kind === "user" && upstream.status === 401 && !renewed && refresh) {
      const code = await upstream
        .clone()
        .json()
        .then((b) => b?.code)
        .catch(() => undefined);
      if (code === "token_expired" || code === "token_invalid" || code === "unauthenticated") {
        const fail = await renew();
        if (fail) return fail;
        upstream = await send();
      }
    }
  } catch {
    return NextResponse.json(backendUnreachable, { status: 502 });
  }

  const outHeaders = new Headers({ "cache-control": "no-store" });
  for (const h of FORWARD_RESPONSE_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) outHeaders.set(h, v);
  }
  const res = new NextResponse(
    upstream.status === 204 || upstream.status === 304 ? null : await upstream.arrayBuffer(),
    { status: upstream.status, headers: outHeaders },
  );
  if (renewed) setSessionCookies(req, res, renewed);
  return res;
}

function sessionExpired() {
  const res = NextResponse.json({ code: "session_expired", message: "Sesi berakhir, silakan masuk lagi" }, { status: 401 });
  clearSessionCookies(res);
  return res;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const DELETE = handle;
