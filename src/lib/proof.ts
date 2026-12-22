import type { Schemas } from "@/api/client";

/** Bukti memegang QR atau kartu, untuk cek dan isi saldo tanpa masuk. Dikirim apa adanya ke server. */
export type Proof = Schemas["PublicVehicle"];

/** QR kendaraan selalu berawalan ini, jadi QR lain (mis. karcis) ditolak tanpa bertanya ke server. */
export function vehicleQrProof(text: string): Proof {
  const qr = text.trim();
  if (!qr.startsWith("PV1.")) throw new Error("Ini bukan QR kendaraan Park-On. Karcis harian tidak punya saldo.");
  return { qr };
}
