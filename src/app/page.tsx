"use client";

import { CreditCardOutlined, QrcodeOutlined, WalletOutlined, PlusCircleOutlined } from "@ant-design/icons";
import { Card, Flex, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { Shell } from "@/components/Shell";
import { SavedTickets } from "@/components/SavedTickets";
import { BRAND } from "@/lib/theme";

function Item({ href, icon, title, text }: { href: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link href={href}>
      <Card hoverable size="small">
        <Flex gap={12} align="center">
          <span style={{ fontSize: 28, color: BRAND.brand }}>{icon}</span>
          <div>
            <Typography.Text strong>{title}</Typography.Text>
            <br />
            <Typography.Text type="secondary">{text}</Typography.Text>
          </div>
        </Flex>
      </Card>
    </Link>
  );
}

export default function Home() {
  return (
    <Shell>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Parkir lebih mudah
      </Typography.Title>
      <Flex vertical gap={12}>
        <Item href="/karcis/beli" icon={<QrcodeOutlined />} title="Beli karcis harian" text="Untuk pengunjung. Bayar sekali, berlaku sehari penuh." />
        <Item href="/saldo" icon={<WalletOutlined />} title="Cek saldo" text="Saldo parkir kendaraan berkartu Park-On." />
        <Item href="/isi-saldo" icon={<PlusCircleOutlined />} title="Isi saldo" text="Tambah saldo parkir dengan plat dan nomor kartu." />
        <Item href="/akun" icon={<CreditCardOutlined />} title="Akun kendaraan" text="Masuk dengan nomor HP pemilik: QR plat, kartu, dan saldo semua kendaraan." />
      </Flex>
      <SavedTickets />
    </Shell>
  );
}
