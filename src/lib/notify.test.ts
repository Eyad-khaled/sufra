import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

const restaurant = { nameEn: "Test Grill", nameAr: "تست", tables: 7, ownerName: "Mona", ownerEmail: "mona@example.com" };

describe("notifyNewRestaurant", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://sufra.test");
    sendMail.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does nothing when no channel is set up", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { notifyNewRestaurant } = await import("./notify");
    await notifyNewRestaurant(restaurant);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("sends Telegram and email with the restaurant, owner and admin link", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "bot-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "42");
    vi.stubEnv("SMTP_USER", "sender@example.com");
    vi.stubEnv("SMTP_PASS", "app-password");
    vi.stubEnv("NOTIFY_EMAIL", "me@example.com");
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    const { notifyNewRestaurant } = await import("./notify");
    await notifyNewRestaurant(restaurant);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://api.telegram.org/botbot-token/sendMessage");
    const body = JSON.parse(init.body);
    expect(body.chat_id).toBe("42");
    expect(body.text).toContain("Test Grill · تست");
    expect(body.text).toContain("Mona <mona@example.com>");
    expect(body.text).toContain("https://sufra.test/admin");
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "me@example.com", subject: "New on Sufra: Test Grill" }));
  });

  it("keeps going when one channel fails", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "bot-token");
    vi.stubEnv("TELEGRAM_CHAT_ID", "42");
    vi.stubEnv("SMTP_USER", "sender@example.com");
    vi.stubEnv("SMTP_PASS", "app-password");
    vi.stubEnv("NOTIFY_EMAIL", "me@example.com");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const { notifyNewRestaurant } = await import("./notify");
    await expect(notifyNewRestaurant(restaurant)).resolves.toBeUndefined();
    expect(sendMail).toHaveBeenCalledOnce();
    expect(errors).toHaveBeenCalledOnce();
  });
});
