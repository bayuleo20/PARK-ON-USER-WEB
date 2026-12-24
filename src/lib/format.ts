import type { components } from "@/api/schema";

export type VehicleType = components["schemas"]["VehicleType"];

export const VEHICLE_LABEL: Record<VehicleType, string> = {
  motor: "Motor",
  mobil: "Mobil",
  truk_bus: "Truk/Bus",
};

export const VEHICLE_TYPES = Object.keys(VEHICLE_LABEL) as VehicleType[];

const rupiahFmt = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

/** Uang dari backend selalu rupiah integer. */
export function rupiah(n: number): string {
  return rupiahFmt.format(n).replace(/\s/g, "");
}

/** Plat yang diketik pengguna -> huruf besar dengan spasi tunggal. Backend tetap memvalidasi. */
export function cleanPlate(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
}

/** "N1234AB" -> "N 1234 AB" untuk tampilan. */
export function formatPlate(plate: string): string {
  const m = /^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/.exec(plate.replace(/\s+/g, ""));
  return m ? [m[1], m[2], m[3]].filter(Boolean).join(" ") : plate;
}

/** 4 karakter terakhir UID kartu: heksadesimal, huruf besar. */
export function cleanCardSuffix(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-F]/g, "").slice(-4);
}

/** Pilihan nominal isi saldo. Batas backend: 10.000 sampai 2.000.000 per transaksi. */
export const TOPUP_MIN = 10_000;
export const TOPUP_MAX = 2_000_000;
export const TOPUP_PRESETS = [20_000, 50_000, 100_000, 200_000];
