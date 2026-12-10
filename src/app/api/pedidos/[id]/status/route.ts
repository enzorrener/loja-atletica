import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { expirarPagamentosVencidos } from "@/lib/pagamentos";

// Consultado pela tela de pagamento a cada poucos segundos.
// O id do pedido é um identificador aleatório (cuid), não sequencial.
export async function GET(_req: Request, ctx: RouteContext<"/api/pedidos/[id]/status">) {
  const { id } = await ctx.params;
  if (!id || id.length > 40) return NextResponse.json({ erro: "inválido" }, { status: 400 });

  await expirarPagamentosVencidos(id);
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    select: { statusPagamento: true, pagamentos: { select: { id: true, status: true } } },
  });
  if (!pedido) return NextResponse.json({ erro: "não encontrado" }, { status: 404 });

  return NextResponse.json(
    { statusPagamento: pedido.statusPagamento, pagamentos: pedido.pagamentos },
    { headers: { "Cache-Control": "no-store" } },
  );
}
