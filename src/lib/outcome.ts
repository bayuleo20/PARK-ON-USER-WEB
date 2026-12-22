/** Pesan untuk `outcome` selain `accepted` dari quote/beli karcis. */
export const TICKET_OUTCOME_TEXT: Record<string, string> = {
  location_inactive: "Lokasi ini sedang tidak aktif. Pilih lokasi lain.",
  location_no_area: "Lokasi ini belum bisa menjual karcis. Pilih lokasi lain.",
  tariff_not_configured: "Tarif untuk jenis kendaraan ini belum diatur di lokasi ini.",
  tariff_unsupported: "Karcis harian tidak tersedia untuk tarif di lokasi ini.",
  payment_unavailable: "Pembayaran online belum tersedia. Silakan beli karcis ke petugas parkir.",
  payment_failed: "Pembayaran tidak berhasil dibuat. Tekan bayar sekali lagi.",
  payment_expired: "Waktu pembayaran habis. Tekan bayar sekali lagi.",
  ticket_unavailable: "Karcis tidak bisa dijual saat ini. Coba lagi nanti.",
};

export function ticketOutcomeText(outcome: string): string {
  return TICKET_OUTCOME_TEXT[outcome] ?? "Karcis tidak bisa dijual saat ini.";
}
