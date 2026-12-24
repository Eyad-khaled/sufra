import "server-only";
import nodemailer from "nodemailer";
import { siteUrl } from "@/lib/supabase/env";

/**
 * Tells the Sufra team a restaurant signed up. Each channel runs only when its
 * settings are in the environment, and a failing channel never blocks sign-up.
 *
 * Telegram: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
 * Email:    SMTP_USER, SMTP_PASS (Gmail app password), NOTIFY_EMAIL (where it goes)
 */
export type NewRestaurant = { nameEn: string; nameAr: string; tables: number; ownerName: string; ownerEmail: string };

export const notifyNewRestaurant = async (restaurant: NewRestaurant) => {
  const adminUrl = `${siteUrl()}/admin`;
  const lines = [
    `New restaurant waiting for approval`,
    ``,
    `${restaurant.nameEn}${restaurant.nameAr ? ` · ${restaurant.nameAr}` : ""}`,
    `Owner: ${restaurant.ownerName} <${restaurant.ownerEmail}>`,
    `Tables: ${restaurant.tables}`,
    ``,
    `Approve it: ${adminUrl}`,
  ];
  const results = await Promise.allSettled([sendTelegram(lines.join("\n")), sendEmail(`New on Sufra: ${restaurant.nameEn}`, lines.join("\n"))]);
  for (const result of results) {
    if (result.status === "rejected") console.error("[notify] new restaurant alert failed:", result.reason);
  }
};

const sendTelegram = async (text: string) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Telegram answered ${response.status}`);
};

const sendEmail = async (subject: string, text: string) => {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const to = process.env.NOTIFY_EMAIL;
  if (!user || !pass || !to) return;
  const transport = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } });
  await transport.sendMail({ from: `Sufra <${user}>`, to, subject, text });
};
