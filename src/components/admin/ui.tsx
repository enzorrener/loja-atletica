import Link from "next/link";
import type { StatusLote, StatusPagamento } from "@/generated/prisma/enums";
import { COR_PAGAMENTO, ROTULO_PAGAMENTO } from "@/lib/status";

export function Cabecalho({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold">{titulo}</h1>
        {subtitulo && <p className="text-sm text-slate-500">{subtitulo}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function SeloPagamento({ status }: { status: StatusPagamento }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR_PAGAMENTO[status]}`}>
      {ROTULO_PAGAMENTO[status]}
    </span>
  );
}

export const ROTULO_LOTE: Record<StatusLote, string> = {
  RASCUNHO: "Rascunho",
  ABERTO: "Aberto",
  FECHADO: "Fechado",
  NO_FORNECEDOR: "No fornecedor",
  NA_ATLETICA: "Na atlética",
  CONCLUIDO: "Concluído",
};

const COR_LOTE: Record<StatusLote, string> = {
  RASCUNHO: "bg-slate-200 text-slate-700",
  ABERTO: "bg-green-100 text-green-800",
  FECHADO: "bg-amber-100 text-amber-800",
  NO_FORNECEDOR: "bg-blue-50 text-blue-900",
  NA_ATLETICA: "bg-blue-50 text-blue-900",
  CONCLUIDO: "bg-slate-200 text-slate-700",
};

export function SeloLote({ status }: { status: StatusLote }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${COR_LOTE[status]}`}>
      {ROTULO_LOTE[status]}
    </span>
  );
}

export function Selo({ children, cor = "bg-slate-200 text-slate-700" }: { children: React.ReactNode; cor?: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${cor}`}>{children}</span>;
}

export function Metrica({ rotulo, valor, destaque }: { rotulo: string; valor: string | number; destaque?: boolean }) {
  return (
    <div className={`rounded-2xl border p-4 ${destaque ? "border-transparent bg-primaria text-white" : "border-slate-200 bg-superficie"}`}>
      <p className={`text-xs font-medium ${destaque ? "opacity-85" : "text-slate-500"}`}>{rotulo}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{valor}</p>
    </div>
  );
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return <div className="cartao py-10 text-center text-slate-500">{children}</div>;
}

export function LinkVoltar({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-2 mb-2 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4" aria-hidden>
        <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </Link>
  );
}
