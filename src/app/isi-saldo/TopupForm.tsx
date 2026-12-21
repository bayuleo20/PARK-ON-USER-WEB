"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Form, Result, Typography } from "antd";
import Link from "next/link";
import { useRef } from "react";
import { api, unwrap } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { VehicleFields } from "@/components/VehicleFields";
import { cleanPlate, formatPlate, rupiah } from "@/lib/format";
import { newId } from "@/lib/uuid";

type Values = { plate: string; card_suffix: string; amount: number };

export function TopupForm() {
  const [form] = Form.useForm<Values>();
  // Kunci idempoten per isi form: tekan ulang setelah jaringan putus tidak mengisi dua kali.
  const pending = useRef<{ key: string; id: string } | null>(null);

  const topup = useMutation({
    mutationFn: (v: Values) => {
      const body = { plate: cleanPlate(v.plate), card_suffix: v.card_suffix, amount: v.amount };
      const key = JSON.stringify(body);
      if (pending.current?.key !== key) pending.current = { key, id: newId() };
      return unwrap(api.POST("/v1/public/topups", { body: { ...body, client_txn_id: pending.current.id } }));
    },
    onSuccess: () => {
      pending.current = null;
    },
  });

  const r = topup.data;
  if (r) {
    return (
      <Card>
        <Result
          status="success"
          title={`Saldo bertambah ${rupiah(r.amount)}`}
          subTitle={
            <>
              <span className="mono">{formatPlate(r.plate_no)}</span> · saldo sekarang {rupiah(r.balance)}
            </>
          }
          extra={
            <Flex vertical gap={8}>
              <Button
                onClick={() => {
                  topup.reset();
                  form.resetFields();
                }}
              >
                Isi lagi
              </Button>
              <Link href="/">Kembali ke beranda</Link>
            </Flex>
          }
        />
      </Card>
    );
  }

  return (
    <Flex vertical gap={16}>
      <Card>
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ amount: 50_000 }} onFinish={(v) => topup.mutate(v)}>
          <VehicleFields />
          <AmountField />
          <Button type="primary" htmlType="submit" block size="large" loading={topup.isPending}>
            Bayar
          </Button>
          <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
            Uji coba: pembayaran masih simulasi dan langsung dianggap lunas. Saldo berlaku untuk plat ini, di semua kartu dan QR plat yang terhubung.
          </Typography.Paragraph>
        </Form>
      </Card>
      {topup.isError && <Alert type="error" showIcon message={topup.error.message} />}
    </Flex>
  );
}
