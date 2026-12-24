import { describe, expect, it } from "vitest";
import { cleanInvitationCode, formatInvitationCode, invitationMessage, isInvitationCodeComplete } from "./invitation";

describe("kode undangan", () => {
  it("dibaca dari ketikan, tautan, maupun seluruh pesan", () => {
    expect(cleanInvitationCode("k7q2 m9xt 4h")).toBe("K7Q2M9XT4H");
    expect(cleanInvitationCode("#K7Q2-M9XT-4H")).toBe("K7Q2M9XT4H");
    const message = invitationMessage({ origin: "https://contoh.id", plate: "N 1234 AB", code: "K7Q2-M9XT-4H", until: "25 Des 2026 15.00" });
    expect(message).toContain("https://contoh.id/gabung#K7Q2-M9XT-4H");
    expect(cleanInvitationCode(message)).toBe("K7Q2M9XT4H");
  });

  it("tanda hubung mengikuti panjang ketikan", () => {
    expect(formatInvitationCode("K7Q2")).toBe("K7Q2");
    expect(formatInvitationCode("K7Q2M")).toBe("K7Q2-M");
    expect(formatInvitationCode("K7Q2M9XT4H")).toBe("K7Q2-M9XT-4H");
    expect(isInvitationCodeComplete("K7Q2M9XT")).toBe(false);
  });
});
