"use client";

import { PictureOutlined, QrcodeOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Modal } from "antd";
import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

const SCAN_MS = 150;
/** Sisi terpanjang gambar saat dibaca. Foto HP dikecilkan supaya HP murah tidak macet. */
const MAX_SIDE = 1200;

/** Baca QR dari gambar atau video. Null jika tidak ada QR. */
function decode(source: CanvasImageSource, width: number, height: number, maxSide: number): string | null {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g || !canvas.width || !canvas.height) return null;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(g.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data || null;
}

async function decodeFile(file: File): Promise<string> {
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
  } catch {
    throw new Error("Gambar tidak bisa dibuka. Pilih gambar lain.");
  } finally {
    URL.revokeObjectURL(image.src);
  }
  // QR kecil di foto besar kadang hanya terbaca di ukuran tertentu.
  for (const side of [MAX_SIDE, 600, 2400]) {
    const text = decode(image, image.naturalWidth, image.naturalHeight, side);
    if (text) return text;
  }
  throw new Error("Tidak ada QR yang terbaca di gambar ini. Pilih gambar yang lebih jelas.");
}

/** Tombol scan dengan kamera dan unggah gambar QR. Gambar dibaca di HP, tidak dikirim ke server. */
export function QrReader({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const photo = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function read(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setError(null);
    try {
      onText(await decodeFile(file));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function scan() {
    setError(null);
    // Browser hanya memberi kamera langsung di HTTPS. Selain itu pakai foto dari aplikasi kamera.
    if (window.isSecureContext) setScanning(true);
    else photo.current?.click();
  }

  return (
    <Flex vertical gap={12}>
      <Button type="primary" size="large" block icon={<QrcodeOutlined />} disabled={disabled} onClick={scan}>
        Scan QR kendaraan
      </Button>
      <Button size="large" block icon={<PictureOutlined />} disabled={disabled} onClick={() => gallery.current?.click()}>
        Pilih gambar QR
      </Button>
      <input ref={photo} type="file" accept="image/*" capture="environment" hidden aria-label="Foto QR" onChange={(e) => read(e.target)} />
      <input ref={gallery} type="file" accept="image/*" hidden aria-label="Gambar QR" onChange={(e) => read(e.target)} />
      {error && <Alert type="error" showIcon message={error} />}
      <Modal open={scanning} title="Scan QR kendaraan" footer={null} centered destroyOnHidden onCancel={() => setScanning(false)}>
        <Camera
          onText={(t) => {
            setScanning(false);
            onText(t);
          }}
        />
      </Modal>
    </Flex>
  );
}

function Camera({ onText }: { onText: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const found = useRef(onText);
  useEffect(() => {
    found.current = onText;
  }, [onText]);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let closed = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const v = video.current;
        if (closed || !v) return stream.getTracks().forEach((t) => t.stop());
        v.srcObject = stream;
        await v.play();
        if (closed) return;
        timer = setInterval(() => {
          const text = decode(v, v.videoWidth, v.videoHeight, 640);
          if (!text) return;
          clearInterval(timer);
          found.current(text);
        }, SCAN_MS);
      } catch {
        if (!closed) setFailed(true);
      }
    })();
    return () => {
      closed = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (failed) {
    return (
      <Alert
        type="warning"
        showIcon
        message="Kamera tidak bisa dibuka"
        description="Izinkan kamera untuk halaman ini, atau tutup lalu tekan Pilih gambar QR."
      />
    );
  }
  return <video ref={video} playsInline muted style={{ width: "100%", borderRadius: 12, background: "#000", minHeight: 240 }} />;
}
