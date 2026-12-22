import type { VehicleType } from "@/lib/format";

/**
 * Pembelian karcis yang menunggu dibayar, disimpan di localStorage. Pembeli biasanya pindah ke
 * aplikasi e-wallet saat membayar, dan browser HP bisa memuat ulang halaman ini. Tanpa catatan ini
 * karcis yang sudah dibayar tidak bisa diambil lagi.
 */
export type TicketOrder = {
  body: { ticket_id: string; location_id: string; plate: string; vehicle_type: VehicleType; use_date: string };
  payment: QrisInfo;
  area_name?: string;
};

/** QRIS yang harus dibayar. */
export type QrisInfo = { payment_id: string; amount: number; qr_string: string; qr_url?: string; expires_at?: string };

const KEY = "po_ticket_order";

export function parseTicketOrder(raw: string | null): TicketOrder | null {
  try {
    const v = JSON.parse(raw ?? "null");
    return v?.body?.ticket_id && v?.payment?.payment_id && v?.payment?.qr_string ? v : null;
  } catch {
    return null;
  }
}

export function loadTicketOrder(): TicketOrder | null {
  try {
    return parseTicketOrder(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveTicketOrder(o: TicketOrder) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    // Penyimpanan penuh atau diblokir: pembayaran tetap bisa dilanjutkan selama halaman terbuka.
  }
}

export function clearTicketOrder() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Lihat saveTicketOrder.
  }
}

/** QRIS dari sandbox Midtrans: hanya bisa dibayar lewat simulator, bukan aplikasi bank sungguhan. */
export function isSandboxQris(qrUrl?: string): boolean {
  try {
    return new URL(qrUrl ?? "").hostname.endsWith("sandbox.midtrans.com");
  } catch {
    return false;
  }
}
