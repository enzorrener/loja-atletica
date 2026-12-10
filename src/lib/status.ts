// Rótulos e cores de status, usados na loja e no painel.
import type {
  FormaPagamento,
  StatusPagamento,
  StatusRegistroPagamento,
} from "@/generated/prisma/enums";

export const ROTULO_PAGAMENTO: Record<StatusPagamento, string> = {
  PENDENTE: "Aguardando pagamento",
  PAGO: "Pago",
  RECUSADO: "Recusado",
  EXPIRADO: "Expirado",
  CANCELADO: "Cancelado",
};

export const COR_PAGAMENTO: Record<StatusPagamento, string> = {
  PENDENTE: "bg-amber-100 text-amber-800",
  PAGO: "bg-green-100 text-green-800",
  RECUSADO: "bg-red-100 text-red-800",
  EXPIRADO: "bg-slate-200 text-slate-700",
  CANCELADO: "bg-slate-200 text-slate-700",
};

export const ROTULO_FORMA: Record<FormaPagamento, string> = {
  PIX: "Pix",
  CARTAO: "Cartão de crédito",
};

export const ROTULO_REGISTRO: Record<StatusRegistroPagamento, string> = {
  PENDENTE: "Pendente",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
  EXPIRADO: "Expirado",
  CANCELADO: "Cancelado",
  REEMBOLSADO: "Reembolsado",
};
