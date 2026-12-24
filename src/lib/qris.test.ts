import { describe, expect, it } from "vitest";
import { readQris } from "./qris";

const tag = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;

describe("readQris", () => {
  const qris = tag("00", "01") + tag("51", tag("00", "ID.CO.QRIS.WWW") + tag("02", "ID1020000000001") + tag("03", "UMI")) + tag("59", "Park-On");

  it("membaca nama merchant dan NMID", () => {
    expect(readQris(qris)).toEqual({ merchant: "Park-On", nmid: "ID1020000000001" });
  });

  it("isi rusak atau bukan EMV tidak ditebak", () => {
    for (const bad of [qris.slice(0, -2), "00020101021226QRIS.CONTOH", "", "PV1.contoh"]) {
      expect(readQris(bad)).toEqual({ merchant: undefined, nmid: undefined });
    }
  });
});
