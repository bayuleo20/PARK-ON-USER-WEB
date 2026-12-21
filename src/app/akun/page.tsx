import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { Account } from "./Account";

export const metadata: Metadata = { title: "Akun kendaraan" };

export default function AccountPage() {
  return (
    <Shell title="Akun kendaraan" back="/">
      <Account />
    </Shell>
  );
}
