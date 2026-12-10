import Link from "next/link";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { apenasDigitos, formatarDataHora, formatarReais, formatarWhatsapp } from "@/lib/format";
import { ROTULO_FORMA, ROTULO_PAGAMENTO } from "@/lib/status";
import { Cabecalho, Selo, SeloPagamento, Vazio } from "@/components/admin/ui";
import type { Prisma } from "@/generated/prisma/client";
import { StatusPagamento } from "@/generated/prisma/enums";

const POR_PAGINA = 50;

export default async function PedidosPage({ params, searchParams }: PageProps<"/[slug]/admin/pedidos">) {
  const { slug } = await params;
  const sp = await searchParams;
  const { atletica } = await exigirAdmin(slug);
  const texto = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = texto("q").trim();
  const status = texto("status");
  const retirada = texto("retirada");
  const loteId = texto("lote");
  const pagina = Math.max(1, Number(texto("pagina")) || 1);

  const where: Prisma.PedidoWhereInput = { atleticaId: atletica.id };
  if (loteId) where.loteId = loteId;
  if (status && status in StatusPagamento) where.statusPagamento = status as StatusPagamento;
  if (retirada === "sim") where.retirado = true;
  if (retirada === "nao") where.retirado = false;
  if (q) {
    const digitos = apenasDigitos(q);
    where.OR = [
      { nomeComprador: { contains: q, mode: "insensitive" } },
      { numero: { contains: q.toUpperCase() } },
      ...(digitos.length >= 3 ? [{ whatsapp: { contains: digitos } }] : []),
    ];
  }

  const [lotes, total, pedidos] = await Promise.all([
    prisma.lote.findMany({ where: { atleticaId: atletica.id }, orderBy: { abreEm: "desc" } }),
    prisma.pedido.count({ where }),
    prisma.pedido.findMany({
      where,
      orderBy: { criadoEm: "desc" },
      skip: (pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
      include: { lote: { select: { nome: true } } },
    }),
  ]);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const base = `/${atletica.slug}/admin/pedidos`;
  const linkPagina = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, status, retirada, lote: loteId })) if (v) p.set(k, v);
    p.set("pagina", String(n));
    return `${base}?${p.toString()}`;
  };

  return (
    <>
      <Cabecalho titulo="Pedidos" subtitulo={`${total} pedido(s) encontrados`} />

      <form method="get" className="cartao mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, WhatsApp ou número" className="campo py-2.5 text-sm sm:col-span-2 lg:col-span-4" aria-label="Buscar" />
        <select name="status" defaultValue={status} className="campo py-2.5 text-sm" aria-label="Pagamento">
          <option value="">Todos os pagamentos</option>
          {Object.entries(ROTULO_PAGAMENTO).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
        <select name="retirada" defaultValue={retirada} className="campo py-2.5 text-sm" aria-label="Retirada">
          <option value="">Retirada: todos</option>
          <option value="sim">Retirados</option>
          <option value="nao">Não retirados</option>
        </select>
        <select name="lote" defaultValue={loteId} className="campo py-2.5 text-sm" aria-label="Lote">
          <option value="">Todos os lotes</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primario flex-1 py-2.5">
            Filtrar
          </button>
          <Link href={base} className="btn-secundario py-2.5">
            Limpar
          </Link>
        </div>
      </form>

      {pedidos.length === 0 ? (
        <Vazio>Nenhum pedido encontrado com esses filtros.</Vazio>
      ) : (
        <>
          {/* Celular: cartões */}
          <ul className="flex flex-col gap-2 md:hidden">
            {pedidos.map((p) => (
              <li key={p.id}>
                <Link href={`${base}/${p.id}`} className="cartao flex flex-col gap-1.5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold">{p.numero}</span>
                    <SeloPagamento status={p.statusPagamento} />
                  </div>
                  <p className="truncate text-sm font-medium">{p.nomeComprador}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{formatarDataHora(p.criadoEm)}</span>
                    <span className="text-sm font-bold text-slate-900">{formatarReais(p.totalCentavos)}</span>
                  </div>
                  {p.retirado && <Selo cor="bg-blue-50 text-blue-900">Retirado</Selo>}
                </Link>
              </li>
            ))}
          </ul>

          {/* Computador: tabela */}
          <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-superficie md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Comprador</th>
                  <th className="px-4 py-3">Lote</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Pagamento</th>
                  <th className="px-4 py-3">Retirada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pedidos.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link href={`${base}/${p.id}`} className="font-mono font-bold text-primaria">
                        {p.numero}
                      </Link>
                      <p className="text-xs text-slate-500">{formatarDataHora(p.criadoEm)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.nomeComprador}</p>
                      <p className="text-xs text-slate-500">{formatarWhatsapp(p.whatsapp)}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.lote.nome}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatarReais(p.totalCentavos)}</td>
                    <td className="px-4 py-3">
                      <SeloPagamento status={p.statusPagamento} />
                      {p.formaPagamento && <p className="mt-1 text-xs text-slate-500">{ROTULO_FORMA[p.formaPagamento]}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.retirado ? formatarDataHora(p.retiradoEm) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {paginas > 1 && (
            <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Paginação">
              {pagina > 1 ? <Link className="btn-secundario py-2" href={linkPagina(pagina - 1)}>Anterior</Link> : <span />}
              <span className="text-slate-500">
                Página {pagina} de {paginas}
              </span>
              {pagina < paginas ? <Link className="btn-secundario py-2" href={linkPagina(pagina + 1)}>Próxima</Link> : <span />}
            </nav>
          )}
        </>
      )}
    </>
  );
}
