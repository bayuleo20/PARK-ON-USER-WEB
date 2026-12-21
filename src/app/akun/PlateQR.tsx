"use client";

import { QrcodeOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Modal, Popconfirm, QRCode, Spin, Tag, Typography } from "antd";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { Note } from "@/components/Note";
import { formatPlate } from "@/lib/format";

/**
 * QR kendaraan (di API: QR plat): pengganti kartu untuk tap masuk/keluar, saldo dari plat yang sama.
 * QR ditandatangani server dan berversi; "Ganti QR" membuat QR baru dan QR lama langsung ditolak.
 */
const qrKey = (vehicleId: string) => ["user-qr", vehicleId];

function useCreateQr(vehicleId: string, onDone?: () => void) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: () => unwrap(api.POST("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    onSuccess: (r) => {
      qc.setQueryData(qrKey(vehicleId), r);
      qc.invalidateQueries({ queryKey: ["user-me"] });
      onDone?.();
    },
    onError: (e) => message.error(e.message),
  });
}

/** Tombol utama: tampilkan QR besar (atau buat QR jika belum ada). */
export function PlateQRButton({ vehicleId, plateNo, active }: { vehicleId: string; plateNo: string; active: boolean }) {
  const [open, setOpen] = useState(false);
  const create = useCreateQr(vehicleId, () => setOpen(true));
  const qr = useQuery({
    queryKey: qrKey(vehicleId),
    queryFn: () => unwrap(api.GET("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    enabled: active && open,
    staleTime: 0,
  });

  return (
    <>
      {active ? (
        <Button type="primary" size="large" block icon={<QrcodeOutlined />} onClick={() => setOpen(true)}>
          Tampilkan QR
        </Button>
      ) : (
        <Button size="large" block icon={<QrcodeOutlined />} loading={create.isPending} onClick={() => create.mutate()}>
          Buat QR
        </Button>
      )}
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} centered destroyOnHidden title={`QR ${formatPlate(plateNo)}`}>
        <Flex vertical align="center" gap={8}>
          {qr.isPending ? (
            <Spin size="large" style={{ padding: 48 }} />
          ) : qr.isError ? (
            <Alert type="error" showIcon message={qr.error.message} style={{ width: "100%" }} />
          ) : (
            <>
              <div style={{ background: "#fff", padding: 8 }}>
                <QRCode value={qr.data.qr} size={280} errorLevel="M" bgColor="#fff" color="#000" bordered={false} />
              </div>
              <Typography.Title level={2} className="mono" style={{ margin: 0 }}>
                {formatPlate(plateNo)}
              </Typography.Title>
              <Typography.Text strong style={{ textAlign: "center" }}>
                Tunjukkan ke petugas saat masuk dan saat keluar.
              </Typography.Text>
              <Note center>Naikkan kecerahan layar. Jangan bagikan QR ini: siapa pun yang memegangnya bisa parkir dengan saldo Anda.</Note>
            </>
          )}
          <Button size="large" block onClick={() => setOpen(false)} style={{ marginTop: 8 }}>
            Tutup
          </Button>
        </Flex>
      </Modal>
    </>
  );
}

/** Pengelolaan QR di bagian "Kelola": ganti dan matikan. */
export function PlateQRManage({ vehicleId, active }: { vehicleId: string; active: boolean }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const create = useCreateQr(vehicleId, () => message.success("QR baru sudah dibuat. QR lama tidak berlaku lagi."));
  const revoke = useMutation({
    mutationFn: () => unwrap(api.DELETE("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    onSuccess: () => {
      qc.removeQueries({ queryKey: qrKey(vehicleId) });
      message.success("QR kendaraan dimatikan.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  return (
    <Flex vertical gap={8}>
      <Flex justify="space-between" align="center">
        <Typography.Text strong>QR kendaraan</Typography.Text>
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
        <Typography.Text type="secondary">Belum ada QR aktif. Tekan Buat QR di atas untuk parkir tanpa kartu.</Typography.Text>
      )}
    </Flex>
  );
}
