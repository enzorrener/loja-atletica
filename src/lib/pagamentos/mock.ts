import "server-only";
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";
import type { CobrancaCriada, PedidoParaPagamento, Provedor } from "./tipos";

// Provedor simulado: não chama o Mercado Pago e não movimenta dinheiro.
// O código Pix gerado é propositalmente inválido para pagamento.
export const provedorMock: Provedor = {
  async criarPix(pedido: PedidoParaPagamento): Promise<CobrancaCriada> {
    const idExterno = `mock_${randomBytes(8).toString("hex")}`;
    const copiaECola = `PIX-DE-EXEMPLO-NAO-PAGAR|${pedido.numero}|${(pedido.totalCentavos / 100).toFixed(2)}|${idExterno}`;
    const dataUrl = await QRCode.toDataURL(copiaECola, { margin: 1, width: 320 });
    return {
      provedor: "MOCK",
      metodo: "PIX",
      idExterno,
      status: "PENDENTE",
      pixCopiaECola: copiaECola,
      pixQrBase64: dataUrl.replace(/^data:image\/png;base64,/, ""),
      expiraEm: new Date(Date.now() + 30 * 60 * 1000),
      payloadBruto: { simulado: true, metodo: "pix", criadoEm: new Date().toISOString() },
    };
  },

  async criarCartao(): Promise<CobrancaCriada> {
    const idExterno = `mock_${randomBytes(8).toString("hex")}`;
    return {
      provedor: "MOCK",
      metodo: "CARTAO",
      idExterno,
      status: "PENDENTE",
      checkoutUrl: null,
      expiraEm: new Date(Date.now() + 60 * 60 * 1000),
      payloadBruto: { simulado: true, metodo: "cartao", criadoEm: new Date().toISOString() },
    };
  },
};
