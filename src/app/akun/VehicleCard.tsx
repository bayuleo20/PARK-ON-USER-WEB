"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Collapse, Divider, Flex, List, Popconfirm, Statistic, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { formatPlate, VEHICLE_LABEL } from "@/lib/format";
import { PlateQRButton, PlateQRManage } from "./PlateQR";
import { TopupModal } from "./TopupModal";

type Vehicle = Schemas["OwnedVehicle"];

const CARD_STATUS: Record<Vehicle["cards"][number]["status"], { color: string; text: string }> = {
  assigned: { color: "green", text: "Aktif" },
  blocked: { color: "red", text: "Diblokir" },
  lost: { color: "red", text: "Hilang" },
};

/**
 * Satu kendaraan milik pemilik. Yang sering dipakai (saldo, QR, isi saldo) tampil besar;
 * yang jarang dan berisiko (ganti/matikan QR, blokir kartu) disimpan di "Kelola kartu dan QR".
 */
export function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const [topup, setTopup] = useState(false);

  const block = useMutation({
    mutationFn: (cardId: string) =>
      unwrap(api.POST("/v1/user/vehicles/{id}/cards/{card_id}/block", { params: { path: { id: v.id, card_id: cardId } } })),
    onSuccess: () => {
      message.success("Kartu diblokir dan tidak bisa dipakai lagi. Saldo tetap aman di plat.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  const active = v.cards.filter((c) => c.status === "assigned").length;

  return (
    <Card
      title={
        <span>
          <span className="mono" style={{ fontSize: 22 }}>{formatPlate(v.plate_no)}</span>{" "}
          <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
            {VEHICLE_LABEL[v.vehicle_type]}
          </Typography.Text>
        </span>
      }
    >
      <Statistic title="Saldo parkir" value={v.balance} prefix="Rp" groupSeparator="." valueStyle={{ fontSize: 36, fontWeight: 700 }} />
      <Flex gap={8} style={{ marginTop: 12 }}>
        <div style={{ flex: 1 }}>
          <PlateQRButton vehicleId={v.id} plateNo={v.plate_no} active={v.qr_active} />
        </div>
        <Button size="large" style={{ flex: 1 }} type={v.qr_active ? "default" : "primary"} onClick={() => setTopup(true)}>
          Isi saldo
        </Button>
      </Flex>

      <Collapse
        ghost
        style={{ marginTop: 12, marginInline: -16 }}
        items={[
          {
            key: "manage",
            label: <Typography.Text strong>Kelola kartu dan QR</Typography.Text>,
            children: (
              <>
                <PlateQRManage vehicleId={v.id} active={v.qr_active} />
                <Divider plain orientation="left">
                  Kartu ({active} dari {v.max_cards} aktif)
                </Divider>
                <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
                  Kartu hilang? Tekan Blokir supaya tidak bisa dipakai orang lain.
                </Typography.Paragraph>
                {v.cards.length === 0 ? (
                  <Typography.Text type="secondary">Belum ada kartu. Kartu didaftarkan di petugas parkir.</Typography.Text>
                ) : (
                  <List
                    size="small"
                    dataSource={v.cards}
                    renderItem={(c) => (
                      <List.Item
                        actions={
                          c.status === "assigned"
                            ? [
                                <Popconfirm
                                  key="block"
                                  title="Blokir kartu ini?"
                                  description="Kartu yang diblokir tidak bisa dipakai lagi. Saldo tetap aman di plat."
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
              </>
            ),
          },
        ]}
      />
      <TopupModal open={topup} vehicle={v} onClose={() => setTopup(false)} />
    </Card>
  );
}
