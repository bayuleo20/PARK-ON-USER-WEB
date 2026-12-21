"use client";

import { DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, QRCode, Spin, Typography } from "antd";
import dayjs from "dayjs";
import { useRef, useSyncExternalStore } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { formatPlate, VEHICLE_LABEL } from "@/lib/format";

type Ticket = Schemas["DigitalTicket"];

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function fetchTicket(qr: string): Promise<Ticket> {
  return unwrap(api.POST("/v1/public/tickets/view", { body: { qr } }));
}

function statusOf(t: Ticket): { type: "success" | "info" | "warning" | "error"; text: string } {
  const date = dayjs(t.use_date).format("dddd, D MMMM YYYY");
  if (t.state === "void") return { type: "error", text: "Karcis ini sudah dibatalkan." };
  if (t.state === "forfeited")
    return { type: "error", text: "Karcis hangus karena tidak checkout di lokasi sebelumnya. Silakan beli karcis baru." };
  if (t.parked_location_name)
    return {
      type: "warning",
      text: `Sedang parkir di ${t.parked_location_name}. Checkout ke petugas sebelum pergi. Tanpa checkout, karcis tidak bisa dipakai di tempat lain.`,
    };
  if (!dayjs().isBefore(dayjs(t.valid_until))) return { type: "info", text: `Karcis ini berlaku ${date} dan sudah berakhir.` };
  if (dayjs().isBefore(dayjs(t.valid_from))) return { type: "info", text: `Belum bisa dipakai. Karcis berlaku ${date}.` };
  return { type: "success", text: "Berlaku hari ini sampai pukul 23.59. Tunjukkan QR ke petugas saat masuk dan keluar." };
}

/**
 * Karcis digital. Token ada di bagian "#" alamat, yang tidak dikirim browser ke server saat
 * halaman dibuka. QR berisi alamat halaman ini: dipindai petugas untuk masuk/keluar, atau
 * dipindai kamera HP untuk melihat status karcis. Karcis tidak punya saldo dan tidak bisa diisi.
 */
export function DigitalTicket() {
  const hash = useSyncExternalStore<string | null>(subscribeHash, () => window.location.hash.slice(1), () => null);
  const qrBox = useRef<HTMLDivElement>(null);
  const ticket = useQuery({
    queryKey: ["digital-ticket", hash],
    queryFn: () => fetchTicket(hash!),
    enabled: !!hash,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  function download() {
    const canvas = qrBox.current?.querySelector("canvas");
    if (!canvas || !ticket.data) return;
    // Gambar baru dengan tepi putih dan plat, supaya tetap terbaca di galeri bermode gelap.
    const out = document.createElement("canvas");
    out.width = 720;
    out.height = 860;
    const g = out.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, out.width, out.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(canvas, 60, 60, 600, 600);
    g.fillStyle = "#000";
    g.textAlign = "center";
    g.font = "bold 56px sans-serif";
    g.fillText(ticket.data.plate_no, 360, 740);
    g.font = "32px sans-serif";
    g.fillText(dayjs(ticket.data.use_date).format("D MMMM YYYY"), 360, 800);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `karcis-${ticket.data.plate_no}-${ticket.data.use_date}.png`;
    a.click();
  }

  const t = ticket.data;
  const status = t && statusOf(t);

  return (
    <>
      {hash === null || (hash && ticket.isPending) ? (
        <Flex justify="center" style={{ padding: 64 }}>
          <Spin size="large" />
        </Flex>
      ) : !hash ? (
        <Alert type="info" showIcon message="Buka halaman ini dengan memindai QR karcis, atau dari daftar karcis di beranda." />
      ) : ticket.isError && !t ? (
        <Alert
          type="error"
          showIcon
          message="Karcis tidak bisa ditampilkan"
          description={ticket.error.message}
          action={
            <Button size="small" onClick={() => ticket.refetch()}>
              Coba lagi
            </Button>
          }
        />
      ) : (
        t &&
        status && (
          <Card>
            <Flex vertical align="center" gap={12}>
              <div ref={qrBox} style={{ background: "#fff" }}>
                <QRCode value={window.location.href} size={280} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
              </div>
              <Typography.Title level={2} className="mono" style={{ margin: 0 }}>
                {formatPlate(t.plate_no)}
              </Typography.Title>
              <Typography.Text strong>
                {VEHICLE_LABEL[t.vehicle_type]} · {dayjs(t.use_date).format("dddd, D MMMM YYYY")}
              </Typography.Text>
              <Typography.Text type="secondary">Berlaku di lokasi Park-On {t.area_name}</Typography.Text>
              <Alert type={status.type} showIcon message={status.text} style={{ width: "100%" }} />
              <Flex gap={8} style={{ width: "100%" }}>
                <Button block icon={<DownloadOutlined />} onClick={download}>
                  Simpan gambar
                </Button>
                <Button block icon={<ReloadOutlined />} loading={ticket.isFetching} onClick={() => ticket.refetch()}>
                  Muat ulang
                </Button>
              </Flex>
              <Typography.Text type="secondary" style={{ fontSize: 12, textAlign: "center" }}>
                Jangan bagikan QR ini. Karcis hanya berlaku untuk plat di atas dan tidak bisa diterbitkan ulang.
              </Typography.Text>
            </Flex>
          </Card>
        )
      )}
    </>
  );
}
