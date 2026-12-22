/**
 * Path backend yang boleh lewat proxy `/api/backend/...`.
 * - `public`: tanpa login. Cookie sesi tidak pernah diteruskan.
 * - `user`: butuh login OTP; proxy menempelkan token pengguna.
 * Login (verify), refresh, dan logout punya route sendiri supaya token tidak sampai ke browser.
 */
const PUBLIC: RegExp[] = [
  /^v1\/public\/locations$/,
  /^v1\/public\/tickets\/quote$/,
  /^v1\/public\/tickets$/,
  /^v1\/public\/tickets\/view$/,
  /^v1\/public\/payments\/[0-9a-f-]{36}$/,
  /^v1\/public\/balance$/,
  /^v1\/public\/topups$/,
  /^v1\/user\/otp\/request$/,
];

const USER: RegExp[] = [
  /^v1\/user\/me$/,
  /^v1\/user\/topups$/,
  /^v1\/user\/wallets$/,
  /^v1\/user\/wallets\/[0-9a-f-]{36}\/qr$/,
  /^v1\/user\/wallets\/[0-9a-f-]{36}\/cards\/[0-9a-f-]{36}\/block$/,
  /^v1\/user\/wallets\/[0-9a-f-]{36}\/invitations$/,
  /^v1\/user\/wallets\/[0-9a-f-]{36}\/members\/[0-9a-f-]{36}$/,
  /^v1\/user\/invitations\/accept$/,
];

export type RouteKind = "public" | "user" | null;

export function routeKind(path: string): RouteKind {
  if (PUBLIC.some((re) => re.test(path))) return "public";
  if (USER.some((re) => re.test(path))) return "user";
  return null;
}
