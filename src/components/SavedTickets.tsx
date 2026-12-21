"use client";

import { QrcodeOutlined, RightOutlined } from "@ant-design/icons";
import { Card, Flex, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPlate } from "@/lib/format";
import { loadTickets, ticketHref, upcomingTickets, type SavedTicket } from "@/lib/tickets";
import { BRAND } from "@/lib/theme";

function dayLabel(useDate: string): string {
  const d = dayjs(useDate);
  if (d.isSame(dayjs(), "day")) return "Hari ini";
  if (d.isSame(dayjs().add(1, "day"), "day")) return "Besok";
  return d.format("dddd, D MMMM");
}

/**
 * Karcis yang masih bisa dipakai, yang pernah dibeli di HP ini. Ditaruh paling atas di beranda
 * karena ini yang dicari pengunjung saat berdiri di depan petugas.
 */
export function SavedTickets() {
  const [items, setItems] = useState<SavedTicket[]>([]);
  useEffect(() => setItems(upcomingTickets(loadTickets(), dayjs().format("YYYY-MM-DD"))), []);
  if (!items.length) return null;
  return (
    <Flex vertical gap={8} style={{ marginBottom: 20 }}>
      <Typography.Title level={4} style={{ margin: 0 }}>
        Karcis saya
      </Typography.Title>
      {items.map((t) => (
        <Link key={t.qr} href={ticketHref(t.qr)}>
          <Card size="small" style={{ borderColor: BRAND.brand, borderWidth: 2 }}>
            <Flex align="center" gap={12}>
              <QrcodeOutlined style={{ fontSize: 36, color: BRAND.brand }} />
              <Flex vertical style={{ flex: 1 }}>
                <Typography.Text strong className="mono" style={{ fontSize: 20 }}>
                  {formatPlate(t.plate_no)}
                </Typography.Text>
                <Typography.Text type="secondary">
                  {dayLabel(t.use_date)}
                  {t.area_name ? ` · ${t.area_name}` : ""}
                </Typography.Text>
              </Flex>
              <Typography.Text strong style={{ color: BRAND.brand }}>
                Buka QR <RightOutlined />
              </Typography.Text>
            </Flex>
          </Card>
        </Link>
      ))}
    </Flex>
  );
}
