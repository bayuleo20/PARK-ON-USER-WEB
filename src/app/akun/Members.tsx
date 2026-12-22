"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { App, Button, Divider, List, Modal, Popconfirm, Typography } from "antd";
import dayjs from "dayjs";
import { api, unwrap, type Schemas } from "@/api/client";
import { Note } from "@/components/Note";
import { formatPlate } from "@/lib/format";

/** Siapa saja yang memakai saldo ini. Pemilik mengundang dan mengeluarkan; anggota hanya bisa keluar. */
export function Members({ wallet: w }: { wallet: Schemas["UserWallet"] }) {
  const qc = useQueryClient();
  const { message } = App.useApp();
  const owner = w.role === "owner";
  const plate = formatPlate(w.plate_no);

  const invite = useMutation({
    mutationFn: () => unwrap(api.POST("/v1/user/wallets/{id}/invitations", { params: { path: { id: w.id } } })),
    onError: (e) => message.error(e.message),
  });
  const remove = useMutation({
    mutationFn: (memberId: string) =>
      unwrap(api.DELETE("/v1/user/wallets/{id}/members/{member_id}", { params: { path: { id: w.id, member_id: memberId } } })),
    onSuccess: (_, memberId) => {
      message.success(memberId === w.member_id ? `${plate} tidak ada lagi di akun Anda.` : "Anggota dikeluarkan. QR miliknya tidak berlaku lagi.");
      qc.invalidateQueries({ queryKey: ["user-me"] });
    },
    onError: (e) => message.error(e.message),
  });

  return (
    <>
      <Divider plain orientation="left">
        Pemakai saldo ({w.members.length} dari {w.max_members})
      </Divider>
      <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
        Semua orang di daftar ini parkir memakai saldo yang sama, dengan QR masing-masing.
      </Typography.Paragraph>
      <List
        size="small"
        dataSource={w.members}
        renderItem={(m) => (
          <List.Item
            actions={
              owner && !m.is_you
                ? [
                    <Popconfirm
                      key="remove"
                      title={`Keluarkan ${m.email}?`}
                      description="QR milik orang ini langsung tidak berlaku. Saldo tidak berubah."
                      okText="Keluarkan"
                      cancelText="Batal"
                      onConfirm={() => remove.mutateAsync(m.id).catch(() => undefined)}
                    >
                      <Button loading={remove.isPending && remove.variables === m.id}>Keluarkan</Button>
                    </Popconfirm>,
                  ]
                : []
            }
          >
            <List.Item.Meta title={m.is_you ? "Anda" : m.email} description={m.role === "owner" ? "Pemilik saldo" : "Anggota"} />
          </List.Item>
        )}
      />
      {owner && w.members.length < w.max_members && (
        <Button block loading={invite.isPending} onClick={() => invite.mutate()}>
          Undang orang lain
        </Button>
      )}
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
      <Modal open={!!invite.data} title={`Undangan untuk ${plate}`} footer={null} centered onCancel={() => invite.reset()}>
        {invite.data && (
          <>
            <Typography.Title level={2} className="mono" copyable style={{ textAlign: "center" }}>
              {invite.data.code}
            </Typography.Title>
            <Typography.Paragraph>
              Berlaku untuk satu orang, sampai {dayjs(invite.data.expires_at).format("D MMM YYYY HH.mm")}. Orang itu masuk ke akunnya, lalu
              pilih Pakai kode undangan.
            </Typography.Paragraph>
            <Note>Kirim hanya ke orang yang Anda percaya: ia bisa parkir memakai saldo ini. Anda bisa mengeluarkannya kapan saja.</Note>
          </>
        )}
      </Modal>
    </>
  );
}
