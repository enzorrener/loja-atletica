import { exigirAtletica } from "@/lib/atletica";
import { buscarLoteAberto } from "@/lib/lote";
import { prisma } from "@/lib/db";
import { formatarDataHora, formatarReais } from "@/lib/format";

// Versão provisória da etapa 1: confirma a conexão com o banco e o seed.
// O catálogo completo entra na etapa 2.
export default async function CatalogoPage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const atletica = await exigirAtletica(slug);
  const lote = await buscarLoteAberto(atletica.id);

  if (!lote) {
    return <p className="cartao text-center text-slate-600">Vendas encerradas no momento.</p>;
  }

  const produtos = await prisma.produto.findMany({
    where: { atleticaId: atletica.id, loteId: lote.id, ativo: true },
    orderBy: { criadoEm: "asc" },
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="cartao">
        <p className="font-semibold">{lote.nome}</p>
        <p className="text-sm text-slate-600">Encerra em {formatarDataHora(lote.fechaEm)}</p>
      </div>
      <ul className="grid grid-cols-2 gap-3">
        {produtos.map((p) => (
          <li key={p.id} className="cartao">
            <p className="text-sm font-medium">{p.nome}</p>
            <p className="text-sm font-bold text-primaria">{formatarReais(p.precoCentavos)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
