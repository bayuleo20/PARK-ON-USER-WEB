import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { TopupForm } from "./TopupForm";

export const metadata: Metadata = { title: "Isi saldo" };

export default function TopupPage() {
  return (
    <Shell title="Isi saldo" back="/kartu">
      <TopupForm />
    </Shell>
  );
}
