/** Contraste WCAG entre cores hex (#RRGGBB). Usado para avisar quando a cor da marca fica ilegível com texto branco. */
export const CONTRASTE_MINIMO = 4.5;

function canal(c: number): number {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminancia(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255);
}

/** Razão de contraste entre duas cores (1 a 21), ou null se alguma não for #RRGGBB. */
export function razaoDeContraste(a: string, b: string): number | null {
  const valido = (c: string) => /^#[0-9a-fA-F]{6}$/.test(c);
  if (!valido(a) || !valido(b)) return null;
  const [la, lb] = [luminancia(a), luminancia(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export const contrasteComBranco = (cor: string) => razaoDeContraste(cor, "#ffffff");
