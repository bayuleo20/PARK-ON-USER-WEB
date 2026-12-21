"use client";

import { Input } from "antd";
import type { CSSProperties } from "react";

/** Tampilan seperti plat nomor asli: huruf besar, tebal, berbingkai hitam. */
export const PLATE_STYLE: CSSProperties = {
  background: "#fff",
  color: "#000",
  border: "3px solid #000",
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 28,
  textAlign: "center",
  letterSpacing: "0.08em",
  height: 64,
};

/** Isian plat nomor. Dipakai di Form.Item (value/onChange dari Form) atau berdiri sendiri. */
export function PlateInput(props: { value?: string; onChange?: (v: string) => void; autoFocus?: boolean; id?: string }) {
  return (
    <Input
      id={props.id}
      className="mono"
      value={props.value}
      onChange={(e) => props.onChange?.(e.target.value.toUpperCase())}
      placeholder="N 1234 AB"
      maxLength={12}
      autoComplete="off"
      autoCapitalize="characters"
      spellCheck={false}
      autoFocus={props.autoFocus}
      style={PLATE_STYLE}
    />
  );
}

/** Plat yang sudah diisi, untuk layar konfirmasi. */
export function PlateView({ plate }: { plate: string }) {
  return (
    <div className="mono" style={{ ...PLATE_STYLE, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
      {plate}
    </div>
  );
}
