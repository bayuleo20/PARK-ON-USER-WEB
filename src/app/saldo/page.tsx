import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { BalanceForm } from "./BalanceForm";

export const metadata: Metadata = { title: "Cek saldo" };

export default function BalancePage() {
  return (
    <Shell title="Cek saldo" back="/kartu">
      <BalanceForm />
    </Shell>
  );
}
