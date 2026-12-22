"use client";

import { WhatsAppOutlined } from "@ant-design/icons";
import { Button, Card, Collapse, Typography } from "antd";
import { Shell } from "@/components/Shell";
import { whatsappLink } from "@/lib/support";

/** Pertanyaan umum. Isinya mengikuti aturan produk di AGENTS.md; ubah bersama jika aturan berubah. */
const FAQ = [
  {
    q: "Bagaimana cara memakai karcis?",
    a: "Tunjukkan QR karcis ke petugas parkir saat masuk. Saat keluar, tunjukkan QR yang sama lagi. Karcis hanya berlaku untuk plat yang tertulis dan di tanggal yang dipilih.",
  },
  {
    q: "Kenapa wajib checkout (menunjukkan QR lagi) saat keluar?",
    a: "Supaya parkir Anda tercatat selesai. Jika tidak, karcis tidak bisa dipakai lagi di lokasi lain, dan pemilik kartu ditagih lagi di lokasi parkir berikutnya.",
  },
  {
    q: "Sinyal di lokasi parkir lemah. Apakah karcis tetap bisa ditunjukkan?",
    a: "QR karcis langsung tampil tanpa menunggu pengecekan ke server. Jika sama sekali tidak ada sinyal, halaman mungkin tidak bisa dibuka. Untuk berjaga-jaga, tekan Simpan gambar di halaman karcis setelah membeli, lalu tunjukkan gambar itu dari galeri.",
  },
  {
    q: "Saya salah mengetik plat di karcis.",
    a: "Karcis tidak bisa diubah atau diterbitkan ulang. Hubungi CS Park-On untuk dibantu.",
  },
  {
    q: "Di mana nomor kartu saya?",
    a: "Nomor kartu hanya diperlukan jika Anda tidak punya QR. Pakai 4 karakter terakhirnya. Jika tidak tahu, tanyakan ke petugas parkir, atau tempelkan kartu ke HP lewat app Park-On.",
  },
  {
    q: "Kartu saya hilang.",
    a: "Jika kartu sudah terhubung ke akun, masuk lalu blokir kartu itu di bagian Kelola. Saldo tetap aman di akun. Jika belum terhubung, hubungi CS Park-On.",
  },
  {
    q: "Bagaimana cara parkir tanpa kartu?",
    a: "Buat akun dengan email, tambah kendaraan, lalu isi saldo. Di lokasi parkir, tunjukkan QR kendaraan dari HP atau yang Anda cetak sendiri.",
  },
  {
    q: "Satu kendaraan dipakai beberapa orang. Bagaimana saldonya?",
    a: "Setiap akun punya saldo sendiri untuk plat yang sama. Kalau mau memakai satu saldo bersama, buka Kelola lalu undang orang itu. Masing-masing punya QR sendiri.",
  },
  {
    q: "Bisa dapat kartu dari web ini?",
    a: "Belum. Kartu didapat di petugas parkir Park-On atau merchant terdaftar. Setelah itu kartu bisa dihubungkan ke akun lewat app Park-On.",
  },
];

export default function HelpPage() {
  const wa = whatsappLink("Halo CS Park-On, saya butuh bantuan.");
  return (
    <Shell title="Bantuan" back="/">
      <Card style={{ marginBottom: 16 }}>
        <Typography.Paragraph style={{ marginTop: 0 }}>
          Ada kendala dengan karcis, saldo, atau pembayaran? Hubungi CS Park-On.
        </Typography.Paragraph>
        {wa ? (
          <Button type="primary" size="large" block icon={<WhatsAppOutlined />} href={wa} target="_blank" rel="noopener noreferrer">
            Chat CS lewat WhatsApp
          </Button>
        ) : (
          <Typography.Text strong>Sementara ini, tanyakan langsung ke petugas parkir Park-On di lokasi.</Typography.Text>
        )}
      </Card>
      <Typography.Title level={4}>Pertanyaan umum</Typography.Title>
      <Collapse
        size="large"
        style={{ background: "#fff" }}
        items={FAQ.map((f, i) => ({ key: i, label: <Typography.Text strong>{f.q}</Typography.Text>, children: <p style={{ margin: 0 }}>{f.a}</p> }))}
      />
    </Shell>
  );
}
