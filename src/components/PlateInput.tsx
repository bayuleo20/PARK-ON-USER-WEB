"use client";

import { Input } from "antd";
import type { CSSProperties } from "react";

/** Tampilan seperti plat nomor asli: huruf besar, tebal, berbingkai hitam. */
const PLATE_STYLE: CSSProperties = {
  background: "#fff",
  color: "#000",
  border: "3px solid #000",
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 28,
  textAlign: "center",
  letterSpacing: "0.06em",
  height: 64,
  fontFamily: "'Plus Jakarta Sans Variable', 'Inter Variable', sans-serif",
};

/** Isian plat nomor. Dipakai di Form.Item (value/onChange dari Form) atau berdiri sendiri. */
export function PlateInput(props: { value?: string; onChange?: (v: string) => void; autoFocus?: boolean; id?: string }) {
  return (
    <Input
      id={props.id}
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

/** Plat yang sudah diisi, dengan jarak seperti plat asli. */
export function PlateView({ plate }: { plate: string }) {
  return <span className="plate">{plate}</span>;
}
