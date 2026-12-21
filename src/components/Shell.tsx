"use client";

import { ArrowLeftOutlined, QuestionCircleOutlined, UserOutlined } from "@ant-design/icons";
import { Flex, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Brand";
import { BRAND } from "@/lib/theme";

/** Target sentuh minimal 48 px untuk tautan ikon di kepala halaman. */
const TAP: React.CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 48, minHeight: 48 };

/** Kerangka halaman: lebar HP, logo, tombol kembali, tautan akun, dan bantuan di bawah. */
export function Shell({ title, back, children }: { title?: string; back?: string; children: ReactNode }) {
  return (
    <>
      <header style={{ background: BRAND.brand, padding: "4px 8px 4px 16px" }}>
        <Flex justify="space-between" align="center" style={{ maxWidth: 480, margin: "0 auto" }}>
          <Link href="/" aria-label="Beranda Park-On" style={{ ...TAP, justifyContent: "flex-start" }}>
            <Brand height={26} />
          </Link>
          <Link href="/akun" style={{ ...TAP, gap: 6, padding: "0 8px", color: "#fff", fontWeight: 600 }}>
            <UserOutlined /> Akun saya
          </Link>
        </Flex>
      </header>
      <main style={{ maxWidth: 480, margin: "0 auto", padding: "12px 16px 24px" }}>
        {(title || back) && (
          <Flex align="center" gap={4} style={{ marginBottom: 12, marginLeft: back ? -12 : 0 }}>
            {back && (
              <Link href={back} aria-label="Kembali" style={{ ...TAP, color: BRAND.ink, fontSize: 20 }}>
                <ArrowLeftOutlined />
              </Link>
            )}
            {title && (
              <Typography.Title level={3} style={{ margin: 0 }}>
                {title}
              </Typography.Title>
            )}
          </Flex>
        )}
        {children}
        <Flex justify="center" style={{ marginTop: 32 }}>
          <Link href="/bantuan" style={{ ...TAP, gap: 8, color: BRAND.brand, fontWeight: 600 }}>
            <QuestionCircleOutlined /> Butuh bantuan?
          </Link>
        </Flex>
      </main>
    </>
  );
}
