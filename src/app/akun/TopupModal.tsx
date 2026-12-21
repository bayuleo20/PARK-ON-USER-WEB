"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Form, Modal, Typography } from "antd";
import { useRef } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { AmountField } from "@/components/AmountField";
import { formatPlate, rupiah } from "@/lib/format";
import { newId } from "@/lib/uuid";

type Values = { amount: number };

export function TopupModal({ open, vehicle, onClose }: { open: boolean; vehicle: Schemas["OwnedVehicle"]; onClose: () => void }) {
  const [form] = Form.useForm<Values>();
  const qc = useQueryClient();
  const { message } = App.useApp();
  const pending = useRef<{ amount: number; id: string } | null>(null);

  const topup = useMutation({
    mutationFn: ({ amount }: Values) => {
      if (pending.current?.amount !== amount) pending.current = { amount, id: newId() };
      return unwrap(api.POST("/v1/user/topups", { body: { client_txn_id: pending.current.id, vehicle_id: vehicle.id, amount } }));
    },
    onSuccess: (r) => {
      pending.current = null;
      message.success(`Saldo bertambah ${rupiah(r.amount)}. Saldo sekarang ${rupiah(r.balance)}.`);
      qc.invalidateQueries({ queryKey: ["user-me"] });
      form.resetFields();
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      title={`Isi saldo ${formatPlate(vehicle.plate_no)}`}
      okText="Bayar"
      cancelText="Batal"
      confirmLoading={topup.isPending}
      onCancel={() => {
        topup.reset();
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
      <Form form={form} layout="vertical" requiredMark={false} initialValues={{ amount: 50_000 }}>
        <AmountField />
      </Form>
      {topup.isError && <Alert type="error" showIcon message={topup.error.message} />}
      <Typography.Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
        Uji coba: pembayaran masih simulasi dan langsung dianggap lunas.
      </Typography.Paragraph>
    </Modal>
  );
}
