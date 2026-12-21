"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Divider, Flex, List, Popconfirm, Statistic, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import { formatPlate, VEHICLE_LABEL } from "@/lib/format";
import { PlateQR } from "./PlateQR";
import { TopupModal } from "./TopupModal";

type Vehicle = Schemas["OwnedVehicle"];

const CARD_STATUS: Record<Vehicle["cards"][number]["status"], { color: string; text: string }> = {
  assigned: { color: "green", text: "Aktif" },
  blocked: { color: "red", text: "Diblokir" },
  lost: { color: "red", text: "Hilang" },
};

/** Satu kendaraan milik pemilik: saldo, kartu (maks `max_cards`), dan QR plat. */
export function VehicleCard({ vehicle: v }: { vehicle: Vehicle }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const [topup, setTopup] = useState(false);

  const block = useMutation({
    mutationFn: (cardId: string) =>
      unwrap(api.POST("/v1/user/vehicles/{id}/cards/{card_id}/block", { params: { path: { id: v.id, card_id: cardId } } })),
    onSuccess: () => {
      message.success("Kartu diblokir. Kartu itu tidak bisa dipakai lagi.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  const active = v.cards.filter((c) => c.status === "assigned").length;

  return (
    <Card
      title={
        <span>
          <span className="mono">{formatPlate(v.plate_no)}</span>{" "}
          <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
            {VEHICLE_LABEL[v.vehicle_type]}
          </Typography.Text>
        </span>
      }
    >
      <Flex justify="space-between" align="end">
        <Statistic title="Saldo parkir" value={v.balance} prefix="Rp" groupSeparator="." />
        <Button type="primary" onClick={() => setTopup(true)}>
          Isi saldo
        </Button>
      </Flex>

      <Divider orientation="left" plain>
        QR plat
      </Divider>
      <PlateQR vehicleId={v.id} plateNo={v.plate_no} active={v.qr_active} />

      <Divider orientation="left" plain>
        Kartu ({active} dari {v.max_cards} aktif)
      </Divider>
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
                        <Button size="small" danger loading={block.isPending && block.variables === c.id}>
                          Blokir
                        </Button>
                      </Popconfirm>,
                    ]
                  : []
              }
            >
              <List.Item.Meta
                title={<span className="mono">•••• {c.uid_suffix}</span>}
                description={c.assigned_at ? `Didaftarkan ${dayjs(c.assigned_at).format("D MMM YYYY")}` : undefined}
              />
              <Tag color={CARD_STATUS[c.status].color}>{CARD_STATUS[c.status].text}</Tag>
            </List.Item>
          )}
        />
      )}
      <TopupModal open={topup} vehicle={v} onClose={() => setTopup(false)} />
    </Card>
  );
}
