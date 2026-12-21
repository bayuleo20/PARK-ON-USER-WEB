"use client";

import { RightOutlined } from "@ant-design/icons";
import { Card, Flex, Typography } from "antd";
import Link from "next/link";
import type { ReactNode } from "react";
import { BRAND } from "@/lib/theme";

/** Satu baris menu besar: ikon, judul, penjelasan singkat. */
export function MenuItem({ href, icon, title, text }: { href: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link href={href}>
      <Card hoverable styles={{ body: { padding: 16 } }}>
        <Flex gap={16} align="center">
          <span style={{ fontSize: 32, color: BRAND.brand }}>{icon}</span>
          <Flex vertical style={{ flex: 1 }}>
            <Typography.Text strong style={{ fontSize: 18 }}>
              {title}
            </Typography.Text>
            <Typography.Text type="secondary">{text}</Typography.Text>
          </Flex>
          <RightOutlined style={{ color: BRAND.brand }} />
        </Flex>
      </Card>
    </Link>
  );
}
