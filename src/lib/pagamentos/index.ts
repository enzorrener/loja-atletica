import "server-only";
import { prisma } from "@/lib/db";
import { modoPagamento } from "@/lib/env";
import type { FormaPagamento, StatusRegistroPagamento } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { provedorMock } from "./mock";
import type { PedidoParaPagamento, Provedor } from "./tipos";

export class ErroPagamento extends Error {}

function provedorAtual(): Provedor {
  if (modoPagamento() === "mercadopago") {
    // Integração real entra na etapa 5.
    throw new ErroPagamento("Pagamento pelo Mercado Pago ainda não configurado.");
  }
  return provedorMock;
}

/** Marca como expirados os pagamentos pendentes cujo prazo já passou. */
export async function expirarPagamentosVencidos(pedidoId: string) {
  await prisma.pagamento.updateMany({
    where: { pedidoId, status: "PENDENTE", expiraEm: { lte: new Date() } },
    data: { status: "EXPIRADO" },
  });
}

/**
 * Cria (ou reaproveita) a cobrança de um pedido no método escolhido.
 * O valor vem sempre do pedido gravado no banco.
 */
export async function iniciarPagamento(pedidoId: string, metodo: FormaPagamento) {
  await expirarPagamentosVencidos(pedidoId);

  const pedido = await prisma.pedido.findUnique({
    where: { id: pedidoId },
    include: { itens: true, atletica: true, lote: true },
  });
  if (!pedido) throw new ErroPagamento("Pedido não encontrado.");
  if (pedido.statusPagamento === "PAGO") throw new ErroPagamento("Este pedido já está pago.");
  if (pedido.statusPagamento !== "PENDENTE" && pedido.statusPagamento !== "RECUSADO") {
    throw new ErroPagamento("Este pedido não pode mais ser pago.");
  }
  if (pedido.lote.status !== "ABERTO" || pedido.lote.fechaEm <= new Date()) {
    throw new ErroPagamento("O lote deste pedido já foi encerrado.");
  }

  const provedor = provedorAtual();
  const modo = modoPagamento() === "mercadopago" ? "MERCADOPAGO" : "MOCK";

  // Reaproveita uma cobrança pendente do mesmo método, para não gerar vários Pix.
  const existente = await prisma.pagamento.findFirst({
    where: { pedidoId, metodo, status: "PENDENTE", provedor: modo },
    orderBy: { criadoEm: "desc" },
  });
  if (existente) {
    await prisma.pedido.update({
      where: { id: pedidoId },
      data: { formaPagamento: metodo, statusPagamento: "PENDENTE" },
    });
    return existente;
  }

  const dados: PedidoParaPagamento = {
    id: pedido.id,
    numero: pedido.numero,
    totalCentavos: pedido.totalCentavos,
    nomeComprador: pedido.nomeComprador,
    email: pedido.email,
    whatsapp: pedido.whatsapp,
    slugAtletica: pedido.atletica.slug,
    nomeAtletica: pedido.atletica.nome,
    itens: pedido.itens,
  };

  const cobranca = metodo === "PIX" ? await provedor.criarPix(dados) : await provedor.criarCartao(dados);

  const [pagamento] = await prisma.$transaction([
    prisma.pagamento.create({
      data: {
        pedidoId,
        provedor: cobranca.provedor,
        idExterno: cobranca.idExterno,
        metodo: cobranca.metodo,
        status: cobranca.status,
        valorCentavos: pedido.totalCentavos,
        pixCopiaECola: cobranca.pixCopiaECola ?? null,
        pixQrBase64: cobranca.pixQrBase64 ?? null,
        checkoutUrl: cobranca.checkoutUrl ?? null,
        expiraEm: cobranca.expiraEm ?? null,
        payloadBruto: (cobranca.payloadBruto ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    }),
    prisma.pedido.update({
      where: { id: pedidoId },
      data: { formaPagamento: metodo, statusPagamento: "PENDENTE" },
    }),
  ]);
  return pagamento;
}

/**
 * Aplica um novo status a um registro de pagamento e reflete no pedido.
 * Idempotente: aplicar o mesmo status duas vezes não muda nada.
 * Usado pelo modo mock, pelo webhook do Mercado Pago e pelo painel.
 */
export async function aplicarStatusPagamento(
  pagamentoId: string,
  novoStatus: StatusRegistroPagamento,
  extras: { payloadBruto?: unknown; pagoEm?: Date } = {},
) {
  return prisma.$transaction(async (tx) => {
    // Trava a linha do pagamento para evitar processamento concorrente.
    await tx.$executeRaw`SELECT 1 FROM "Pagamento" WHERE "id" = ${pagamentoId} FOR UPDATE`;
    const pagamento = await tx.pagamento.findUnique({
      where: { id: pagamentoId },
      include: { pedido: true },
    });
    if (!pagamento) throw new ErroPagamento("Pagamento não encontrado.");

    const mudouStatus = pagamento.status !== novoStatus;
    if (mudouStatus || extras.payloadBruto !== undefined) {
      await tx.pagamento.update({
        where: { id: pagamentoId },
        data: {
          status: novoStatus,
          ...(extras.payloadBruto !== undefined
            ? { payloadBruto: extras.payloadBruto as Prisma.InputJsonValue }
            : {}),
        },
      });
    }

    const pedido = pagamento.pedido;
    if (novoStatus === "APROVADO" && mudouStatus) {
      const idPag = pagamento.idExterno ?? pagamento.id;
      if (pedido.statusPagamento === "CANCELADO" || pedido.statusPagamento === "PAGO") {
        // Pedido cancelado ou já pago por outra cobrança: não altera o pedido, mas registra.
        const aviso =
          pedido.statusPagamento === "CANCELADO"
            ? `Pagamento ${idPag} aprovado após o cancelamento. Verificar estorno.`
            : `Pagamento ${idPag} aprovado em duplicidade. Verificar estorno.`;
        if (!pedido.observacoes?.includes(aviso)) {
          await tx.pedido.update({
            where: { id: pedido.id },
            data: { observacoes: [pedido.observacoes, aviso].filter(Boolean).join("\n") },
          });
        }
      } else {
        await tx.pedido.update({
          where: { id: pedido.id },
          data: {
            statusPagamento: "PAGO",
            pagoEm: extras.pagoEm ?? new Date(),
            formaPagamento: pagamento.metodo ?? pedido.formaPagamento,
          },
        });
        // As demais cobranças pendentes do pedido deixam de valer.
        await tx.pagamento.updateMany({
          where: { pedidoId: pedido.id, status: "PENDENTE", id: { not: pagamento.id } },
          data: { status: "CANCELADO" },
        });
      }
    }

    if (novoStatus === "RECUSADO" && pedido.statusPagamento === "PENDENTE" && mudouStatus) {
      await tx.pedido.update({ where: { id: pedido.id }, data: { statusPagamento: "RECUSADO" } });
    }

    return { mudouStatus };
  });
}

/** Modo mock: aprova a cobrança pendente mais recente do pedido no método escolhido. */
export async function simularAprovacao(pedidoId: string, metodo: FormaPagamento) {
  if (modoPagamento() !== "mock") throw new ErroPagamento("Simulação disponível apenas no modo mock.");
  const pagamento = await prisma.pagamento.findFirst({
    where: { pedidoId, provedor: "MOCK", status: "PENDENTE", metodo },
    orderBy: { criadoEm: "desc" },
  });
  if (!pagamento) throw new ErroPagamento("Gere o pagamento antes de simular a aprovação.");
  await aplicarStatusPagamento(pagamento.id, "APROVADO", {
    payloadBruto: {
      ...(typeof pagamento.payloadBruto === "object" && pagamento.payloadBruto ? pagamento.payloadBruto : {}),
      simulacaoAprovadaEm: new Date().toISOString(),
    },
  });
}
