"use client";

import { PlusCircleOutlined, WalletOutlined } from "@ant-design/icons";
import { Flex } from "antd";
import { MenuItem } from "@/components/MenuItem";
import { CheckoutNotice } from "@/components/CheckoutNotice";
import { Note } from "@/components/Note";
import { Shell } from "@/components/Shell";

/** Cek dan isi saldo tanpa akun. */
export default function CardOwnerPage() {
  return (
    <Shell title="Kartu atau QR Park-On" back="/">
      <Flex vertical gap={12}>
        <MenuItem href="/saldo" icon={<WalletOutlined />} title="Cek saldo" text="Scan atau unggah QR kendaraan." />
        <MenuItem href="/isi-saldo" icon={<PlusCircleOutlined />} title="Isi saldo" text="Tambah saldo parkir kendaraan Anda." />
      </Flex>
      <div style={{ marginTop: 16 }}>
        <CheckoutNotice kind="balance" />
      </div>
      <Note>
        Belum punya kartu? Daftar di petugas parkir Park-On atau merchant terdaftar, atau buat akun di web ini dan parkir pakai QR.
      </Note>
    </Shell>
  );
}
