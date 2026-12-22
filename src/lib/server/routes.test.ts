import { describe, expect, it } from "vitest";
import { routeKind } from "./routes";

const id = "0b8f6c1e-7a5d-4c1e-9a49-6f2b1d3e4a5b";

describe("routeKind", () => {
  it("jalur publik tanpa login", () => {
    expect(routeKind("v1/public/locations")).toBe("public");
    expect(routeKind("v1/public/tickets")).toBe("public");
    expect(routeKind(`v1/public/payments/${id}`)).toBe("public");
    expect(routeKind("v1/user/otp/request")).toBe("public");
  });

  it("jalur akun pengguna", () => {
    expect(routeKind("v1/user/me")).toBe("user");
    for (const p of ["", `/${id}/qr`, `/${id}/cards/${id}/block`, `/${id}/invitations`, `/${id}/members/${id}`]) {
      expect(routeKind(`v1/user/wallets${p}`)).toBe("user");
    }
    expect(routeKind("v1/user/invitations/accept")).toBe("user");
  });

  it("menolak jalur lain, termasuk login dan refresh", () => {
    for (const p of ["v1/admin/locations", "v1/user/otp/verify", "v1/user/refresh", "v1/user/logout", "v1/field/cards", "v1/public/payments", "v1/payments/webhooks/midtrans", "v1/user/wallets/../me", `v1/user/vehicles/${id}/qr`]) {
      expect(routeKind(p)).toBeNull();
    }
  });
});
