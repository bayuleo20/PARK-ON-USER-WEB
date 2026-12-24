"use client";

import { QrcodeOutlined, RightOutlined } from "@ant-design/icons";
import { Button } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ParkingHeader } from "@/components/ParkingScene";
import { PlateView } from "@/components/PlateInput";
import { Ticket } from "@/components/TicketCard";
import { formatPlate, type VehicleType } from "@/lib/format";
import { loadTickets, ticketHref, upcomingTickets, type SavedTicket } from "@/lib/tickets";
import { loadTicketOrder } from "@/lib/ticketOrder";

function dayLabel(useDate: string): string {
  const d = dayjs(useDate);
  if (d.isSame(dayjs().add(1, "day"), "day")) return "Besok";
  return d.format("dddd, D MMMM");
}

export type Saved = { today: SavedTicket[]; later: SavedTicket[]; unpaidPlate?: string };

/** Karcis yang masih bisa dipakai dan pembelian yang belum dibayar, yang dibuat di HP ini. */
export function useSavedTickets(): Saved {
  const [saved, setSaved] = useState<Saved>({ today: [], later: [] });
  useEffect(() => {
    const day = dayjs().format("YYYY-MM-DD");
    const items = upcomingTickets(loadTickets(), day);
    setSaved({
      today: items.filter((t) => t.use_date === day),
      later: items.filter((t) => t.use_date !== day),
      unpaidPlate: loadTicketOrder()?.body.plate,
    });
  }, []);
  return saved;
}

function Row({ href, title, text, action }: { href: string; title: string; text: string; action?: string }) {
  return (
    <Link href={href} className="choice">
      <span style={{ flex: 1 }}>
        <strong style={{ display: "block", fontSize: 18 }}>{title}</strong>
        <span style={{ color: "var(--muted)" }}>{text}</span>
      </span>
      <strong style={{ color: "var(--link)" }}>
        {action} <RightOutlined />
      </strong>
    </Link>
  );
}

/** Ditaruh paling atas di beranda karena ini yang dicari pengunjung saat berdiri di depan petugas. */
export function SavedTickets({ today, later, unpaidPlate }: Saved) {
  return (
    <>
      {unpaidPlate && <Row href="/karcis/beli" title="Karcis belum dibayar" text={formatPlate(unpaidPlate)} action="Lanjutkan" />}
      {today.map((t) => (
        <Ticket
          key={t.qr}
          wide
          head={<ParkingHeader title="Karcis parkir" type={t.vehicle_type as VehicleType | undefined} note="Hari ini" />}
          bottom={
            <div style={{ padding: "4px 16px 16px" }}>
              <Link href={ticketHref(t.qr)}>
                <Button type="primary" size="large" block icon={<QrcodeOutlined />} tabIndex={-1}>
                  Tampilkan QR karcis
                </Button>
              </Link>
            </div>
          }
        >
          <PlateView plate={formatPlate(t.plate_no)} />
          {t.area_name && <div style={{ color: "var(--muted)", textAlign: "center", marginTop: 10 }}>{t.area_name}</div>}
        </Ticket>
      ))}
      {later.map((t) => (
        <Row key={t.qr} href={ticketHref(t.qr)} title={formatPlate(t.plate_no)} text={[dayLabel(t.use_date), t.area_name].filter(Boolean).join(" · ")} />
      ))}
    </>
  );
}
