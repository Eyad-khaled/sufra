import type { CSSProperties } from "react";

export const FONT_KEYS = ["grotesk", "serif", "modern", "rounded"] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const LAYOUTS = ["cards", "list", "poster"] as const;
export type MenuLayout = (typeof LAYOUTS)[number];

export const RADII = ["sharp", "soft", "round"] as const;
export type Radius = (typeof RADII)[number];

export const TEXTURES = ["none", "grain", "dots", "lines"] as const;
export type Texture = (typeof TEXTURES)[number];

export type Theme = {
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentInk: string;
  font: FontKey;
  layout: MenuLayout;
  radius: Radius;
  texture: Texture;
};

export const FONTS: Record<FontKey, { label: string; latin: string; arabic: string; weight: number }> = {
  grotesk: { label: "Grotesk", latin: "'Bricolage Grotesque Variable'", arabic: "'Cairo Variable'", weight: 800 },
  serif: { label: "Serif", latin: "'Fraunces Variable'", arabic: "'Noto Naskh Arabic Variable'", weight: 600 },
  modern: { label: "Modern", latin: "'Readex Pro Variable'", arabic: "'Readex Pro Variable'", weight: 600 },
  rounded: { label: "Rounded", latin: "'Baloo Bhaijaan 2 Variable'", arabic: "'Baloo Bhaijaan 2 Variable'", weight: 700 },
};

const RADIUS_PX: Record<Radius, number> = { sharp: 2, soft: 14, round: 28 };

export type ThemePreset = { key: string; name: string; theme: Theme };

export const PRESETS: ThemePreset[] = [
  {
    key: "smash",
    name: "Smash",
    theme: { bg: "#ffc21a", surface: "#fff8e7", ink: "#2b1407", muted: "#6b4a2a", accent: "#e3261b", accentInk: "#fff8e7", font: "grotesk", layout: "cards", radius: "round", texture: "dots" },
  },
  {
    key: "espresso",
    name: "Espresso",
    theme: { bg: "#1d1512", surface: "#2a201b", ink: "#f3e9dc", muted: "#b9a690", accent: "#c9a46a", accentInk: "#1d1512", font: "serif", layout: "list", radius: "sharp", texture: "grain" },
  },
  {
    key: "garden",
    name: "Garden",
    theme: { bg: "#eef0e2", surface: "#ffffff", ink: "#1f2a1c", muted: "#5d6b55", accent: "#3f6b3a", accentInk: "#ffffff", font: "modern", layout: "cards", radius: "soft", texture: "none" },
  },
  {
    key: "neon",
    name: "Neon night",
    theme: { bg: "#0d0b14", surface: "#181424", ink: "#f5f0ff", muted: "#a49cbf", accent: "#ff3d8b", accentInk: "#0d0b14", font: "grotesk", layout: "poster", radius: "soft", texture: "lines" },
  },
  {
    key: "corniche",
    name: "Corniche",
    theme: { bg: "#f2f6fa", surface: "#ffffff", ink: "#0f2a44", muted: "#4f6a85", accent: "#1f6fd1", accentInk: "#ffffff", font: "rounded", layout: "list", radius: "round", texture: "lines" },
  },
  {
    key: "saffron",
    name: "Saffron",
    theme: { bg: "#7a1f12", surface: "#8e2a1a", ink: "#fff3e0", muted: "#f1c9a8", accent: "#ffb627", accentInk: "#3a0d06", font: "serif", layout: "poster", radius: "soft", texture: "grain" },
  },
];

export const DEFAULT_THEME: Theme = PRESETS[0]!.theme;

const HEX = /^#[0-9a-f]{6}$/i;

/** Accepts unknown JSON and returns a valid theme, falling back field by field. */
export const parseTheme = (raw: unknown): Theme => {
  const input = (typeof raw === "string" ? safeJson(raw) : raw) as Partial<Theme> | null;
  const base = DEFAULT_THEME;
  if (!input || typeof input !== "object") return base;
  const color = (key: keyof Theme) => {
    const value = input[key];
    return typeof value === "string" && HEX.test(value) ? value : (base[key] as string);
  };
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback;
  return {
    bg: color("bg"),
    surface: color("surface"),
    ink: color("ink"),
    muted: color("muted"),
    accent: color("accent"),
    accentInk: color("accentInk"),
    font: pick(input.font, FONT_KEYS, base.font),
    layout: pick(input.layout, LAYOUTS, base.layout),
    radius: pick(input.radius, RADII, base.radius),
    texture: pick(input.texture, TEXTURES, base.texture),
  };
};

const safeJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

/** CSS custom properties consumed by the guest menu (`--m-*`). */
export const themeVars = (theme: Theme): CSSProperties => {
  const font = FONTS[theme.font];
  return {
    "--m-bg": theme.bg,
    "--m-surface": theme.surface,
    "--m-ink": theme.ink,
    "--m-muted": theme.muted,
    "--m-accent": theme.accent,
    "--m-accent-ink": theme.accentInk,
    "--m-radius": `${RADIUS_PX[theme.radius]}px`,
    "--m-font-latin": font.latin,
    "--m-font-arabic": font.arabic,
    "--m-display-weight": String(font.weight),
  } as CSSProperties;
};

/* ---------- Contrast (WCAG 2.x) ---------- */

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** Pairs a guest must be able to read, with the ratio each one reaches. */
export const contrastReport = (theme: Theme) => [
  { pair: "Text on background", ratio: contrastRatio(theme.ink, theme.bg) },
  { pair: "Text on cards", ratio: contrastRatio(theme.ink, theme.surface) },
  { pair: "Button text", ratio: contrastRatio(theme.accentInk, theme.accent) },
];
