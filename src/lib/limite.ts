import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/**
 * Limite de tentativas por chave dentro de uma janela de tempo.
 * Guardado no banco (atômico via INSERT ... ON CONFLICT) para funcionar
 * entre várias instâncias serverless.
 * Retorna true quando a tentativa é permitida.
 */
export async function registrarTentativa(chave: string, maximo: number, janelaSegundos: number) {
  const linhas = await prisma.$queryRaw<{ tentativas: number }[]>`
    INSERT INTO "LimiteTentativa" ("chave", "tentativas", "janelaInicio")
    VALUES (${chave}, 1, now())
    ON CONFLICT ("chave") DO UPDATE SET
      "tentativas" = CASE
        WHEN "LimiteTentativa"."janelaInicio" < now() - make_interval(secs => ${janelaSegundos}::float8)
        THEN 1 ELSE "LimiteTentativa"."tentativas" + 1 END,
      "janelaInicio" = CASE
        WHEN "LimiteTentativa"."janelaInicio" < now() - make_interval(secs => ${janelaSegundos}::float8)
        THEN now() ELSE "LimiteTentativa"."janelaInicio" END
    RETURNING "tentativas"
  `;
  return (linhas[0]?.tentativas ?? 1) <= maximo;
}

export async function limparTentativas(chave: string) {
  await prisma.limiteTentativa.deleteMany({ where: { chave } });
}

/** IP do cliente (na Vercel vem em x-forwarded-for). */
export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}
