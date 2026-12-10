import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  const atleticas = await prisma.atletica.findMany({
    orderBy: { nome: "asc" },
    select: { nome: true, slug: true },
  });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Lojas das atléticas</h1>
      {atleticas.length === 0 ? (
        <p className="text-slate-600">Nenhuma atlética cadastrada. Rode o seed do banco.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {atleticas.map((a) => (
            <li key={a.slug}>
              <Link href={`/${a.slug}`} className="cartao block font-semibold hover:border-slate-400">
                {a.nome}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
