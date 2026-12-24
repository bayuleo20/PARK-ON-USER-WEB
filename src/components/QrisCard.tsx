"use client";

import type { Ref } from "react";
import { QrCanvas } from "@/components/TicketCard";
import { readQris } from "@/lib/qris";
import { QRIS_LOGO_PATH } from "@/lib/shapes";

export function QrisLogo({ height }: { height: number }) {
  return (
    <svg viewBox="0 0 80 29.5" height={height} width={(height * 80) / 29.5} role="img" aria-label="QRIS" style={{ display: "block", flex: "none" }}>
      <path d={QRIS_LOGO_PATH} fill="#000" />
    </svg>
  );
}

/** Logo QRIS di pil putih untuk tombol yang berujung membayar. Ikon QR biasa hanya untuk QR parkir. */
export function QrisMark() {
  return (
    <span className="qris-mark">
      <QrisLogo height={16} />
    </span>
  );
}

/**
 * QRIS dengan tampilan standar nasional (Buletin ASPI 3/III/2021): logo QRIS, nama merchant, NMID, QR, dan slogan.
 * Logo merchant atau aplikasi tidak boleh ada di area ini.
 */
export function QrisCard({ value, boxRef }: { value: string; boxRef?: Ref<HTMLDivElement> }) {
  const { merchant, nmid } = readQris(value);
  return (
    <div className="qris">
      <div style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", fontSize: 11, fontWeight: 600, lineHeight: 1.3 }}>
        <QrisLogo height={34} />
        <span>
          QR Code Standar
          <br />
          Pembayaran Nasional
        </span>
      </div>
      <div style={{ margin: "16px 0 10px", minHeight: 4 }}>
        {merchant && <strong style={{ fontSize: 20, display: "block" }}>{merchant.toUpperCase()}</strong>}
        {nmid && <span style={{ fontSize: 14 }}>NMID: {nmid}</span>}
      </div>
      <div style={{ padding: "0 16px" }}>
        <QrCanvas value={value} label="QRIS untuk membayar" boxRef={boxRef} />
      </div>
      <strong style={{ display: "block", marginTop: 14 }}>SATU QRIS UNTUK SEMUA</strong>
      <span style={{ fontSize: 14, lineHeight: 1.3, display: "block" }}>
        Cek aplikasi penyelenggara
        <br />
        di www.aspi-qris.id
      </span>
    </div>
  );
}
