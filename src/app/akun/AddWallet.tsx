"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Form, Input, Modal, Radio } from "antd";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { Note } from "@/components/Note";
import { PlateInput } from "@/components/PlateInput";
import { cleanPlate, formatPlate, VEHICLE_LABEL, VEHICLE_TYPES, type VehicleType } from "@/lib/format";

/** Tambah kendaraan sendiri, atau ikut memakai saldo orang lain dengan kode undangan. */
export function AddWallet({ first }: { first: boolean }) {
  const [open, setOpen] = useState<"vehicle" | "join" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <Flex vertical gap={8}>
        <Button type={first ? "primary" : "default"} size="large" block onClick={() => setOpen("vehicle")}>
          Tambah kendaraan
        </Button>
        <Button size="large" block onClick={() => setOpen("join")}>
          Pakai kode undangan
        </Button>
        <Note>Sudah punya kartu Park-On? Hubungkan dari app Park-On dengan menempelkannya ke HP. Saldonya lalu muncul juga di sini.</Note>
      </Flex>
      <Modal open={open === "vehicle"} title="Tambah kendaraan" footer={null} destroyOnHidden onCancel={close}>
        <VehicleForm onDone={close} />
      </Modal>
      <Modal open={open === "join"} title="Pakai kode undangan" footer={null} destroyOnHidden onCancel={close}>
        <JoinForm onDone={close} />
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

function JoinForm({ onDone }: { onDone: () => void }) {
  const done = useDone(onDone);
  const join = useMutation({
    mutationFn: (v: { code: string }) => unwrap(api.POST("/v1/user/invitations/accept", { body: { code: v.code.trim() } })),
    onSuccess: (w) => done(`Anda sekarang bisa memakai saldo ${formatPlate(w.plate_no)}.`),
  });
  return (
    <Form layout="vertical" requiredMark={false} onFinish={(v) => join.mutate(v)}>
      <Form.Item
        name="code"
        label="Kode undangan"
        extra="Minta kode dari pemilik saldo. Pemilik membuatnya di bagian Kelola."
        normalize={(v: string) => v.toUpperCase()}
        rules={[{ required: true, whitespace: true, message: "Isi kode undangan" }]}
      >
        <Input className="mono" maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="K7Q2-M9XT-4H" />
      </Form.Item>
      {join.isError && <Alert type="error" showIcon message={join.error.message} style={{ marginBottom: 16 }} />}
      <Button type="primary" htmlType="submit" size="large" block loading={join.isPending}>
        Gabung
      </Button>
    </Form>
  );
}
