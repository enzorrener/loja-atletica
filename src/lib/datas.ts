// Conversão entre o horário de São Paulo (campos datetime-local) e UTC.
import { FUSO } from "@/lib/format";

function partes(data: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: FUSO,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(data)
      .map((x) => [x.type, x.value]),
  );
  return p as Record<"year" | "month" | "day" | "hour" | "minute" | "second", string>;
}

/** Date -> "AAAA-MM-DDTHH:mm" no horário de São Paulo (valor de input datetime-local). */
export function paraInputLocal(data: Date | string | null | undefined): string {
  if (!data) return "";
  const p = partes(new Date(data));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** "AAAA-MM-DDTHH:mm" no horário de São Paulo -> Date (UTC). */
export function deInputLocal(valor: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(valor);
  if (!m) return null;
  const [, a, mes, d, h, min] = m.map(Number);
  const comoUtc = Date.UTC(a, mes - 1, d, h, min);
  // Diferença entre o relógio de São Paulo e o UTC nesse instante.
  const p = partes(new Date(comoUtc));
  const relogioSp = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(comoUtc + (comoUtc - relogioSp));
}
