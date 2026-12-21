import type { ThemeConfig } from "antd";

/**
 * Warna resmi Park-On, sama dengan landing page (repo PARK-ON-LANDING-PAGE, src/styles/global.css).
 * Semua warna brand di web pengguna diambil dari sini.
 */
export const BRAND = {
  brand: "#124FA2",
  brandDark: "#0B3A7A",
  brandLight: "#BFD0EA",
  /** Oranye. Teks di atasnya memakai `ink`, bukan putih. */
  accent: "#F9A61C",
  ink: "#0F1B2D",
  muted: "#5B6B85",
  line: "#E3E8F1",
  surface: "#F4F6FA",
} as const;

const BODY_FONT =
  "'Inter Variable', Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export const theme: ThemeConfig = {
  token: {
    colorPrimary: BRAND.brand,
    colorInfo: BRAND.brand,
    colorLink: BRAND.brand,
    colorTextBase: BRAND.ink,
    colorTextSecondary: BRAND.muted,
    colorTextDescription: BRAND.muted,
    colorBgLayout: BRAND.surface,
    colorBorderSecondary: BRAND.line,
    borderRadius: 8,
    fontFamily: BODY_FONT,
    // Tombol dan input lebih besar: web ini dipakai di HP.
    controlHeight: 40,
    fontSize: 15,
  },
};
