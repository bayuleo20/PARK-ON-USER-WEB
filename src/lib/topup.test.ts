import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { needsNewPayment, PaymentClosedError, requireUsableTopup } from "./topup";

const base = { payment_id: "p", replayed: false, plate_no: "N1234AB", amount: 20000, balance: 0, payment_provider: "midtrans" as const };

describe("requireUsableTopup", () => {
  it("menerima lunas dan pending yang punya QRIS", () => {
    expect(requireUsableTopup({ ...base, status: "paid" }).status).toBe("paid");
    expect(requireUsableTopup({ ...base, status: "pending", qr_string: "Q" }).status).toBe("pending");
  });
  it("menolak pending tanpa QRIS, gagal, dan kedaluwarsa", () => {
    for (const status of ["pending", "failed", "expired"] as const)
      expect(() => requireUsableTopup({ ...base, status })).toThrow(PaymentClosedError);
  });
});

describe("needsNewPayment", () => {
  it("kunci baru hanya jika pembayarannya sudah pasti mati", () => {
    expect(needsNewPayment(new PaymentClosedError("x"))).toBe(true);
    expect(needsNewPayment(new ApiError(502, "payment_gateway_error", "x"))).toBe(true);
    // Jaringan putus: kunci lama dipakai lagi supaya tidak membayar dua kali.
    expect(needsNewPayment(new TypeError("Failed to fetch"))).toBe(false);
    expect(needsNewPayment(new ApiError(429, "rate_limited", "x"))).toBe(false);
  });
});
