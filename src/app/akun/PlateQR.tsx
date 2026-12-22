"use client";

import { DownloadOutlined, QrcodeOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Modal, Popconfirm, QRCode, Spin, Tag, Typography } from "antd";
import { useRef, useState } from "react";
import { api, unwrap } from "@/api/client";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { Note } from "@/components/Note";
import { formatPlate } from "@/lib/format";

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

/** Gambar siap cetak: QR, plat, dan catatan untuk pemegangnya. */
function downloadQr(box: HTMLDivElement | null, plate: string) {
  const canvas = box?.querySelector("canvas");
  const out = document.createElement("canvas");
  out.width = 1000;
  out.height = 1280;
  const g = out.getContext("2d");
  if (!canvas || !g) return;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, out.width, out.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(canvas, 100, 100, 800, 800);
  g.fillStyle = "#000";
  g.textAlign = "center";
  g.font = "700 96px sans-serif";
  g.fillText(plate, 500, 1030);
  g.font = "600 34px sans-serif";
  g.fillText("QR kendaraan Park-On.", 500, 1120);
  g.fillText("Tunjukkan ke petugas saat masuk dan keluar.", 500, 1170);
  const a = document.createElement("a");
  a.href = out.toDataURL("image/png");
  a.download = `qr-park-on-${plate.replace(/ /g, "")}.png`;
  a.click();
}

/** Tombol utama: tampilkan QR besar (atau buat QR jika belum ada). */
export function PlateQRButton({ walletId, plateNo, active }: { walletId: string; plateNo: string; active: boolean }) {
  const [open, setOpen] = useState(false);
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
              <div ref={qrBox} style={{ background: "#fff", padding: 8 }}>
                <QRCode value={qr.data.qr} size={280} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
              </div>
              <Typography.Title level={2} className="mono" style={{ margin: 0 }}>
                {formatPlate(plateNo)}
              </Typography.Title>
              <Button block icon={<DownloadOutlined />} onClick={() => downloadQr(qrBox.current, formatPlate(plateNo))}>
                Simpan gambar QR
              </Button>
              <CheckoutNotice kind="balance" />
              <Note center>
                Naikkan kecerahan layar. Gambar QR boleh dicetak dan dibawa. Siapa pun yang memegangnya bisa parkir dengan saldo ini,
                jadi berikan hanya ke orang yang Anda percaya.
              </Note>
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
        <Typography.Text strong>QR Anda</Typography.Text>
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
