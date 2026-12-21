import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, backendUnreachable, clientHeaders, setSessionCookies, type TokenPair } from "@/lib/server/session";

/**
 * Masuk dengan kode OTP. Meneruskan ke `POST /v1/user/otp/verify`, menyimpan token di cookie
 * httpOnly, dan tidak mengembalikan token ke browser. Error backend diteruskan apa adanya.
 */
export async function POST(req: NextRequest) {
  const input = await req.json().catch(() => null);
  if (!input || typeof input.phone !== "string" || typeof input.code !== "string") {
    return NextResponse.json({ code: "invalid_body", message: "Nomor HP dan kode wajib diisi" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await fetch(`${apiBaseUrl()}/v1/user/otp/verify`, {
      method: "POST",
      headers: { "content-type": "application/json", ...clientHeaders(req) },
      body: JSON.stringify({ phone: input.phone.trim(), code: input.code.trim() }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(backendUnreachable, { status: 502 });
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    return NextResponse.json(body ?? { code: "login_failed", message: `Gagal masuk (HTTP ${res.status})` }, { status: res.status });
  }
  const out = new NextResponse(null, { status: 204 });
  setSessionCookies(req, out, body as TokenPair);
  return out;
}
