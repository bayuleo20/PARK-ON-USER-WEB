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
  /** Teks sekunder. Kontras 7:1 di atas putih supaya tetap terbaca di layar yang silau. */
  muted: "#3F4D63",
  line: "#E3E8F1",
  surface: "#F4F6FA",
  success: "#1B7F3B",
  danger: "#B42318",
} as const;

/** Ukuran huruf terkecil untuk catatan dan peringatan. Jangan di bawah ini. */
export const SMALL_TEXT = 14;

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
    // Web ini dipakai di HP oleh semua kalangan, termasuk orang tua, sering di bawah sinar matahari:
    // huruf minimal 16 px dan tombol/isian minimal 48 px (target sentuh yang nyaman untuk jari).
    controlHeight: 48,
    controlHeightLG: 56,
    controlHeightSM: 36,
    fontSize: 16,
    fontSizeLG: 18,
    fontSizeSM: 14,
  },
};
