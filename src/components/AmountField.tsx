"use client";

import { Button, Form, InputNumber } from "antd";
import { rupiah, TOPUP_MAX, TOPUP_MIN, TOPUP_PRESETS } from "@/lib/format";

/** Nominal isi saldo: pilihan cepat + isian bebas, rupiah integer. */
export function AmountField() {
  const form = Form.useFormInstance();
  const amount = Form.useWatch("amount", form);
  return (
    <>
      <Form.Item label={<strong>Pilih nominal</strong>} style={{ marginBottom: 8 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {TOPUP_PRESETS.map((n) => (
            <Button
              key={n}
              size="large"
              type={amount === n ? "primary" : "default"}
              aria-pressed={amount === n}
              onClick={() => form.setFieldsValue({ amount: n })}
              style={{ fontWeight: 600 }}
            >
              {rupiah(n)}
            </Button>
          ))}
        </div>
      </Form.Item>
      <Form.Item
        name="amount"
        label="Atau ketik nominal lain"
        rules={[
          { required: true, message: "Isi nominal" },
          { type: "number", min: TOPUP_MIN, max: TOPUP_MAX, message: `Antara ${rupiah(TOPUP_MIN)} dan ${rupiah(TOPUP_MAX)}` },
        ]}
      >
        <InputNumber<number>
          style={{ width: "100%" }}
          prefix="Rp"
          inputMode="numeric"
          precision={0}
          step={10_000}
          formatter={(v) => (v === undefined || v === null || `${v}` === "" ? "" : Number(v).toLocaleString("id-ID"))}
          parser={(v) => Number((v ?? "").replace(/\D/g, ""))}
        />
      </Form.Item>
    </>
  );
}
