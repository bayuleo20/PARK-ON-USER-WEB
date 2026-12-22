"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Collapse, Flex, Form, Typography } from "antd";
import { api, unwrap, type Schemas } from "@/api/client";
import { Note } from "@/components/Note";
import { QrReader } from "@/components/QrReader";
import { VehicleFields } from "@/components/VehicleFields";
import { cleanPlate } from "@/lib/format";
import { vehicleQrProof, type Proof } from "@/lib/proof";

type VehicleBalance = Pick<Schemas["UserWallet"], "plate_no" | "vehicle_type" | "balance">;
export type Identified = { proof: Proof; vehicle: VehicleBalance };

/** Kenali saldo tanpa masuk: scan atau unggah QR kendaraan. Nomor kartu hanya cadangan, jadi terlipat. */
export function VehicleProofForm({ onFound }: { onFound: (r: Identified) => void }) {
  const check = useMutation({
    mutationFn: async (get: () => Proof): Promise<Identified> => {
      const proof = get();
      return { proof, vehicle: await unwrap(api.POST("/v1/public/balance", { body: proof })) };
    },
    onSuccess: onFound,
  });

  return (
    <Flex vertical gap={16}>
      <Card>
        <Typography.Paragraph style={{ marginTop: 0 }}>Pakai QR kendaraan dari app Park-On atau yang dicetak.</Typography.Paragraph>
        <QrReader disabled={check.isPending} onText={(t) => check.mutate(() => vehicleQrProof(t))} />
      </Card>
      {check.isError && <Alert type="error" showIcon message={check.error.message} />}
      <Collapse
        style={{ background: "#fff" }}
        items={[
          {
            key: "card",
            label: "Tidak punya QR? Ketik nomor kartu",
            children: (
              <Form
                layout="vertical"
                requiredMark={false}
                onFinish={(v: { plate: string; card_suffix: string }) =>
                  check.mutate(() => ({ plate: cleanPlate(v.plate), card_suffix: v.card_suffix }))
                }
              >
                <VehicleFields />
                <Button type="primary" htmlType="submit" block size="large" loading={check.isPending}>
                  Lanjut
                </Button>
              </Form>
            ),
          },
        ]}
      />
      <Note>Punya kartu Park-On? Di app Park-On, saldo bisa dicek dengan menempelkan kartu ke HP.</Note>
    </Flex>
  );
}
