"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { adicionarAoCarrinho, MAX_QUANTIDADE } from "@/lib/carrinho";
import { formatarReais } from "@/lib/format";
import { FotoProduto } from "@/components/loja/foto-produto";
import { IconeCheck, IconeMais, IconeMenos } from "@/components/icones";

type Variacao = { id: string; modelo: string; tamanho: string; ativo: boolean };
type Produto = {
  id: string;
  nome: string;
  descricao: string;
  precoCentavos: number;
  fotos: string[];
  variacoes: Variacao[];
};

function unicos<T>(lista: T[]) {
  return [...new Set(lista)];
}

export function SeletorProduto({ slug, produto }: { slug: string; produto: Produto }) {
  const ativas = produto.variacoes.filter((v) => v.ativo);
  const modelos = unicos(ativas.map((v) => v.modelo));

  const [modelo, setModelo] = useState<string | null>(modelos.length === 1 ? modelos[0] : null);
  const tamanhosDoModelo = useMemo(
    () => produto.variacoes.filter((v) => v.modelo === modelo),
    [produto.variacoes, modelo],
  );
  const tamanhosAtivos = tamanhosDoModelo.filter((v) => v.ativo);
  const [variacaoId, setVariacaoId] = useState<string | null>(
    modelos.length === 1 && ativas.length === 1 ? ativas[0].id : null,
  );
  const [quantidade, setQuantidade] = useState(1);
  const [adicionado, setAdicionado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const galeria = useRef<HTMLDivElement>(null);

  const variacao = produto.variacoes.find((v) => v.id === variacaoId) ?? null;

  function escolherModelo(m: string) {
    setModelo(m);
    const ativosDoModelo = produto.variacoes.filter((v) => v.modelo === m && v.ativo);
    setVariacaoId(ativosDoModelo.length === 1 ? ativosDoModelo[0].id : null);
    setAviso(null);
    setAdicionado(false);
  }

  function adicionar() {
    if (!modelo) return setAviso("Escolha o modelo.");
    if (!variacao) return setAviso("Escolha o tamanho.");
    adicionarAoCarrinho(slug, {
      variacaoId: variacao.id,
      produtoId: produto.id,
      produtoNome: produto.nome,
      modelo: variacao.modelo,
      tamanho: variacao.tamanho,
      precoCentavos: produto.precoCentavos,
      quantidade,
      foto: produto.fotos[0] ?? null,
    });
    setAviso(null);
    setAdicionado(true);
  }

  function irParaFoto(i: number) {
    const el = galeria.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  const fotos = produto.fotos.length > 0 ? produto.fotos : [null];

  return (
    <div className="flex flex-col gap-5 pb-28 md:grid md:grid-cols-2 md:gap-8 md:pb-0">
      {/* Galeria: desliza com o dedo no celular */}
      <div className="-mx-4 md:mx-0">
        <div
          ref={galeria}
          onScroll={(e) => {
            const el = e.currentTarget;
            setFotoAtual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:rounded-2xl [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((f, i) => (
            <FotoProduto
              key={i}
              src={f}
              alt={`${produto.nome}, foto ${i + 1}`}
              className="aspect-square w-full shrink-0 snap-center"
            />
          ))}
        </div>
        {fotos.length > 1 && (
          <div className="mt-3 flex justify-center gap-2">
            {fotos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => irParaFoto(i)}
                aria-label={`Ver foto ${i + 1}`}
                className={`h-2.5 rounded-full transition-all ${i === fotoAtual ? "w-6 bg-primaria" : "w-2.5 bg-slate-300"}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-xl leading-tight font-bold sm:text-2xl">{produto.nome}</h1>
          <p className="mt-1 text-2xl font-bold text-primaria">{formatarReais(produto.precoCentavos)}</p>
          {produto.descricao && (
            <p className="mt-3 text-sm whitespace-pre-line text-slate-600">{produto.descricao}</p>
          )}
        </div>

        {modelos.length > 1 && (
          <fieldset>
            <legend className="rotulo">Modelo</legend>
            <div className="flex flex-wrap gap-2">
              {modelos.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => escolherModelo(m)}
                  aria-pressed={modelo === m}
                  className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition ${
                    modelo === m
                      ? "border-primaria bg-primaria text-white"
                      : "border-slate-300 bg-superficie text-slate-800 hover:border-slate-400"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        {modelo && !(tamanhosAtivos.length === 1 && tamanhosDoModelo.length === 1) && (
          <fieldset>
            <legend className="rotulo">Tamanho</legend>
            <div className="flex flex-wrap gap-2">
              {tamanhosDoModelo.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  disabled={!v.ativo}
                  onClick={() => {
                    setVariacaoId(v.id);
                    setAviso(null);
                    setAdicionado(false);
                  }}
                  aria-pressed={variacaoId === v.id}
                  className={`min-h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:line-through ${
                    variacaoId === v.id
                      ? "border-primaria bg-primaria text-white"
                      : "border-slate-300 bg-superficie text-slate-800 hover:border-slate-400"
                  }`}
                >
                  {v.tamanho}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div>
          <span className="rotulo">Quantidade</span>
          <div className="inline-flex items-center rounded-xl border border-slate-300 bg-superficie">
            <button
              type="button"
              onClick={() => setQuantidade((q) => Math.max(1, q - 1))}
              disabled={quantidade <= 1}
              aria-label="Diminuir quantidade"
              className="flex h-11 w-12 items-center justify-center disabled:opacity-40"
            >
              <IconeMenos />
            </button>
            <span className="w-10 text-center text-base font-semibold" aria-live="polite">
              {quantidade}
            </span>
            <button
              type="button"
              onClick={() => setQuantidade((q) => Math.min(MAX_QUANTIDADE, q + 1))}
              disabled={quantidade >= MAX_QUANTIDADE}
              aria-label="Aumentar quantidade"
              className="flex h-11 w-12 items-center justify-center disabled:opacity-40"
            >
              <IconeMais />
            </button>
          </div>
        </div>

        {adicionado && (
          <div className="flex flex-col gap-3 rounded-2xl border border-green-200 bg-green-50 p-4" role="status">
            <p className="flex items-center gap-2 font-semibold text-green-800">
              <IconeCheck className="h-5 w-5" /> Adicionado ao carrinho
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link href={`/${slug}`} className="btn-secundario">
                Continuar comprando
              </Link>
              <Link href={`/${slug}/carrinho`} className="btn-primario">
                Ver carrinho
              </Link>
            </div>
          </div>
        )}

        {/* Botão fixo no celular; normal no computador */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-superficie/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:static md:border-0 md:bg-transparent md:p-0">
          {aviso && <p className="mb-2 text-center text-sm font-medium text-red-600">{aviso}</p>}
          <button type="button" onClick={adicionar} className="btn-primario w-full py-3.5 text-base">
            Adicionar {formatarReais(produto.precoCentavos * quantidade)}
          </button>
        </div>
      </div>
    </div>
  );
}
