"use client";

import { CheckCircleFilled } from "@ant-design/icons";

/** Centang besar dan judul, dipakai saat undangan berhasil di kedua sisi. */
export function JoinedHero({ title, text }: { title: string; text: string }) {
  return (
    <div role="status" style={{ textAlign: "center" }}>
      <CheckCircleFilled style={{ fontSize: 80, color: "var(--success)" }} />
      <h2 style={{ fontSize: 24, lineHeight: 1.3, margin: "12px 0 4px" }}>{title}</h2>
      <p style={{ margin: 0 }}>{text}</p>
    </div>
  );
}
