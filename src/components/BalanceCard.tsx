"use client";

import type { ReactNode } from "react";
import { ParkingScene } from "@/components/ParkingScene";
import { PlateView } from "@/components/PlateInput";
import { Ticket } from "@/components/TicketCard";
import { formatPlate, rupiah, type VehicleType } from "@/lib/format";
import { BRAND } from "@/lib/theme";

/** Saldo satu kendaraan. `children` berisi tombolnya. */
export function BalanceCard({ label = "Saldo parkir", balance, plate, type, children }: { label?: string; balance: number; plate: string; type: VehicleType; children: ReactNode }) {
  return (
    <Ticket
      wide
      head={
        <ParkingScene type={type}>
          <div style={{ padding: "16px 20px 14px" }}>
            <p style={{ color: BRAND.brandLight, fontWeight: 600 }}>{label}</p>
            <h2 style={{ fontSize: 36, lineHeight: 1.25 }}>{rupiah(balance)}</h2>
          </div>
        </ParkingScene>
      }
      bottom={<div style={{ padding: "4px 16px 12px" }}>{children}</div>}
    >
      <PlateView plate={formatPlate(plate)} />
    </Ticket>
  );
}
