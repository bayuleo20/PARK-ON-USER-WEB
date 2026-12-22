"use client";

import { Button, Card, Flex, Statistic, Typography } from "antd";
import { useState } from "react";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { VehicleProofForm, type Identified } from "@/components/VehicleProofForm";
import { formatPlate, VEHICLE_LABEL } from "@/lib/format";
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
    <Flex vertical gap={16}>
      <Card>
        <Typography.Text type="secondary">
          <span className="mono">{formatPlate(vehicle.plate_no)}</span> · {VEHICLE_LABEL[vehicle.vehicle_type]}
        </Typography.Text>
        <Statistic title="Saldo parkir" value={vehicle.balance} prefix="Rp" groupSeparator="." valueStyle={{ fontSize: 36, fontWeight: 700 }} />
        <Button type="primary" block size="large" style={{ marginTop: 12 }} onClick={() => setTopup(true)}>
          Isi saldo
        </Button>
      </Card>
      <CheckoutNotice kind="balance" />
      <Button type="link" onClick={() => setFound(null)}>
        Cek kendaraan lain
      </Button>
    </Flex>
  );
}
