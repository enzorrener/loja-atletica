import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

/** Busca a atlética pelo slug (memoizado por requisição). */
export const buscarAtletica = cache(async (slug: string) => {
  return prisma.atletica.findUnique({ where: { slug: slug.toLowerCase() } });
});

/** Igual a buscarAtletica, mas responde 404 quando não existe. */
export async function exigirAtletica(slug: string) {
  const atletica = await buscarAtletica(slug);
  if (!atletica) notFound();
  return atletica;
}

export type AtleticaPublica = NonNullable<Awaited<ReturnType<typeof buscarAtletica>>>;
