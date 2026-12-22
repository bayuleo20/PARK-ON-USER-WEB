"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Form, Modal } from "antd";
import { useRef } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { TrialPaymentNote } from "@/components/Note";
import { QrisPayment } from "@/components/QrisPayment";
import { formatPlate, rupiah } from "@/lib/format";
import { needsNewPayment, requireUsableTopup, topupQris } from "@/lib/topup";
import { newId } from "@/lib/uuid";

type Values = { amount: number };

export function TopupModal({ open, vehicle, onClose }: { open: boolean; vehicle: Schemas["OwnedVehicle"]; onClose: () => void }) {
  const [form] = Form.useForm<Values>();
  const qc = useQueryClient();
  const { message } = App.useApp();
  const pending = useRef<{ amount: number; id: string } | null>(null);

  const send = (p: { amount: number; id: string }) =>
    unwrap(api.POST("/v1/user/topups", { body: { client_txn_id: p.id, vehicle_id: vehicle.id, amount: p.amount } }));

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
      title={`Isi saldo ${formatPlate(vehicle.plate_no)}`}
      okText="Bayar"
      okButtonProps={{ size: "large" }}
      cancelButtonProps={{ size: "large" }}
      cancelText="Batal"
      confirmLoading={topup.isPending}
      // Saat menunggu pembayaran, menutup jendela tidak membatalkan: QRIS yang sama tampil lagi saat dibuka.
      maskClosable={!waiting}
      footer={waiting ? null : undefined}
      onCancel={() => {
        if (!waiting) topup.reset();
        onClose();
      }}
      onOk={() =>
        form
          .validateFields()
          .then((v) => topup.mutate(v))
          .catch(() => null)
      }
      destroyOnHidden
    >
      {waiting ? (
        <QrisPayment
          key={waiting.payment_id}
          payment={topupQris(waiting)}
          onRestart={restart}
          onPaid={async () => {
            const r = await send(pending.current!);
            if (r.status !== "paid") throw new Error("Saldo belum diperbarui. Coba lagi sebentar.");
            done(r);
          }}
        />
      ) : (
        <>
          <Form form={form} layout="vertical" requiredMark={false} initialValues={{ amount: 50_000 }}>
            <AmountField />
          </Form>
          {topup.isError && <Alert type="error" showIcon message={topup.error.message} />}
          <TrialPaymentNote />
        </>
      )}
    </Modal>
  );
}
