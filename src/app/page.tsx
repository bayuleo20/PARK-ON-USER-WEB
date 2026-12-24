"use client";

import { PlusOutlined, RightOutlined, TagOutlined, UserOutlined, WalletOutlined } from "@ant-design/icons";
import { Button } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { ParkingScene } from "@/components/ParkingScene";
import { QrisMark } from "@/components/QrisCard";
import { SavedTickets, useSavedTickets } from "@/components/SavedTickets";
import { Shell } from "@/components/Shell";
import { BRAND } from "@/lib/theme";

function BuyTicketHero() {
  return (
    <ParkingScene scale={1.5}>
      <div style={{ padding: "20px 20px 24px" }}>
        <h2 style={{ fontSize: 32, lineHeight: 1.25 }}>Mau parkir?</h2>
        <p style={{ marginTop: 4, lineHeight: 1.4 }}>
          Beli karcis sekali,
          <br />
          berlaku seharian.
        </p>
        <Link href="/karcis/beli" style={{ position: "relative", display: "inline-block", marginTop: 24 }}>
          <Button size="large" icon={<TagOutlined />} tabIndex={-1} style={{ background: BRAND.accent, borderColor: BRAND.accent, color: BRAND.ink, paddingInline: 24 }}>
            Beli karcis
          </Button>
        </Link>
      </div>
    </ParkingScene>
  );
}

function Tile({ href, mark, title }: { href: string; mark: ReactNode; title: string }) {
  return (
    <Link href={href} className="choice" style={{ flex: 1, flexDirection: "column", alignItems: "flex-start" }}>
      <span style={{ height: 32, display: "flex", alignItems: "center", color: "var(--link)", fontSize: 30 }}>{mark}</span>
      <strong style={{ fontSize: 18 }}>{title}</strong>
    </Link>
  );
}

/** Beranda, sama dengan app pengguna. Karcis, cek saldo, dan isi saldo tidak perlu akun. */
export default function Home() {
  const saved = useSavedTickets();
  const hasToday = saved.today.length > 0;
  return (
    <Shell hero={hasToday ? undefined : <BuyTicketHero />}>
      <div style={{ display: "grid", gap: 16 }}>
        <SavedTickets {...saved} />
        {hasToday && (
          <Link href="/karcis/beli">
            <Button size="large" block icon={<PlusOutlined />} tabIndex={-1}>
              Beli karcis lagi
            </Button>
          </Link>
        )}
        <h2 style={{ fontSize: 18, margin: 0 }}>Punya kartu atau QR kendaraan?</h2>
        <div style={{ display: "flex", gap: 12 }}>
          <Tile href="/saldo" mark={<WalletOutlined />} title="Cek saldo" />
          <Tile href="/isi-saldo" mark={<QrisMark />} title="Isi saldo" />
        </div>
        <Link href="/akun" className="choice" style={{ padding: 20 }}>
          <UserOutlined style={{ fontSize: 30, color: "var(--link)" }} />
          <span style={{ flex: 1 }}>
            <strong style={{ display: "block", fontSize: 18 }}>Masuk atau daftar</strong>
            <span style={{ color: "var(--muted)" }}>Parkir pakai QR di HP, tanpa kartu.</span>
          </span>
          <RightOutlined style={{ color: "var(--link)" }} />
        </Link>
      </div>
    </Shell>
  );
}
