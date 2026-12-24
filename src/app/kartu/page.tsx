import { redirect } from "next/navigation";

/** Dulu halaman pilihan cek atau isi saldo. Sekarang keduanya ada di beranda; alamat lama tetap dilayani. */
export default function CardOwnerPage() {
  redirect("/");
}
