import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { BuyTicketForm } from "./BuyTicketForm";

export const metadata: Metadata = { title: "Beli karcis" };

export default function BuyTicketPage() {
  return (
    <Shell title="Beli karcis harian" back="/">
      <BuyTicketForm />
    </Shell>
  );
}
