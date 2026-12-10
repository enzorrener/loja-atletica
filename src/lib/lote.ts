import "server-only";
import { prisma } from "@/lib/db";
import { StatusLote } from "@/generated/prisma/enums";

export const ROTULO_STATUS_LOTE: Record<StatusLote, string> = {
  RASCUNHO: "Rascunho",
  ABERTO: "Aberto",
  FECHADO: "Fechado",
  NO_FORNECEDOR: "No fornecedor",
  NA_ATLETICA: "Na atlética",
  CONCLUIDO: "Concluído",
};

/**
 * Fecha automaticamente os lotes abertos cuja data de fechamento já passou.
 * Executado na leitura (sem cron): toda tela da loja e do painel chama antes
 * de consultar lotes.
 */
export async function sincronizarLotes(atleticaId: string) {
  await prisma.lote.updateMany({
    where: { atleticaId, status: StatusLote.ABERTO, fechaEm: { lte: new Date() } },
    data: { status: StatusLote.FECHADO },
  });
  // Pedidos não pagos de lotes encerrados há mais de 1 hora expiram.
  // A folga cobre um Pix gerado pouco antes do fechamento.
  await prisma.pedido.updateMany({
    where: {
      atleticaId,
      statusPagamento: { in: ["PENDENTE", "RECUSADO"] },
      lote: {
        status: { not: StatusLote.ABERTO },
        fechaEm: { lte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    },
    data: { statusPagamento: "EXPIRADO" },
  });
}

/** Lote aberto para vendas agora (status ABERTO e dentro do período). */
export async function buscarLoteAberto(atleticaId: string) {
  await sincronizarLotes(atleticaId);
  const agora = new Date();
  return prisma.lote.findFirst({
    where: {
      atleticaId,
      status: StatusLote.ABERTO,
      abreEm: { lte: agora },
      fechaEm: { gt: agora },
    },
    orderBy: { fechaEm: "asc" },
  });
}

/** Próximo lote que vai abrir (status ABERTO, mas com abertura no futuro). */
export async function buscarProximoLote(atleticaId: string) {
  return prisma.lote.findFirst({
    where: { atleticaId, status: StatusLote.ABERTO, abreEm: { gt: new Date() } },
    orderBy: { abreEm: "asc" },
  });
}

/** Lote "atual" para o painel: o aberto, ou o mais recente. */
export async function buscarLoteAtual(atleticaId: string) {
  await sincronizarLotes(atleticaId);
  const aberto = await prisma.lote.findFirst({
    where: { atleticaId, status: StatusLote.ABERTO },
    orderBy: { fechaEm: "asc" },
  });
  if (aberto) return aberto;
  return prisma.lote.findFirst({ where: { atleticaId }, orderBy: { criadoEm: "desc" } });
}
