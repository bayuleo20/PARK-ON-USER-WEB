import { theme as antd, type ThemeConfig } from "antd";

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

const shared: ThemeConfig["token"] = {
  colorPrimary: BRAND.brand,
  borderRadius: 12,
  borderRadiusLG: 16,
  fontFamily: BODY_FONT,
  // Web ini dipakai di HP oleh semua kalangan, termasuk orang tua, sering di bawah sinar matahari:
  // huruf minimal 16 px dan tombol/isian minimal 48 px (target sentuh yang nyaman untuk jari).
  controlHeight: 48,
  controlHeightLG: 56,
  controlHeightSM: 36,
  fontSize: 16,
  fontSizeLG: 18,
  fontSizeSM: 14,
};

const components: ThemeConfig["components"] = {
  Button: { fontWeight: 600, primaryShadow: "none", defaultShadow: "none", dangerShadow: "none", contentFontSizeLG: 17 },
};

const light: ThemeConfig = {
  token: {
    ...shared,
    colorInfo: BRAND.brand,
    colorInfoBg: "#DCE6F5",
    colorInfoBorder: "#DCE6F5",
    colorSuccess: BRAND.success,
    colorSuccessBg: "#E2F4E8",
    colorSuccessBorder: "#E2F4E8",
    colorWarningBg: "#FEF3DF",
    colorWarningBorder: "#FEF3DF",
    colorLink: BRAND.brand,
    colorTextBase: BRAND.ink,
    colorTextHeading: BRAND.ink,
    colorTextSecondary: BRAND.muted,
    colorTextDescription: BRAND.muted,
    colorBgLayout: BRAND.surface,
    colorBorderSecondary: BRAND.line,
  },
  components,
};

/** Gelap netral (bukan navy), sama dengan app pengguna. Pasangan variabelnya ada di globals.css. */
const dark: ThemeConfig = {
  algorithm: antd.darkAlgorithm,
  token: {
    ...shared,
    colorInfo: "#8FB4EC",
    colorInfoBg: "#1D2B47",
    colorInfoBorder: "#1D2B47",
    colorSuccess: "#5FD38D",
    colorSuccessBg: "#15281D",
    colorSuccessBorder: "#15281D",
    colorWarningBg: "#2E2414",
    colorWarningBorder: "#2E2414",
    colorLink: "#8FB4EC",
    colorTextBase: "#F2F3F5",
    colorTextSecondary: "#B4B7BE",
    colorTextDescription: "#B4B7BE",
    colorBgLayout: "#0F1012",
    colorBgContainer: "#191A1D",
    colorBgElevated: "#1F2023",
    colorBorder: "#3A3B40",
    colorBorderSecondary: "#2A2B2F",
  },
  components,
};

export function themeFor(isDark: boolean): ThemeConfig {
  return isDark ? dark : light;
}
