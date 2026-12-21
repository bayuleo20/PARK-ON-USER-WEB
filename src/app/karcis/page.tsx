import type { Metadata } from "next";
import { Shell } from "@/components/Shell";
import { DigitalTicket } from "./DigitalTicket";

export const metadata: Metadata = { title: "Karcis parkir" };

export default function TicketPage() {
  return (
    <Shell title="Karcis parkir" back="/">
      <DigitalTicket />
    </Shell>
  );
}
