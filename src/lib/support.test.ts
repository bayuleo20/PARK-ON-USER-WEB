import { describe, expect, it, vi } from "vitest";

describe("whatsappLink", () => {
  it("kosong jika nomor CS belum diatur", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_PARKON_CS_WHATSAPP", "");
    const { whatsappLink } = await import("./support");
    expect(whatsappLink("halo")).toBeNull();
  });

  it("membuat tautan wa.me dengan pesan", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_PARKON_CS_WHATSAPP", "+62 812-0000-0000");
    const { whatsappLink } = await import("./support");
    expect(whatsappLink("Karcis saya tidak muncul")).toBe("https://wa.me/6281200000000?text=Karcis%20saya%20tidak%20muncul");
  });
});
