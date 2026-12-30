import { describe, it, expect } from "vitest";
import { cldUrl } from "@/lib/cloudinary";


const BASE = "https://res.cloudinary.com/dmvayzqai/image/upload/v1786067062/fhreiz-fragrance/ogedpoyc5uiqo0fzgxk5.jpg";

describe("cldUrl", () => {
  it("sisipkan transform ke URL tanpa chain", () => {
    expect(cldUrl(BASE, 700)).toBe(
      "https://res.cloudinary.com/dmvayzqai/image/upload/w_700,q_auto,f_auto/v1786067062/fhreiz-fragrance/ogedpoyc5uiqo0fzgxk5.jpg"
    );
  });

  it("merge transform ke step pertama saat chain sudah terisi (hasil crop widget)", () => {
    const cropped = "https://res.cloudinary.com/dmvayzqai/image/upload/ar_16:9,c_crop/v1786067062/fhreiz-fragrance/ogedpoyc5uiqo0fzgxk5.jpg";
    expect(cldUrl(cropped, 700)).toBe(
      "https://res.cloudinary.com/dmvayzqai/image/upload/ar_16:9,c_crop,w_700,q_auto,f_auto/v1786067062/fhreiz-fragrance/ogedpoyc5uiqo0fzgxk5.jpg"
    );
  });

  it("merge ke chain multi-param tanpa mengubah param crop", () => {
    const multi = "https://res.cloudinary.com/dmvayzqai/image/upload/x_10,y_20,w_800,h_450,c_crop/v1/abc.jpg";
    expect(cldUrl(multi, 300)).toContain("x_10,y_20,w_800,h_450,c_crop,w_300,q_auto,f_auto");
    expect(cldUrl(multi, 300)).not.toContain("/upload/w_300");
  });

  it("kembalikan URL non-Cloudinary apa adanya", () => {
    expect(cldUrl("https://example.com/foto.jpg", 300)).toBe("https://example.com/foto.jpg");
    expect(cldUrl(null, 300)).toBe("");
    expect(cldUrl(undefined, 300)).toBe("");
  });

  it("tidak merusak public id dengan garis miring (folder)", () => {
    const withFolder = "https://res.cloudinary.com/dmvayzqai/image/upload/v1/folder/sub/foto.png";
    expect(cldUrl(withFolder, 100)).toBe(
      "https://res.cloudinary.com/dmvayzqai/image/upload/w_100,q_auto,f_auto/v1/folder/sub/foto.png"
    );
  });
});
