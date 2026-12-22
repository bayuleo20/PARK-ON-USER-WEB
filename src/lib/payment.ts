import type { components } from "@/api/schema";

export type TopupResult = components["schemas"]["TopupResult"];

/**
 * Jeda cek status pembayaran. Cek status = kirim ulang top up yang sama (client_txn_id sama), dan
 * backend membatasi top up tanpa login 10 kali per menit per IP, jadi jangan lebih cepat dari ini.
 */
export const PAYMENT_POLL_MS = 10_000;

/** Sisa detik sebelum QRIS kedaluwarsa (0 jika lewat atau tidak diketahui). */
export function secondsLeft(expiresAt: string | undefined, now: number): number {
  if (!expiresAt) return 0;
  const t = Date.parse(expiresAt);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((t - now) / 1000));
}

/** "14:05" untuk 845 detik. */
export function countdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** Masih perlu menunggu pembayaran: pending dan QRIS belum kedaluwarsa. */
export function isWaiting(r: TopupResult | undefined, now: number): boolean {
  return r?.status === "pending" && secondsLeft(r.expires_at, now) > 0;
}

/** Status akhir yang ditampilkan ke pengguna. Pending yang sudah lewat batas waktu dianggap kedaluwarsa. */
export function finalStatus(r: TopupResult, now: number): "paid" | "pending" | "failed" | "expired" {
  if (r.status === "pending" && secondsLeft(r.expires_at, now) === 0) return "expired";
  return r.status;
}
