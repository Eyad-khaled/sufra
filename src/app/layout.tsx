import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/cairo";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/noto-naskh-arabic";
import "@fontsource-variable/readex-pro";
import "@fontsource-variable/baloo-bhaijaan-2";
import "./globals.css";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: { default: "Sufra · QR menus and table ordering", template: "%s · Sufra" },
  description:
    "Sufra gives restaurants a bilingual QR menu, table ordering and a live kitchen screen. Set up in ten minutes.",
};

export const viewport: Viewport = {
  themeColor: "#17120e",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>{children}</body>
    </html>
  );
}
