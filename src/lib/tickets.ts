/**
 * Karcis yang dibeli di browser ini, disimpan di localStorage supaya bisa dibuka lagi tanpa login.
 * Isinya hanya QR karcis (bukti kepemilikan karcis itu sendiri), plat, dan tanggal pakai.
 */
export type SavedTicket = { qr: string; plate_no: string; use_date: string; area_name?: string; vehicle_type?: string };

const KEY = "po_tickets";
const MAX = 20;

export function loadTickets(): SavedTicket[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((t) => typeof t?.qr === "string") : [];
  } catch {
    return [];
  }
}

export function saveTicket(t: SavedTicket) {
  const rest = loadTickets().filter((x) => x.qr !== t.qr);
  localStorage.setItem(KEY, JSON.stringify([t, ...rest].slice(0, MAX)));
}

/**
 * Token karcis dari isi QR backend. Isi QR bisa token saja (`PO1....`) atau tautan
 * `PARKON_TICKET_WEB_URL#token`.
 */
export function ticketToken(qr: string): string {
  const i = qr.lastIndexOf("#");
  return i >= 0 ? qr.slice(i + 1) : qr;
}

/** Alamat halaman karcis. Token di "#", jadi tidak terkirim ke server saat halaman dibuka. */
export function ticketHref(qr: string): string {
  return `/karcis#${ticketToken(qr)}`;
}

/** Karcis tersimpan dengan token yang sama, untuk menampilkan karcis tanpa sinyal. */
export function findSavedTicket(token: string): SavedTicket | undefined {
  return loadTickets().find((t) => ticketToken(t.qr) === token);
}

/**
 * Karcis yang masih bisa dipakai (tanggal pakai hari ini atau nanti), paling dekat dulu.
 * `today` berformat YYYY-MM-DD menurut jam HP.
 */
export function upcomingTickets(items: SavedTicket[], today: string): SavedTicket[] {
  return items.filter((t) => t.use_date >= today).sort((a, b) => a.use_date.localeCompare(b.use_date));
}
