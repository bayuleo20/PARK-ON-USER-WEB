import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Shell } from "@/components/Shell";
import { REFRESH_COOKIE } from "@/lib/server/session";
import { Join } from "./Join";

export const metadata: Metadata = { title: "Gabung saldo bersama" };

export default async function JoinPage() {
  const loggedIn = Boolean((await cookies()).get(REFRESH_COOKIE)?.value);
  return (
    <Shell title="Gabung saldo bersama" back={loggedIn ? "/akun" : "/"}>
      <Join loggedIn={loggedIn} />
    </Shell>
  );
}
