import type {
  FormaPagamento,
  ProvedorPagamento,
  StatusRegistroPagamento,
} from "@/generated/prisma/enums";

export type PedidoParaPagamento = {
  id: string;
  numero: string;
  totalCentavos: number;
  nomeComprador: string;
  email: string | null;
  whatsapp: string;
  slugAtletica: string;
  nomeAtletica: string;
  itens: { produtoNome: string; modelo: string; tamanho: string; quantidade: number; precoUnitarioCentavos: number }[];
};

/** Resultado da criação de uma cobrança. Os dois modos devolvem o mesmo formato. */
export type CobrancaCriada = {
  provedor: ProvedorPagamento;
  metodo: FormaPagamento;
  idExterno: string | null;
  status: StatusRegistroPagamento;
  pixCopiaECola?: string | null;
  pixQrBase64?: string | null;
  checkoutUrl?: string | null;
  expiraEm?: Date | null;
  payloadBruto?: unknown;
};

export interface Provedor {
  criarPix(pedido: PedidoParaPagamento): Promise<CobrancaCriada>;
  criarCartao(pedido: PedidoParaPagamento): Promise<CobrancaCriada>;
}
