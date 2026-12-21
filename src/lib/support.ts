/**
 * Kontak CS Park-On. Nomor WhatsApp diisi lewat env `NEXT_PUBLIC_PARKON_CS_WHATSAPP` (format 628xxxx),
 * bukan ditulis di repo. Jika kosong, tombol WhatsApp tidak tampil dan pengguna diarahkan ke petugas.
 */
export const CS_WHATSAPP = (process.env.NEXT_PUBLIC_PARKON_CS_WHATSAPP ?? "").replace(/\D/g, "");

/** Tautan wa.me dengan pesan awal. `null` jika nomor CS belum diatur. */
export function whatsappLink(text: string): string | null {
  return CS_WHATSAPP ? `https://wa.me/${CS_WHATSAPP}?text=${encodeURIComponent(text)}` : null;
}
