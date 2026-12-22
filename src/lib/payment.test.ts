import { describe, expect, it } from "vitest";
import { countdown, finalStatus, isWaiting, secondsLeft, type TopupResult } from "./payment";

const base: TopupResult = {
  payment_id: "p",
  replayed: false,
  plate_no: "N1234AB",
  amount: 10_000,
  balance: 0,
  payment_provider: "midtrans",
  status: "pending",
};
const now = Date.parse("2026-12-22T04:00:00Z");

describe("pembayaran QRIS", () => {
  it("menghitung sisa waktu", () => {
    expect(secondsLeft("2026-12-22T04:15:00Z", now)).toBe(900);
    expect(secondsLeft("2026-12-22T03:59:00Z", now)).toBe(0);
    expect(secondsLeft(undefined, now)).toBe(0);
    expect(secondsLeft("bukan-tanggal", now)).toBe(0);
    expect(countdown(845)).toBe("14:05");
    expect(countdown(9)).toBe("0:09");
  });

  it("menunggu hanya saat pending dan belum kedaluwarsa", () => {
    expect(isWaiting({ ...base, expires_at: "2026-12-22T04:15:00Z" }, now)).toBe(true);
    expect(isWaiting({ ...base, expires_at: "2026-12-22T03:59:00Z" }, now)).toBe(false);
    expect(isWaiting({ ...base, status: "paid" }, now)).toBe(false);
    expect(isWaiting(undefined, now)).toBe(false);
  });

  it("pending yang lewat batas waktu dianggap kedaluwarsa", () => {
    expect(finalStatus({ ...base, expires_at: "2026-12-22T03:59:00Z" }, now)).toBe("expired");
    expect(finalStatus({ ...base, expires_at: "2026-12-22T04:15:00Z" }, now)).toBe("pending");
    expect(finalStatus({ ...base, status: "paid" }, now)).toBe("paid");
  });
});
