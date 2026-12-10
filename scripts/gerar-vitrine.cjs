// Gera uma vitrine estática (somente visual) das telas da loja para o GitHub Pages.
// O GitHub Pages não executa servidor nem banco de dados: a vitrine é uma cópia
// do HTML das telas reais, capturadas no navegador durante uma compra simulada.
// Botões não funcionam na vitrine; os links entre as telas capturadas funcionam.
//
// Requisitos: sistema rodando com PAYMENT_MODE=mock, banco com o seed e Playwright.
// Uso: node scripts/gerar-vitrine.cjs http://localhost:3000 caminho/da/saida [slug]
// Com SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD definidos, captura também o painel.
const fs = require("node:fs");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const [base, saida, slug = "medusa"] = process.argv.slice(2);
if (!base || !saida) {
  console.error("Uso: node scripts/gerar-vitrine.cjs <url-base> <pasta-saida> [slug]");
  process.exit(1);
}

const baixados = new Set();
const telas = [];

async function baixar(url) {
  const limpo = url.split("?")[0];
  if (baixados.has(limpo)) return;
  baixados.add(limpo);
  const destino = path.join(saida, limpo);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const local = path.join("public", limpo);
  if (fs.existsSync(local) && fs.statSync(local).isFile()) return fs.copyFileSync(local, destino);
  const r = await fetch(base + limpo);
  if (r.ok) fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

/** Converte uma rota do sistema na pasta da vitrine (ids de pedido viram "exemplo"). */
function rotaVitrine(rota) {
  return rota
    .split("?")[0]
    .replace(/\/(pagamento|confirmado)\/[^/]+/, "/$1/exemplo")
    .replace(/\/admin\/pedidos\/[^/]+/, "/admin/pedidos/exemplo")
    .replace(/\/$/, "");
}

async function salvar(page, titulo, descricao) {
  const rota = rotaVitrine(new URL(page.url()).pathname);
  let html = await page.content();

  html = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<link\b[^>]*as="script"[^>]*>/gi, "");
  html = html.replace(/<next-route-announcer[\s\S]*?<\/next-route-announcer>/gi, "");

  for (const m of html.matchAll(/(?:href|src)="(\/(?:_next\/static|exemplos|uploads|favicon)[^"]*)"/g)) {
    await baixar(m[1].replace(/&amp;/g, "&"));
  }

  const profundidade = rota.split("/").filter(Boolean).length;
  const prefixo = profundidade === 0 ? "./" : "../".repeat(profundidade);
  html = html.replace(/(href|src)="\/([^"/][^"]*)?"/g, (_, attr, resto = "") => {
    const alvo = ("/" + resto).replace(/&amp;/g, "&");
    if (/\.[a-z0-9]+(\?|$)/i.test(alvo.split("/").pop() || "")) return `${attr}="${prefixo}${alvo.slice(1).split("?")[0]}"`;
    const pasta = rotaVitrine(alvo).slice(1);
    return `${attr}="${prefixo}${pasta ? pasta + "/" : ""}"`;
  });

  const aviso = `<div style="position:sticky;top:0;z-index:50;background:#0f172a;color:#fff;font:13px/1.4 system-ui,sans-serif;padding:8px 12px;text-align:center">Vitrine estática: os botões não funcionam aqui. <a href="${prefixo}" style="color:#86efac;font-weight:600">Ver todas as telas</a></div>`;
  html = html.replace(/<body([^>]*)>/, `<body$1>${aviso}`);

  const arquivo = path.join(saida, rota.slice(1), "index.html");
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, html);

  const imagem = `telas/${String(telas.length + 1).padStart(2, "0")}.png`;
  fs.mkdirSync(path.join(saida, "telas"), { recursive: true });
  await page.screenshot({ path: path.join(saida, imagem) });
  telas.push({ titulo, descricao, link: rota.slice(1) + "/", imagem });
  console.log(`Tela salva: ${titulo} -> ${rota}`);
}

(async () => {
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ ...devices["iPhone 13"] });
  const page = await contexto.newPage();
  const ir = async (rota) => {
    await page.goto(base + rota, { waitUntil: "networkidle" });
  };

  await ir(`/${slug}`);
  await salvar(page, "Catálogo", "Produtos do lote aberto e prazo de encerramento.");

  const links = await page.locator(`a[href^="/${slug}/produto/"]`).evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
  for (const [i, link] of links.entries()) {
    await ir(link);
    if (i === 0) {
      // Primeira tela de produto com modelo e tamanho escolhidos.
      const modelos = page.locator("fieldset").first().locator("button");
      if ((await modelos.count()) > 0) await modelos.first().click();
      const tamanhos = page.locator("fieldset").nth(1).locator("button:not([disabled])");
      if ((await tamanhos.count()) > 1) await tamanhos.nth(1).click();
      await page.waitForTimeout(300);
      await salvar(page, "Produto", "Fotos, descrição, modelo, tamanho e quantidade.");
      await page.getByRole("button", { name: /^Adicionar/ }).click();
    } else {
      await salvar(page, `Produto ${i + 1}`, "Outro produto do catálogo.");
      if (i === links.length - 1) await page.getByRole("button", { name: /^Adicionar/ }).click();
    }
  }

  await ir(`/${slug}/carrinho`);
  await page.getByLabel("Nome completo").fill("Maria Exemplo da Silva");
  await page.getByLabel("WhatsApp").pressSequentially("11912345678");
  await page.getByLabel("Curso e período").fill("Medicina, 3º período");
  await page.waitForTimeout(800);
  await salvar(page, "Carrinho e dados", "Itens, total e dados do comprador, sem criar conta.");

  await page.getByRole("button", { name: "Ir para o pagamento" }).click();
  await page.waitForURL(/pagamento/);
  await page.getByRole("button", { name: /Pix/ }).click();
  await page.getByAltText("QR Code do Pix").waitFor();
  await salvar(page, "Pagamento com Pix", "QR Code, copia e cola e status atualizando sozinho.");

  await page.getByRole("button", { name: "Simular pagamento aprovado" }).click();
  await page.waitForURL(/confirmado/);
  await page.waitForLoadState("networkidle");
  const numero = (await page.locator("p.font-mono").first().textContent()).trim();
  await salvar(page, "Pedido confirmado", "Número do pedido, itens e informação da retirada.");

  await ir(`/${slug}/pedido?numero=${encodeURIComponent(numero)}`);
  await page.getByLabel("WhatsApp").pressSequentially("11912345678");
  await page.getByRole("button", { name: "Consultar" }).click();
  await page.getByText("Ainda não retirado").waitFor();
  await salvar(page, "Consultar meu pedido", "O aluno informa número e WhatsApp e vê o status.");

  const email = process.env.SEED_ADMIN_EMAIL;
  const senha = process.env.SEED_ADMIN_PASSWORD;
  if (email && senha) {
    await ir(`/${slug}/admin/login`);
    await salvar(page, "Painel: login", "Acesso da diretoria com e-mail e senha.");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(senha);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(new RegExp(`/${slug}/admin$`));
    await page.waitForLoadState("networkidle");
    await salvar(page, "Painel: início", "Arrecadado, pedidos pagos, aguardando e cancelados do lote.");
    await ir(`/${slug}/admin/pedidos`);
    await salvar(page, "Painel: pedidos", "Busca por nome, WhatsApp ou número e filtros.");
    await page.locator(`a[href^="/${slug}/admin/pedidos/"]`).first().click();
    await page.waitForURL(/admin\/pedidos\/.+/);
    await page.waitForLoadState("networkidle");
    await salvar(page, "Painel: detalhe do pedido", "Comprador, itens, histórico de pagamento e ações.");
    await ir(`/${slug}/admin/produtos`);
    await salvar(page, "Painel: produtos", "Lista de produtos com situação, lote e vendidos.");
    await page.locator(`a[href^="/${slug}/admin/produtos/c"]`).first().click();
    await page.waitForURL(/admin\/produtos\/.+/);
    await page.waitForLoadState("networkidle");
    await salvar(page, "Painel: editar produto", "Fotos, preço, lote e variações (modelo e tamanho).");
    await ir(`/${slug}/admin/lotes`);
    await salvar(page, "Painel: lotes", "Períodos de venda e situação de cada lote.");
  }

  await navegador.close();

  const cartoes = telas
    .map(
      (t) => `<a class="tela" href="${t.link}"><img src="${t.imagem}" alt="${t.titulo}" loading="lazy"><strong>${t.titulo}</strong><span>${t.descricao}</span></a>`,
    )
    .join("\n");
  fs.writeFileSync(
    path.join(saida, "index.html"),
    `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Loja da Atlética: vitrine</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a}main{max-width:1100px;margin:0 auto;padding:24px 16px}h1{margin:0 0 4px;font-size:24px}p{color:#475569;margin:0 0 20px}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px}.tela{display:flex;flex-direction:column;gap:6px;text-decoration:none;color:inherit;background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:10px}
.tela img{width:100%;border-radius:10px;border:1px solid #e2e8f0}.tela span{font-size:13px;color:#64748b}.btn{display:inline-block;background:#15803d;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:600;margin-bottom:20px}</style></head>
<body><main><h1>Loja da Atlética Medusa</h1><p>Vitrine estática das telas da loja, geradas a partir do sistema real em modo de demonstração. Toque numa tela para abrir. Os botões não funcionam aqui: o sistema completo (carrinho, pagamento e painel) roda na Vercel.</p>
<a class="btn" href="${slug}/">Abrir a loja (catálogo)</a><div class="grade">${cartoes}</div></main></body></html>`,
  );
  fs.writeFileSync(path.join(saida, ".nojekyll"), "");
  console.log(`Vitrine gerada em ${saida} com ${telas.length} telas.`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
