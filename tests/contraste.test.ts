import { describe, expect, it } from "vitest";
import { CONTRASTE_MINIMO, contrasteComBranco, razaoDeContraste } from "@/lib/contraste";

describe("contraste (WCAG)", () => {
  it("preto no branco é 21:1 e cor igual é 1:1", () => {
    expect(razaoDeContraste("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(razaoDeContraste("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });

  it("a cor padrão da marca (#0f766e) passa com texto branco", () => {
    expect(contrasteComBranco("#0f766e")!).toBeGreaterThanOrEqual(CONTRASTE_MINIMO);
  });

  it("cores claras com texto branco ficam abaixo do mínimo", () => {
    expect(contrasteComBranco("#facc15")!).toBeLessThan(CONTRASTE_MINIMO);
    expect(contrasteComBranco("#93c5fd")!).toBeLessThan(CONTRASTE_MINIMO);
  });

  it("ignora valores que não são #RRGGBB", () => {
    expect(contrasteComBranco("verde")).toBeNull();
    expect(contrasteComBranco("#fff")).toBeNull();
    expect(contrasteComBranco("")).toBeNull();
  });
});
