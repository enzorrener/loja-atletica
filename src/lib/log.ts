import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

type Cliente = Pick<typeof prisma, "logAdmin"> | Prisma.TransactionClient;

/** Registra uma ação manual do admin (marcar pago, cancelar, editar preço, fechar lote...). */
export async function registrarLog(
  cliente: Cliente,
  dados: {
    atleticaId: string;
    usuarioId: string;
    acao: string;
    entidade: "Pedido" | "Produto" | "Lote" | "Atletica";
    entidadeId: string;
    detalhes?: Record<string, unknown>;
  },
) {
  await cliente.logAdmin.create({
    data: { ...dados, detalhes: (dados.detalhes ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}
