"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Flex, QRCode, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { Note } from "@/components/Note";
import { rupiah } from "@/lib/format";
import { PAYMENT_POLL_MS, countdown, finalStatus, isWaiting, secondsLeft, type TopupResult } from "@/lib/payment";

/** Tautan gambar QR untuk simulator Midtrans sandbox. Hanya di server uji coba (dibaca saat build). */
const SANDBOX = process.env.NEXT_PUBLIC_PARKON_PAYMENT_SANDBOX === "1";

/** Detik sekarang, diperbarui tiap detik selama `active`. */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Status pembayaran yang diperbarui berkala. `recheck` mengirim ulang top up yang sama
 * (client_txn_id sama); backend lalu menanyakan status ke payment gateway.
 */
export function usePaymentStatus(first: TopupResult | undefined, recheck: () => Promise<TopupResult>) {
  const now = useNow(first?.status === "pending");
  const q = useQuery({
    queryKey: ["payment-status", first?.payment_id],
    queryFn: recheck,
    enabled: isWaiting(first, now),
    initialData: first,
    staleTime: PAYMENT_POLL_MS,
    retry: false,
    refetchOnWindowFocus: true,
    // Error (mis. sinyal putus atau batas laju) tidak menghentikan cek berikutnya.
    refetchInterval: (query) => (isWaiting(query.state.data, Date.now()) ? PAYMENT_POLL_MS : false),
  });
  const current = q.data ?? first;
  return {
    current,
    status: current ? finalStatus(current, now) : undefined,
    now,
    checking: q.isFetching,
    checkError: q.isError ? (q.error as Error).message : undefined,
    check: () => q.refetch(),
  };
}

/** QRIS yang harus dibayar, hitung mundur, dan tombol cek status. */
export function PaymentQRIS({
  result,
  now,
  checking,
  checkError,
  onCheck,
}: {
  result: TopupResult;
  now: number;
  checking: boolean;
  checkError?: string;
  onCheck: () => void;
}) {
  const qrBox = useRef<HTMLDivElement>(null);
  const left = secondsLeft(result.expires_at, now);

  const saveImage = () => {
    const canvas = qrBox.current?.querySelector("canvas");
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `qris-park-on-${result.amount}.png`;
    a.click();
  };

  return (
    <Flex vertical align="center" gap={12}>
      <Typography.Title level={4} style={{ margin: 0, textAlign: "center" }}>
        Bayar {rupiah(result.amount)} dengan QRIS
      </Typography.Title>
      <Typography.Text style={{ textAlign: "center" }}>
        Pindai QR ini dengan aplikasi bank atau e-wallet apa saja yang mendukung QRIS.
      </Typography.Text>
      <div ref={qrBox} style={{ background: "#fff", padding: 8 }}>
        <QRCode value={result.qr_string ?? ""} size={280} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
      </div>
      <Typography.Text strong style={{ fontSize: 18 }}>
        Sisa waktu {countdown(left)}
        {result.expires_at && <> (sampai pukul {dayjs(result.expires_at).format("HH.mm")})</>}
      </Typography.Text>
      <Button size="large" block onClick={saveImage}>
        Simpan gambar QR
      </Button>
      <Note center style={{ marginTop: 0 }}>
        Membayar dari HP ini? Simpan gambar QR, lalu pilih gambar itu di menu QRIS aplikasi bank atau e-wallet Anda.
      </Note>
      <Button type="primary" size="large" block loading={checking} onClick={onCheck}>
        Saya sudah bayar, cek sekarang
      </Button>
      <Note center style={{ marginTop: 0 }}>
        Halaman ini memeriksa pembayaran otomatis. Jangan tutup halaman sampai muncul tanda berhasil.
      </Note>
      {checkError && <Alert type="warning" showIcon message="Status belum bisa dicek" description={checkError} style={{ width: "100%" }} />}
      {SANDBOX && result.qr_url && (
        <Note center>
          Uji coba sandbox:{" "}
          <a href={result.qr_url} target="_blank" rel="noreferrer">
            buka gambar QR
          </a>{" "}
          lalu tempel alamatnya di simulator QRIS Midtrans.
        </Note>
      )}
    </Flex>
  );
}

/** Teks untuk pembayaran yang gagal atau kedaluwarsa. */
export function paymentFailText(status: "failed" | "expired"): { title: string; text: string } {
  return status === "expired"
    ? { title: "Waktu pembayaran habis", text: "QR sudah tidak berlaku dan tidak bisa dibayar lagi. Silakan ulangi." }
    : { title: "Pembayaran gagal", text: "QR tidak bisa dibuat atau pembayaran ditolak. Silakan coba lagi." };
}
