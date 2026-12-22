"use client";

import { Typography } from "antd";
import type { CSSProperties, ReactNode } from "react";
import { SMALL_TEXT } from "@/lib/theme";

/** Catatan kecil di bawah form atau QR. Minimal 14 px supaya tetap terbaca. */
export function Note({ children, center, style }: { children: ReactNode; center?: boolean; style?: CSSProperties }) {
  return (
    <Typography.Paragraph
      type="secondary"
      style={{ fontSize: SMALL_TEXT, margin: "8px 0 0", textAlign: center ? "center" : undefined, ...style }}
    >
      {children}
    </Typography.Paragraph>
  );
}

/**
 * Catatan pembayaran uji coba (simulasi atau sandbox payment gateway, belum uang sungguhan).
 * Dihapus saat payment gateway production dipasang.
 */
export function TrialPaymentNote({ extra }: { extra?: ReactNode }) {
  return (
    <Note>
      Uji coba: pembayaran belum memakai uang sungguhan.{extra ? <> {extra}</> : null}
    </Note>
  );
}
