"use client";

import { LogoutOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { Alert, Button, Empty, Flex, Skeleton, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, unwrap } from "@/api/client";
import { AddWallet } from "./AddWallet";
import { Phone } from "./Phone";
import { WalletCard } from "./WalletCard";

export const ME_KEY = ["user-me"];

export function Account() {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const me = useQuery({ queryKey: ME_KEY, queryFn: () => unwrap(api.GET("/v1/user/me")), staleTime: 0 });

  async function logout() {
    setLeaving(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/");
    router.refresh();
  }

  if (me.isPending) return <Skeleton active />;
  if (me.isError) return <Alert type="error" showIcon message={me.error.message} action={<Button onClick={() => me.refetch()}>Coba lagi</Button>} />;

  return (
    <Flex vertical gap={16}>
      <Flex justify="space-between" align="center">
        <Typography.Text type="secondary">{me.data.email}</Typography.Text>
        <Button type="text" icon={<LogoutOutlined />} loading={leaving} onClick={logout}>
          Keluar dari akun
        </Button>
      </Flex>
      {!me.data.phone && <Phone phone={null} />}
      {me.data.wallets.length === 0 ? (
        <Empty description="Belum ada kendaraan. Tambah kendaraan Anda untuk parkir pakai QR di HP." />
      ) : (
        me.data.wallets.map((w) => <WalletCard key={w.id} wallet={w} />)
      )}
      <AddWallet first={me.data.wallets.length === 0} />
      {me.data.phone && <Phone phone={me.data.phone} />}
    </Flex>
  );
}
