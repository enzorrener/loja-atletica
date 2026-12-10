import Link from "next/link";
import { exigirAtletica } from "@/lib/atletica";
import { buscarLoteAberto, buscarProximoLote } from "@/lib/lote";
import { prisma } from "@/lib/db";
import { apenasDigitos, formatarDataHora, formatarReais } from "@/lib/format";
import { BarraCarrinho } from "@/components/loja/barra-carrinho";
import { FotoProduto } from "@/components/loja/foto-produto";
import { IconeBusca, IconeRelogio } from "@/components/icones";

export default async function CatalogoPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);
  const lote = await buscarLoteAberto(atletica.id);

  if (!lote) {
    const proximo = await buscarProximoLote(atletica.id);
    return (
      <div className="flex flex-col gap-4 py-6 text-center">
        <div className="cartao flex flex-col items-center gap-3 py-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <IconeRelogio className="h-7 w-7" />
          </span>
          <h1 className="text-xl font-bold">Vendas encerradas</h1>
          <p className="max-w-xs text-slate-600">
            {proximo
              ? `O próximo lote abre em ${formatarDataHora(proximo.abreEm)}.`
              : "No momento não há nenhum lote aberto. Fique de olho nas redes da atlética."}
          </p>
          {atletica.whatsappContato && (
            <a
              href={`https://wa.me/55${apenasDigitos(atletica.whatsappContato)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secundario mt-2"
            >
              Falar com a atlética
            </a>
          )}
        </div>
        <Link href={`/${atletica.slug}/pedido`} className="btn-secundario">
          <IconeBusca /> Consultar meu pedido
        </Link>
      </div>
    );
  }

  const produtos = await prisma.produto.findMany({
    where: {
      atleticaId: atletica.id,
      loteId: lote.id,
      ativo: true,
      variacoes: { some: { ativo: true } },
    },
    orderBy: { criadoEm: "asc" },
  });

  return (
    <div className="flex flex-col gap-5 pb-24">
      <section className="rounded-2xl bg-primaria p-4 text-white shadow-sm">
        <p className="text-xs font-semibold tracking-wide uppercase opacity-80">Vendas abertas</p>
        <h1 className="text-lg font-bold">{lote.nome}</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm opacity-90">
          <IconeRelogio className="h-4 w-4" />
          Encerra em {formatarDataHora(lote.fechaEm)}
        </p>
      </section>

      {produtos.length === 0 ? (
        <p className="cartao text-center text-slate-600">Os produtos deste lote ainda não foram cadastrados.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {produtos.map((p) => (
            <li key={p.id}>
              <Link
                href={`/${atletica.slug}/produto/${p.id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-superficie shadow-sm transition hover:border-slate-300 hover:shadow-md active:scale-[0.99]"
              >
                <FotoProduto src={p.fotos[0]} alt={p.nome} className="aspect-square w-full" />
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <h2 className="line-clamp-2 text-sm leading-snug font-medium">{p.nome}</h2>
                  <p className="mt-auto text-base font-bold text-primaria">{formatarReais(p.precoCentavos)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href={`/${atletica.slug}/pedido`} className="btn-secundario sm:hidden">
        <IconeBusca /> Consultar meu pedido
      </Link>

      <BarraCarrinho slug={atletica.slug} />
    </div>
  );
}
