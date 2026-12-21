"use client";

import { List, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPlate } from "@/lib/format";
import { loadTickets, ticketHref, type SavedTicket } from "@/lib/tickets";

/** Karcis yang pernah dibeli di browser ini. */
export function SavedTickets() {
  const [items, setItems] = useState<SavedTicket[]>([]);
  useEffect(() => setItems(loadTickets()), []);
  if (!items.length) return null;
  return (
    <div style={{ marginTop: 24 }}>
      <Typography.Title level={5}>Karcis di HP ini</Typography.Title>
      <List
        bordered
        style={{ background: "#fff" }}
        dataSource={items}
        renderItem={(t) => (
          <List.Item extra={<Link href={ticketHref(t.qr)}>Buka</Link>}>
            <List.Item.Meta
              title={<span className="mono">{formatPlate(t.plate_no)}</span>}
              description={`${dayjs(t.use_date).format("D MMMM YYYY")}${t.area_name ? ` · ${t.area_name}` : ""}`}
            />
          </List.Item>
        )}
      />
    </div>
  );
}
