import { describe, expect, it } from "vitest";
import { cleanCardSuffix, cleanPlate, formatPlate, rupiah } from "./format";

describe("format", () => {
  it("rupiah tanpa desimal", () => {
    expect(rupiah(50000).replace(/\s/g, " ")).toBe("Rp 50.000");
  });

  it("plat diketik bebas", () => {
    expect(cleanPlate(" n-1234 ab ")).toBe("N 1234 AB");
    expect(formatPlate("N1234AB")).toBe("N 1234 AB");
    expect(formatPlate("B1A")).toBe("B 1 A");
    expect(formatPlate("ABC")).toBe("ABC");
  });

  it("4 karakter akhir kartu", () => {
    expect(cleanCardSuffix("9f-3a")).toBe("9F3A");
    expect(cleanCardSuffix("04A1B29F3A")).toBe("9F3A");
  });
});
