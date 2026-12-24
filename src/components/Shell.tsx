"use client";

import { ArrowLeftOutlined, UserOutlined } from "@ant-design/icons";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Brand } from "./Brand";

const TitleContext = createContext<(title: string | null) => void>(() => {});

/** Ganti judul halaman selama komponen ini tampil, mis. "Isi saldo" di dalam Cek saldo. */
export function useTitle(title: string) {
  const set = useContext(TitleContext);
  useEffect(() => {
    set(title);
    return () => set(null);
  }, [set, title]);
}

/** Kerangka halaman: kepala biru dengan logo atau judul, isi selebar HP, dan bantuan di bawah. `hero` memenuhi lebar layar. */
export function Shell({ title, back, hero, children }: { title?: string; back?: string; hero?: ReactNode; children: ReactNode }) {
  const [override, setOverride] = useState<string | null>(null);
  const link = { color: "#fff", fontWeight: 600, gap: 6, padding: "0 8px" };
  return (
    <TitleContext.Provider value={setOverride}>
      <header style={{ background: "var(--bar)", color: "#fff", padding: "4px 8px" }}>
        <div className="wrap" style={{ display: "flex", alignItems: "center" }}>
          {back && (
            <Link href={back} aria-label="Kembali" className="tap" style={{ color: "#fff", fontSize: 20 }}>
              <ArrowLeftOutlined />
            </Link>
          )}
          {title ? (
            <h1 style={{ flex: 1, margin: 0, fontSize: 20, lineHeight: 1.3 }}>{override ?? title}</h1>
          ) : (
            <Link href="/" aria-label="Beranda Park-On" className="tap" style={{ marginLeft: 8, marginRight: "auto" }}>
              <Brand height={26} />
            </Link>
          )}
          <Link href="/akun" className="tap" style={link}>
            <UserOutlined /> Akun
          </Link>
        </div>
      </header>
      {hero}
      <main className="wrap" style={{ padding: "20px 16px 24px" }}>
        {children}
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <Link href="/bantuan" className="tap" style={{ color: "var(--link)", fontWeight: 600, padding: "0 16px" }}>
            Bantuan
          </Link>
        </div>
      </main>
    </TitleContext.Provider>
  );
}
