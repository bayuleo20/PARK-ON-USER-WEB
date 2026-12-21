"use client";

import { PlusCircleOutlined, QrcodeOutlined, WalletOutlined } from "@ant-design/icons";
import { Flex } from "antd";
import { MenuItem } from "@/components/MenuItem";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { Note } from "@/components/Note";
import { Shell } from "@/components/Shell";

/** Menu untuk pemilik kendaraan berkartu Park-On. */
export default function CardOwnerPage() {
  return (
    <Shell title="Kartu Park-On" back="/">
      <Flex vertical gap={12}>
        <MenuItem href="/saldo" icon={<WalletOutlined />} title="Cek saldo" text="Pakai plat nomor dan nomor kartu." />
        <MenuItem href="/isi-saldo" icon={<PlusCircleOutlined />} title="Isi saldo" text="Tambah saldo parkir kendaraan Anda." />
        <MenuItem
          href="/akun"
          icon={<QrcodeOutlined />}
          title="QR kendaraan dan akun"
          text="Masuk dengan nomor HP pemilik. Bisa parkir pakai QR di HP tanpa kartu."
        />
      </Flex>
      <div style={{ marginTop: 16 }}>
        <CheckoutNotice kind="balance" />
      </div>
      <Note>
        Belum punya kartu? Daftarkan kendaraan ke petugas parkir Park-On atau merchant terdaftar. Pendaftaran tidak bisa lewat web
        ini.
      </Note>
    </Shell>
  );
}
