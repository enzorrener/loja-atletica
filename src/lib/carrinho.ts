"use client";
// Carrinho salvo no navegador (localStorage), separado por atlética.
// Os preços guardados aqui servem só para exibição: o servidor sempre
// recalcula a partir do banco ao criar o pedido.
import { useSyncExternalStore } from "react";

export type ItemCarrinho = {
  variacaoId: string;
  produtoId: string;
  produtoNome: string;
  modelo: string;
  tamanho: string;
  precoCentavos: number;
  quantidade: number;
  foto: string | null;
};

export const MAX_QUANTIDADE = 20;
const VAZIO: ItemCarrinho[] = [];
const ouvintes = new Set<() => void>();
const cache = new Map<string, { bruto: string | null; itens: ItemCarrinho[] }>();

const chave = (slug: string) => `carrinho:${slug}`;

function valido(i: unknown): i is ItemCarrinho {
  if (!i || typeof i !== "object") return false;
  const o = i as Record<string, unknown>;
  return (
    typeof o.variacaoId === "string" &&
    typeof o.produtoNome === "string" &&
    typeof o.precoCentavos === "number" &&
    typeof o.quantidade === "number" &&
    o.quantidade > 0
  );
}

export function lerCarrinho(slug: string): ItemCarrinho[] {
  if (typeof window === "undefined") return VAZIO;
  const bruto = window.localStorage.getItem(chave(slug));
  const emCache = cache.get(slug);
  if (emCache && emCache.bruto === bruto) return emCache.itens;
  let itens: ItemCarrinho[] = VAZIO;
  try {
    const lido = bruto ? JSON.parse(bruto) : [];
    itens = Array.isArray(lido) ? lido.filter(valido) : VAZIO;
  } catch {
    itens = VAZIO;
  }
  cache.set(slug, { bruto, itens });
  return itens;
}

function salvar(slug: string, itens: ItemCarrinho[]) {
  window.localStorage.setItem(chave(slug), JSON.stringify(itens));
  ouvintes.forEach((f) => f());
}

export function adicionarAoCarrinho(slug: string, item: ItemCarrinho) {
  const itens = [...lerCarrinho(slug)];
  const idx = itens.findIndex((i) => i.variacaoId === item.variacaoId);
  if (idx >= 0) {
    itens[idx] = {
      ...itens[idx],
      ...item,
      quantidade: Math.min(MAX_QUANTIDADE, itens[idx].quantidade + item.quantidade),
    };
  } else {
    itens.push({ ...item, quantidade: Math.min(MAX_QUANTIDADE, item.quantidade) });
  }
  salvar(slug, itens);
}

export function alterarQuantidade(slug: string, variacaoId: string, quantidade: number) {
  const itens = lerCarrinho(slug)
    .map((i) =>
      i.variacaoId === variacaoId ? { ...i, quantidade: Math.min(MAX_QUANTIDADE, quantidade) } : i,
    )
    .filter((i) => i.quantidade > 0);
  salvar(slug, itens);
}

export function removerDoCarrinho(slug: string, variacaoIds: string[]) {
  salvar(
    slug,
    lerCarrinho(slug).filter((i) => !variacaoIds.includes(i.variacaoId)),
  );
}

/** Atualiza nome/preço exibidos com os valores atuais vindos do servidor. */
export function atualizarPrecos(
  slug: string,
  atuais: { variacaoId: string; produtoNome: string; precoUnitarioCentavos: number }[],
) {
  const porId = new Map(atuais.map((a) => [a.variacaoId, a]));
  let mudou = false;
  const itens = lerCarrinho(slug).map((i) => {
    const a = porId.get(i.variacaoId);
    if (a && (a.precoUnitarioCentavos !== i.precoCentavos || a.produtoNome !== i.produtoNome)) {
      mudou = true;
      return { ...i, precoCentavos: a.precoUnitarioCentavos, produtoNome: a.produtoNome };
    }
    return i;
  });
  if (mudou) salvar(slug, itens);
}

export function limparCarrinho(slug: string) {
  window.localStorage.removeItem(chave(slug));
  ouvintes.forEach((f) => f());
}

function assinar(callback: () => void) {
  ouvintes.add(callback);
  const aoMudarStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("carrinho:")) callback();
  };
  window.addEventListener("storage", aoMudarStorage);
  return () => {
    ouvintes.delete(callback);
    window.removeEventListener("storage", aoMudarStorage);
  };
}

export function useCarrinho(slug: string) {
  return useSyncExternalStore(
    assinar,
    () => lerCarrinho(slug),
    () => VAZIO,
  );
}

export function resumoCarrinho(itens: ItemCarrinho[]) {
  return {
    quantidade: itens.reduce((s, i) => s + i.quantidade, 0),
    totalCentavos: itens.reduce((s, i) => s + i.quantidade * i.precoCentavos, 0),
  };
}
