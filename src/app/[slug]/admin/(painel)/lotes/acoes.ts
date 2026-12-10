"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { deInputLocal } from "@/lib/datas";
import { registrarLog } from "@/lib/log";
import { StatusLote } from "@/generated/prisma/enums";

const loteSchema = z
  .object({
    nome: z.string().trim().min(2, "Informe o nome do lote.").max(80),
    abreEm: z.string().transform((v, ctx) => {
      const d = deInputLocal(v);
      if (!d) ctx.addIssue({ code: "custom", message: "Data de abertura inválida." });
      return d as Date;
    }),
    fechaEm: z.string().transform((v, ctx) => {
      const d = deInputLocal(v);
      if (!d) ctx.addIssue({ code: "custom", message: "Data de fechamento inválida." });
      return d as Date;
    }),
    status: z.enum(StatusLote),
  })
  .refine((d) => d.fechaEm > d.abreEm, { message: "O fechamento precisa ser depois da abertura.", path: ["fechaEm"] });

export type EstadoLote = { erro: string | null };

export async function salvarLoteAcao(
  slug: string,
  loteId: string | null,
  _anterior: EstadoLote,
  formData: FormData,
): Promise<EstadoLote> {
  const { usuario, atletica } = await exigirAdmin(slug);
  const parsed = loteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const dados = parsed.data;

  const atual = loteId ? await prisma.lote.findFirst({ where: { id: loteId, atleticaId: atletica.id } }) : null;
  if (loteId && !atual) return { erro: "Lote não encontrado." };

  if (dados.status === "ABERTO") {
    if (dados.fechaEm <= new Date()) {
      return { erro: "Para abrir o lote, a data de fechamento precisa estar no futuro." };
    }
    const outroAberto = await prisma.lote.findFirst({
      where: { atleticaId: atletica.id, status: "ABERTO", ...(loteId ? { id: { not: loteId } } : {}) },
    });
    if (outroAberto) return { erro: `Já existe um lote aberto (${outroAberto.nome}). Feche-o antes de abrir outro.` };
  }

  const id = await prisma.$transaction(async (tx) => {
    if (atual) {
      await tx.lote.update({ where: { id: atual.id }, data: dados });
      await registrarLog(tx, {
        atleticaId: atletica.id,
        usuarioId: usuario.id,
        acao: atual.status !== dados.status ? "alterar_status_lote" : "editar_lote",
        entidade: "Lote",
        entidadeId: atual.id,
        detalhes: {
          antes: { nome: atual.nome, abreEm: atual.abreEm, fechaEm: atual.fechaEm, status: atual.status },
          depois: dados,
        },
      });
      return atual.id;
    }
    const novo = await tx.lote.create({ data: { ...dados, atleticaId: atletica.id } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "criar_lote",
      entidade: "Lote",
      entidadeId: novo.id,
      detalhes: dados,
    });
    return novo.id;
  });

  revalidatePath(`/${atletica.slug}`, "layout");
  redirect(`/${atletica.slug}/admin/lotes/${id}?salvo=1`);
}

export async function fecharLoteAgoraAcao(slug: string, loteId: string) {
  const { usuario, atletica } = await exigirAdmin(slug);
  const lote = await prisma.lote.findFirst({ where: { id: loteId, atleticaId: atletica.id } });
  if (!lote) return;
  const agora = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.lote.update({
      where: { id: lote.id },
      data: { status: "FECHADO", fechaEm: lote.fechaEm > agora ? agora : lote.fechaEm },
    });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "fechar_lote",
      entidade: "Lote",
      entidadeId: lote.id,
      detalhes: { statusAnterior: lote.status, fechaEmAnterior: lote.fechaEm },
    });
  });
  revalidatePath(`/${atletica.slug}`, "layout");
  redirect(`/${atletica.slug}/admin/lotes/${lote.id}`);
}

export async function excluirLoteAcao(slug: string, loteId: string) {
  const { usuario, atletica } = await exigirAdmin(slug);
  const lote = await prisma.lote.findFirst({
    where: { id: loteId, atleticaId: atletica.id },
    include: { _count: { select: { pedidos: true } } },
  });
  if (!lote || lote._count.pedidos > 0) {
    redirect(`/${atletica.slug}/admin/lotes/${loteId}?erro=com-pedidos`);
  }
  await prisma.$transaction(async (tx) => {
    await tx.produto.updateMany({ where: { loteId: lote.id }, data: { loteId: null } });
    await tx.lote.delete({ where: { id: lote.id } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "excluir_lote",
      entidade: "Lote",
      entidadeId: lote.id,
      detalhes: { nome: lote.nome },
    });
  });
  redirect(`/${atletica.slug}/admin/lotes`);
}
