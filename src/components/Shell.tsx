"use client";

import { ArrowLeftOutlined, UserOutlined } from "@ant-design/icons";
import { Flex, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Brand";
import { BRAND } from "@/lib/theme";

/** Kerangka halaman: lebar HP, logo, tombol kembali, dan tautan akun. */
export function Shell({ title, back, children }: { title?: string; back?: string; children: ReactNode }) {
  return (
    <>
      <header style={{ background: BRAND.brand, padding: "12px 16px" }}>
        <Flex justify="space-between" align="center" style={{ maxWidth: 480, margin: "0 auto" }}>
          <Link href="/" aria-label="Beranda Park-On">
            <Brand height={24} />
          </Link>
          <Link href="/akun" style={{ color: "#fff" }}>
            <UserOutlined /> Akun
          </Link>
        </Flex>
      </header>
      <main style={{ maxWidth: 480, margin: "0 auto", padding: 16 }}>
        {(title || back) && (
          <Flex align="center" gap={8} style={{ marginBottom: 16 }}>
            {back && (
              <Link href={back} aria-label="Kembali" style={{ color: BRAND.ink }}>
                <ArrowLeftOutlined />
              </Link>
            )}
            {title && (
              <Typography.Title level={4} style={{ margin: 0 }}>
                {title}
              </Typography.Title>
            )}
          </Flex>
        )}
        {children}
      </main>
    </>
  );
}
