import { describe, it, expect } from "vitest";
import { buildOrderStatusEmail } from "@/lib/email";

const base = {
  id: "order-12345678",
  status: "SHIPPED",
  recipientName: "Budi Santoso",
  courier: "jne",
  service: "REG",
  trackingNumber: "JNE0012345678",
  cancelReason: null,
};

describe("buildOrderStatusEmail", () => {
  it("SHIPPED memuat kurir dan nomor resi", () => {
    const mail = buildOrderStatusEmail(base);
    expect(mail).not.toBeNull();
    expect(mail!.subject).toContain("dikirim");
    expect(mail!.html).toContain("JNE0012345678");
    expect(mail!.html).toContain("JNE REG");
  });

  it("PROCESSING dan COMPLETED punya template, tanpa blok resi", () => {
    const proc = buildOrderStatusEmail({ ...base, status: "PROCESSING" });
    const done = buildOrderStatusEmail({ ...base, status: "COMPLETED" });
    expect(proc!.subject).toContain("diproses");
    expect(done!.subject).toContain("selesai");
    expect(proc!.html).not.toContain("JNE0012345678");
    expect(done!.html).not.toContain("JNE0012345678");
  });

  it("CANCELLED memuat alasan", () => {
    const mail = buildOrderStatusEmail({
      ...base,
      status: "CANCELLED",
      cancelReason: "Kadaluarsa — batas waktu pembayaran lewat.",
    });
    expect(mail!.html).toContain("Kadaluarsa");
  });

  it("PENDING_PAYMENT tidak punya email status (null)", () => {
    expect(buildOrderStatusEmail({ ...base, status: "PENDING_PAYMENT" })).toBeNull();
  });

  it("escape HTML pada nama penerima dan resi", () => {
    const mail = buildOrderStatusEmail({
      ...base,
      recipientName: "<script>alert(1)</script>",
      trackingNumber: "<b>X</b>",
    });
    expect(mail!.html).not.toContain("<script>");
    expect(mail!.html).not.toContain("<b>X</b>");
    expect(mail!.html).toContain("&lt;script&gt;");
  });
});
