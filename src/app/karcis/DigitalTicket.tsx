"use client";

import { DownloadOutlined, ReloadOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Card, Flex, QRCode, Spin, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { api, ApiError, unwrap, type Schemas } from "@/api/client";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { Note } from "@/components/Note";
import { formatPlate, VEHICLE_LABEL, type VehicleType } from "@/lib/format";
import { findSavedTicket, saveTicket } from "@/lib/tickets";

type Ticket = Schemas["DigitalTicket"];
type Status = { type: "success" | "info" | "warning" | "error"; title: string; text?: string };

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

function fetchTicket(qr: string): Promise<Ticket> {
  return unwrap(api.POST("/v1/public/tickets/view", { body: { qr } }));
}

function statusOf(t: Ticket): Status {
  const date = dayjs(t.use_date).format("dddd, D MMMM YYYY");
  if (t.state === "void") return { type: "error", title: "Karcis dibatalkan", text: "Karcis ini tidak bisa dipakai." };
  if (t.state === "forfeited")
    return {
      type: "error",
      title: "Karcis hangus",
      text: "Sebelumnya QR tidak ditunjukkan lagi ke petugas saat keluar. Silakan beli karcis baru.",
    };
  if (t.parked_location_name)
    return {
      type: "warning",
      title: `Sedang parkir di ${t.parked_location_name}`,
      text: "Saat keluar, tunjukkan QR ini lagi ke petugas. Jika tidak, karcis tidak bisa dipakai di lokasi lain.",
    };
  if (!dayjs().isBefore(dayjs(t.valid_until))) return { type: "info", title: "Karcis sudah berakhir", text: `Berlaku ${date}.` };
  if (dayjs().isBefore(dayjs(t.valid_from))) return { type: "info", title: "Belum bisa dipakai", text: `Karcis berlaku ${date}.` };
  return {
    type: "success",
    title: "Karcis berlaku hari ini",
    text: "Sampai pukul 23.59. Tunjukkan QR ini ke petugas saat masuk, dan sekali lagi saat keluar (checkout).",
  };
}

/** Error yang pasti dari karcis itu sendiri (bukan sinyal/server): QR tidak ditampilkan. */
function isTicketRejected(e: unknown): boolean {
  return e instanceof ApiError && e.status >= 400 && e.status < 500;
}

/**
 * Karcis digital. Token ada di bagian "#" alamat, yang tidak dikirim browser ke server saat
 * halaman dibuka. QR berisi alamat halaman ini: dipindai petugas untuk masuk/keluar, atau
 * dipindai kamera HP untuk melihat status karcis. Karcis tidak punya saldo dan tidak bisa diisi.
 *
 * QR digambar langsung dari alamat, tanpa menunggu server, supaya tetap bisa ditunjukkan ke petugas
 * saat sinyal di lokasi parkir lemah. Plat dan tanggal diambil dari karcis yang tersimpan di HP ini,
 * lalu status diperbarui begitu server menjawab.
 */
export function DigitalTicket() {
  const hash = useSyncExternalStore<string | null>(subscribeHash, () => window.location.hash.slice(1), () => null);
  const qrBox = useRef<HTMLDivElement>(null);
  const saved = useMemo(() => (hash ? findSavedTicket(hash) : undefined), [hash]);
  const ticket = useQuery({
    queryKey: ["digital-ticket", hash],
    queryFn: () => fetchTicket(hash!),
    enabled: !!hash,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  const t = ticket.data;
  // Simpan data terbaru supaya plat dan tanggal tetap tampil saat halaman dibuka lagi tanpa sinyal.
  useEffect(() => {
    if (t && saved) saveTicket({ ...saved, plate_no: t.plate_no, use_date: t.use_date, area_name: t.area_name, vehicle_type: t.vehicle_type });
  }, [t, saved]);

  const plate = t?.plate_no ?? saved?.plate_no;
  const useDate = t?.use_date ?? saved?.use_date;
  const vehicleType = (t?.vehicle_type ?? saved?.vehicle_type) as VehicleType | undefined;
  const areaName = t?.area_name ?? saved?.area_name;

  function download() {
    const canvas = qrBox.current?.querySelector("canvas");
    if (!canvas || !plate) return;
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
    g.fillText(formatPlate(plate), 360, 740);
    if (useDate) {
      g.font = "32px sans-serif";
      g.fillText(dayjs(useDate).format("D MMMM YYYY"), 360, 800);
    }
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `karcis-${plate}-${useDate ?? ""}.png`;
    a.click();
  }

  if (hash === null) {
    return (
      <Flex justify="center" style={{ padding: 64 }}>
        <Spin size="large" />
      </Flex>
    );
  }
  if (!hash) {
    return <Alert type="info" showIcon message="Buka halaman ini dengan memindai QR karcis, atau dari Karcis saya di beranda." />;
  }
  if (ticket.isError && isTicketRejected(ticket.error) && !t) {
    return (
      <Alert
        type="error"
        showIcon
        message="Karcis tidak bisa ditampilkan"
        description={ticket.error.message}
        action={
          <Button onClick={() => ticket.refetch()}>
            Coba lagi
          </Button>
        }
      />
    );
  }

  const status: Status = t
    ? statusOf(t)
    : ticket.isError
      ? {
          type: "warning",
          title: "Status karcis belum bisa dicek",
          text: "Sinyal sedang lemah. QR tetap bisa ditunjukkan ke petugas; petugas yang memeriksa karcis.",
        }
      : { type: "info", title: "Memeriksa status karcis…" };

  return (
    <Card styles={{ body: { padding: 16 } }}>
      <Flex vertical align="center" gap={12}>
        <Alert
          type={status.type}
          showIcon
          message={<Typography.Text strong style={{ fontSize: 18 }}>{status.title}</Typography.Text>}
          description={status.text}
          style={{ width: "100%" }}
        />
        <div ref={qrBox} style={{ background: "#fff", padding: 8 }}>
          <QRCode value={window.location.href} size={280} errorLevel="M" type="canvas" bgColor="#fff" color="#000" bordered={false} />
        </div>
        <Note center style={{ marginTop: 0 }}>
          Naikkan kecerahan layar agar QR mudah dipindai.
        </Note>
        {plate ? (
          <Typography.Title level={1} className="mono" style={{ margin: 0 }}>
            {formatPlate(plate)}
          </Typography.Title>
        ) : (
          <Spin />
        )}
        {(vehicleType || useDate) && (
          <Typography.Text strong style={{ fontSize: 18, textAlign: "center" }}>
            {[vehicleType && VEHICLE_LABEL[vehicleType], useDate && dayjs(useDate).format("dddd, D MMMM YYYY")].filter(Boolean).join(" · ")}
          </Typography.Text>
        )}
        {areaName && <Typography.Text type="secondary">Berlaku di lokasi Park-On {areaName}</Typography.Text>}
        {status.type !== "error" && <CheckoutNotice kind="ticket" />}
        <Flex gap={8} style={{ width: "100%" }}>
          <Button block icon={<DownloadOutlined />} onClick={download} disabled={!plate}>
            Simpan gambar
          </Button>
          <Button block icon={<ReloadOutlined />} loading={ticket.isFetching} onClick={() => ticket.refetch()}>
            Muat ulang
          </Button>
        </Flex>
        <Note center>Jangan bagikan QR ini. Karcis hanya berlaku untuk plat di atas dan tidak bisa diterbitkan ulang.</Note>
      </Flex>
    </Card>
  );
}
