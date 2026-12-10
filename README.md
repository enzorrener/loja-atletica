# Loja da Atlética

Sistema de vendas para atléticas universitárias: loja online (sem login para o aluno) e painel administrativo.

Stack: Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, Prisma 7 com PostgreSQL, zod.

## Publicar na Vercel (sem instalar nada no computador)

1. Entre em https://vercel.com com a sua conta do GitHub.
2. Clique em **Add New > Project** e importe o repositório `loja-atletica`.
3. Em **Environment Variables**, cadastre:
   - `SESSION_SECRET`: um texto aleatório com mais de 32 caracteres
   - `PAYMENT_MODE`: `mock`
   - `SEED_ADMIN_EMAIL`: o e-mail do admin
   - `SEED_ADMIN_PASSWORD`: a senha do admin (mínimo 8 caracteres)
4. Clique em **Deploy**. Este primeiro deploy falha, porque ainda não existe banco. É esperado.
5. No projeto, abra a aba **Storage**, clique em **Create Database**, escolha **Neon (Postgres)** e conecte ao projeto. A Vercel cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED` sozinha.
6. Abra a aba **Deployments**, clique nos três pontos do último deploy e em **Redeploy**.
7. Quando terminar, acesse `https://SEU-PROJETO.vercel.app/medusa`.

O build cria as tabelas (`prisma migrate deploy`) e roda o seed automaticamente: a atlética Medusa, o admin e os produtos de exemplo. O seed não duplica dados se rodar de novo.

## Painel administrativo

Acesse `/{slug}/admin` (ex.: `/medusa/admin`) com o e-mail e a senha definidos em
`SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`. Não existe cadastro público de admin.

- **Início:** arrecadado (só pagos), pedidos do lote, pagos, aguardando e cancelados, últimos pedidos.
- **Pedidos:** busca por nome, WhatsApp ou número; filtros por pagamento, retirada e lote.
  No detalhe: marcar como pago manualmente (com observação), marcar retirada, cancelar e observações.
- **Produtos:** cadastro com fotos (reduzidas no navegador antes do envio), preço, lote e variações.
  Produto com vendas não pode ser excluído, apenas desativado.
- **Lotes:** abertura, fechamento e situação. Só um lote aberto por vez; fecha sozinho na data.

Toda ação manual fica registrada em `LogAdmin`. A sessão dura 7 dias (cookie httpOnly assinado
com `SESSION_SECRET`). O login bloqueia por 15 minutos após 5 senhas erradas para o mesmo e-mail.

## Rodar localmente

1. Requisitos: Node.js 20+ e um PostgreSQL acessível.
2. Copie as variáveis de ambiente e ajuste `DATABASE_URL`, `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`:

   ```bash
   cp .env.example .env
   ```

3. Instale as dependências, crie as tabelas e rode o seed:

   ```bash
   npm install
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. Suba o servidor e acesse http://localhost:3000/medusa:

   ```bash
   npm run dev
   ```

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `prisma generate` + `prisma migrate deploy` + `next build` (usado na Vercel) |
| `npm run build:local` | Build sem aplicar migrations |
| `npm run db:migrate` | Cria uma nova migration a partir do schema |
| `npm run db:seed` | Cria a atlética Medusa, o admin e os produtos de exemplo |
| `npm run typecheck` | Checagem de tipos |

## Vitrine no GitHub Pages

O GitHub Pages só hospeda arquivos estáticos, então ele não roda o sistema (servidor e banco).
O branch `gh-pages` guarda uma vitrine: cópia das telas reais capturadas durante uma compra
simulada. Para gerar de novo, com o sistema rodando em `PAYMENT_MODE=mock` e o Playwright instalado:

```bash
SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... node scripts/gerar-vitrine.cjs http://localhost:3000 ./vitrine medusa
```

Com as variáveis do admin, a vitrine inclui também as telas do painel.

Depois publique o conteúdo da pasta `vitrine` no branch `gh-pages`.
