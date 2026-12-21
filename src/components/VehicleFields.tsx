"use client";

import { Form, Input } from "antd";
import { cleanCardSuffix } from "@/lib/format";

/**
 * Plat + 4 karakter terakhir nomor kartu: bukti pemilikan untuk cek saldo dan isi saldo tanpa login.
 * Plat saja tidak cukup karena plat terlihat siapa saja.
 */
export function VehicleFields() {
  return (
    <>
      <Form.Item
        name="plate"
        label="Plat nomor"
        rules={[{ required: true, message: "Isi plat nomor" }]}
        normalize={(v: string) => v.toUpperCase()}
      >
        <Input className="mono" placeholder="N 1234 AB" maxLength={12} autoComplete="off" />
      </Form.Item>
      <Form.Item
        name="card_suffix"
        label="4 karakter terakhir nomor kartu"
        extra="Lihat di kartu parkir Park-On kamu, atau tanya petugas saat mendaftar."
        normalize={cleanCardSuffix}
        rules={[
          { required: true, message: "Isi 4 karakter terakhir nomor kartu" },
          { pattern: /^[0-9A-F]{4}$/, message: "4 karakter: angka 0-9 atau huruf A-F" },
        ]}
      >
        <Input className="mono" placeholder="9F3A" maxLength={4} autoComplete="off" style={{ width: 120 }} />
      </Form.Item>
    </>
  );
}
