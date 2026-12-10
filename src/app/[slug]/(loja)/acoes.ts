"use server";
// Ações de servidor da loja pública. Toda entrada é validada com zod e
// todo acesso é filtrado pela atlética do slug.
import { z } from "zod";
import { prisma } from "@/lib/db";
import { buscarAtletica } from "@/lib/atletica";
import { ipCliente, registrarTentativa } from "@/lib/limite";
import { ErroPedido, criarPedido, precificarCarrinho } from "@/lib/pedidos";
import { ErroPagamento, iniciarPagamento, simularAprovacao } from "@/lib/pagamentos";
import {
  consultaPedidoSchema,
  dadosCompradorSchema,
  itensCarrinhoSchema,
} from "@/lib/validacao";

const slugSchema = z.string().min(1).max(60);
const idSchema = z.string().min(1).max(40);

async function atleticaDoSlug(slug: unknown) {
  const s = slugSchema.safeParse(slug);
  if (!s.success) return null;
  return buscarAtletica(s.data);
}

export async function precificarCarrinhoAcao(slug: string, itens: unknown) {
  const atletica = await atleticaDoSlug(slug);
  const parsed = itensCarrinhoSchema.safeParse(itens);
  if (!atletica || !parsed.success) {
    return { vendasAbertas: false, itens: [], indisponiveis: [], totalCentavos: 0 };
  }
  const r = await precificarCarrinho(atletica.id, parsed.data);
  return {
    vendasAbertas: Boolean(r.lote),
    itens: r.itens,
    indisponiveis: r.indisponiveis,
    totalCentavos: r.totalCentavos,
  };
}

export type ResultadoCriarPedido =
  | { ok: true; pedidoId: string }
  | { ok: false; erro: string; campos?: Record<string, string> };

export async function criarPedidoAcao(
  slug: string,
  itens: unknown,
  dados: unknown,
): Promise<ResultadoCriarPedido> {
  const atletica = await atleticaDoSlug(slug);
  if (!atletica) return { ok: false, erro: "Loja não encontrada." };

  const comprador = dadosCompradorSchema.safeParse(dados);
  if (!comprador.success) {
    const campos: Record<string, string> = {};
    for (const issue of comprador.error.issues) {
      const campo = String(issue.path[0] ?? "");
      if (campo && !campos[campo]) campos[campo] = issue.message;
    }
    return { ok: false, erro: "Confira os dados destacados.", campos };
  }
  const carrinho = itensCarrinhoSchema.safeParse(itens);
  if (!carrinho.success) return { ok: false, erro: "Carrinho inválido ou vazio." };

  // Evita criação de pedidos em massa por um mesmo IP.
  const ip = await ipCliente();
  if (!(await registrarTentativa(`pedido:${atletica.id}:${ip}`, 15, 600))) {
    return { ok: false, erro: "Muitos pedidos em sequência. Aguarde alguns minutos." };
  }

  try {
    const pedido = await criarPedido(atletica.id, carrinho.data, comprador.data);
    return { ok: true, pedidoId: pedido.id };
  } catch (e) {
    if (e instanceof ErroPedido) return { ok: false, erro: e.message };
    console.error("Erro ao criar pedido", e);
    return { ok: false, erro: "Não foi possível criar o pedido. Tente novamente." };
  }
}

export type CobrancaPublica = {
  id: string;
  metodo: "PIX" | "CARTAO";
  provedor: "MOCK" | "MERCADOPAGO" | "MANUAL";
  pixCopiaECola: string | null;
  pixQrBase64: string | null;
  checkoutUrl: string | null;
  expiraEm: string | null;
};

async function pedidoDaAtletica(slug: unknown, pedidoId: unknown) {
  const atletica = await atleticaDoSlug(slug);
  const id = idSchema.safeParse(pedidoId);
  if (!atletica || !id.success) return null;
  return prisma.pedido.findFirst({ where: { id: id.data, atleticaId: atletica.id }, select: { id: true } });
}

export async function iniciarPagamentoAcao(
  slug: string,
  pedidoId: string,
  metodo: unknown,
): Promise<{ ok: true; cobranca: CobrancaPublica } | { ok: false; erro: string }> {
  const m = z.enum(["PIX", "CARTAO"]).safeParse(metodo);
  const pedido = await pedidoDaAtletica(slug, pedidoId);
  if (!pedido || !m.success) return { ok: false, erro: "Pedido não encontrado." };
  try {
    const p = await iniciarPagamento(pedido.id, m.data);
    return {
      ok: true,
      cobranca: {
        id: p.id,
        metodo: p.metodo ?? m.data,
        provedor: p.provedor,
        pixCopiaECola: p.pixCopiaECola,
        pixQrBase64: p.pixQrBase64,
        checkoutUrl: p.checkoutUrl,
        expiraEm: p.expiraEm?.toISOString() ?? null,
      },
    };
  } catch (e) {
    if (e instanceof ErroPagamento) return { ok: false, erro: e.message };
    console.error("Erro ao iniciar pagamento", e);
    return { ok: false, erro: "Não foi possível gerar o pagamento. Tente novamente." };
  }
}

export async function simularPagamentoAcao(
  slug: string,
  pedidoId: string,
  metodo: unknown,
): Promise<{ ok: boolean; erro?: string }> {
  const m = z.enum(["PIX", "CARTAO"]).safeParse(metodo);
  const pedido = await pedidoDaAtletica(slug, pedidoId);
  if (!pedido || !m.success) return { ok: false, erro: "Pedido não encontrado." };
  try {
    await simularAprovacao(pedido.id, m.data);
    return { ok: true };
  } catch (e) {
    if (e instanceof ErroPagamento) return { ok: false, erro: e.message };
    console.error("Erro ao simular pagamento", e);
    return { ok: false, erro: "Não foi possível simular o pagamento." };
  }
}

export type EstadoConsulta =
  | { tipo: "inicial" }
  | { tipo: "erro"; mensagem: string }
  | {
      tipo: "encontrado";
      pedido: {
        numero: string;
        criadoEm: string;
        statusPagamento: "PENDENTE" | "PAGO" | "RECUSADO" | "EXPIRADO" | "CANCELADO";
        retirado: boolean;
        retiradoEm: string | null;
        totalCentavos: number;
        loteNome: string;
        loteStatus: string;
        itens: { produtoNome: string; modelo: string; tamanho: string; quantidade: number }[];
        pagamentoUrl: string | null;
      };
    };

export async function consultarPedidoAcao(
  slug: string,
  _anterior: EstadoConsulta,
  formData: FormData,
): Promise<EstadoConsulta> {
  const atletica = await atleticaDoSlug(slug);
  if (!atletica) return { tipo: "erro", mensagem: "Loja não encontrada." };

  const ip = await ipCliente();
  if (!(await registrarTentativa(`consulta:${atletica.id}:${ip}`, 10, 600))) {
    return { tipo: "erro", mensagem: "Muitas consultas seguidas. Aguarde 10 minutos e tente de novo." };
  }

  const parsed = consultaPedidoSchema.safeParse({
    numero: formData.get("numero"),
    whatsapp: formData.get("whatsapp"),
  });
  if (!parsed.success) return { tipo: "erro", mensagem: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const pedido = await prisma.pedido.findFirst({
    where: { atleticaId: atletica.id, numero: parsed.data.numero, whatsapp: parsed.data.whatsapp },
    include: { itens: { orderBy: { produtoNome: "asc" } }, lote: true },
  });
  if (!pedido) {
    return { tipo: "erro", mensagem: "Pedido não encontrado. Confira o número e o WhatsApp usados na compra." };
  }

  return {
    tipo: "encontrado",
    pedido: {
      numero: pedido.numero,
      criadoEm: pedido.criadoEm.toISOString(),
      statusPagamento: pedido.statusPagamento,
      retirado: pedido.retirado,
      retiradoEm: pedido.retiradoEm?.toISOString() ?? null,
      totalCentavos: pedido.totalCentavos,
      loteNome: pedido.lote.nome,
      loteStatus: pedido.lote.status,
      itens: pedido.itens.map((i) => ({
        produtoNome: i.produtoNome,
        modelo: i.modelo,
        tamanho: i.tamanho,
        quantidade: i.quantidade,
      })),
      pagamentoUrl:
        pedido.statusPagamento === "PENDENTE" || pedido.statusPagamento === "RECUSADO"
          ? `/${atletica.slug}/pagamento/${pedido.id}`
          : null,
    },
  };
}
