"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { exigirAdmin } from "@/lib/auth";
import { registrarLog } from "@/lib/log";

const urlFoto = z
  .string()
  .max(500)
  .refine(
    (u) =>
      u.startsWith("/uploads/") ||
      u.startsWith("/exemplos/") ||
      /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(u),
    "Foto inválida.",
  );

const produtoSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome do produto.").max(120),
  descricao: z.string().trim().max(2000),
  precoCentavos: z.number().int().min(1, "Informe um preço maior que zero.").max(10_000_000),
  loteId: z.string().max(40).nullable(),
  ativo: z.boolean(),
  fotos: z.array(urlFoto).max(10, "No máximo 10 fotos."),
  variacoes: z
    .array(
      z.object({
        id: z.string().max(40).optional(),
        modelo: z.string().trim().min(1, "Toda variação precisa de modelo.").max(40),
        tamanho: z.string().trim().min(1, "Toda variação precisa de tamanho.").max(20),
        ativo: z.boolean(),
      }),
    )
    .min(1, "Cadastre pelo menos uma variação (modelo e tamanho).")
    .max(100),
});

export type DadosProduto = z.input<typeof produtoSchema>;
export type ResultadoProduto = { ok: true; id: string } | { ok: false; erro: string };

export async function salvarProdutoAcao(
  slug: string,
  produtoId: string | null,
  entrada: DadosProduto,
): Promise<ResultadoProduto> {
  const { usuario, atletica } = await exigirAdmin(slug);
  const parsed = produtoSchema.safeParse(entrada);
  if (!parsed.success) return { ok: false, erro: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const dados = parsed.data;

  const chaves = new Set<string>();
  for (const v of dados.variacoes) {
    const chave = `${v.modelo.toLowerCase()}|${v.tamanho.toLowerCase()}`;
    if (chaves.has(chave)) return { ok: false, erro: `Variação repetida: ${v.modelo} ${v.tamanho}.` };
    chaves.add(chave);
  }

  if (dados.loteId) {
    const lote = await prisma.lote.findFirst({ where: { id: dados.loteId, atleticaId: atletica.id } });
    if (!lote) return { ok: false, erro: "Lote inválido." };
  }

  const atual = produtoId
    ? await prisma.produto.findFirst({
        where: { id: produtoId, atleticaId: atletica.id },
        include: { variacoes: { include: { _count: { select: { itens: true } } } } },
      })
    : null;
  if (produtoId && !atual) return { ok: false, erro: "Produto não encontrado." };

  if (atual) {
    const idsAtuais = new Set(atual.variacoes.map((v) => v.id));
    for (const v of dados.variacoes) {
      if (v.id && !idsAtuais.has(v.id)) return { ok: false, erro: "Variação inválida." };
    }
    const mantidas = new Set(dados.variacoes.map((v) => v.id).filter(Boolean));
    const comVenda = atual.variacoes.find((v) => !mantidas.has(v.id) && v._count.itens > 0);
    if (comVenda) {
      return {
        ok: false,
        erro: `A variação ${comVenda.modelo} ${comVenda.tamanho} já tem vendas e não pode ser removida. Desative-a.`,
      };
    }
  }

  const camposProduto = {
    nome: dados.nome,
    descricao: dados.descricao,
    precoCentavos: dados.precoCentavos,
    loteId: dados.loteId,
    ativo: dados.ativo,
    fotos: dados.fotos,
  };

  try {
    const id = await prisma.$transaction(async (tx) => {
      if (!atual) {
        const novo = await tx.produto.create({
          data: {
            ...camposProduto,
            atleticaId: atletica.id,
            variacoes: {
              create: dados.variacoes.map((v, ordem) => ({ modelo: v.modelo, tamanho: v.tamanho, ativo: v.ativo, ordem })),
            },
          },
        });
        await registrarLog(tx, {
          atleticaId: atletica.id,
          usuarioId: usuario.id,
          acao: "criar_produto",
          entidade: "Produto",
          entidadeId: novo.id,
          detalhes: { nome: dados.nome, precoCentavos: dados.precoCentavos },
        });
        return novo.id;
      }

      const mantidas = new Set(dados.variacoes.map((v) => v.id).filter(Boolean));
      const removidas = atual.variacoes.filter((v) => !mantidas.has(v.id));
      if (removidas.length) await tx.variacao.deleteMany({ where: { id: { in: removidas.map((v) => v.id) } } });

      // Renomeia temporariamente para evitar conflito de unicidade ao trocar nomes entre variações.
      for (const v of dados.variacoes) {
        if (v.id) await tx.variacao.update({ where: { id: v.id }, data: { modelo: `__tmp_${v.id}`, tamanho: v.id } });
      }
      for (const [ordem, v] of dados.variacoes.entries()) {
        const campos = { modelo: v.modelo, tamanho: v.tamanho, ativo: v.ativo, ordem };
        if (v.id) await tx.variacao.update({ where: { id: v.id }, data: campos });
        else await tx.variacao.create({ data: { ...campos, produtoId: atual.id } });
      }

      await tx.produto.update({ where: { id: atual.id }, data: camposProduto });

      if (atual.precoCentavos !== dados.precoCentavos) {
        await registrarLog(tx, {
          atleticaId: atletica.id,
          usuarioId: usuario.id,
          acao: "editar_preco",
          entidade: "Produto",
          entidadeId: atual.id,
          detalhes: { nome: dados.nome, antes: atual.precoCentavos, depois: dados.precoCentavos },
        });
      }
      await registrarLog(tx, {
        atleticaId: atletica.id,
        usuarioId: usuario.id,
        acao: "editar_produto",
        entidade: "Produto",
        entidadeId: atual.id,
        detalhes: {
          antes: { nome: atual.nome, loteId: atual.loteId, ativo: atual.ativo, fotos: atual.fotos.length },
          depois: { nome: dados.nome, loteId: dados.loteId, ativo: dados.ativo, fotos: dados.fotos.length },
          variacoesRemovidas: removidas.map((v) => `${v.modelo} ${v.tamanho}`),
        },
      });
      return atual.id;
    });
    revalidatePath(`/${atletica.slug}`, "layout");
    return { ok: true, id };
  } catch (e) {
    console.error("Erro ao salvar produto", e);
    return { ok: false, erro: "Não foi possível salvar o produto. Tente novamente." };
  }
}

export async function alternarAtivoProdutoAcao(slug: string, produtoId: string) {
  const { usuario, atletica } = await exigirAdmin(slug);
  const produto = await prisma.produto.findFirst({ where: { id: produtoId, atleticaId: atletica.id } });
  if (!produto) return;
  await prisma.$transaction(async (tx) => {
    await tx.produto.update({ where: { id: produto.id }, data: { ativo: !produto.ativo } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: produto.ativo ? "desativar_produto" : "ativar_produto",
      entidade: "Produto",
      entidadeId: produto.id,
      detalhes: { nome: produto.nome },
    });
  });
  revalidatePath(`/${atletica.slug}`, "layout");
}

export async function excluirProdutoAcao(slug: string, produtoId: string): Promise<{ ok: boolean; erro?: string }> {
  const { usuario, atletica } = await exigirAdmin(slug);
  const produto = await prisma.produto.findFirst({ where: { id: produtoId, atleticaId: atletica.id } });
  if (!produto) return { ok: false, erro: "Produto não encontrado." };
  const vendas = await prisma.itemPedido.count({
    where: { OR: [{ produtoId: produto.id }, { variacao: { produtoId: produto.id } }] },
  });
  if (vendas > 0) return { ok: false, erro: "Este produto já tem vendas. Ele pode apenas ser desativado." };

  await prisma.$transaction(async (tx) => {
    await tx.produto.delete({ where: { id: produto.id } });
    await registrarLog(tx, {
      atleticaId: atletica.id,
      usuarioId: usuario.id,
      acao: "excluir_produto",
      entidade: "Produto",
      entidadeId: produto.id,
      detalhes: { nome: produto.nome, precoCentavos: produto.precoCentavos },
    });
  });
  revalidatePath(`/${atletica.slug}`, "layout");
  return { ok: true };
}
