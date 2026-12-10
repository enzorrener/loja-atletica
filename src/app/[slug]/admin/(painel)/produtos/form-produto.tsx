"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { centavosParaInput, reaisParaCentavos } from "@/lib/format";
import { reduzirImagem } from "@/lib/imagem-cliente";
import { FotoProduto } from "@/components/loja/foto-produto";
import { IconeFechar, IconeLixeira, IconeUpload } from "@/components/icones";
import { salvarProdutoAcao } from "./acoes";

export type VariacaoForm = { chave: string; id?: string; modelo: string; tamanho: string; ativo: boolean; vendidos: number };
export type ValoresProduto = {
  nome: string;
  descricao: string;
  precoCentavos: number | null;
  loteId: string | null;
  ativo: boolean;
  fotos: string[];
  variacoes: VariacaoForm[];
};

const TAMANHOS_SUGERIDOS = ["PP", "P", "M", "G", "GG", "XG", "Único"];
let contador = 0;
const novaChave = () => `nova-${Date.now()}-${contador++}`;

export function FormProduto({
  slug,
  produtoId,
  lotes,
  valores,
}: {
  slug: string;
  produtoId: string | null;
  lotes: { id: string; nome: string }[];
  valores: ValoresProduto;
}) {
  const router = useRouter();
  const [nome, setNome] = useState(valores.nome);
  const [descricao, setDescricao] = useState(valores.descricao);
  const [preco, setPreco] = useState(valores.precoCentavos ? centavosParaInput(valores.precoCentavos) : "");
  const [loteId, setLoteId] = useState(valores.loteId ?? "");
  const [ativo, setAtivo] = useState(valores.ativo);
  const [fotos, setFotos] = useState(valores.fotos);
  const [variacoes, setVariacoes] = useState(valores.variacoes);
  const [enviandoFotos, setEnviandoFotos] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciarSalvar] = useTransition();
  const inputFoto = useRef<HTMLInputElement>(null);

  // Gerador de variações
  const [novoModelo, setNovoModelo] = useState(valores.variacoes.length ? "" : "Tradicional");
  const [tamanhosEscolhidos, setTamanhosEscolhidos] = useState<string[]>(valores.variacoes.length ? [] : ["P", "M", "G", "GG"]);
  const [tamanhoLivre, setTamanhoLivre] = useState("");

  async function enviarFotos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro(null);
    const lista = [...arquivos].slice(0, 10 - fotos.length);
    setEnviandoFotos(lista.length);
    for (const arquivo of lista) {
      try {
        const reduzida = await reduzirImagem(arquivo);
        const corpo = new FormData();
        corpo.set("slug", slug);
        corpo.set("arquivo", reduzida);
        const r = await fetch("/api/admin/upload", { method: "POST", body: corpo });
        const json = (await r.json().catch(() => ({}))) as { url?: string; erro?: string };
        if (!r.ok || !json.url) throw new Error(json.erro ?? "Falha no envio da foto.");
        setFotos((f) => [...f, json.url!]);
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Falha no envio da foto.");
      } finally {
        setEnviandoFotos((n) => n - 1);
      }
    }
    if (inputFoto.current) inputFoto.current.value = "";
  }

  function tornarCapa(i: number) {
    setFotos((f) => [f[i], ...f.filter((_, j) => j !== i)]);
  }

  function gerarVariacoes() {
    const modelo = novoModelo.trim();
    const tamanhos = [...tamanhosEscolhidos, ...tamanhoLivre.split(",").map((t) => t.trim())].filter(Boolean);
    if (!modelo || tamanhos.length === 0) {
      setErro("Informe o modelo e escolha pelo menos um tamanho.");
      return;
    }
    setErro(null);
    setVariacoes((atual) => {
      const existentes = new Set(atual.map((v) => `${v.modelo.toLowerCase()}|${v.tamanho.toLowerCase()}`));
      const novas = tamanhos
        .filter((t) => !existentes.has(`${modelo.toLowerCase()}|${t.toLowerCase()}`))
        .map((t) => ({ chave: novaChave(), modelo, tamanho: t, ativo: true, vendidos: 0 }));
      return [...atual, ...novas];
    });
    setTamanhoLivre("");
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const precoCentavos = reaisParaCentavos(preco);
    if (!Number.isFinite(precoCentavos) || precoCentavos <= 0) {
      setErro("Informe um preço válido, por exemplo 69,90.");
      return;
    }
    iniciarSalvar(async () => {
      const r = await salvarProdutoAcao(slug, produtoId, {
        nome,
        descricao,
        precoCentavos,
        loteId: loteId || null,
        ativo,
        fotos,
        variacoes: variacoes.map(({ id, modelo, tamanho, ativo }) => ({ id, modelo, tamanho, ativo })),
      });
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      router.push(`/${slug}/admin/produtos/${r.id}?salvo=1`);
      router.refresh();
    });
  }

  const modelosAgrupados = [...new Set(variacoes.map((v) => v.modelo))];

  return (
    <form onSubmit={salvar} className="grid gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start lg:pb-0">
      <div className="flex flex-col gap-5">
        <section className="cartao flex flex-col gap-4">
          <div>
            <label htmlFor="nome" className="rotulo">
              Nome
            </label>
            <input id="nome" className="campo" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} />
          </div>
          <div>
            <label htmlFor="descricao" className="rotulo">
              Descrição
            </label>
            <textarea id="descricao" className="campo min-h-28" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={2000} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="preco" className="rotulo">
                Preço (R$)
              </label>
              <input
                id="preco"
                className="campo"
                inputMode="decimal"
                placeholder="69,90"
                value={preco}
                onChange={(e) => setPreco(e.target.value.replace(/[^\d,.]/g, ""))}
                required
              />
            </div>
            <div>
              <label htmlFor="lote" className="rotulo">
                Lote
              </label>
              <select id="lote" className="campo" value={loteId} onChange={(e) => setLoteId(e.target.value)}>
                <option value="">Sem lote</option>
                {lotes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-3 text-sm font-medium">
            <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} className="h-5 w-5 accent-[var(--cor-primaria)]" />
            Produto ativo (aparece na loja quando o lote estiver aberto)
          </label>
        </section>

        <section className="cartao flex flex-col gap-4">
          <div>
            <h2 className="font-bold">Variações</h2>
            <p className="text-sm text-slate-500">Cada combinação de modelo e tamanho que o aluno pode escolher.</p>
          </div>

          <div className="flex flex-col gap-3 rounded-xl bg-slate-50 p-3">
            <div>
              <label htmlFor="novo-modelo" className="rotulo">
                Modelo
              </label>
              <input
                id="novo-modelo"
                className="campo"
                placeholder="Ex.: Tradicional, Baby Look, Regata"
                value={novoModelo}
                onChange={(e) => setNovoModelo(e.target.value)}
              />
            </div>
            <div>
              <span className="rotulo">Tamanhos</span>
              <div className="flex flex-wrap gap-2">
                {TAMANHOS_SUGERIDOS.map((t) => {
                  const marcado = tamanhosEscolhidos.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={marcado}
                      onClick={() => setTamanhosEscolhidos((a) => (marcado ? a.filter((x) => x !== t) : [...a, t]))}
                      className={`min-h-10 min-w-11 rounded-lg border px-3 text-sm font-semibold ${
                        marcado ? "border-primaria bg-primaria text-white" : "border-slate-300 bg-superficie"
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              <input
                className="campo mt-2 py-2 text-sm"
                placeholder="Outros tamanhos, separados por vírgula (ex.: 36, 38, 40)"
                value={tamanhoLivre}
                onChange={(e) => setTamanhoLivre(e.target.value)}
              />
            </div>
            <button type="button" onClick={gerarVariacoes} className="btn-secundario">
              Adicionar variações
            </button>
          </div>

          {variacoes.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhuma variação ainda.</p>
          ) : (
            modelosAgrupados.map((modelo) => (
              <div key={modelo}>
                <p className="mb-2 text-sm font-semibold">{modelo}</p>
                <ul className="flex flex-col gap-2">
                  {variacoes
                    .filter((v) => v.modelo === modelo)
                    .map((v) => (
                      <li key={v.chave} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                        <input
                          aria-label="Tamanho"
                          className="w-20 rounded-lg border border-slate-300 bg-superficie px-2 py-1.5 text-sm"
                          value={v.tamanho}
                          onChange={(e) =>
                            setVariacoes((a) => a.map((x) => (x.chave === v.chave ? { ...x, tamanho: e.target.value } : x)))
                          }
                        />
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={v.ativo}
                            onChange={(e) =>
                              setVariacoes((a) => a.map((x) => (x.chave === v.chave ? { ...x, ativo: e.target.checked } : x)))
                            }
                            className="h-5 w-5 accent-[var(--cor-primaria)]"
                          />
                          Ativa
                        </label>
                        <span className="ml-auto text-xs text-slate-500">{v.vendidos > 0 ? `${v.vendidos} vendida(s)` : ""}</span>
                        <button
                          type="button"
                          aria-label={`Remover ${v.modelo} ${v.tamanho}`}
                          title={v.vendidos > 0 ? "Com vendas: desative em vez de remover" : "Remover"}
                          disabled={v.vendidos > 0}
                          onClick={() => setVariacoes((a) => a.filter((x) => x.chave !== v.chave))}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        >
                          <IconeLixeira className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))
          )}
        </section>
      </div>

      <div className="flex flex-col gap-5 lg:sticky lg:top-6">
        <section className="cartao flex flex-col gap-3">
          <div>
            <h2 className="font-bold">Fotos</h2>
            <p className="text-sm text-slate-500">A primeira é a capa. Toque numa foto para torná-la capa.</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f, i) => (
              <div key={f} className="relative">
                <button type="button" onClick={() => tornarCapa(i)} className="block w-full" aria-label="Tornar capa">
                  <FotoProduto src={f} alt={`Foto ${i + 1}`} className={`aspect-square w-full rounded-xl ${i === 0 ? "ring-2 ring-primaria" : ""}`} />
                </button>
                {i === 0 && (
                  <span className="absolute bottom-1 left-1 rounded-md bg-primaria px-1.5 py-0.5 text-[10px] font-bold text-white">CAPA</span>
                )}
                <button
                  type="button"
                  aria-label="Remover foto"
                  onClick={() => setFotos((a) => a.filter((x) => x !== f))}
                  className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
                >
                  <IconeFechar className="h-4 w-4" />
                </button>
              </div>
            ))}
            {Array.from({ length: enviandoFotos }).map((_, i) => (
              <div key={`env-${i}`} className="flex aspect-square animate-pulse items-center justify-center rounded-xl bg-slate-200 text-xs text-slate-500">
                Enviando...
              </div>
            ))}
          </div>
          <input
            ref={inputFoto}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            className="hidden"
            onChange={(e) => enviarFotos(e.target.files)}
          />
          <button
            type="button"
            onClick={() => inputFoto.current?.click()}
            disabled={fotos.length >= 10 || enviandoFotos > 0}
            className="btn-secundario"
          >
            <IconeUpload /> Adicionar fotos
          </button>
        </section>

        {erro && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {erro}
          </p>
        )}

        <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-20 border-t border-slate-200 bg-superficie/95 px-4 py-3 backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <button type="submit" disabled={salvando || enviandoFotos > 0} className="btn-primario w-full py-3.5 text-base">
            {salvando ? "Salvando..." : produtoId ? "Salvar alterações" : "Cadastrar produto"}
          </button>
        </div>
      </div>
    </form>
  );
}
