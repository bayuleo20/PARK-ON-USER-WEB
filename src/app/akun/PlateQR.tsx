"use client";

import { QrcodeOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Modal, Popconfirm, Spin, Tag, Typography } from "antd";
import { useRef, useState } from "react";
import { api, unwrap } from "@/api/client";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { ImageActions } from "@/components/ImageActions";
import { Note } from "@/components/Note";
import { VehicleQrCard } from "@/components/TicketCard";
import { parkingImage } from "@/lib/cardImage";
import { formatPlate, type VehicleType } from "@/lib/format";

/**
 * QR kendaraan (di API: QR plat): pengganti kartu untuk tap masuk/keluar, saldo yang sama. Setiap anggota punya QR sendiri.
 * QR ditandatangani server dan berversi; "Ganti QR" membuat QR baru dan QR lama langsung ditolak.
 */
const qrKey = (walletId: string) => ["user-qr", walletId];

function useCreateQr(walletId: string, onDone?: () => void) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/user/wallets/{id}/qr", { params: { path: { id: walletId } } })),
    onSuccess: (r) => {
      qc.setQueryData(qrKey(walletId), r);
      qc.invalidateQueries({ queryKey: ["user-me"] });
      onDone?.();
    },
    onError: (e) => message.error(e.message),
  });
}

/** Tombol utama: tampilkan QR besar (atau buat QR jika belum ada). */
export function PlateQRButton({ walletId, plateNo, type, active }: { walletId: string; plateNo: string; type: VehicleType; active: boolean }) {
  const [open, setOpen] = useState(false);
  const plate = formatPlate(plateNo);
  const qrBox = useRef<HTMLDivElement>(null);
  const create = useCreateQr(walletId, () => setOpen(true));
  const qr = useQuery({
    queryKey: qrKey(walletId),
    queryFn: () => unwrap(api.GET("/v1/user/wallets/{id}/qr", { params: { path: { id: walletId } } })),
    enabled: active && open,
    staleTime: 0,
  });

  return (
    <>
      {active ? (
        <Button type="primary" size="large" block icon={<QrcodeOutlined />} onClick={() => setOpen(true)}>
          Tampilkan QR kendaraan
        </Button>
      ) : (
        <Button type="primary" size="large" block icon={<QrcodeOutlined />} loading={create.isPending} onClick={() => create.mutate()}>
          Buat QR kendaraan
        </Button>
      )}
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} centered destroyOnHidden title="QR kendaraan" styles={{ content: { background: "var(--page)", padding: 16 }, header: { background: "none" } }}>
        <Flex vertical gap={14}>
          {qr.isPending ? (
            <Spin size="large" style={{ padding: 48 }} />
          ) : qr.isError ? (
            <Alert type="error" showIcon message={qr.error.message} style={{ width: "100%" }} />
          ) : (
            <>
              <VehicleQrCard qr={qr.data.qr} plate={plate} type={type} boxRef={qrBox} />
              <div className="actions">
                <ImageActions
                  name={`QR kendaraan Park-On ${plate}`}
                  draw={() => parkingImage(qrBox.current, { title: "QR kendaraan", note: "Potong saldo", plate, type })}
                />
              </div>
              <CheckoutNotice kind="balance" />
              <Note center style={{ marginTop: 0 }}>
                Siapa pun yang memegang QR ini bisa parkir dengan saldo Anda.
              </Note>
            </>
          )}
        </Flex>
      </Modal>
    </>
  );
}

/** Pengelolaan QR di bagian "Kelola": ganti dan matikan. */
export function PlateQRManage({ walletId, active }: { walletId: string; active: boolean }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const create = useCreateQr(walletId, () => message.success("QR baru sudah dibuat. QR lama tidak berlaku lagi."));
  const revoke = useMutation({
    mutationFn: () => unwrap(api.DELETE("/v1/user/wallets/{id}/qr", { params: { path: { id: walletId } } })),
    onSuccess: () => {
      qc.removeQueries({ queryKey: qrKey(walletId) });
      message.success("QR kendaraan dimatikan.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  return (
    <Flex vertical gap={8}>
      <Flex justify="space-between" align="center">
        <Typography.Text strong>QR kendaraan Anda</Typography.Text>
        <Tag color={active ? "green" : "default"}>{active ? "Aktif" : "Mati"}</Tag>
      </Flex>
      {active ? (
        <Flex gap={8}>
          <Popconfirm
            title="Ganti QR?"
            description="QR lama langsung tidak berlaku. Pakai ini jika QR sempat terlihat orang lain."
            okText="Ganti"
            cancelText="Batal"
            onConfirm={() => create.mutateAsync().catch(() => undefined)}
          >
            <Button block loading={create.isPending}>
              Ganti QR
            </Button>
          </Popconfirm>
          <Popconfirm
            title="Matikan QR kendaraan?"
            description="QR tidak bisa dipakai sampai Anda membuat QR baru."
            okText="Matikan"
            cancelText="Batal"
            okButtonProps={{ danger: true }}
            onConfirm={() => revoke.mutateAsync().catch(() => undefined)}
          >
            <Button block danger loading={revoke.isPending}>
              Matikan QR
            </Button>
          </Popconfirm>
        </Flex>
      ) : (
        <Typography.Text type="secondary">Belum ada QR aktif. Tekan Buat QR kendaraan di atas untuk parkir tanpa kartu.</Typography.Text>
      )}
    </Flex>
  );
}
