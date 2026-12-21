"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, toApiError, unwrap } from "@/api/client";
import { formatPhone, toE164 } from "@/lib/phone";

/** Hanya path lokal, supaya `?next=` tidak bisa dipakai untuk mengalihkan ke situs lain. */
function safeNext(v: string | null): string {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/akun";
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [phone, setPhone] = useState<string | null>(null);

  const request = useMutation({
    mutationFn: (p: string) => unwrap(api.POST("/v1/user/otp/request", { body: { phone: p } })),
    onSuccess: (_, p) => setPhone(p),
  });

  const verify = useMutation({
    mutationFn: async (code: string) => {
      const r = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      if (!r.ok) throw toApiError(r.status, await r.json().catch(() => null));
    },
    onSuccess: () => {
      router.replace(next);
      router.refresh();
    },
  });

  if (!phone) {
    return (
      <Card>
        <Typography.Paragraph type="secondary">
          Pakai nomor HP pemilik yang dicatat petugas saat kendaraan didaftarkan. Kami kirim kode 6 angka ke nomor itu.
        </Typography.Paragraph>
        <Form layout="vertical" requiredMark={false} onFinish={(v: { phone: string }) => request.mutate(toE164(v.phone)!)}>
          <Form.Item
            name="phone"
            label="Nomor HP"
            rules={[
              { required: true, message: "Isi nomor HP" },
              { validator: (_, v) => (!v || toE164(v) ? Promise.resolve() : Promise.reject(new Error("Nomor HP tidak valid"))) },
            ]}
          >
            <Input inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />
          </Form.Item>
          {request.isError && <Alert type="error" showIcon message={request.error.message} style={{ marginBottom: 16 }} />}
          <Button type="primary" htmlType="submit" block loading={request.isPending}>
            Kirim kode
          </Button>
        </Form>
      </Card>
    );
  }

  const devCode = request.data?.dev_code;
  return (
    <Card>
      <Typography.Paragraph>
        Kode dikirim ke <Typography.Text strong>{formatPhone(phone)}</Typography.Text>. Berlaku 10 menit.
      </Typography.Paragraph>
      {devCode && (
        <Alert type="info" showIcon style={{ marginBottom: 16 }} message={`Uji coba: OTP belum dikirim sungguhan. Kodenya ${devCode}.`} />
      )}
      <Form layout="vertical" requiredMark={false} onFinish={(v: { code: string }) => verify.mutate(v.code)}>
        <Form.Item
          name="code"
          label="Kode OTP"
          rules={[
            { required: true, message: "Isi kode" },
            { pattern: /^[0-9]{6}$/, message: "Kode 6 angka" },
          ]}
        >
          <Input className="mono" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" />
        </Form.Item>
        {verify.isError && <Alert type="error" showIcon message={verify.error.message} style={{ marginBottom: 16 }} />}
        <Button type="primary" htmlType="submit" block loading={verify.isPending}>
          Masuk
        </Button>
        <Button
          type="link"
          block
          onClick={() => {
            setPhone(null);
            request.reset();
            verify.reset();
          }}
        >
          Ganti nomor
        </Button>
      </Form>
    </Card>
  );
}
