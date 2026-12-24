"use client";

import { QRCode } from "antd";
import dayjs from "dayjs";
import type { ReactNode, Ref } from "react";
import { ParkingHeader } from "@/components/ParkingScene";
import { PlateView } from "@/components/PlateInput";
import type { VehicleType } from "@/lib/format";
import { BRAND } from "@/lib/theme";

/** Karcis bergambar dengan garis sobek. `paper` = selalu putih, untuk yang memuat QR. */
export function Ticket({ head, bottom, paper, wide, children }: { head: ReactNode; bottom: ReactNode; paper?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <div className={["ticket", paper && "ticket-paper", wide && "ticket-wide"].filter(Boolean).join(" ")}>
      {head}
      <div style={{ padding: "16px 20px 6px" }}>{children}</div>
      <div className="ticket-tear">
        <hr />
      </div>
      {bottom}
    </div>
  );
}

/** Kanvas QR ukuran besar yang mengikuti lebar wadahnya. */
export function QrCanvas({ value, label, boxRef }: { value: string; label: string; boxRef?: Ref<HTMLDivElement> }) {
  return (
    <div ref={boxRef} className="qr" role="img" aria-label={label}>
      <QRCode value={value} size={600} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
    </div>
  );
}

/** QR untuk petugas parkir, di bawah garis sobek. */
function ParkingQr({ value, label, boxRef }: { value: string; label: string; boxRef?: Ref<HTMLDivElement> }) {
  return (
    <div style={{ padding: "4px 20px 20px", textAlign: "center" }}>
      <div style={{ maxWidth: 250, margin: "0 auto 14px" }}>
        <QrCanvas value={value} label={label} boxRef={boxRef} />
      </div>
      Tunjukkan ke petugas parkir saat masuk dan keluar. Ini bukan QRIS untuk membayar.
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ color: BRAND.muted, fontSize: 14 }}>{label}</div>
      <strong>{value}</strong>
    </div>
  );
}

export function TicketCard({ qr, plate, date, type, areaName, boxRef }: { qr: string; plate?: string; date?: string; type?: VehicleType; areaName?: string; boxRef?: Ref<HTMLDivElement> }) {
  return (
    <Ticket
      paper
      head={<ParkingHeader title="Karcis parkir" type={type} note="Harian" />}
      bottom={<ParkingQr value={qr} label={`QR karcis ${plate ?? ""}`} boxRef={boxRef} />}
    >
      {plate && <PlateView plate={plate} />}
      {(date || areaName) && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {date && <Field label="Berlaku" value={dayjs(date).format("D MMMM YYYY")} />}
          {areaName && <Field label="Daerah" value={areaName} />}
        </div>
      )}
    </Ticket>
  );
}

export function VehicleQrCard({ qr, plate, type, boxRef }: { qr: string; plate: string; type?: VehicleType; boxRef?: Ref<HTMLDivElement> }) {
  return (
    <Ticket
      paper
      head={<ParkingHeader title="QR kendaraan" type={type} note="Potong saldo" />}
      bottom={<ParkingQr value={qr} label={`QR kendaraan ${plate}`} boxRef={boxRef} />}
    >
      <PlateView plate={plate} />
    </Ticket>
  );
}
