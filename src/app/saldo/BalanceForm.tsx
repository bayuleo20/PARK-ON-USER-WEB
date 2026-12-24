"use client";

import { Button } from "antd";
import { useState } from "react";
import { BalanceCard } from "@/components/BalanceCard";
import { QrisMark } from "@/components/QrisCard";
import { VehicleProofForm, type Identified } from "@/components/VehicleProofForm";
import { PublicTopup } from "../isi-saldo/TopupForm";

export function BalanceForm() {
  const [found, setFound] = useState<Identified | null>(null);
  const [topup, setTopup] = useState(false);

  if (!found) return <VehicleProofForm onFound={setFound} />;
  const { vehicle } = found;
  if (topup) {
    return (
      <PublicTopup
        found={found}
        onDone={(balance) => {
          setFound({ ...found, vehicle: { ...vehicle, balance } });
          setTopup(false);
        }}
      />
    );
  }
  return (
    <BalanceCard balance={vehicle.balance} plate={vehicle.plate_no} type={vehicle.vehicle_type}>
      <Button type="primary" block size="large" iconPosition="end" icon={<QrisMark />} onClick={() => setTopup(true)}>
        Isi saldo
      </Button>
      <Button type="link" block onClick={() => setFound(null)} style={{ marginTop: 4 }}>
        Cek kendaraan lain
      </Button>
    </BalanceCard>
  );
}
