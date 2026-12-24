import logoPutih from "@/assets/logo-putih.png";
import { VEHICLE_LABEL, type VehicleType } from "@/lib/format";
import { readQris } from "@/lib/qris";
import { BUILDINGS, QRIS_LOGO_PATH, VEHICLE_PATH } from "@/lib/shapes";
import { BRAND } from "@/lib/theme";

/** Gambar PNG untuk diunduh atau dibagikan. Bentuknya sama dengan kartu di layar. */

const TITLE = "'Plus Jakarta Sans Variable', sans-serif";
const BODY = "'Inter Variable', sans-serif";
const W = 1080;
/** Jarak kartu ke tepi gambar. */
const M = 48;

function start(height: number, background: string): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const out = document.createElement("canvas");
  out.width = W;
  out.height = height;
  const g = out.getContext("2d")!;
  g.fillStyle = background;
  g.fillRect(0, 0, W, height);
  return [out, g];
}

function finish(out: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, fail) => out.toBlob((b) => (b ? ok(b) : fail(new Error("toBlob"))), "image/png"));
}

function qrOf(box: HTMLElement | null): HTMLCanvasElement {
  const qr = box?.querySelector("canvas");
  if (!qr) throw new Error("QR belum tampil");
  return qr;
}

function drawPath(g: CanvasRenderingContext2D, path: string, x: number, y: number, scale: number, color: string) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = color;
  g.fill(new Path2D(path));
  g.restore();
}

function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left", maxWidth?: number) {
  g.font = font;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(s, x, y, maxWidth);
}

export type ParkingImage = { title: string; note: string; plate: string; type?: VehicleType; fields?: [string, string][] };

/** Karcis atau QR kendaraan. `box` memuat kanvas QR yang sedang tampil. */
export async function parkingImage(box: HTMLElement | null, { title, note, plate, type, fields = [] }: ParkingImage): Promise<Blob> {
  const qr = qrOf(box);
  const logo = new Image();
  logo.src = logoPutih.src;
  await Promise.all([logo.decode(), document.fonts.load(`700 80px ${TITLE}`), document.fonts.load(`600 40px ${BODY}`)]);

  const right = W - M;
  const head = 340;
  const tear = M + head + (fields.length ? 340 : 220);
  const height = tear + 1010 + M;
  const [out, g] = start(height, BRAND.surface);

  g.save();
  g.beginPath();
  g.roundRect(M, M, W - 2 * M, height - 2 * M, 56);
  g.clip();
  g.fillStyle = "#fff";
  g.fillRect(M, M, W - 2 * M, height - 2 * M);

  // Kepala biru: matahari, gedung, kendaraan, jalan.
  const ground = M + head - 46;
  const k = 2.8;
  g.fillStyle = BRAND.brand;
  g.fillRect(M, M, W - 2 * M, head);
  g.fillStyle = BRAND.accent;
  g.beginPath();
  g.arc(right - 46 * k, ground - 80 * k, 20 * k, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,255,255,.1)";
  for (const [r, w, h] of BUILDINGS) g.fillRect(right - r * k, ground - h * k, w * k, h * k);
  drawPath(g, VEHICLE_PATH[type ?? "motor"], right - 74 * k, ground - 57 * k, (60 * k) / 24, "#fff");
  g.fillStyle = BRAND.brandDark;
  g.fillRect(M, ground, W - 2 * M, 46);
  g.fillStyle = BRAND.accent;
  for (let x = M + 24; x < right; x += 98) g.fillRect(x, ground + 20, 52, 7);
  g.drawImage(logo, M + 56, M + 44, (44 * logo.naturalWidth) / logo.naturalHeight, 44);
  text(g, title, M + 56, M + 172, `700 72px ${TITLE}`, "#fff");
  text(g, [type && VEHICLE_LABEL[type], note].filter(Boolean).join(" · "), M + 56, M + 238, `600 42px ${BODY}`, BRAND.brandLight);

  // Plat
  g.font = `700 84px ${TITLE}`;
  const pw = g.measureText(plate).width + 120;
  const py = M + head + 44;
  g.lineWidth = 8;
  g.strokeStyle = "#000";
  g.beginPath();
  g.roundRect((W - pw) / 2, py, pw, 130, 22);
  g.stroke();
  text(g, plate, W / 2, py + 95, g.font, "#000", "center");
  fields.forEach(([label, value], i) => {
    const x = M + 56 + i * 440;
    text(g, label, x, py + 190, `400 36px ${BODY}`, BRAND.muted);
    text(g, value, x, py + 240, `700 42px ${BODY}`, BRAND.ink, "left", 420);
  });

  // Garis sobek dan takik
  g.strokeStyle = BRAND.brandLight;
  g.lineWidth = 5;
  g.setLineDash([16, 16]);
  g.beginPath();
  g.moveTo(M + 60, tear);
  g.lineTo(right - 60, tear);
  g.stroke();
  g.fillStyle = BRAND.surface;
  for (const x of [M, right]) {
    g.beginPath();
    g.arc(x, tear, 36, 0, Math.PI * 2);
    g.fill();
  }

  g.imageSmoothingEnabled = false;
  g.drawImage(qr, (W - 760) / 2, tear + 56, 760, 760);
  text(g, "Tunjukkan ke petugas parkir saat masuk dan keluar.", W / 2, tear + 890, `400 36px ${BODY}`, BRAND.ink, "center");
  text(g, "Ini bukan QRIS untuk membayar.", W / 2, tear + 942, `400 36px ${BODY}`, BRAND.ink, "center");
  g.restore();
  return finish(out);
}

/** QRIS standar nasional, untuk diunggah di aplikasi bank atau e-wallet. */
export async function qrisImage(box: HTMLElement | null, payload: string): Promise<Blob> {
  const qr = qrOf(box);
  await Promise.all([document.fonts.load(`700 40px ${BODY}`), document.fonts.load(`600 40px ${BODY}`)]);
  const { merchant, nmid } = readQris(payload);
  const [out, g] = start(1440, "#fff");
  g.fillStyle = "#EF3340";
  g.beginPath();
  g.moveTo(0, 300);
  g.lineTo(90, 430);
  g.lineTo(0, 560);
  g.moveTo(W, 1190);
  g.lineTo(W, 1440);
  g.lineTo(W - 250, 1440);
  g.fill();
  drawPath(g, QRIS_LOGO_PATH, 80, 70, 110 / 29.5, "#000");
  text(g, "QR Code Standar", 410, 112, `600 36px ${BODY}`, "#000");
  text(g, "Pembayaran Nasional", 410, 158, `600 36px ${BODY}`, "#000");
  if (merchant) text(g, merchant.toUpperCase(), W / 2, 280, `700 60px ${BODY}`, "#000", "center", 880);
  if (nmid) text(g, `NMID: ${nmid}`, W / 2, 340, `400 40px ${BODY}`, "#000", "center");
  g.imageSmoothingEnabled = false;
  g.drawImage(qr, (W - 820) / 2, 390, 820, 820);
  text(g, "SATU QRIS UNTUK SEMUA", W / 2, 1290, `700 46px ${BODY}`, "#000", "center");
  text(g, "Cek aplikasi penyelenggara", W / 2, 1345, `400 38px ${BODY}`, "#000", "center");
  text(g, "di www.aspi-qris.id", W / 2, 1395, `400 38px ${BODY}`, "#000", "center");
  return finish(out);
}
