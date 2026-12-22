"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Card, Form, Input, Typography } from "antd";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { formatPhone, toE164 } from "@/lib/phone";

/** Nomor HP yang dicatat di akun. Hanya untuk dihubungi CS, tidak dipakai untuk masuk. */
export function Phone({ phone }: { phone: string | null }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const [editing, setEditing] = useState(false);
  const save = useMutation({
    mutationFn: (v: { phone: string }) => unwrap(api.PUT("/v1/user/me", { body: { phone: toE164(v.phone)! } })),
    onSuccess: (me) => {
      qc.setQueryData(["user-me"], me);
      setEditing(false);
      message.success("Nomor HP disimpan.");
    },
  });

  if (phone && !editing) {
    return (
      <Typography.Text type="secondary">
        Nomor HP {formatPhone(phone)}{" "}
        <Button type="link" onClick={() => setEditing(true)}>
          Ubah
        </Button>
      </Typography.Text>
    );
  }
  return (
    <Card>
      <Form layout="vertical" requiredMark={false} onFinish={(v) => save.mutate(v)}>
        <Form.Item
          name="phone"
          label={phone ? "Nomor HP baru" : "Lengkapi nomor HP Anda"}
          extra="Dicatat supaya CS bisa menghubungi Anda. Masuk tetap memakai email."
          rules={[
            { required: true, message: "Isi nomor HP" },
            { validator: (_, v) => (!v || toE164(v) ? Promise.resolve() : Promise.reject(new Error("Nomor HP tidak valid"))) },
          ]}
        >
          <Input inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />
        </Form.Item>
        {save.isError && <Alert type="error" showIcon message={save.error.message} style={{ marginBottom: 16 }} />}
        <Button htmlType="submit" block loading={save.isPending}>
          Simpan
        </Button>
      </Form>
    </Card>
  );
}
