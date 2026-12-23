import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const { normalisePhone, isValidPhone } = await import("./guest");

describe("phone numbers", () => {
  it("converts Arabic-Indic digits and strips separators", () => {
    expect(normalisePhone("٠١٠ ١٢٣٤-٥٦٧٨")).toBe("01012345678");
    expect(normalisePhone("+20 (10) 1234 5678")).toBe("+201012345678");
  });

  it("accepts local and international mobile numbers", () => {
    expect(isValidPhone("01012345678")).toBe(true);
    expect(isValidPhone("+201012345678")).toBe(true);
    expect(isValidPhone("1234")).toBe(false);
    expect(isValidPhone("0101abc5678")).toBe(false);
  });
});
