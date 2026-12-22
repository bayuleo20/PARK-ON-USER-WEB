import { ApiError, type Schemas } from "@/api/client";
import type { QrisInfo } from "@/lib/ticketOrder";

type TopupResult = Schemas["TopupResult"];

/** Pembayaran yang sudah gagal atau kedaluwarsa tidak bisa dilanjutkan: harus kunci idempoten baru. */
export class PaymentClosedError extends Error {}

/** Lolos hanya jika sudah lunas, atau menunggu dibayar dengan QRIS yang bisa ditampilkan. */
export function requireUsableTopup(r: TopupResult): TopupResult {
  if (r.status === "paid" || (r.status === "pending" && r.qr_string)) return r;
  throw new PaymentClosedError("Pembayaran tidak berhasil dibuat. Tekan bayar sekali lagi.");
}

/** QRIS gagal dibuat di gateway: percobaan berikutnya harus memakai kunci idempoten baru. */
export function needsNewPayment(e: unknown): boolean {
  return e instanceof PaymentClosedError || (e instanceof ApiError && e.code === "payment_gateway_error");
}

export function topupQris(r: TopupResult): QrisInfo {
  return { payment_id: r.payment_id, amount: r.amount, qr_string: r.qr_string ?? "", qr_url: r.qr_url, expires_at: r.expires_at };
}
