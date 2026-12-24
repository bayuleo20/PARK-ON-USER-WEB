"use client";

import { Alert } from "antd";

/**
 * Peringatan wajib checkout. Aturan (flow-fitur-dua-skema di repo knowledge): karcis yang belum checkout
 * tidak bisa dipakai di lokasi lain; pemilik kartu/QR yang tidak checkout ditagih lagi di lokasi berikutnya.
 */
export function CheckoutNotice({ kind }: { kind: "ticket" | "balance" }) {
  return (
    <Alert
      type="warning"
      showIcon
      style={{ width: "100%" }}
      message={<strong>Tunjukkan QR lagi saat keluar</strong>}
      description={
        kind === "ticket"
          ? "Jika tidak, karcis tidak bisa dipakai di lokasi lain."
          : "Jika tidak, Anda ditagih lagi di lokasi berikutnya."
      }
    />
  );
}
