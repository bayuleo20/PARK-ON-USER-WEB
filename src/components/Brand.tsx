import ikonPutih from "@/assets/ikon-putih.png";
import logoPutih from "@/assets/logo-putih.png";
import logoWarna from "@/assets/logo-warna.png";

/** Logo resmi Park-On. `dark` = dipakai di latar gelap; `collapsed` = hanya ikon "P". */
export function Brand({ dark = true, collapsed = false, height = 24 }: { dark?: boolean; collapsed?: boolean; height?: number }) {
  const img = collapsed ? ikonPutih : dark ? logoPutih : logoWarna;
  // eslint-disable-next-line @next/next/no-img-element -- logo kecil statis, tidak perlu optimasi gambar
  return <img src={img.src} alt="Park-On" style={{ display: "block", height: collapsed ? 32 : height, width: "auto" }} />;
}
