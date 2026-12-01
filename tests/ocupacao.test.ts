import { describe, expect, it } from "vitest";
import { nivelOcupacao, percentualOcupacao } from "@/lib/ocupacao";

describe("nivelOcupacao", () => {
  it("verde até 74%, âmbar de 75% a 99%, vermelho quando cheia", () => {
    expect(nivelOcupacao(0, 4)).toBe("livre");
    expect(nivelOcupacao(2, 4)).toBe("livre"); // 50%
    expect(nivelOcupacao(2, 3)).toBe("livre"); // 66%
    expect(nivelOcupacao(3, 4)).toBe("quase"); // 75%
    expect(nivelOcupacao(7, 8)).toBe("quase"); // 87%
    expect(nivelOcupacao(4, 4)).toBe("cheia");
  });

  it("limites: 74% ainda é verde, 75% já é âmbar", () => {
    expect(nivelOcupacao(74, 100)).toBe("livre");
    expect(nivelOcupacao(75, 100)).toBe("quase");
    expect(nivelOcupacao(99, 100)).toBe("quase");
    expect(nivelOcupacao(100, 100)).toBe("cheia");
  });

  it("vaga forçada (acima da capacidade) e capacidade zero contam como cheia", () => {
    expect(nivelOcupacao(5, 4)).toBe("cheia");
    expect(nivelOcupacao(0, 0)).toBe("cheia");
  });
});

describe("percentualOcupacao", () => {
  it("proporção arredondada, travada entre 0 e 100", () => {
    expect(percentualOcupacao(0, 4)).toBe(0);
    expect(percentualOcupacao(1, 3)).toBe(33);
    expect(percentualOcupacao(3, 4)).toBe(75);
    expect(percentualOcupacao(5, 4)).toBe(100);
    expect(percentualOcupacao(0, 0)).toBe(100);
  });
});
