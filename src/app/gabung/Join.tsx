"use client";

import { CopyOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Flex, Input } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, unwrap, type Schemas } from "@/api/client";
import { PlateQRButton } from "@/app/akun/PlateQR";
import { BalanceCard } from "@/components/BalanceCard";
import { JoinedHero } from "@/components/JoinedHero";
import { Note } from "@/components/Note";
import { cleanInvitationCode, formatInvitationCode, isInvitationCodeComplete, pendingInvitation } from "@/lib/invitation";

/**
 * Ikut memakai saldo orang lain dengan kode undangan. Yang diundang sering belum punya akun, jadi halaman ini publik:
 * kode dulu (atau dari tautan `/gabung#KODE`), lalu masuk, lalu bergabung otomatis tanpa mengetik ulang.
 */
export function Join({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [canPaste, setCanPaste] = useState(false);
  const started = useRef(false);

  const join = useMutation({
    mutationFn: (c: string) => {
      // Disimpan dulu: kalau sesinya ternyata berakhir, halaman pindah ke /masuk lalu kembali ke sini.
      pendingInvitation.set(c);
      return unwrap(api.POST("/v1/user/invitations/accept", { body: { code: c } }));
    },
    onSuccess: () => {
      pendingInvitation.set(null);
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => {
      if (!(e instanceof ApiError && e.code === "session_expired")) pendingInvitation.set(null);
      setError(e.message);
    },
  });

  const { mutate } = join;
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    setCanPaste(Boolean(navigator.clipboard?.readText));
    const fromLink = cleanInvitationCode(window.location.hash);
    const pending = pendingInvitation.get();
    setCode(fromLink || pending);
    // Baru kembali dari halaman masuk. Kode dari tautan menunggu ditekan sendiri.
    if (loggedIn && isInvitationCodeComplete(pending) && (!fromLink || fromLink === pending)) mutate(pending);
  }, [loggedIn, mutate]);

  if (join.data) return <Joined wallet={join.data} />;

  function submit() {
    if (!isInvitationCodeComplete(code)) return setError("Kode undangan terdiri dari 10 huruf dan angka.");
    setError(null);
    if (loggedIn) return mutate(code);
    pendingInvitation.set(code);
    router.push(`/masuk?next=${encodeURIComponent("/gabung")}`);
  }

  async function paste() {
    const pasted = cleanInvitationCode(await navigator.clipboard.readText().catch(() => ""));
    const ok = isInvitationCodeComplete(pasted);
    if (ok) setCode(pasted);
    setError(ok ? null : "Belum ada kode undangan yang disalin.");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Flex vertical gap={16}>
        <label htmlFor="code">
          <h2 style={{ fontSize: 24, lineHeight: 1.3, margin: 0 }}>Masukkan kode undangan</h2>
        </label>
        <Input
          id="code"
          className="invite-input"
          size="large"
          value={formatInvitationCode(code)}
          disabled={join.isPending}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="K7Q2-M9XT-4H"
          onChange={(e) => {
            setCode(cleanInvitationCode(e.target.value));
            setError(null);
          }}
        />
        {error && <Alert type="error" showIcon message={error} />}
        <Button type="primary" htmlType="submit" size="large" block loading={join.isPending}>
          {loggedIn ? "Gabung" : "Lanjut"}
        </Button>
        {canPaste && (
          <Button size="large" block icon={<CopyOutlined />} disabled={join.isPending} onClick={paste}>
            Tempel kode
          </Button>
        )}
        <Note style={{ marginTop: 0 }}>Kodenya dibuat pemilik saldo lewat Tambah anggota.</Note>
      </Flex>
    </form>
  );
}

/** Setelah bergabung, langkah yang tersisa hanya membuat QR kendaraan sendiri. */
function Joined({ wallet }: { wallet: Schemas["UserWallet"] }) {
  const me = useQuery({ queryKey: ["user-me"], queryFn: () => unwrap(api.GET("/v1/user/me")) });
  const w = me.data?.wallets.find((x) => x.id === wallet.id) ?? wallet;
  return (
    <Flex vertical gap={20}>
      <JoinedHero
        title="Anda sudah bergabung"
        text={w.qr_active ? "Tunjukkan QR kendaraan Anda saat parkir." : "Tinggal satu langkah: buat QR kendaraan Anda sendiri."}
      />
      <BalanceCard label={`Saldo bersama (${w.members.length} orang)`} balance={w.balance} plate={w.plate_no} type={w.vehicle_type}>
        <div style={{ paddingBottom: 8 }}>
          <PlateQRButton walletId={w.id} plateNo={w.plate_no} type={w.vehicle_type} active={w.qr_active} />
        </div>
      </BalanceCard>
      <Link href="/akun" className="tap" style={{ color: "var(--link)", fontWeight: 600 }}>
        {w.qr_active ? "Lihat kendaraan saya" : "Nanti saja"}
      </Link>
    </Flex>
  );
}
