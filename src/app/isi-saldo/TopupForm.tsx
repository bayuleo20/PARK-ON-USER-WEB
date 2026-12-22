"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Form, Result } from "antd";
import Link from "next/link";
import { useRef } from "react";
import { api, unwrap } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { TrialPaymentNote } from "@/components/Note";
import { PaymentQRIS, paymentFailText, usePaymentStatus } from "@/components/PaymentQRIS";
import { VehicleFields } from "@/components/VehicleFields";
import { cleanPlate, formatPlate, rupiah } from "@/lib/format";
import { newId } from "@/lib/uuid";

type Values = { plate: string; card_suffix: string; amount: number };
type Body = { plate: string; card_suffix: string; amount: number; client_txn_id: string };

export function TopupForm() {
  const [form] = Form.useForm<Values>();
  // Kunci idempoten per isi form: tekan ulang setelah jaringan putus tidak mengisi dua kali.
  const pending = useRef<{ key: string; id: string } | null>(null);
  // Permintaan terakhir, dikirim ulang untuk cek status pembayaran QRIS.
  const sent = useRef<Body | null>(null);

  const send = (body: Body) => unwrap(api.POST("/v1/public/topups", { body }));

  const topup = useMutation({
    mutationFn: (v: Values) => {
      const body = { plate: cleanPlate(v.plate), card_suffix: v.card_suffix, amount: v.amount };
      const key = JSON.stringify(body);
      if (pending.current?.key !== key) pending.current = { key, id: newId() };
      sent.current = { ...body, client_txn_id: pending.current.id };
      return send(sent.current);
    },
    onSuccess: () => {
      pending.current = null;
    },
  });

  const pay = usePaymentStatus(topup.data, () => send(sent.current!));
  const again = () => {
    topup.reset();
    form.resetFields();
  };

  const r = pay.current;
  if (r && pay.status === "paid") {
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
              <Button size="large" onClick={again}>
                Isi lagi
              </Button>
              <Link href="/">Kembali ke beranda</Link>
            </Flex>
          }
        />
      </Card>
    );
  }
  if (r && pay.status === "pending") {
    return (
      <Card>
        <PaymentQRIS result={r} now={pay.now} checking={pay.checking} checkError={pay.checkError} onCheck={pay.check} />
      </Card>
    );
  }
  if (r && (pay.status === "failed" || pay.status === "expired")) {
    const t = paymentFailText(pay.status);
    return (
      <Card>
        <Result
          status="warning"
          title={t.title}
          subTitle={t.text}
          extra={
            <Button type="primary" size="large" onClick={() => topup.reset()}>
              Coba lagi
            </Button>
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
