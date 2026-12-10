import "server-only";

export type ModoPagamento = "mock" | "mercadopago";

export function modoPagamento(): ModoPagamento {
  return process.env.PAYMENT_MODE === "mercadopago" ? "mercadopago" : "mock";
}

/** URL pública do sistema, sem barra no final. */
export function urlApp(): string {
  const url =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return url.replace(/\/$/, "");
}
