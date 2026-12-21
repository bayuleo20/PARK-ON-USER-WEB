"use client";

import { Form, InputNumber, Segmented } from "antd";
import { rupiah, TOPUP_MAX, TOPUP_MIN, TOPUP_PRESETS } from "@/lib/format";

/** Nominal isi saldo: pilihan cepat + isian bebas, rupiah integer. */
export function AmountField() {
  const form = Form.useFormInstance();
  const amount = Form.useWatch("amount", form);
  return (
    <>
      <Form.Item label="Nominal">
        <Segmented
          block
          value={TOPUP_PRESETS.includes(amount) ? amount : undefined}
          onChange={(v) => form.setFieldValue("amount", v)}
          options={TOPUP_PRESETS.map((n) => ({ label: `${n / 1000}rb`, value: n }))}
        />
      </Form.Item>
      <Form.Item
        name="amount"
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
