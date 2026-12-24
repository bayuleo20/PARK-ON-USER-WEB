"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Form, Modal, Radio } from "antd";
import Link from "next/link";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { Note } from "@/components/Note";
import { PlateInput } from "@/components/PlateInput";
import { cleanPlate, formatPlate, VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from "@/lib/format";

/** Tambah kendaraan sendiri, atau ikut memakai saldo orang lain dengan kode undangan. */
export function AddWallet({ first }: { first: boolean }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Flex vertical gap={8}>
        <Button type={first ? "primary" : "default"} size="large" block onClick={() => setOpen(true)}>
          Tambah kendaraan
        </Button>
        <Link href="/gabung">
          <Button size="large" block tabIndex={-1}>
            Gabung saldo bersama
          </Button>
        </Link>
        <Note center>Punya kartu? Hubungkan dari app Park-On.</Note>
      </Flex>
      <Modal open={open} title="Tambah kendaraan" footer={null} destroyOnHidden onCancel={close}>
        <VehicleForm onDone={close} />
      </Modal>
    </>
  );
}

function useDone(onDone: () => void) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  return (text: string) => {
    message.success(text);
    qc.invalidateQueries({ queryKey: ["user-me"] });
    onDone();
  };
}

function VehicleForm({ onDone }: { onDone: () => void }) {
  const done = useDone(onDone);
  const add = useMutation({
    mutationFn: (v: { plate: string; vehicle_type: VehicleType }) =>
      unwrap(api.POST("/v1/user/wallets", { body: { plate: cleanPlate(v.plate), vehicle_type: v.vehicle_type } })),
    onSuccess: (w) => done(`${formatPlate(w.plate_no)} ditambahkan. Isi saldo sebelum parkir.`),
  });
  return (
    <Form layout="vertical" requiredMark={false} onFinish={(v) => add.mutate(v)}>
      <Form.Item name="plate" label="Plat nomor" rules={[{ required: true, message: "Isi plat nomor" }]}>
        <PlateInput autoFocus />
      </Form.Item>
      <Form.Item name="vehicle_type" label="Jenis kendaraan" rules={[{ required: true, message: "Pilih jenis kendaraan" }]}>
        <Radio.Group optionType="button" buttonStyle="solid" size="large" options={VEHICLE_TYPES.map((t) => ({ value: t, label: VEHICLE_LABEL[t] }))} />
      </Form.Item>
      <Note style={{ marginBottom: 16 }}>
        Petugas mencocokkan plat dan jenis kendaraan di lokasi, jadi pastikan sama dengan kendaraan Anda. Saldo mulai dari Rp0.
      </Note>
      {add.isError && <Alert type="error" showIcon message={add.error.message} style={{ marginBottom: 16 }} />}
      <Button type="primary" htmlType="submit" size="large" block loading={add.isPending}>
        Tambahkan
      </Button>
    </Form>
  );
}
