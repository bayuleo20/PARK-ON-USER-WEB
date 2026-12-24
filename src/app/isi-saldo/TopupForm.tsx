"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Form, Result } from "antd";
import Link from "next/link";
import { useRef, useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { Note, TrialPaymentNote } from "@/components/Note";
import { PlateView } from "@/components/PlateInput";
import { QrisMark } from "@/components/QrisCard";
import { QrisPayment } from "@/components/QrisPayment";
import { useTitle } from "@/components/Shell";
import { VehicleProofForm, type Identified } from "@/components/VehicleProofForm";
import { formatPlate, rupiah } from "@/lib/format";
import { needsNewPayment, requireUsableTopup, topupQris } from "@/lib/topup";
import { newId } from "@/lib/uuid";

type Values = { amount: number };

export function TopupForm() {
  const [found, setFound] = useState<Identified | null>(null);
  return found ? <PublicTopup found={found} onDone={() => setFound(null)} /> : <VehicleProofForm onFound={setFound} />;
}

/** Isi saldo tanpa masuk untuk kendaraan yang sudah dikenali. `onDone` menerima saldo terbaru. */
export function PublicTopup({ found, onDone }: { found: Identified; onDone: (balance: number) => void }) {
  const [form] = Form.useForm<Values>();
  const amount = Form.useWatch("amount", form);
  useTitle("Isi saldo");
  // Kunci idempoten per isi form: tekan ulang setelah jaringan putus tidak mengisi dua kali.
  const pending = useRef<{ key: string; id: string } | null>(null);

  const [paid, setPaid] = useState<Schemas["TopupResult"] | null>(null);

  const topup = useMutation({
    mutationFn: (v: Values) => {
      const body = { ...found.proof, amount: v.amount };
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
        plate={formatPlate(found.vehicle.plate_no)}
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
              {formatPlate(r.plate_no)} · saldo sekarang {rupiah(r.balance)}
            </>
          }
          extra={
            <Flex vertical gap={8}>
              <Button type="primary" size="large" onClick={() => onDone(r.balance)}>
                Selesai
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
          <PlateView plate={formatPlate(found.vehicle.plate_no)} />
          <Note center style={{ marginBottom: 16 }}>
            Saldo sekarang {rupiah(found.vehicle.balance)}
          </Note>
          <AmountField />
          <Button type="primary" htmlType="submit" block size="large" loading={topup.isPending} iconPosition="end" icon={<QrisMark />}>
            {amount ? `Bayar ${rupiah(amount)}` : "Bayar"}
          </Button>
          <TrialPaymentNote />
        </Form>
      </Card>
      {topup.isError && <Alert type="error" showIcon message={topup.error.message} />}
    </Flex>
  );
}
