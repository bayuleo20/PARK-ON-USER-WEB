"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, Popconfirm, Result, Spin, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef } from "react";
import { api, unwrap } from "@/api/client";
import { ImageActions } from "@/components/ImageActions";
import { Note } from "@/components/Note";
import { PlateView } from "@/components/PlateInput";
import { QrisCard } from "@/components/QrisCard";
import { qrisImage } from "@/lib/cardImage";
import { rupiah } from "@/lib/format";
import { isSandboxQris, type QrisInfo } from "@/lib/ticketOrder";

const POLL_MS = 4000;

/**
 * Layar QRIS: tampilkan QR, pantau statusnya ke server, dan panggil `onPaid` sekali begitu lunas.
 * Berhasil atau tidaknya pembayaran hanya ditentukan server, tidak pernah dari tombol di layar ini.
 */
export function QrisPayment({
  payment,
  plate,
  onPaid,
  onRestart,
}: {
  payment: QrisInfo;
  /** Kendaraan yang dibayar, ditampilkan di atas QRIS. */
  plate?: string;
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
    qrBox.current?.scrollIntoView({ block: "nearest" });
  }, []);

  const finish = useMutation({ mutationFn: onPaid, retry: 2 });
  const finishNow = finish.mutate;
  const finished = useRef(false);
  useEffect(() => {
    if (state !== "paid" || finished.current) return;
    finished.current = true;
    finishNow();
  }, [state, finishNow]);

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
    <Flex vertical align="center" gap={14}>
      {plate && <PlateView plate={plate} />}
      <Typography.Title level={2} style={{ margin: 0 }}>
        {rupiah(payment.amount)}
      </Typography.Title>
      <QrisCard value={payment.qr_string} boxRef={qrBox} />
      <Typography.Text style={{ textAlign: "center" }}>
        Scan dengan aplikasi bank atau e-wallet
        {payment.expires_at && (
          <>
            {" "}
            <strong>sebelum pukul {dayjs(payment.expires_at).format("HH.mm")}</strong>
          </>
        )}
        .
      </Typography.Text>
      <div className="actions">
        <ImageActions name={`QRIS Park-On ${payment.amount}`} draw={() => qrisImage(qrBox.current, payment.qr_string)} />
      </div>
      <Note center style={{ marginTop: 0 }}>
        Bayar dari HP ini? Unduh gambarnya, lalu unggah di menu QRIS aplikasi bank atau e-wallet Anda.
      </Note>
      <Alert
        type="info"
        role="status"
        showIcon
        icon={<Spin size="small" />}
        style={{ width: "100%" }}
        message={<strong>Menunggu pembayaran…</strong>}
        description="Setelah lunas, layar ini berubah sendiri."
      />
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
  );
}
