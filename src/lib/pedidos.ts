import "server-only";
import { prisma } from "@/lib/db";
import { buscarLoteAberto } from "@/lib/lote";
import type { ItemCarrinhoEntrada } from "@/lib/validacao";

export class ErroPedido extends Error {}

/** Agrupa itens repetidos (mesma variação) somando as quantidades. */
function agruparItens(itens: ItemCarrinhoEntrada[]) {
  const mapa = new Map<string, number>();
  for (const i of itens) mapa.set(i.variacaoId, (mapa.get(i.variacaoId) ?? 0) + i.quantidade);
  return [...mapa.entries()].map(([variacaoId, quantidade]) => ({ variacaoId, quantidade }));
}

/**
 * Consulta as variações no banco e devolve os itens com nome e preço atuais.
 * Itens indisponíveis (produto/variação inativos ou de outro lote) vêm em `indisponiveis`.
 */
export async function precificarCarrinho(atleticaId: string, itens: ItemCarrinhoEntrada[]) {
  const lote = await buscarLoteAberto(atleticaId);
  const agrupados = agruparItens(itens);
  if (!lote) return { lote: null, itens: [], indisponiveis: agrupados.map((i) => i.variacaoId), totalCentavos: 0 };

  const variacoes = await prisma.variacao.findMany({
    where: {
      id: { in: agrupados.map((i) => i.variacaoId) },
      ativo: true,
      produto: { atleticaId, loteId: lote.id, ativo: true },
    },
    include: { produto: true },
  });
  const porId = new Map(variacoes.map((v) => [v.id, v]));

  const precificados = [];
  const indisponiveis: string[] = [];
  for (const item of agrupados) {
    const v = porId.get(item.variacaoId);
    if (!v) {
      indisponiveis.push(item.variacaoId);
      continue;
    }
    precificados.push({
      variacaoId: v.id,
      produtoId: v.produtoId,
      produtoNome: v.produto.nome,
      modelo: v.modelo,
      tamanho: v.tamanho,
      quantidade: Math.min(item.quantidade, 20),
      precoUnitarioCentavos: v.produto.precoCentavos,
      foto: v.produto.fotos[0] ?? null,
    });
  }
  const totalCentavos = precificados.reduce((s, i) => s + i.quantidade * i.precoUnitarioCentavos, 0);
  return { lote, itens: precificados, indisponiveis, totalCentavos };
}

type DadosComprador = { nome: string; whatsapp: string; email: string | null; curso: string };

/**
 * Cria o pedido. Preço e disponibilidade são sempre recalculados aqui,
 * a partir do banco, ignorando qualquer valor enviado pelo navegador.
 */
export async function criarPedido(atleticaId: string, itens: ItemCarrinhoEntrada[], comprador: DadosComprador) {
  const precificado = await precificarCarrinho(atleticaId, itens);
  if (!precificado.lote) throw new ErroPedido("As vendas estão encerradas no momento.");
  if (precificado.indisponiveis.length > 0) {
    throw new ErroPedido("Algum item do carrinho não está mais disponível. Revise o carrinho.");
  }
  if (precificado.itens.length === 0) throw new ErroPedido("O carrinho está vazio.");
  const lote = precificado.lote;

  return prisma.$transaction(async (tx) => {
    // O incremento trava a linha da atlética: números nunca se repetem.
    const atletica = await tx.atletica.update({
      where: { id: atleticaId },
      data: { sequenciaPedido: { increment: 1 } },
      select: { sequenciaPedido: true, prefixoPedido: true },
    });
    const numero = `${atletica.prefixoPedido}-${String(atletica.sequenciaPedido).padStart(4, "0")}`;

    return tx.pedido.create({
      data: {
        atleticaId,
        loteId: lote.id,
        numero,
        nomeComprador: comprador.nome,
        whatsapp: comprador.whatsapp,
        email: comprador.email,
        curso: comprador.curso,
        totalCentavos: precificado.totalCentavos,
        itens: {
          create: precificado.itens.map((i) => ({
            variacaoId: i.variacaoId,
            produtoId: i.produtoId,
            produtoNome: i.produtoNome,
            modelo: i.modelo,
            tamanho: i.tamanho,
            quantidade: i.quantidade,
            precoUnitarioCentavos: i.precoUnitarioCentavos,
          })),
        },
      },
      select: { id: true, numero: true },
    });
  });
}

/** Pedido visto pela loja (sempre filtrando pela atlética). */
export async function buscarPedidoDaLoja(atleticaId: string, pedidoId: string) {
  return prisma.pedido.findFirst({
    where: { id: pedidoId, atleticaId },
    include: {
      itens: { orderBy: { produtoNome: "asc" } },
      lote: true,
      pagamentos: { orderBy: { criadoEm: "desc" } },
    },
  });
}
