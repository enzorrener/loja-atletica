# Loja da Atlética

Sistema de vendas para atléticas universitárias: loja online (sem login para o aluno) e painel administrativo.

Stack: Next.js 16 (App Router) + TypeScript, Tailwind CSS 4, Prisma 7 com PostgreSQL, zod.

> O passo a passo completo de deploy na Vercel entra na etapa 6. Abaixo, só o necessário para rodar localmente.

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
