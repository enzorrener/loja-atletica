"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { registrarLog } from "@/lib/log";
import { aplicarStatusPagamento } from "@/lib/pagamentos";

type Resultado = { ok: boolean; erro?: string };

async function pedidoDoAdmin(slug: string, pedidoId: string) {
  const { usuario, atletica } = await exigirAdmin(slug);
  const pedido = await prisma.pedido.findFirst({ where: { id: pedidoId, atleticaId: atletica.id } });
  return { usuario, atletica, pedido };
}

const textoObrigatorio = (msg: string) => z.string().trim().min(3, msg).max(500);

export async function marcarPagoManualAcao(
  slug: string,
  pedidoId: string,
  entrada: { forma: unknown; observacao: unknown },
): Promise<Resultado> {
  const { usuario, atletica, pedido } = await pedidoDoAdmin(slug, pedidoId);
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  const parsed = z
    .object({ forma: z.enum(["PIX", "CARTAO"]), observacao: textoObrigatorio("Escreva uma observação (ex.: pago em dinheiro na sede).") })
    .safeParse(entrada);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message };
  if (pedido.statusPagamento === "PAGO") return { ok: false, erro: "O pedido já está pago." };
  if (pedido.statusPagamento === "CANCELADO") return { ok: false, erro: "Pedido cancelado não pode ser marcado como pago." };

  const pagamento = await prisma.pagamento.create({
    data: {
      pedidoId: pedido.id,
      provedor: "MANUAL",
      metodo: parsed.data.forma,
      status: "PENDENTE",
      valorCentavos: pedido.totalCentavos,
      observacao: parsed.data.observacao,
      payloadBruto: { registradoPor: usuario.email, registradoEm: new Date().toISOString() },
    },
  });
  await aplicarStatusPagamento(pagamento.id, "APROVADO");
  await registrarLog(prisma, {
    atleticaId: atletica.id,
    usuarioId: usuario.id,
    acao: "marcar_pago_manual",
    entidade: "Pedido",
    entidadeId: pedido.id,
    detalhes: { numero: pedido.numero, forma: parsed.data.forma, observacao: parsed.data.observacao, statusAnterior: pedido.statusPagamento },
  });
  revalidatePath(`/${atletica.slug}/admin`, "layout");
  return { ok: true };
}

export async function alternarRetiradaAcao(slug: string, pedidoId: string): Promise<Resultado> {
  const { usuario, atletica, pedido } = await pedidoDoAdmin(slug, pedidoId);
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  if (pedido.statusPagamento !== "PAGO") return { ok: false, erro: "Só pedidos pagos podem ser retirados." };
  const retirado = !pedido.retirado;
  await prisma.$transaction(async (tx) => {
    await tx.pedido.update({ where: { id: pedido.id }, data: { retirado, retiradoEm: retirado ? new Date() : null } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: retirado ? "marcar_retirado" : "desfazer_retirada",
      entidade: "Pedido",
      entidadeId: pedido.id,
      detalhes: { numero: pedido.numero },
    });
  });
  revalidatePath(`/${atletica.slug}/admin`, "layout");
  return { ok: true };
}

export async function cancelarPedidoAcao(slug: string, pedidoId: string, motivo: unknown): Promise<Resultado> {
  const { usuario, atletica, pedido } = await pedidoDoAdmin(slug, pedidoId);
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  const parsed = textoObrigatorio("Informe o motivo do cancelamento.").safeParse(motivo);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message };
  if (pedido.statusPagamento === "CANCELADO") return { ok: false, erro: "O pedido já está cancelado." };

  const nota = `Cancelado: ${parsed.data}${pedido.statusPagamento === "PAGO" ? " (estava pago: verificar estorno)" : ""}`;
  await prisma.$transaction(async (tx) => {
    await tx.pedido.update({
      where: { id: pedido.id },
      data: {
        statusPagamento: "CANCELADO",
        observacoes: [pedido.observacoes, nota].filter(Boolean).join("\n"),
      },
    });
    await tx.pagamento.updateMany({ where: { pedidoId: pedido.id, status: "PENDENTE" }, data: { status: "CANCELADO" } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "cancelar_pedido",
      entidade: "Pedido",
      entidadeId: pedido.id,
      detalhes: { numero: pedido.numero, motivo: parsed.data, statusAnterior: pedido.statusPagamento },
    });
  });
  revalidatePath(`/${atletica.slug}/admin`, "layout");
  return { ok: true };
}

export async function salvarObservacoesAcao(slug: string, pedidoId: string, texto: unknown): Promise<Resultado> {
  const { usuario, atletica, pedido } = await pedidoDoAdmin(slug, pedidoId);
  if (!pedido) return { ok: false, erro: "Pedido não encontrado." };
  const parsed = z.string().trim().max(2000).safeParse(texto);
  if (!parsed.success) return { ok: false, erro: "Observação muito longa." };
  await prisma.$transaction(async (tx) => {
    await tx.pedido.update({ where: { id: pedido.id }, data: { observacoes: parsed.data || null } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "editar_observacoes",
      entidade: "Pedido",
      entidadeId: pedido.id,
      detalhes: { antes: pedido.observacoes, depois: parsed.data },
    });
  });
  revalidatePath(`/${atletica.slug}/admin`, "layout");
  return { ok: true };
}
