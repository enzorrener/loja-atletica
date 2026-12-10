-- CreateEnum
CREATE TYPE "PapelAdmin" AS ENUM ('ADMIN', 'DIRETOR');

-- CreateEnum
CREATE TYPE "StatusLote" AS ENUM ('RASCUNHO', 'ABERTO', 'FECHADO', 'NO_FORNECEDOR', 'NA_ATLETICA', 'CONCLUIDO');

-- CreateEnum
CREATE TYPE "StatusPagamento" AS ENUM ('PENDENTE', 'PAGO', 'RECUSADO', 'EXPIRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "FormaPagamento" AS ENUM ('PIX', 'CARTAO');

-- CreateEnum
CREATE TYPE "ProvedorPagamento" AS ENUM ('MOCK', 'MERCADOPAGO', 'MANUAL');

-- CreateEnum
CREATE TYPE "StatusRegistroPagamento" AS ENUM ('PENDENTE', 'APROVADO', 'RECUSADO', 'EXPIRADO', 'CANCELADO', 'REEMBOLSADO');

-- CreateTable
CREATE TABLE "Atletica" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "prefixoPedido" TEXT NOT NULL,
    "sequenciaPedido" INTEGER NOT NULL DEFAULT 0,
    "logoUrl" TEXT,
    "corPrimaria" TEXT NOT NULL DEFAULT '#16a34a',
    "whatsappContato" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Atletica_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UsuarioAdmin" (
    "id" TEXT NOT NULL,
    "atleticaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "papel" "PapelAdmin" NOT NULL DEFAULT 'ADMIN',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsuarioAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lote" (
    "id" TEXT NOT NULL,
    "atleticaId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "abreEm" TIMESTAMP(3) NOT NULL,
    "fechaEm" TIMESTAMP(3) NOT NULL,
    "status" "StatusLote" NOT NULL DEFAULT 'RASCUNHO',
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Produto" (
    "id" TEXT NOT NULL,
    "atleticaId" TEXT NOT NULL,
    "loteId" TEXT,
    "nome" TEXT NOT NULL,
    "descricao" TEXT NOT NULL DEFAULT '',
    "precoCentavos" INTEGER NOT NULL,
    "fotos" TEXT[],
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Produto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Variacao" (
    "id" TEXT NOT NULL,
    "produtoId" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "tamanho" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ordem" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Variacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "atleticaId" TEXT NOT NULL,
    "loteId" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "nomeComprador" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "email" TEXT,
    "curso" TEXT NOT NULL,
    "totalCentavos" INTEGER NOT NULL,
    "statusPagamento" "StatusPagamento" NOT NULL DEFAULT 'PENDENTE',
    "formaPagamento" "FormaPagamento",
    "pagoEm" TIMESTAMP(3),
    "retirado" BOOLEAN NOT NULL DEFAULT false,
    "retiradoEm" TIMESTAMP(3),
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "variacaoId" TEXT,
    "produtoId" TEXT,
    "produtoNome" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "tamanho" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "precoUnitarioCentavos" INTEGER NOT NULL,

    CONSTRAINT "ItemPedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pagamento" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "provedor" "ProvedorPagamento" NOT NULL,
    "idExterno" TEXT,
    "metodo" "FormaPagamento",
    "status" "StatusRegistroPagamento" NOT NULL DEFAULT 'PENDENTE',
    "valorCentavos" INTEGER NOT NULL,
    "pixCopiaECola" TEXT,
    "pixQrBase64" TEXT,
    "checkoutUrl" TEXT,
    "expiraEm" TIMESTAMP(3),
    "observacao" TEXT,
    "payloadBruto" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventoWebhook" (
    "id" TEXT NOT NULL,
    "provedor" TEXT NOT NULL,
    "chave" TEXT NOT NULL,
    "recebidoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoWebhook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogAdmin" (
    "id" TEXT NOT NULL,
    "atleticaId" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "acao" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT NOT NULL,
    "detalhes" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAdmin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LimiteTentativa" (
    "chave" TEXT NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "janelaInicio" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bloqueadoAte" TIMESTAMP(3),

    CONSTRAINT "LimiteTentativa_pkey" PRIMARY KEY ("chave")
);

-- CreateIndex
CREATE UNIQUE INDEX "Atletica_slug_key" ON "Atletica"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "UsuarioAdmin_email_key" ON "UsuarioAdmin"("email");

-- CreateIndex
CREATE INDEX "UsuarioAdmin_atleticaId_idx" ON "UsuarioAdmin"("atleticaId");

-- CreateIndex
CREATE INDEX "Lote_atleticaId_status_idx" ON "Lote"("atleticaId", "status");

-- CreateIndex
CREATE INDEX "Produto_atleticaId_loteId_idx" ON "Produto"("atleticaId", "loteId");

-- CreateIndex
CREATE UNIQUE INDEX "Variacao_produtoId_modelo_tamanho_key" ON "Variacao"("produtoId", "modelo", "tamanho");

-- CreateIndex
CREATE INDEX "Pedido_atleticaId_loteId_statusPagamento_idx" ON "Pedido"("atleticaId", "loteId", "statusPagamento");

-- CreateIndex
CREATE INDEX "Pedido_atleticaId_whatsapp_idx" ON "Pedido"("atleticaId", "whatsapp");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_atleticaId_numero_key" ON "Pedido"("atleticaId", "numero");

-- CreateIndex
CREATE INDEX "ItemPedido_pedidoId_idx" ON "ItemPedido"("pedidoId");

-- CreateIndex
CREATE INDEX "ItemPedido_variacaoId_idx" ON "ItemPedido"("variacaoId");

-- CreateIndex
CREATE INDEX "Pagamento_pedidoId_idx" ON "Pagamento"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "Pagamento_provedor_idExterno_key" ON "Pagamento"("provedor", "idExterno");

-- CreateIndex
CREATE UNIQUE INDEX "EventoWebhook_provedor_chave_key" ON "EventoWebhook"("provedor", "chave");

-- CreateIndex
CREATE INDEX "LogAdmin_atleticaId_criadoEm_idx" ON "LogAdmin"("atleticaId", "criadoEm");

-- AddForeignKey
ALTER TABLE "UsuarioAdmin" ADD CONSTRAINT "UsuarioAdmin_atleticaId_fkey" FOREIGN KEY ("atleticaId") REFERENCES "Atletica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lote" ADD CONSTRAINT "Lote_atleticaId_fkey" FOREIGN KEY ("atleticaId") REFERENCES "Atletica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Produto" ADD CONSTRAINT "Produto_atleticaId_fkey" FOREIGN KEY ("atleticaId") REFERENCES "Atletica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Produto" ADD CONSTRAINT "Produto_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variacao" ADD CONSTRAINT "Variacao_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "Produto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_atleticaId_fkey" FOREIGN KEY ("atleticaId") REFERENCES "Atletica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_loteId_fkey" FOREIGN KEY ("loteId") REFERENCES "Lote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_variacaoId_fkey" FOREIGN KEY ("variacaoId") REFERENCES "Variacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAdmin" ADD CONSTRAINT "LogAdmin_atleticaId_fkey" FOREIGN KEY ("atleticaId") REFERENCES "Atletica"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogAdmin" ADD CONSTRAINT "LogAdmin_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "UsuarioAdmin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
