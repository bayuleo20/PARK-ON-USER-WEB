"use client";

import { DownloadOutlined } from "@ant-design/icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Popconfirm, QRCode, Result, Spin, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef } from "react";
import { api, unwrap } from "@/api/client";
import { Note } from "@/components/Note";
import { rupiah } from "@/lib/format";
import { isSandboxQris, type QrisInfo } from "@/lib/ticketOrder";

const POLL_MS = 4000;

/**
 * Layar QRIS: tampilkan QR, pantau statusnya ke server, dan panggil `onPaid` sekali begitu lunas.
 * Berhasil atau tidaknya pembayaran hanya ditentukan server, tidak pernah dari tombol di layar ini.
 */
export function QrisPayment({
  payment,
  onPaid,
  onRestart,
}: {
  payment: QrisInfo;
  /** Ambil hasil akhir (karcis atau saldo). Boleh gagal; pengguna bisa mencoba lagi. */
  onPaid: () => Promise<unknown>;
  /** Batal, gagal, atau waktu habis: kembali ke form dengan pembayaran baru. */
  onRestart: () => void;
}) {
  const qrBox = useRef<HTMLDivElement>(null);
  const status = useQuery({
    queryKey: ["payment-status", payment.payment_id],
    queryFn: () => unwrap(api.GET("/v1/public/payments/{id}", { params: { path: { id: payment.payment_id } } })),
    refetchInterval: (q) => (q.state.data && q.state.data.status !== "pending" ? false : POLL_MS),
    // Kembali dari aplikasi e-wallet: langsung cek, jangan tunggu giliran berikutnya.
    refetchOnWindowFocus: true,
    staleTime: 0,
  });
  const state = status.data?.status ?? "pending";

  // Layar ini menggantikan form yang panjang: pastikan QR langsung terlihat di HP.
  useEffect(() => {
    // Kurung kurawal wajib: di Chrome baru scrollIntoView membalas Promise, yang akan dikira React fungsi cleanup.
    qrBox.current?.scrollIntoView({ block: "center" });
  }, []);

  const finish = useMutation({ mutationFn: onPaid, retry: 2 });
  const finishNow = finish.mutate;
  const finished = useRef(false);
  useEffect(() => {
    if (state !== "paid" || finished.current) return;
    finished.current = true;
    finishNow();
  }, [state, finishNow]);

  function download() {
    const canvas = qrBox.current?.querySelector("canvas");
    if (!canvas) return;
    // Tepi putih lebar supaya terbaca saat diunggah ke aplikasi e-wallet.
    const out = document.createElement("canvas");
    out.width = out.height = 720;
    const g = out.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, out.width, out.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(canvas, 60, 60, 600, 600);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `qris-park-on-${payment.amount}.png`;
    a.click();
  }

  if (state === "paid") {
    return (
      <Card>
        <Flex vertical align="center" gap={16}>
          <Typography.Title level={3} style={{ margin: 0 }}>
            Pembayaran diterima
          </Typography.Title>
          {finish.isError ? (
            <>
              <Alert type="warning" showIcon message="Hasilnya belum bisa ditampilkan. Jangan membayar lagi." description={finish.error.message} />
              <Button type="primary" size="large" block onClick={() => finishNow()}>
                Coba lagi
              </Button>
            </>
          ) : (
            <Spin size="large" />
          )}
        </Flex>
      </Card>
    );
  }

  if (state !== "pending") {
    return (
      <Card>
        <Result
          status="warning"
          title={state === "expired" ? "Waktu pembayaran habis" : "Pembayaran tidak berhasil"}
          subTitle="Kode QRIS tadi sudah tidak berlaku. Silakan buat pembayaran baru."
          extra={
            <Button type="primary" size="large" block onClick={onRestart}>
              Buat pembayaran baru
            </Button>
          }
        />
      </Card>
    );
  }

  const sandbox = isSandboxQris(payment.qr_url);
  return (
    <Card styles={{ body: { padding: 16 } }}>
      <Flex vertical align="center" gap={12}>
        <Typography.Text>Bayar dengan QRIS</Typography.Text>
        <Typography.Title level={2} style={{ margin: 0 }}>
          {rupiah(payment.amount)}
        </Typography.Title>
        <div ref={qrBox} style={{ background: "#fff", padding: 8 }}>
          <QRCode value={payment.qr_string} size={280} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
        </div>
        {payment.expires_at && (
          <Typography.Text strong>Bayar sebelum pukul {dayjs(payment.expires_at).format("HH.mm")}</Typography.Text>
        )}
        <Flex align="center" gap={8} role="status">
          <Spin size="small" />
          <Typography.Text type="secondary">Menunggu pembayaran…</Typography.Text>
        </Flex>
        {sandbox && (
          <Alert
            type="warning"
            showIcon
            style={{ width: "100%" }}
            message="Uji coba: jangan dibayar dengan aplikasi bank atau e-wallet sungguhan"
            description={
              <>
                Tempel alamat ini di simulator QRIS Midtrans:
                <Typography.Paragraph copyable style={{ margin: "4px 0 0", wordBreak: "break-all" }}>
                  {payment.qr_url}
                </Typography.Paragraph>
              </>
            }
          />
        )}
        <Button block icon={<DownloadOutlined />} onClick={download}>
          Simpan gambar QRIS
        </Button>
        <Note center style={{ marginTop: 0 }}>
          Bayar dari HP ini? Simpan gambarnya, lalu unggah di menu QRIS aplikasi bank atau e-wallet Anda. Setelah membayar, buka
          lagi halaman ini.
        </Note>
        <Popconfirm
          title="Batalkan pembayaran?"
          description="Jangan batalkan jika Anda sudah membayar."
          okText="Batalkan"
          cancelText="Kembali"
          onConfirm={onRestart}
        >
          <Button type="text" block>
            Batalkan
          </Button>
        </Popconfirm>
      </Flex>
    </Card>
  );
}
