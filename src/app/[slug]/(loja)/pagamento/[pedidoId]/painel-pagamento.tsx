"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatarDataHora, formatarReais } from "@/lib/format";
import { IconeCartao, IconeCheck, IconeCopiar, IconePix } from "@/components/icones";
import { iniciarPagamentoAcao, simularPagamentoAcao, type CobrancaPublica } from "../../acoes";

type Metodo = "PIX" | "CARTAO";

type Props = {
  slug: string;
  pedidoId: string;
  totalCentavos: number;
  modo: "mock" | "mercadopago";
  recusado: boolean;
  formaInicial: Metodo | null;
  cobrancaPix: CobrancaPublica | null;
  cobrancaCartao: CobrancaPublica | null;
};

const INTERVALO_POLLING = 4000;

export function PainelPagamento(props: Props) {
  const { slug, pedidoId, totalCentavos, modo } = props;
  const router = useRouter();
  const [metodo, setMetodo] = useState<Metodo | null>(props.formaInicial);
  const [cobrancas, setCobrancas] = useState<Record<Metodo, CobrancaPublica | null>>({
    PIX: props.cobrancaPix,
    CARTAO: props.cobrancaCartao,
  });
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(props.recusado ? "O último pagamento foi recusado. Tente novamente." : null);
  const [copiado, setCopiado] = useState(false);
  const [gerando, iniciarGeracao] = useTransition();
  const [simulando, iniciarSimulacao] = useTransition();

  const cobrancasRef = useRef(cobrancas);
  useEffect(() => {
    cobrancasRef.current = cobrancas;
  }, [cobrancas]);

  const cobranca = metodo ? cobrancas[metodo] : null;
  const temCobranca = Boolean(cobrancas.PIX || cobrancas.CARTAO);
  const urlConfirmado = `/${slug}/confirmado/${pedidoId}`;

  // Consulta o status do pedido a cada poucos segundos enquanto há cobrança aberta.
  useEffect(() => {
    if (!temCobranca) return;
    let ativo = true;
    const verificar = async () => {
      try {
        const r = await fetch(`/api/pedidos/${pedidoId}/status`, { cache: "no-store" });
        if (!r.ok || !ativo) return;
        const dados: { statusPagamento: string; pagamentos: { id: string; status: string }[] } = await r.json();
        if (dados.statusPagamento === "PAGO") {
          router.replace(urlConfirmado);
          return;
        }
        if (dados.statusPagamento === "RECUSADO") setAviso("O pagamento foi recusado. Tente novamente.");
        const status = new Map(dados.pagamentos.map((p) => [p.id, p.status]));
        const atual = cobrancasRef.current;
        const novo = { ...atual };
        let mudou = false;
        for (const m of ["PIX", "CARTAO"] as const) {
          const c = atual[m];
          const st = c ? status.get(c.id) : undefined;
          if (c && st && st !== "PENDENTE") {
            novo[m] = null;
            mudou = true;
          }
        }
        if (mudou) {
          setCobrancas(novo);
          setAviso("O pagamento anterior expirou ou foi recusado. Escolha a forma de pagamento para gerar um novo.");
        }
      } catch {
        // Falha de rede momentânea: tenta de novo no próximo ciclo.
      }
    };
    const id = window.setInterval(verificar, INTERVALO_POLLING);
    return () => {
      ativo = false;
      window.clearInterval(id);
    };
  }, [temCobranca, pedidoId, router, urlConfirmado]);

  function escolher(m: Metodo) {
    setMetodo(m);
    setErro(null);
    if (cobrancas[m]) return;
    iniciarGeracao(async () => {
      const r = await iniciarPagamentoAcao(slug, pedidoId, m);
      if (!r.ok) {
        setErro(r.erro);
        return;
      }
      setAviso(null);
      setCobrancas((c) => ({ ...c, [m]: r.cobranca }));
    });
  }

  async function copiar(texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2500);
  }

  function simular() {
    if (!metodo) return;
    setErro(null);
    iniciarSimulacao(async () => {
      const r = await simularPagamentoAcao(slug, pedidoId, metodo);
      if (!r.ok) {
        setErro(r.erro ?? "Falha ao simular.");
        return;
      }
      router.replace(urlConfirmado);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {modo === "mock" && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Modo de demonstração.</strong> Nenhum valor é cobrado. Use o botão &quot;Simular pagamento aprovado&quot;.
        </p>
      )}

      <div className="cartao flex items-center justify-between">
        <span className="text-slate-600">Valor a pagar</span>
        <span className="text-2xl font-bold">{formatarReais(totalCentavos)}</span>
      </div>

      <fieldset>
        <legend className="rotulo">Como você quer pagar?</legend>
        <div className="grid grid-cols-2 gap-3">
          <OpcaoMetodo ativo={metodo === "PIX"} onClick={() => escolher("PIX")} icone={<IconePix />} titulo="Pix" sub="Aprovação na hora" />
          <OpcaoMetodo ativo={metodo === "CARTAO"} onClick={() => escolher("CARTAO")} icone={<IconeCartao />} titulo="Cartão" sub="Crédito" />
        </div>
      </fieldset>

      {aviso && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{aviso}</p>}
      {erro && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {erro}
        </p>
      )}

      {gerando && (
        <div className="cartao flex items-center justify-center gap-3 py-10 text-slate-600">
          <Spinner /> Gerando pagamento...
        </div>
      )}

      {!gerando && metodo === "PIX" && cobranca?.pixCopiaECola && (
        <div className="cartao flex flex-col items-center gap-4">
          <p className="text-center text-sm text-slate-600">
            Abra o app do seu banco, escolha <strong>Pix &gt; Ler QR Code</strong> ou use o código copia e cola.
          </p>
          {cobranca.pixQrBase64 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`data:image/png;base64,${cobranca.pixQrBase64}`}
              alt="QR Code do Pix"
              className="h-56 w-56 rounded-xl border border-slate-200 bg-[#ffffff] p-2"
            />
          )}
          <div className="w-full">
            <label htmlFor="copia-cola" className="rotulo">
              Pix copia e cola
            </label>
            <textarea
              id="copia-cola"
              readOnly
              rows={3}
              value={cobranca.pixCopiaECola}
              onFocus={(e) => e.currentTarget.select()}
              className="campo resize-none font-mono text-xs break-all"
            />
          </div>
          <button type="button" onClick={() => copiar(cobranca.pixCopiaECola!)} className="btn-primario w-full py-3.5 text-base">
            {copiado ? (
              <>
                <IconeCheck className="h-5 w-5" /> Código copiado
              </>
            ) : (
              <>
                <IconeCopiar /> Copiar código Pix
              </>
            )}
          </button>
          <AguardandoPagamento expiraEm={cobranca.expiraEm} />
        </div>
      )}

      {!gerando && metodo === "CARTAO" && cobranca && (
        <div className="cartao flex flex-col gap-4">
          {cobranca.checkoutUrl ? (
            <>
              <p className="text-sm text-slate-600">
                Você será levado ao checkout seguro do Mercado Pago para digitar os dados do cartão.
              </p>
              <a href={cobranca.checkoutUrl} className="btn-primario w-full py-3.5 text-base">
                Pagar com cartão no Mercado Pago
              </a>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center">
              <p className="font-semibold">Checkout do Mercado Pago (simulado)</p>
              <p className="mt-1 text-sm text-slate-600">
                No modo real, aqui o aluno é levado ao checkout do Mercado Pago para pagar com cartão.
              </p>
            </div>
          )}
          <AguardandoPagamento expiraEm={null} />
        </div>
      )}

      {modo === "mock" && cobranca && !gerando && (
        <button type="button" onClick={simular} disabled={simulando} className="btn w-full border-2 border-dashed border-amber-400 bg-amber-50 py-3.5 text-base text-amber-900 hover:bg-amber-100">
          {simulando ? "Aprovando..." : "Simular pagamento aprovado"}
        </button>
      )}
    </div>
  );
}

function OpcaoMetodo({
  ativo,
  onClick,
  icone,
  titulo,
  sub,
}: {
  ativo: boolean;
  onClick: () => void;
  icone: React.ReactNode;
  titulo: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-3 transition ${
        ativo ? "border-primaria bg-primaria/5 text-slate-900" : "border-slate-200 bg-superficie text-slate-700 hover:border-slate-300"
      }`}
    >
      <span className={ativo ? "text-primaria" : "text-slate-500"}>{icone}</span>
      <span className="text-sm font-bold">{titulo}</span>
      <span className="text-xs text-slate-500">{sub}</span>
    </button>
  );
}

function AguardandoPagamento({ expiraEm }: { expiraEm: string | null }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center text-sm text-slate-600" aria-live="polite">
      <span className="flex items-center gap-2 font-medium">
        <Spinner /> Aguardando pagamento
      </span>
      <span className="text-xs text-slate-500">
        Esta tela atualiza sozinha quando o pagamento for confirmado.
        {expiraEm && ` O código vale até ${formatarDataHora(expiraEm)}.`}
      </span>
    </div>
  );
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-primaria" aria-hidden />;
}
