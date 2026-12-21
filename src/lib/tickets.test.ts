import { describe, expect, it } from "vitest";
import { ticketHref, ticketToken, upcomingTickets } from "./tickets";

describe("ticketToken", () => {
  it("menerima token saja atau tautan dengan #", () => {
    expect(ticketToken("PO1.abc")).toBe("PO1.abc");
    expect(ticketToken("https://parkon.example/karcis#PO1.abc")).toBe("PO1.abc");
    expect(ticketHref("https://parkon.example/karcis-digital#PO1.abc")).toBe("/karcis#PO1.abc");
  });
});

describe("upcomingTickets", () => {
  it("membuang karcis yang tanggalnya lewat dan mengurutkan yang terdekat dulu", () => {
    const t = (use_date: string) => ({ qr: use_date, plate_no: "N1234AB", use_date });
    const r = upcomingTickets([t("2026-12-25"), t("2026-12-20"), t("2026-12-21")], "2026-12-21");
    expect(r.map((x) => x.use_date)).toEqual(["2026-12-21", "2026-12-25"]);
  });
});
