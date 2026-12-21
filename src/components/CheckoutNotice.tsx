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
      message={<strong>Wajib checkout saat keluar</strong>}
      description={
        kind === "ticket"
          ? "Sebelum meninggalkan lokasi, tunjukkan QR karcis lagi ke petugas. Tanpa checkout, karcis tidak bisa dipakai lagi di lokasi Park-On lain hari itu."
          : "Sebelum meninggalkan lokasi, tunjukkan QR atau tap kartu lagi di petugas. Tanpa checkout, Anda ditagih lagi di lokasi parkir berikutnya."
      }
    />
  );
}
