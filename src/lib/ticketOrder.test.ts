import { describe, expect, it } from "vitest";
import { isSandboxQris, parseTicketOrder } from "./ticketOrder";

describe("parseTicketOrder", () => {
  const order = {
    body: { ticket_id: "t1", location_id: "l1", plate: "N 1234 AB", vehicle_type: "motor", use_date: "2026-12-22" },
    payment: { payment_id: "p1", amount: 2000, qr_string: "QRIS" },
  };
  it("membaca pesanan yang lengkap", () => {
    expect(parseTicketOrder(JSON.stringify(order))).toEqual(order);
  });
  it("mengabaikan isi kosong, rusak, atau tidak lengkap", () => {
    for (const raw of [null, "", "{", "1", "{}", JSON.stringify({ body: order.body })]) expect(parseTicketOrder(raw)).toBeNull();
  });
});

describe("isSandboxQris", () => {
  it("hanya untuk host sandbox Midtrans", () => {
    expect(isSandboxQris("https://api.sandbox.midtrans.com/v2/qris/x/qr-code")).toBe(true);
    expect(isSandboxQris("https://api.midtrans.com/v2/qris/x/qr-code")).toBe(false);
    expect(isSandboxQris("https://contoh.id/?a=sandbox.midtrans.com")).toBe(false);
    expect(isSandboxQris(undefined)).toBe(false);
  });
});
