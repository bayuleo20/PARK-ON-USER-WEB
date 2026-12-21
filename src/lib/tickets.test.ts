import { describe, expect, it } from "vitest";
import { ticketHref, ticketToken } from "./tickets";

describe("ticketToken", () => {
  it("menerima token saja atau tautan dengan #", () => {
    expect(ticketToken("PO1.abc")).toBe("PO1.abc");
    expect(ticketToken("https://parkon.example/karcis#PO1.abc")).toBe("PO1.abc");
    expect(ticketHref("https://parkon.example/karcis-digital#PO1.abc")).toBe("/karcis#PO1.abc");
  });
});
