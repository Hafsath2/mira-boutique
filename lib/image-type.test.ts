import { describe, expect, it } from "vitest";
import { detectImageType, isProductImageUrl } from "./image-type";

describe("detectImageType", () => {
  it("reconnaît un JPEG", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("jpg");
  });

  it("reconnaît un PNG", () => {
    expect(
      detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))
    ).toBe("png");
  });

  it("reconnaît un WebP", () => {
    const bytes = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(detectImageType(bytes)).toBe("webp");
  });

  it("refuse un fichier qui n'est pas une image", () => {
    expect(detectImageType(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
  });
});

describe("isProductImageUrl", () => {
  it("accepte une photo de notre stockage", () => {
    expect(
      isProductImageUrl("/uploads/products/123e4567-e89b-12d3-a456-426614174000.jpg")
    ).toBe(true);
  });

  it("refuse une adresse externe ou un chemin détourné", () => {
    expect(isProductImageUrl("https://exemple.com/photo.jpg")).toBe(false);
    expect(isProductImageUrl("/uploads/products/../../.env")).toBe(false);
  });
});
