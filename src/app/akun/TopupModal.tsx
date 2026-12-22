"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Form, Modal, Result } from "antd";
import { useEffect, useRef } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { TrialPaymentNote } from "@/components/Note";
import { PaymentQRIS, paymentFailText, usePaymentStatus } from "@/components/PaymentQRIS";
import { formatPlate, rupiah } from "@/lib/format";
import { newId } from "@/lib/uuid";

type Values = { amount: number };

export function TopupModal({ open, vehicle, onClose }: { open: boolean; vehicle: Schemas["OwnedVehicle"]; onClose: () => void }) {
  const [form] = Form.useForm<Values>();
  const qc = useQueryClient();
  const { message } = App.useApp();
  const pending = useRef<{ amount: number; id: string } | null>(null);
  // Permintaan terakhir, dikirim ulang untuk cek status pembayaran QRIS.
  const sent = useRef<{ client_txn_id: string; vehicle_id: string; amount: number } | null>(null);

  const send = () => unwrap(api.POST("/v1/user/topups", { body: sent.current! }));

  const topup = useMutation({
    mutationFn: ({ amount }: Values) => {
      if (pending.current?.amount !== amount) pending.current = { amount, id: newId() };
      sent.current = { client_txn_id: pending.current.id, vehicle_id: vehicle.id, amount };
      return send();
    },
    onSuccess: () => {
      pending.current = null;
    },
  });

  const pay = usePaymentStatus(topup.data, send);
  const r = pay.current;

  const close = () => {
    topup.reset();
    form.resetFields();
    onClose();
  };

  // Lunas (langsung untuk pembayaran simulasi, atau setelah QRIS dibayar): beri tahu lalu tutup.
  useEffect(() => {
    if (r && pay.status === "paid") {
      message.success(`Saldo bertambah ${rupiah(r.amount)}. Saldo sekarang ${rupiah(r.balance)}.`);
      qc.invalidateQueries({ queryKey: ["user-me"] });
      close();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r?.payment_id, pay.status]);

  const waiting = r && pay.status === "pending";
  const failed = r && (pay.status === "failed" || pay.status === "expired") ? paymentFailText(pay.status) : null;

  return (
    <Modal
      open={open}
      title={`Isi saldo ${formatPlate(vehicle.plate_no)}`}
      okText="Bayar"
      okButtonProps={{ size: "large" }}
      cancelButtonProps={{ size: "large" }}
      cancelText={waiting ? "Tutup" : "Batal"}
      confirmLoading={topup.isPending}
      footer={waiting || failed ? (_, { CancelBtn }) => <CancelBtn /> : undefined}
      onCancel={close}
      onOk={() =>
        form
          .validateFields()
          .then((v) => topup.mutate(v))
          .catch(() => null)
      }
      destroyOnHidden
    >
      {waiting ? (
        <PaymentQRIS result={r} now={pay.now} checking={pay.checking} checkError={pay.checkError} onCheck={pay.check} />
      ) : failed ? (
        <Result
          status="warning"
          title={failed.title}
          subTitle={failed.text}
          extra={
            <Button type="primary" size="large" onClick={() => topup.reset()}>
              Coba lagi
            </Button>
          }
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
