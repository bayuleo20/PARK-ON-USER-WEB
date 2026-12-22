"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Form, Result } from "antd";
import Link from "next/link";
import { useRef, useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { TrialPaymentNote } from "@/components/Note";
import { QrisPayment } from "@/components/QrisPayment";
import { VehicleFields } from "@/components/VehicleFields";
import { cleanPlate, formatPlate, rupiah } from "@/lib/format";
import { needsNewPayment, requireUsableTopup, topupQris } from "@/lib/topup";
import { newId } from "@/lib/uuid";

type Values = { plate: string; card_suffix: string; amount: number };

export function TopupForm() {
  const [form] = Form.useForm<Values>();
  // Kunci idempoten per isi form: tekan ulang setelah jaringan putus tidak mengisi dua kali.
  const pending = useRef<{ key: string; id: string } | null>(null);

  const [paid, setPaid] = useState<Schemas["TopupResult"] | null>(null);

  const topup = useMutation({
    mutationFn: (v: Values) => {
      const body = { plate: cleanPlate(v.plate), card_suffix: v.card_suffix, amount: v.amount };
      const key = JSON.stringify(body);
      if (pending.current?.key !== key) pending.current = { key, id: newId() };
      return unwrap(api.POST("/v1/public/topups", { body: { ...body, client_txn_id: pending.current.id } })).then(requireUsableTopup);
    },
    onSuccess: (r) => {
      if (r.status === "paid") setPaid(r);
    },
    onError: (e) => {
      if (needsNewPayment(e)) pending.current = null;
    },
  });

  function restart() {
    pending.current = null;
    setPaid(null);
    topup.reset();
  }

  const waiting = topup.data;
  if (!paid && waiting?.status === "pending") {
    return (
      <QrisPayment
        key={waiting.payment_id}
        payment={topupQris(waiting)}
        onRestart={restart}
        onPaid={async () => {
          // Permintaan yang sama persis: server mengembalikan saldo terbaru, bukan pembayaran baru.
          const { key, id } = pending.current!;
          const r = await unwrap(api.POST("/v1/public/topups", { body: { ...JSON.parse(key), client_txn_id: id } }));
          if (r.status !== "paid") throw new Error("Saldo belum diperbarui. Coba lagi sebentar.");
          setPaid(r);
        }}
      />
    );
  }

  const r = paid;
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
                size="large"
                onClick={() => {
                  restart();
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
          <TrialPaymentNote extra="Saldo berlaku untuk plat ini, di semua kartu dan QR kendaraan yang terhubung." />
        </Form>
      </Card>
      {topup.isError && <Alert type="error" showIcon message={topup.error.message} />}
    </Flex>
  );
}
