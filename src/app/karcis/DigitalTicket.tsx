"use client";

import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Flex, Spin } from "antd";
import dayjs from "dayjs";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { api, ApiError, unwrap, type Schemas } from "@/api/client";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { ImageActions } from "@/components/ImageActions";
import { Note } from "@/components/Note";
import { TicketCard } from "@/components/TicketCard";
import { parkingImage } from "@/lib/cardImage";
import { formatPlate, type VehicleType } from "@/lib/format";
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
      type: "success",
      title: `Sedang parkir di ${t.parked_location_name}`,
      text: "Saat keluar, tunjukkan QR ini lagi ke petugas.",
    };
  if (!dayjs().isBefore(dayjs(t.valid_until))) return { type: "info", title: "Karcis sudah berakhir", text: `Berlaku ${date}.` };
  if (dayjs().isBefore(dayjs(t.valid_from))) return { type: "info", title: "Belum bisa dipakai", text: `Karcis berlaku ${date}.` };
  return {
    type: "success",
    title: "Karcis berlaku hari ini",
    text: "Sampai pukul 23.59.",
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

  const shown = plate && formatPlate(plate);
  const usable = status.type !== "error";
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <Alert type={status.type} showIcon message={<strong style={{ fontSize: 18 }}>{status.title}</strong>} description={status.text} />
      <TicketCard qr={window.location.href} plate={shown} date={useDate} type={vehicleType} areaName={areaName} boxRef={qrBox} />
      {usable && !t?.parked_location_name && <CheckoutNotice kind="ticket" />}
      <Note center style={{ marginTop: 0 }}>
        Karcis tidak bisa diterbitkan ulang. Unduh gambarnya sebagai cadangan.
      </Note>
      {usable && (
        <div className="actions action-bar">
          <ImageActions
            name={`Karcis Park-On ${shown ?? ""} ${useDate ?? ""}`.trim()}
            disabled={!shown}
            draw={() =>
              parkingImage(qrBox.current, {
                title: "Karcis parkir",
                note: "Harian",
                plate: shown!,
                type: vehicleType,
                fields: [
                  ...(useDate ? [["Berlaku", dayjs(useDate).format("D MMMM YYYY")] as [string, string]] : []),
                  ...(areaName ? [["Daerah", areaName] as [string, string]] : []),
                ],
              })
            }
          />
        </div>
      )}
    </div>
  );
}
