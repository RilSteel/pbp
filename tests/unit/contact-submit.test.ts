import { describe, it, expect, vi, beforeEach } from "vitest";

const sendContactEmails = vi.fn();

vi.mock("@/lib/contact-email", () => ({
  sendContactEmails: (...args: unknown[]) => sendContactEmails(...args),
}));

import { submitContact } from "../../src/app/(storefront)/kontak/actions";
const PREV = { ok: false };

const BASE: Record<string, string> = {
  name: "Budi Santoso",
  email: "budi@mail.com",
  category: "pesanan",
  orderNumber: "",
  message: "Pesanan saya belum sampai",
  consent: "on",
  website: "",
};

// overrides: nilai null berarti field tidak dikirim sama sekali
function buildForm(overrides: Record<string, string | null> = {}) {
  const fd = new FormData();
  const merged = { ...BASE, ...overrides };
  for (const [key, value] of Object.entries(merged)) {
    if (value !== null) fd.append(key, value);
  }
  return fd;
}

beforeEach(() => {
  sendContactEmails.mockReset();
  sendContactEmails.mockResolvedValue(undefined);
});

describe("submitContact - white box basis paths", () => {
  it("P1 (baseline): semua isian valid, pengiriman sukses", async () => {
    const res = await submitContact(PREV, buildForm());

    expect(res).toEqual({
      ok: true,
      message:
        "Pesan kamu sudah kami terima. Kami balas maksimal 1×24 jam kerja.",
    });
    expect(sendContactEmails).toHaveBeenCalledTimes(1);
    expect(sendContactEmails).toHaveBeenCalledWith({
      name: "Budi Santoso",
      email: "budi@mail.com",
      category: "pesanan",
      orderNumber: undefined,
      message: "Pesanan saya belum sampai",
    });
  });

  it("P2 (D1 true): honeypot terisi -> pesan sukses palsu, email tidak dikirim", async () => {
    const res = await submitContact(
      PREV,
      buildForm({ website: "http://spam.example" }),
    );

    expect(res).toEqual({ ok: true, message: "Pesan kamu sudah kami terima." });
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P3 (D2 true): nama kurang dari 2 karakter -> error name", async () => {
    const res = await submitContact(PREV, buildForm({ name: "A" }));

    expect(res.ok).toBe(false);
    expect(res.errors?.name).toBe("Nama harus 2 sampai 80 karakter.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P4 (D3 true): nama lebih dari 80 karakter -> error name", async () => {
    const res = await submitContact(PREV, buildForm({ name: "A".repeat(81) }));

    expect(res.ok).toBe(false);
    expect(res.errors?.name).toBe("Nama harus 2 sampai 80 karakter.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P5 (D4 true): format email tidak valid -> error email", async () => {
    const res = await submitContact(PREV, buildForm({ email: "budi@mail" }));

    expect(res.ok).toBe(false);
    expect(res.errors?.email).toBe("Masukkan alamat email yang valid.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P6 (D5 true): email valid tetapi lebih dari 120 karakter -> error email", async () => {
    // panjang 121 karakter, format masih lolos regex
    const res = await submitContact(
      PREV,
      buildForm({ email: "a".repeat(112) + "@mail.com" }),
    );

    expect(res.ok).toBe(false);
    expect(res.errors?.email).toBe("Masukkan alamat email yang valid.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P7 (D6 true): kategori di luar daftar -> error category", async () => {
    const res = await submitContact(PREV, buildForm({ category: "promo" }));

    expect(res.ok).toBe(false);
    expect(res.errors?.category).toBe("Pilih kategori pertanyaan.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P8 (D7 true): pesan kurang dari 10 karakter -> error message", async () => {
    const res = await submitContact(PREV, buildForm({ message: "Halo" }));

    expect(res.ok).toBe(false);
    expect(res.errors?.message).toBe("Pesan minimal 10 karakter.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P9 (D8 true): pesan lebih dari 1000 karakter -> error message", async () => {
    const res = await submitContact(
      PREV,
      buildForm({ message: "a".repeat(1001) }),
    );

    expect(res.ok).toBe(false);
    expect(res.errors?.message).toBe("Pesan maksimal 1000 karakter.");
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P10 (D9 true): persetujuan tidak dicentang -> error consent", async () => {
    const res = await submitContact(PREV, buildForm({ consent: null }));

    expect(res.ok).toBe(false);
    expect(res.errors?.consent).toBe(
      "Kamu perlu menyetujui penggunaan data untuk membalas pesan ini.",
    );
    expect(sendContactEmails).not.toHaveBeenCalled();
  });

  it("P11 (exception): sendContactEmails melempar error -> pesan belum terkirim", async () => {
    sendContactEmails.mockRejectedValueOnce(new Error("Resend down"));

    const res = await submitContact(PREV, buildForm());

    expect(res).toEqual({
      ok: false,
      message:
        "Pesan belum terkirim. Coba lagi, atau hubungi kami lewat WhatsApp.",
    });
    expect(sendContactEmails).toHaveBeenCalledTimes(1);
  });
});

describe("submitContact - nilai batas (boundary)", () => {
  it("nama tepat 2 karakter diterima", async () => {
    const res = await submitContact(PREV, buildForm({ name: "Al" }));
    expect(res.ok).toBe(true);
  });

  it("nama tepat 80 karakter diterima", async () => {
    const res = await submitContact(PREV, buildForm({ name: "A".repeat(80) }));
    expect(res.ok).toBe(true);
  });

  it("pesan tepat 10 karakter diterima", async () => {
    const res = await submitContact(PREV, buildForm({ message: "1234567890" }));
    expect(res.ok).toBe(true);
  });

  it("pesan tepat 1000 karakter diterima", async () => {
    const res = await submitContact(
      PREV,
      buildForm({ message: "a".repeat(1000) }),
    );
    expect(res.ok).toBe(true);
  });

  it("nomor pesanan terisi diteruskan ke sendContactEmails", async () => {
    await submitContact(PREV, buildForm({ orderNumber: "ORD-123" }));
    expect(sendContactEmails).toHaveBeenCalledWith(
      expect.objectContaining({ orderNumber: "ORD-123" }),
    );
  });

  it("spasi di awal/akhir nama dan email dipangkas", async () => {
    await submitContact(
      PREV,
      buildForm({ name: "  Budi  ", email: "  budi@mail.com " }),
    );
    expect(sendContactEmails).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Budi", email: "budi@mail.com" }),
    );
  });
});

describe("submitContact - fallback field kosong", () => {
  it('form tanpa field sama sekali: fallback ?? "" ditangani, honeypot lolos', async () => {
    const res = await submitContact(PREV, new FormData());

    expect(res.ok).toBe(false);
    expect(res.errors?.name).toBeDefined();
    expect(res.errors?.email).toBeDefined();
    expect(res.errors?.category).toBeDefined();
    expect(res.errors?.message).toBeDefined();
    expect(res.errors?.consent).toBeDefined();
    expect(sendContactEmails).not.toHaveBeenCalled();
  });
});