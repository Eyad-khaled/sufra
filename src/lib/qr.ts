import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";

/** Absolute origin of the current request, so printed codes point at this deployment. */
export const requestOrigin = async () => {
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const protocol = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${protocol}://${host}`;
};

export const tableUrl = (origin: string, token: string) => `${origin}/t/${token}`;

export const qrSvg = (text: string, dark = "#17120e", light = "#00000000") =>
  QRCode.toString(text, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark, light } });
