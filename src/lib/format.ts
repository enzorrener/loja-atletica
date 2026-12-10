// Funções de formatação usadas tanto no servidor quanto no navegador.

export const FUSO = "America/Sao_Paulo";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarReais(centavos: number): string {
  return moeda.format(centavos / 100);
}

export function formatarDataHora(data: Date | string | null | undefined): string {
  if (!data) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(data));
}

export function formatarData(data: Date | string | null | undefined): string {
  if (!data) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(data));
}

/** Mantém só os dígitos. */
export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** Formata um WhatsApp brasileiro: (11) 91234-5678. */
export function formatarWhatsapp(valor: string): string {
  const d = apenasDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Converte "R$ 89,90" ou "89,90" em centavos (8990). */
export function reaisParaCentavos(valor: string): number {
  const limpo = valor.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const numero = Number(limpo);
  return Number.isFinite(numero) ? Math.round(numero * 100) : NaN;
}

export function centavosParaInput(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}
