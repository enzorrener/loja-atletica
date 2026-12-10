"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  alterarQuantidade,
  atualizarPrecos,
  limparCarrinho,
  MAX_QUANTIDADE,
  removerDoCarrinho,
  resumoCarrinho,
  useCarrinho,
} from "@/lib/carrinho";
import { formatarReais, formatarWhatsapp } from "@/lib/format";
import { useHidratado } from "@/lib/use-hidratado";
import { FotoProduto } from "@/components/loja/foto-produto";
import { IconeLixeira, IconeMais, IconeMenos, IconeSacola } from "@/components/icones";
import { criarPedidoAcao, precificarCarrinhoAcao } from "../acoes";

type Precificacao = Awaited<ReturnType<typeof precificarCarrinhoAcao>>;
type Dados = { nome: string; whatsapp: string; email: string; curso: string };

const chaveComprador = (slug: string) => `comprador:${slug}`;

function lerComprador(slug: string): Dados {
  const vazio = { nome: "", whatsapp: "", email: "", curso: "" };
  try {
    const salvo = JSON.parse(window.localStorage.getItem(chaveComprador(slug)) ?? "null");
    return salvo && typeof salvo === "object" ? { ...vazio, ...salvo } : vazio;
  } catch {
    return vazio;
  }
}

export function Checkout({ slug }: { slug: string }) {
  const hidratado = useHidratado();
  if (!hidratado) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }
  return <CheckoutCliente slug={slug} />;
}

function CheckoutCliente({ slug }: { slug: string }) {
  const router = useRouter();
  const itens = useCarrinho(slug);
  const [precos, setPrecos] = useState<Precificacao | null>(null);
  const [dados, setDados] = useState<Dados>(() => lerComprador(slug));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, iniciarEnvio] = useTransition();

  // Recalcula no servidor sempre que itens ou quantidades mudam.
  const chaveItens = useMemo(
    () => JSON.stringify(itens.map((i) => [i.variacaoId, i.quantidade])),
    [itens],
  );
  useEffect(() => {
    const entrada = (JSON.parse(chaveItens) as [string, number][]).map(([variacaoId, quantidade]) => ({
      variacaoId,
      quantidade,
    }));
    if (entrada.length === 0) return;
    let ativo = true;
    precificarCarrinhoAcao(slug, entrada).then((r) => {
      if (!ativo) return;
      setPrecos(r);
      atualizarPrecos(slug, r.itens);
    });
    return () => {
      ativo = false;
    };
  }, [chaveItens, slug]);

  const { quantidade, totalCentavos: totalLocal } = resumoCarrinho(itens);
  const indisponiveis = new Set(precos?.indisponiveis ?? []);
  const total = precos ? precos.totalCentavos : totalLocal;

  if (itens.length === 0) {
    return (
      <div className="cartao flex flex-col items-center gap-3 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <IconeSacola className="h-7 w-7" />
        </span>
        <h1 className="text-lg font-bold">Seu carrinho está vazio</h1>
        <Link href={`/${slug}`} className="btn-primario mt-2">
          Ver produtos
        </Link>
      </div>
    );
  }

  function campo<K extends keyof Dados>(nome: K, valor: string) {
    setDados((d) => ({ ...d, [nome]: nome === "whatsapp" ? formatarWhatsapp(valor) : valor }));
    if (erros[nome]) setErros((e) => ({ ...e, [nome]: "" }));
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErroGeral(null);
    iniciarEnvio(async () => {
      const r = await criarPedidoAcao(
        slug,
        itens.map((i) => ({ variacaoId: i.variacaoId, quantidade: i.quantidade })),
        dados,
      );
      if (!r.ok) {
        setErros(r.campos ?? {});
        setErroGeral(r.erro);
        return;
      }
      window.localStorage.setItem(chaveComprador(slug), JSON.stringify(dados));
      limparCarrinho(slug);
      router.push(`/${slug}/pagamento/${r.pedidoId}`);
    });
  }

  const vendasFechadas = precos && !precos.vendasAbertas;

  return (
    <form onSubmit={enviar} className="flex flex-col gap-6 md:grid md:grid-cols-[1fr_minmax(0,22rem)] md:items-start">
      <section className="flex flex-col gap-3">
        <h1 className="text-lg font-bold">
          Seu carrinho <span className="font-normal text-slate-500">({quantidade} {quantidade === 1 ? "item" : "itens"})</span>
        </h1>

        {vendasFechadas && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            As vendas foram encerradas. Não é possível concluir este pedido.
          </p>
        )}
        {indisponiveis.size > 0 && !vendasFechadas && (
          <div className="flex flex-col gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
            <p>Alguns itens não estão mais disponíveis.</p>
            <button
              type="button"
              className="self-start font-semibold underline"
              onClick={() => removerDoCarrinho(slug, [...indisponiveis])}
            >
              Remover itens indisponíveis
            </button>
          </div>
        )}

        <ul className="flex flex-col gap-3">
          {itens.map((i) => {
            const indisponivel = indisponiveis.has(i.variacaoId);
            return (
              <li key={i.variacaoId} className={`cartao flex gap-3 p-3 ${indisponivel ? "opacity-60" : ""}`}>
                <FotoProduto src={i.foto} alt={i.produtoNome} className="h-20 w-20 shrink-0 rounded-xl" />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="line-clamp-2 text-sm leading-snug font-medium">{i.produtoNome}</p>
                  <p className="text-xs text-slate-500">
                    {i.modelo} · {i.tamanho}
                    {indisponivel && <span className="ml-1 font-semibold text-amber-700">Indisponível</span>}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        aria-label="Diminuir"
                        onClick={() => alterarQuantidade(slug, i.variacaoId, i.quantidade - 1)}
                        className="flex h-9 w-9 items-center justify-center"
                      >
                        {i.quantidade === 1 ? <IconeLixeira className="h-4 w-4" /> : <IconeMenos className="h-4 w-4" />}
                      </button>
                      <span className="w-7 text-center text-sm font-semibold">{i.quantidade}</span>
                      <button
                        type="button"
                        aria-label="Aumentar"
                        disabled={i.quantidade >= MAX_QUANTIDADE}
                        onClick={() => alterarQuantidade(slug, i.variacaoId, i.quantidade + 1)}
                        className="flex h-9 w-9 items-center justify-center disabled:opacity-40"
                      >
                        <IconeMais className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="text-sm font-bold">{formatarReais(i.precoCentavos * i.quantidade)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Link href={`/${slug}`} className="text-center text-sm font-semibold text-primaria">
          Adicionar mais produtos
        </Link>
      </section>

      <section className="cartao flex flex-col gap-4 md:sticky md:top-20">
        <h2 className="text-lg font-bold">Seus dados</h2>
        <p className="-mt-2 text-sm text-slate-500">Não precisa criar conta.</p>

        <Campo id="nome" rotulo="Nome completo" erro={erros.nome}>
          <input
            id="nome"
            className="campo"
            autoComplete="name"
            value={dados.nome}
            onChange={(e) => campo("nome", e.target.value)}
            required
          />
        </Campo>
        <Campo id="whatsapp" rotulo="WhatsApp" erro={erros.whatsapp}>
          <input
            id="whatsapp"
            className="campo"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="(11) 91234-5678"
            value={dados.whatsapp}
            onChange={(e) => campo("whatsapp", e.target.value)}
            required
          />
        </Campo>
        <Campo id="email" rotulo="E-mail (opcional)" erro={erros.email}>
          <input
            id="email"
            className="campo"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={dados.email}
            onChange={(e) => campo("email", e.target.value)}
          />
        </Campo>
        <Campo id="curso" rotulo="Curso e período" erro={erros.curso}>
          <input
            id="curso"
            className="campo"
            placeholder="Ex.: Medicina, 3º período"
            value={dados.curso}
            onChange={(e) => campo("curso", e.target.value)}
            required
          />
        </Campo>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4">
          <span className="text-slate-600">Total</span>
          <span className="text-xl font-bold">{formatarReais(total)}</span>
        </div>

        {erroGeral && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {erroGeral}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando || Boolean(vendasFechadas) || indisponiveis.size > 0}
          className="btn-primario w-full py-3.5 text-base"
        >
          {enviando ? "Criando pedido..." : "Ir para o pagamento"}
        </button>
      </section>
    </form>
  );
}

function Campo({ id, rotulo, erro, children }: { id: string; rotulo: string; erro?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="rotulo">
        {rotulo}
      </label>
      {children}
      {erro && <p className="mt-1 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
