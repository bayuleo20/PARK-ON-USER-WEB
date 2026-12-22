"use client";

import { QrcodeOutlined, RightOutlined, TagOutlined, UserOutlined } from "@ant-design/icons";
import { Card, Flex, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { SavedTickets } from "@/components/SavedTickets";
import { BRAND } from "@/lib/theme";

/** Pilihan besar di beranda. Sama dengan app pengguna. */
function Choice({ href, icon, title, text, primary }: { href: string; icon: ReactNode; title: string; text: string; primary?: boolean }) {
  return (
    <Link href={href}>
      <Card
        hoverable
        style={{ background: primary ? BRAND.brand : "#fff", borderColor: primary ? BRAND.brand : BRAND.line, borderWidth: 2 }}
        styles={{ body: { padding: 20 } }}
      >
        <Flex gap={16} align="center">
          <span style={{ fontSize: 40, color: primary ? "#fff" : BRAND.brand }}>{icon}</span>
          <Flex vertical style={{ flex: 1 }}>
            <Typography.Text strong style={{ fontSize: 20, color: primary ? "#fff" : BRAND.ink }}>
              {title}
            </Typography.Text>
            <Typography.Text style={{ color: primary ? "#fff" : BRAND.muted }}>{text}</Typography.Text>
          </Flex>
          <RightOutlined style={{ fontSize: 18, color: primary ? "#fff" : BRAND.brand }} />
        </Flex>
      </Card>
    </Link>
  );
}

export default function Home() {
  return (
    <Shell>
      <SavedTickets />
      <Typography.Title level={3} style={{ marginTop: 0, marginBottom: 4 }}>
        Mau parkir?
      </Typography.Title>
      <Typography.Paragraph type="secondary">Pilih yang sesuai dengan Anda.</Typography.Paragraph>
      <Flex vertical gap={16}>
        <Choice
          primary
          href="/karcis/beli"
          icon={<TagOutlined />}
          title="Saya pengunjung"
          text="Beli karcis harian untuk lokasi parkir Park-On. Bayar sekali, berlaku seharian."
        />
        <Choice
          href="/kartu"
          icon={<QrcodeOutlined />}
          title="Saya punya kartu atau QR"
          text="Cek saldo dan isi saldo tanpa akun."
        />
        <Choice
          href="/akun"
          icon={<UserOutlined />}
          title="Masuk atau daftar akun"
          text="Tambah kendaraan sendiri dan parkir pakai QR di HP, tanpa kartu."
        />
      </Flex>
    </Shell>
  );
}
