"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, App, Button, Collapse, Divider, Flex, List, Popconfirm, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { BalanceCard } from "@/components/BalanceCard";
import { QrisMark } from "@/components/QrisCard";
import { LeaveWallet, MembersRow } from "./Members";
import { PlateQRButton, PlateQRManage } from "./PlateQR";
import { TopupModal } from "./TopupModal";

type Wallet = Schemas["UserWallet"];

const CARD_STATUS: Record<Wallet["cards"][number]["status"], { color: string; text: string }> = {
  assigned: { color: "green", text: "Aktif" },
  blocked: { color: "red", text: "Diblokir" },
  lost: { color: "red", text: "Hilang" },
};

/**
 * Satu saldo untuk satu kendaraan. Yang sering dipakai (saldo, QR, isi saldo) tampil besar;
 * yang jarang dan berisiko (ganti/matikan QR, blokir kartu, keluar) disimpan di "Kelola".
 */
export function WalletCard({ wallet: v }: { wallet: Wallet }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const [topup, setTopup] = useState(false);

  const block = useMutation({
    mutationFn: (cardId: string) =>
      unwrap(api.POST("/v1/user/wallets/{id}/cards/{card_id}/block", { params: { path: { id: v.id, card_id: cardId } } })),
    onSuccess: () => {
      message.success("Kartu diblokir dan tidak bisa dipakai lagi. Saldo tetap aman.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  const active = v.cards.filter((c) => c.status === "assigned").length;

  return (
    <BalanceCard
      label={v.members.length > 1 ? `Saldo bersama (${v.members.length} orang)` : "Saldo parkir"}
      balance={v.balance}
      plate={v.plate_no}
      type={v.vehicle_type}
    >
      <Flex vertical gap={10}>
        {!v.active ? (
          <Alert type="error" showIcon message="Kendaraan ini dinonaktifkan. Hubungi CS Park-On." />
        ) : (
          v.balance === 0 && <Alert type="warning" showIcon message="Saldo kosong. Isi saldo sebelum parkir." />
        )}
        <PlateQRButton walletId={v.id} plateNo={v.plate_no} type={v.vehicle_type} active={v.qr_active} />
        <Button size="large" block iconPosition="end" icon={<QrisMark />} onClick={() => setTopup(true)}>
          Isi saldo
        </Button>
        <MembersRow wallet={v} />
      </Flex>

      <Collapse
        ghost
        style={{ marginTop: 0, marginInline: -16 }}
        items={[
          {
            key: "manage",
            label: <Typography.Text strong>Kelola</Typography.Text>,
            children: (
              <>
                <PlateQRManage walletId={v.id} active={v.qr_active} />
                <Divider plain orientation="left">
                  Kartu ({active} dari {v.max_cards} aktif)
                </Divider>
                <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
                  {v.role === "owner"
                    ? "Kartu hilang? Tekan Blokir supaya tidak bisa dipakai orang lain."
                    : "Kartu hilang? Minta pemilik saldo memblokirnya."}
                </Typography.Paragraph>
                {v.cards.length === 0 ? (
                  <Typography.Text type="secondary">Belum ada kartu. Punya kartu? Hubungkan dari app Park-On dengan menempelkannya ke HP.</Typography.Text>
                ) : (
                  <List
                    size="small"
                    dataSource={v.cards}
                    renderItem={(c) => (
                      <List.Item
                        actions={
                          c.status === "assigned" && v.role === "owner"
                            ? [
                                <Popconfirm
                                  key="block"
                                  title="Blokir kartu ini?"
                                  description="Kartu yang diblokir tidak bisa dipakai lagi. Saldo tetap aman."
                                  okText="Blokir"
                                  cancelText="Batal"
                                  okButtonProps={{ danger: true }}
                                  onConfirm={() => block.mutateAsync(c.id).catch(() => undefined)}
                                >
                                  <Button danger loading={block.isPending && block.variables === c.id}>
                                    Blokir
                                  </Button>
                                </Popconfirm>,
                              ]
                            : []
                        }
                      >
                        <List.Item.Meta
                          title={<span className="mono" style={{ fontSize: 18 }}>•••• {c.uid_suffix}</span>}
                          description={c.assigned_at ? `Didaftarkan ${dayjs(c.assigned_at).format("D MMM YYYY")}` : undefined}
                        />
                        <Tag color={CARD_STATUS[c.status].color}>{CARD_STATUS[c.status].text}</Tag>
                      </List.Item>
                    )}
                  />
                )}
                <LeaveWallet wallet={v} />
              </>
            ),
          },
        ]}
      />
      <TopupModal open={topup} wallet={v} onClose={() => setTopup(false)} />
    </BalanceCard>
  );
}
