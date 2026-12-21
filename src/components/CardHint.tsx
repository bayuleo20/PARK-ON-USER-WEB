/**
 * Gambar contoh kartu parkir dengan 4 karakter terakhir nomornya disorot.
 * Ilustrasi saja: belum dipastikan nomor kartu tercetak di kartu (TODO di brief web pengguna).
 */
export function CardHint() {
  return (
    <svg viewBox="0 0 320 120" width="100%" style={{ maxWidth: 320, display: "block" }} role="img" aria-label="Contoh: 4 karakter terakhir nomor kartu adalah 9F3A">
      <rect x="1" y="1" width="318" height="118" rx="12" fill="#124FA2" />
      <text x="20" y="36" fill="#fff" fontSize="18" fontWeight="700" fontFamily="sans-serif">
        Park-On
      </text>
      <text x="20" y="88" fill="#BFD0EA" fontSize="22" fontFamily="monospace" letterSpacing="2">
        04 A1 B2 C3 D4
      </text>
      <rect x="200" y="64" width="98" height="34" rx="6" fill="#F9A61C" />
      <text x="249" y="88" fill="#0F1B2D" fontSize="22" fontWeight="700" fontFamily="monospace" textAnchor="middle" letterSpacing="2">
        9F3A
      </text>
    </svg>
  );
}
