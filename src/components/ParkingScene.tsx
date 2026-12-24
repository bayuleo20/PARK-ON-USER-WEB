import type { CSSProperties, ReactNode } from "react";
import { Brand } from "@/components/Brand";
import { VEHICLE_LABEL, type VehicleType } from "@/lib/format";
import { BUILDINGS, VEHICLE_PATH } from "@/lib/shapes";
import { BRAND } from "@/lib/theme";

export function VehicleIcon({ type = "motor", size = 28 }: { type?: VehicleType; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden style={{ flex: "none" }}>
      <path d={VEHICLE_PATH[type]} />
    </svg>
  );
}

/**
 * Latar biru dengan matahari, gedung, dan jalan. Menandai semua yang berurusan dengan parkir (karcis,
 * QR kendaraan, saldo). Tidak dipakai di layar QRIS, supaya pembayaran langsung terlihat beda.
 */
export function ParkingScene({ children, type = "motor", scale = 0.82, style }: { children: ReactNode; type?: VehicleType; scale?: number; style?: CSSProperties }) {
  return (
    <div className="scene" style={style}>
      <div className="wrap" style={{ position: "relative" }}>
        <svg className="scene-art" viewBox="0 0 160 110" width={160 * scale} height={110 * scale} aria-hidden style={{ bottom: 0 }}>
          <circle cx="114" cy="22" r="20" fill={BRAND.accent} />
          {BUILDINGS.map(([right, w, h]) => (
            <rect key={right} x={160 - right} y={110 - h} width={w} height={h + 4} rx="4" fill="#fff" fillOpacity=".1" />
          ))}
          <svg x="86" y="53" width="60" height="60" viewBox="0 0 24 24" fill="#fff">
            <path d={VEHICLE_PATH[type]} />
          </svg>
        </svg>
        {children}
      </div>
    </div>
  );
}

/** Kepala karcis: logo, judul, dan jenis kendaraan. `vehicle` hanya mengganti gambarnya, tanpa menulis jenisnya. */
export function ParkingHeader({ title, type, note, vehicle = type }: { title: string; type?: VehicleType; note?: string; vehicle?: VehicleType }) {
  return (
    <ParkingScene type={vehicle}>
      <div style={{ padding: "14px 96px 10px 20px" }}>
        <Brand height={16} />
        <h2 style={{ fontSize: 24, lineHeight: 1.15, marginTop: 8 }}>{title}</h2>
        <p style={{ color: BRAND.brandLight, fontWeight: 600, marginTop: 6 }}>{[type && VEHICLE_LABEL[type], note].filter(Boolean).join(" · ")}</p>
      </div>
    </ParkingScene>
  );
}
