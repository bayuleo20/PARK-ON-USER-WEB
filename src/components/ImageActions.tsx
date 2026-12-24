"use client";

import { DownloadOutlined, ShareAltOutlined } from "@ant-design/icons";
import { App, Button } from "antd";
import { useEffect, useState } from "react";

function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/**
 * Unduh dan Bagikan gambar, berdampingan seperti di app. Bagikan hanya tampil kalau browser bisa membagikan file
 * (butuh HTTPS); kalau tidak, tombol Unduh memenuhi lebar.
 */
export function ImageActions({ name, draw, disabled }: { name: string; draw: () => Promise<Blob>; disabled?: boolean }) {
  const { message } = App.useApp();
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    const probe = new File([""], "x.png", { type: "image/png" });
    setCanShare(Boolean(navigator.canShare?.({ files: [probe] })));
  }, []);

  async function run(act: (blob: Blob) => unknown) {
    try {
      await act(await draw());
    } catch (e) {
      // AbortError = pengguna menutup menu bagikan.
      if ((e as Error).name !== "AbortError") message.error("Gambar tidak bisa dibuat. Coba lagi, atau ambil tangkapan layar.");
    }
  }

  return (
    <>
      <Button size="large" icon={<DownloadOutlined />} disabled={disabled} onClick={() => run((b) => save(b, `${name}.png`))}>
        Unduh
      </Button>
      {canShare && (
        <Button
          type="primary"
          size="large"
          icon={<ShareAltOutlined />}
          disabled={disabled}
          onClick={() => run((b) => navigator.share({ files: [new File([b], `${name}.png`, { type: "image/png" })] }))}
        >
          Bagikan
        </Button>
      )}
    </>
  );
}
