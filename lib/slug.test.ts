import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("retire les accents et met en minuscules", () => {
    expect(slugify("Abaya Noire Brodée")).toBe("abaya-noire-brodee");
  });

  it("remplace les symboles et les espaces multiples par un seul tiret", () => {
    expect(slugify("  Hijab & voile  ")).toBe("hijab-voile");
    expect(slugify("Sac à main (grand)")).toBe("sac-a-main-grand");
  });

  it("renvoie une chaîne vide si rien d'utilisable", () => {
    expect(slugify("!!!")).toBe("");
  });

  it("gère accents, majuscules et chiffres ensemble", () => {
    expect(slugify("Bonnet été 2026")).toBe("bonnet-ete-2026");
  });
});
