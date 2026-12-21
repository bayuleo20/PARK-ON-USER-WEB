"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Form, Statistic, Typography } from "antd";
import Link from "next/link";
import { api, unwrap } from "@/api/client";
import { VehicleFields } from "@/components/VehicleFields";
import { cleanPlate, formatPlate, VEHICLE_LABEL } from "@/lib/format";

type Values = { plate: string; card_suffix: string };

export function BalanceForm() {
  const [form] = Form.useForm<Values>();
  const check = useMutation({
    mutationFn: (v: Values) =>
      unwrap(api.POST("/v1/public/balance", { body: { plate: cleanPlate(v.plate), card_suffix: v.card_suffix } })),
  });
  const r = check.data;

  return (
    <Flex vertical gap={16}>
      <Card>
        <Form form={form} layout="vertical" requiredMark={false} onFinish={(v) => check.mutate(v)} onValuesChange={() => check.reset()}>
          <VehicleFields />
          <Button type="primary" htmlType="submit" block loading={check.isPending}>
            Cek saldo
          </Button>
        </Form>
      </Card>
      {check.isError && <Alert type="error" showIcon message={check.error.message} />}
      {r && (
        <Card>
          <Typography.Text type="secondary">
            <span className="mono">{formatPlate(r.plate_no)}</span> · {VEHICLE_LABEL[r.vehicle_type]}
          </Typography.Text>
          <Statistic title="Saldo parkir" value={r.balance} prefix="Rp" groupSeparator="." />
          <Link href="/isi-saldo">Isi saldo</Link>
        </Card>
      )}
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Punya nomor HP pemilik yang tercatat? <Link href="/masuk">Masuk</Link> untuk melihat semua kendaraan tanpa nomor kartu.
      </Typography.Text>
    </Flex>
  );
}
