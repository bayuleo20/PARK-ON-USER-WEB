"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, Button, Card, Form, Input, Typography } from "antd";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, toApiError, unwrap } from "@/api/client";

/** Hanya path lokal, supaya `?next=` tidak bisa dipakai untuk mengalihkan ke situs lain. */
function safeNext(v: string | null): string {
  return v && v.startsWith("/") && !v.startsWith("//") ? v : "/akun";
}

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [email, setEmail] = useState<string | null>(null);

  const request = useMutation({
    mutationFn: (e: string) => unwrap(api.POST("/v1/user/otp/request", { body: { email: e } })),
    onSuccess: (_, e) => setEmail(e),
  });

  const verify = useMutation({
    mutationFn: async (code: string) => {
      const r = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      if (!r.ok) throw toApiError(r.status, await r.json().catch(() => null));
    },
    onSuccess: () => {
      router.replace(next);
      router.refresh();
    },
  });

  if (!email) {
    return (
      <Card>
        <Typography.Paragraph type="secondary">
          Kami kirim kode 6 angka ke email Anda. Belum punya akun? Akun dibuat otomatis.
        </Typography.Paragraph>
        <Form layout="vertical" requiredMark={false} onFinish={(v: { email: string }) => request.mutate(v.email.trim().toLowerCase())}>
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: "Isi email" },
              { type: "email", transform: (v?: string) => v?.trim(), message: "Email tidak valid" },
            ]}
          >
            <Input inputMode="email" autoComplete="email" autoCapitalize="none" placeholder="nama@gmail.com" />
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
        Kode dikirim ke <Typography.Text strong>{email}</Typography.Text>. Berlaku 10 menit. Tidak ada? Cek folder spam.
      </Typography.Paragraph>
      {devCode && (
        <Alert type="info" showIcon style={{ marginBottom: 16 }} message={`Uji coba: kode belum dikirim sungguhan. Kodenya ${devCode}.`} />
      )}
      <Form layout="vertical" requiredMark={false} onFinish={(v: { code: string }) => verify.mutate(v.code)}>
        <Form.Item
          name="code"
          label="Kode 6 angka"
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
            setEmail(null);
            request.reset();
            verify.reset();
          }}
        >
          Ganti email
        </Button>
      </Form>
    </Card>
  );
}
