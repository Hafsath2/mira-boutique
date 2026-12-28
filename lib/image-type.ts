export type ImageType = "jpg" | "png" | "webp";

function ascii(bytes: Uint8Array, from: number, to: number) {
  return String.fromCharCode(...bytes.slice(from, to));
}

// On reconnaît le vrai format d'après les premiers octets du fichier,
// jamais d'après son nom ni son type annoncé (qui peuvent être falsifiés).
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

// Adresse d'une photo enregistrée par NOTRE stockage. Quand on passera au stockage
// dans le cloud, c'est ici (et dans lib/storage.ts) qu'on adaptera le format.
const LOCAL_URL =
  /^\/uploads\/products\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

export function isProductImageUrl(url: string): boolean {
  return LOCAL_URL.test(url);
}
