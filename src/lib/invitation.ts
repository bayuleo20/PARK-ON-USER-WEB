const LENGTH = 10;
const PATTERN = /\b([0-9A-Z]{4})-([0-9A-Z]{4})-([0-9A-Z]{2})\b/;
const PENDING_KEY = "po_undangan";

/** Kode undangan dari teks bebas, mis. seluruh pesan WhatsApp yang ditempel. Tanpa tanda hubung. */
export function cleanInvitationCode(input: string): string {
  const upper = input.toUpperCase();
  const m = PATTERN.exec(upper);
  return m ? `${m[1]}${m[2]}${m[3]}` : upper.replace(/[^0-9A-Z]/g, "").slice(0, LENGTH);
}

export function isInvitationCodeComplete(code: string): boolean {
  return code.length === LENGTH;
}

/** "K7Q2M9XT4H" -> "K7Q2-M9XT-4H" */
export function formatInvitationCode(code: string): string {
  return [code.slice(0, 4), code.slice(4, 8), code.slice(8)].filter(Boolean).join("-");
}

/** Pesan undangan. Kode di tautan ditaruh setelah `#`, jadi tidak terkirim ke server atau tercatat di log. */
export function invitationMessage(o: { origin: string; plate: string; code: string; until: string }): string {
  return [
    `Pakai saldo parkir Park-On saya untuk ${o.plate}.`,
    `Kode undangan: ${o.code}`,
    `Buka ${o.origin}/gabung#${o.code}\natau buka app Park-On, pilih "Gabung saldo bersama", lalu masukkan kodenya. Berlaku sampai ${o.until}.`,
  ].join("\n\n");
}

/** Kode yang diisi sebelum masuk, supaya tidak perlu diketik ulang setelah login. Hanya di tab ini. */
export const pendingInvitation = {
  get(): string {
    try {
      return cleanInvitationCode(sessionStorage.getItem(PENDING_KEY) ?? "");
    } catch {
      return "";
    }
  },
  set(code: string | null) {
    try {
      if (code) sessionStorage.setItem(PENDING_KEY, code);
      else sessionStorage.removeItem(PENDING_KEY);
    } catch {
      // Penyimpanan diblokir browser: kode cukup diketik ulang.
    }
  },
};
