/** Pasangan tag (2 angka), panjang (2 angka), isi. Kosong jika susunannya rusak. */
function tags(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < s.length; ) {
    const length = /^\d{2}$/.test(s.slice(i + 2, i + 4)) ? Number(s.slice(i + 2, i + 4)) : NaN;
    if (!(i + 4 + length <= s.length)) return {};
    out[s.slice(i, i + 2)] = s.slice(i + 4, i + 4 + length);
    i += 4 + length;
  }
  return out;
}

/** Identitas penerima di dalam isi QRIS (format EMV). Kosong jika tidak tertulis; jangan diisi karangan. */
export function readQris(payload: string): { merchant?: string; nmid?: string } {
  const all = tags(payload);
  const national = tags(all["51"] ?? "");
  return { merchant: all["59"], nmid: national["00"] === "ID.CO.QRIS.WWW" ? national["02"] : undefined };
}
