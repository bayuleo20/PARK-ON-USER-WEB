import type { Metadata } from "next";
import { Suspense } from "react";
import { Shell } from "@/components/Shell";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Masuk" };

export default function LoginPage() {
  return (
    <Shell title="Masuk dengan nomor HP" back="/">
      <Suspense>
        <LoginForm />
      </Suspense>
    </Shell>
  );
}
