"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Modal } from "antd";
import { useRef } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { TrialPaymentNote } from "@/components/Note";
import { PlateView } from "@/components/PlateInput";
import { QrisMark } from "@/components/QrisCard";
import { QrisPayment } from "@/components/QrisPayment";
import { formatPlate, rupiah } from "@/lib/format";
import { needsNewPayment, requireUsableTopup, topupQris } from "@/lib/topup";
import { newId } from "@/lib/uuid";

type Values = { amount: number };

export function TopupModal({ open, wallet, onClose }: { open: boolean; wallet: Schemas["UserWallet"]; onClose: () => void }) {
  const [form] = Form.useForm<Values>();
  const amount = Form.useWatch("amount", form);
  const qc = useQueryClient();
  const { message } = App.useApp();
  const pending = useRef<{ amount: number; id: string } | null>(null);

  const send = (p: { amount: number; id: string }) =>
    unwrap(api.POST("/v1/user/topups", { body: { client_txn_id: p.id, wallet_id: wallet.id, amount: p.amount } }));

  function restart() {
    pending.current = null;
    topup.reset();
  }

  function done(r: Schemas["TopupResult"]) {
    message.success(`Saldo bertambah ${rupiah(r.amount)}. Saldo sekarang ${rupiah(r.balance)}.`);
    qc.invalidateQueries({ queryKey: ["user-me"] });
    restart();
    onClose();
  }

  const topup = useMutation({
    mutationFn: ({ amount }: Values) => {
      if (pending.current?.amount !== amount) pending.current = { amount, id: newId() };
      return send(pending.current).then(requireUsableTopup);
    },
    onSuccess: (r) => {
      if (r.status === "paid") done(r);
    },
    onError: (e) => {
      if (needsNewPayment(e)) pending.current = null;
    },
  });
  const waiting = topup.data?.status === "pending" ? topup.data : undefined;

  return (
    <Modal
      open={open}
      title="Isi saldo"
      // Saat menunggu pembayaran, menutup jendela tidak membatalkan: QRIS yang sama tampil lagi saat dibuka.
      maskClosable={!waiting}
      footer={null}
      styles={{ content: { background: "var(--page)", padding: 20 }, header: { background: "none" } }}
      onCancel={() => {
        if (!waiting) topup.reset();
        onClose();
      }}
      destroyOnHidden
    >
      {waiting ? (
        <QrisPayment
          key={waiting.payment_id}
          payment={topupQris(waiting)}
          plate={formatPlate(wallet.plate_no)}
          onRestart={restart}
          onPaid={async () => {
            const r = await send(pending.current!);
            if (r.status !== "paid") throw new Error("Saldo belum diperbarui. Coba lagi sebentar.");
            done(r);
          }}
        />
      ) : (
        <Form form={form} layout="vertical" requiredMark={false} initialValues={{ amount: 50_000 }} onFinish={(v) => topup.mutate(v)}>
          <div style={{ marginBottom: 16 }}>
            <PlateView plate={formatPlate(wallet.plate_no)} />
          </div>
          <AmountField />
          {topup.isError && <Alert type="error" showIcon message={topup.error.message} style={{ marginBottom: 16 }} />}
          <Button type="primary" htmlType="submit" block size="large" loading={topup.isPending} iconPosition="end" icon={<QrisMark />}>
            {amount ? `Bayar ${rupiah(amount)}` : "Bayar"}
          </Button>
          <TrialPaymentNote />
        </Form>
      )}
    </Modal>
  );
}
