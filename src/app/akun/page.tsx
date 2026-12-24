import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { Account } from "./Account";

export const metadata: Metadata = { title: "Kendaraan saya" };

export default function AccountPage() {
  return (
    <Shell title="Kendaraan saya" back="/">
      <Account />
    </Shell>
  );
}
