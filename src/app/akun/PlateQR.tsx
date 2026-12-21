"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Flex, Popconfirm, QRCode, Spin, Typography } from "antd";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { formatPlate } from "@/lib/format";

/**
 * QR plat: pengganti kartu untuk tap masuk/keluar, saldo dari plat yang sama.
 * QR ditandatangani server dan berversi; "Ganti QR" membuat QR baru dan QR lama langsung ditolak.
 */
export function PlateQR({ vehicleId, plateNo, active }: { vehicleId: string; plateNo: string; active: boolean }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const [show, setShow] = useState(false);
  const key = ["user-qr", vehicleId];

  const qr = useQuery({
    queryKey: key,
    queryFn: () => unwrap(api.GET("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    enabled: active && show,
    staleTime: 0,
  });

  const create = useMutation({
    mutationFn: () => unwrap(api.POST("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    onSuccess: (r) => {
      qc.setQueryData(key, r);
      setShow(true);
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  const revoke = useMutation({
    mutationFn: () => unwrap(api.DELETE("/v1/user/vehicles/{id}/qr", { params: { path: { id: vehicleId } } })),
    onSuccess: () => {
      setShow(false);
      qc.removeQueries({ queryKey: key });
      message.success("QR plat dimatikan.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  if (!active) {
    return (
      <Flex vertical gap={8}>
        <Typography.Text type="secondary">Tunjukkan QR ini ke petugas saat masuk dan keluar, sebagai pengganti kartu.</Typography.Text>
        <Button onClick={() => create.mutate()} loading={create.isPending}>
          Buat QR plat
        </Button>
      </Flex>
    );
  }

  return (
    <Flex vertical gap={8} align="center">
      {!show ? (
        <Button block onClick={() => setShow(true)}>
          Tampilkan QR
        </Button>
      ) : qr.isPending ? (
        <Spin />
      ) : qr.isError ? (
        <Alert type="error" showIcon message={qr.error.message} style={{ width: "100%" }} />
      ) : (
        <>
          <div style={{ background: "#fff", padding: 8 }}>
            <QRCode value={qr.data.qr} size={240} errorLevel="M" bgColor="#fff" color="#000" bordered={false} />
          </div>
          <Typography.Text strong className="mono">
            {formatPlate(plateNo)}
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12, textAlign: "center" }}>
            Jangan bagikan QR ini. Siapa pun yang memegangnya bisa parkir dengan saldo plat ini.
          </Typography.Text>
        </>
      )}
      <Flex gap={8} style={{ width: "100%" }}>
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
          title="Matikan QR plat?"
          description="QR tidak bisa dipakai sampai kamu membuat QR baru."
          okText="Matikan"
          cancelText="Batal"
          okButtonProps={{ danger: true }}
          onConfirm={() => revoke.mutateAsync().catch(() => undefined)}
        >
          <Button block danger loading={revoke.isPending}>
            Matikan
          </Button>
        </Popconfirm>
      </Flex>
    </Flex>
  );
}
