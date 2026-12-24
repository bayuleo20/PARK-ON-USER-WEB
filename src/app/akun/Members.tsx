"use client";

import { CopyOutlined, RightOutlined, ShareAltOutlined, UsergroupAddOutlined } from "@ant-design/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Flex, List, Modal, Popconfirm, Spin } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { api, unwrap, type Schemas } from "@/api/client";
import type { paths } from "@/api/schema";
import { JoinedHero } from "@/components/JoinedHero";
import { Note } from "@/components/Note";
import { ParkingHeader } from "@/components/ParkingScene";
import { PlateView } from "@/components/PlateInput";
import { Ticket } from "@/components/TicketCard";
import { copyText } from "@/lib/copyText";
import { formatPlate } from "@/lib/format";
import { invitationMessage } from "@/lib/invitation";

type Wallet = Schemas["UserWallet"];
type Member = Wallet["members"][number];
type InvitationCode = paths["/v1/user/wallets/{id}/invitations"]["post"]["responses"][201]["content"]["application/json"];

const POLL_MS = 5000;

function Avatar({ member, size = 44 }: { member: Member; size?: number }) {
  return (
    <span aria-hidden className={member.role === "owner" ? "avatar avatar-owner" : "avatar"} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {member.email.charAt(0).toUpperCase()}
    </span>
  );
}

/**
 * Baris anggota di kartu kendaraan. Selama belum ada anggota lain, ketukan langsung membuat undangan tanpa lewat
 * daftar yang isinya satu orang. Pemilik mengundang dan mengeluarkan; anggota hanya melihat.
 */
export function MembersRow({ wallet: w }: { wallet: Wallet }) {
  const { message } = App.useApp();
  const [open, setOpen] = useState(false);
  const owner = w.role === "owner";
  const alone = w.members.length < 2;

  const invite = useMutation({
    mutationFn: () => unwrap(api.POST("/v1/user/wallets/{id}/invitations", { params: { path: { id: w.id } } })),
    onSuccess: () => setOpen(false),
    onError: (e) => message.error(e.message),
  });

  if (alone && !owner) return null;
  return (
    <>
      <button type="button" className="members-row" disabled={invite.isPending} onClick={() => (alone ? invite.mutate() : setOpen(true))}>
        {alone ? (
          <UsergroupAddOutlined style={{ fontSize: 26, color: "var(--link)" }} />
        ) : (
          <span className="avatars">
            {w.members.slice(0, 3).map((m) => (
              <Avatar key={m.id} member={m} size={36} />
            ))}
          </span>
        )}
        <strong style={{ flex: 1 }}>{alone ? "Tambah anggota" : `${w.members.length} anggota`}</strong>
        {invite.isPending ? <Spin size="small" /> : <RightOutlined style={{ color: "var(--muted)" }} />}
      </button>
      <Modal open={open} title="Anggota" footer={null} centered destroyOnHidden onCancel={() => setOpen(false)}>
        <MemberList wallet={w} inviting={invite.isPending} onInvite={() => invite.mutate()} />
      </Modal>
      <Modal
        open={!!invite.data}
        title="Tambah anggota"
        footer={null}
        centered
        destroyOnHidden
        onCancel={() => invite.reset()}
        styles={{ content: { background: "var(--page)", padding: 16 }, header: { background: "none" } }}
      >
        {invite.data && <Invitation wallet={w} invitation={invite.data} onDone={() => invite.reset()} />}
      </Modal>
    </>
  );
}

/** Email panjang turun baris di depan @, bukan di tengah kata. */
function Email({ value }: { value: string }) {
  const [name, domain] = value.split("@");
  return (
    <span style={{ overflowWrap: "anywhere" }}>
      {name}
      <wbr />
      {domain && `@${domain}`}
    </span>
  );
}

function MemberList({ wallet: w, inviting, onInvite }: { wallet: Wallet; inviting: boolean; onInvite: () => void }) {
  const owner = w.role === "owner";
  const remove = useRemoveMember(w);
  return (
    <Flex vertical gap={16}>
      <PlateView plate={formatPlate(w.plate_no)} />
      <p style={{ margin: 0, textAlign: "center" }}>Satu saldo dipakai bersama. Setiap anggota punya QR kendaraan sendiri.</p>
      <List
        dataSource={w.members}
        renderItem={(m) => (
          <List.Item
            actions={
              owner && !m.is_you
                ? [
                    <Popconfirm
                      key="remove"
                      title={`Keluarkan ${m.email}?`}
                      description="QR kendaraan milik orang ini langsung tidak berlaku. Saldo tidak berubah."
                      okText="Keluarkan"
                      cancelText="Batal"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => remove.mutateAsync(m.id).catch(() => undefined)}
                    >
                      <Button type="text" danger loading={remove.isPending && remove.variables === m.id} style={{ paddingInline: 8 }}>
                        Keluarkan
                      </Button>
                    </Popconfirm>,
                  ]
                : []
            }
          >
            <List.Item.Meta
              avatar={<Avatar member={m} />}
              title={m.is_you ? "Anda" : <Email value={m.email} />}
              description={m.role === "owner" ? "Pemilik saldo" : "Anggota"}
            />
          </List.Item>
        )}
      />
      {owner &&
        (w.members.length < w.max_members ? (
          <Button type="primary" size="large" block icon={<UsergroupAddOutlined />} loading={inviting} onClick={onInvite}>
            Tambah anggota
          </Button>
        ) : (
          <Note center>Sudah penuh, paling banyak {w.max_members} orang.</Note>
        ))}
    </Flex>
  );
}

/** Kode undangan baru. Selama terbuka, akun dicek berkala supaya pemilik langsung tahu undangannya sudah dipakai. */
function Invitation({ wallet: w, invitation, onDone }: { wallet: Wallet; invitation: InvitationCode; onDone: () => void }) {
  const { message } = App.useApp();
  const [before] = useState(() => new Set(w.members.map((m) => m.id)));
  const joined = w.members.find((m) => !before.has(m.id));
  useQuery({
    queryKey: ["user-me"],
    queryFn: () => unwrap(api.GET("/v1/user/me")),
    refetchInterval: joined ? false : POLL_MS,
  });
  const plate = formatPlate(w.plate_no);
  const until = dayjs(invitation.expires_at).format("D MMMM YYYY [pukul] HH.mm");

  if (joined) {
    return (
      <Flex vertical gap={20} style={{ paddingTop: 16 }}>
        <JoinedHero title="Anggota bertambah" text={`${joined.email} sekarang bisa memakai saldo ${plate}.`} />
        <Flex justify="center" gap={6} wrap>
          {w.members.map((m) => (
            <Avatar key={m.id} member={m} size={52} />
          ))}
        </Flex>
        <Button type="primary" size="large" block onClick={onDone}>
          Selesai
        </Button>
      </Flex>
    );
  }

  async function send() {
    const text = invitationMessage({ origin: window.location.origin, plate, code: invitation.code, until });
    // Menu bagikan hanya ada di HTTPS; selain itu buka WhatsApp dengan pesan yang sama.
    if (!navigator.share) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
      return;
    }
    try {
      await navigator.share({ text });
    } catch (e) {
      // AbortError = pengguna menutup menu bagikan.
      if ((e as Error).name !== "AbortError") message.error("Tidak bisa dibagikan dari HP ini. Salin kodenya saja.");
    }
  }

  async function copy() {
    if (await copyText(invitation.code)) message.success("Kode disalin.");
    else message.error("Kode tidak bisa disalin. Tulis kodenya secara manual.");
  }

  return (
    <Flex vertical gap={12}>
      <Ticket
        wide
        head={<ParkingHeader title="Undangan" note="Pakai saldo bersama" vehicle={w.vehicle_type} />}
        bottom={
          <div style={{ padding: "4px 16px 20px", textAlign: "center" }}>
            Kode undangan
            <div className="invite-code">{invitation.code}</div>
            <span style={{ fontSize: 14 }}>Untuk 1 orang, sampai {until}</span>
          </div>
        }
      >
        <PlateView plate={plate} />
      </Ticket>
      <Button type="primary" size="large" block icon={<ShareAltOutlined />} onClick={send}>
        Kirim undangan
      </Button>
      <Button size="large" block icon={<CopyOutlined />} onClick={copy}>
        Salin kode
      </Button>
      <Note style={{ marginTop: 0 }}>Kirim hanya ke orang yang Anda percaya, karena kode ini membuka saldo Anda.</Note>
    </Flex>
  );
}

function useRemoveMember(w: Wallet) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  return useMutation({
    mutationFn: (memberId: string) =>
      unwrap(api.DELETE("/v1/user/wallets/{id}/members/{member_id}", { params: { path: { id: w.id, member_id: memberId } } })),
    onSuccess: (_, memberId) => {
      message.success(memberId === w.member_id ? `${formatPlate(w.plate_no)} tidak ada lagi di akun Anda.` : "Anggota dikeluarkan. QR miliknya tidak berlaku lagi.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });
}

/** Pemilik menghapus kendaraannya, anggota keluar dari saldo bersama. Ada di bagian Kelola. */
export function LeaveWallet({ wallet: w }: { wallet: Wallet }) {
  const owner = w.role === "owner";
  const remove = useRemoveMember(w);
  return (
    <Popconfirm
      title={owner ? "Hapus kendaraan ini?" : "Keluar dari saldo ini?"}
      description={
        owner ? "Hanya bisa jika saldonya kosong dan tidak sedang dipakai." : "QR Anda langsung tidak berlaku. Untuk bergabung lagi, Anda perlu undangan baru."
      }
      okText={owner ? "Hapus" : "Keluar"}
      cancelText="Batal"
      okButtonProps={{ danger: true }}
      onConfirm={() => remove.mutateAsync(w.member_id).catch(() => undefined)}
    >
      <Button block type="text" danger style={{ marginTop: 8 }}>
        {owner ? "Hapus kendaraan ini" : "Keluar dari saldo ini"}
      </Button>
    </Popconfirm>
  );
}
