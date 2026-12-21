"use client";

import { Collapse, Form, Input, Typography } from "antd";
import { CardHint } from "./CardHint";
import { PlateInput } from "./PlateInput";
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
        label={<Typography.Text strong>Plat nomor</Typography.Text>}
        rules={[{ required: true, message: "Isi plat nomor" }]}
      >
        <PlateInput />
      </Form.Item>
      <Form.Item
        name="card_suffix"
        label={<Typography.Text strong>4 karakter terakhir nomor kartu</Typography.Text>}
        normalize={cleanCardSuffix}
        rules={[
          { required: true, message: "Isi 4 karakter terakhir nomor kartu" },
          { pattern: /^[0-9A-F]{4}$/, message: "Isi 4 karakter: angka 0 sampai 9 atau huruf A sampai F" },
        ]}
        extra={
          <Collapse
            ghost
            size="small"
            style={{ marginTop: 4 }}
            items={[
              {
                key: "hint",
                label: "Di mana nomor kartu saya?",
                children: (
                  <>
                    <CardHint />
                    <Typography.Paragraph style={{ marginTop: 8, marginBottom: 0 }}>
                      Isi 4 karakter paling belakang dari nomor kartu, misalnya <b className="mono">9F3A</b>. Isinya hanya angka 0
                      sampai 9 dan huruf A sampai F. Jika tidak tahu, tanyakan ke petugas parkir, atau masuk ke akun dengan nomor HP
                      pemilik.
                    </Typography.Paragraph>
                  </>
                ),
              },
            ]}
          />
        }
      >
        <Input
          className="mono"
          placeholder="9F3A"
          maxLength={4}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          style={{ width: 160, fontSize: 24, fontWeight: 700, letterSpacing: "0.15em", textAlign: "center" }}
        />
      </Form.Item>
    </>
  );
}
