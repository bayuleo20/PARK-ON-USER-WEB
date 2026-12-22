import { describe, expect, it } from "vitest";
import { vehicleQrProof } from "./proof";

describe("vehicleQrProof", () => {
  it("menerima QR kendaraan", () => expect(vehicleQrProof(" PV1.contoh ")).toEqual({ qr: "PV1.contoh" }));
  it("menolak karcis dan QR lain", () => {
    for (const t of ["https://contoh.id/karcis#PO1.abc", "PO1.abc", ""]) expect(() => vehicleQrProof(t)).toThrow("bukan QR kendaraan");
  });
});
