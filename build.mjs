// Gera o site estático a partir das notas em Markdown.
//   node build.mjs          → gera a pasta site/
//   node build.mjs --serve  → gera, serve em http://localhost:8080 e regera ao salvar
// Variável BASE: caminho do site no GitHub Pages (ex.: "/notas/"). Padrão: "/".
import fs from "node:fs"
import path from "node:path"
import http from "node:http"
import { fileURLToPath } from "node:url"
import { Marked } from "marked"
import katex from "katex"
import crypto from "node:crypto"

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(ROOT, "notas")
const OUT = path.join(ROOT, "site")
const ASSETS = path.join(ROOT, "assets")
const BASE = (process.env.BASE || "/").replace(/\/?$/, "/")
const SITE_NAME = "montenegro."
// Impressão digital dos arquivos de estilo/script: muda o endereço a cada alteração,
// para o navegador nunca usar uma versão antiga guardada em cache.
const versao = (f) => crypto.createHash("md5").update(fs.readFileSync(path.join(ASSETS, f))).digest("hex").slice(0, 8)
// Repositório no GitHub (para os botões "Editar" e "Nova nota")
const REPO = process.env.GITHUB_REPOSITORY || "clarus-dotcom/notas"
const GH = `https://github.com/${REPO}`
const editarUrl = (rel) => `${GH}/edit/main/notas/${encodeURI(rel)}`
const novaUrl = (pasta) => `${GH}/new/main/notas/${encodeURI(pasta)}?filename=${encodeURIComponent("Nova nota.md")}&value=${encodeURIComponent("---\ntitle: \ntags: []\n---\n\n")}`

// Assuntos da aba Citações. Cada citação vai para o primeiro assunto cujas palavras
// aparecem no texto, no autor ou no título da nota de onde veio. Em Citações.md,
// um título "## Assunto" define o assunto das citações que vêm abaixo dele.
const ASSUNTOS = [
  ["Pureza e castidade", /castidade|impureza|sexo|sensualidade/],
  ["Eucaristia e Missa", /eucaristia|missa|comunh/],
  ["Oração e vida interior", /\boraç|íntimo|exame|contabilidade|presença de deus/],
  ["Amor, amizade e liberdade", /amor|amig|ama a|liberdade|livremente|feliz|sombra/],
  ["Trabalho e estudo", /trabalho|cultura|ciência|saber|leitura|estud|intelect/],
  ["Virtudes e luta", /virtude|prudentia|prudência|cruz|tentaç|luta|mortifica/],
  ["Deus e a Escritura", /trindade|unidade|virgem|evangelho|deus|^(gn|ex|is|jr|sl|mt|mc|lc|jo|rm|cor|gl|ef|fl|hb|ap) \d/m],
]
const OUTROS = "Outros"

// Cores padrão de cada tema (podem ser trocadas com `cor:` no index.md da pasta)
const CORES = ["#2f6f73", "#9a5b3f", "#5b4a8b", "#3f5f86", "#6b7330", "#8a3f5b"]

// ---------- utilitários ----------
const slugify = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const url = (slug) => BASE + (slug ? slug + "/" : "")
const fmtData = (d) =>
  d.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }).replace(".", "")
const plain = (html) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim()

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!m) return [{}, raw]
  const data = {}
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/)
    if (!kv) continue
    let v = kv[2].trim()
    if (v.startsWith("[") && v.endsWith("]")) v = v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean)
    else v = v.replace(/^["']|["']$/g, "")
    data[kv[1]] = v
  }
  return [data, raw.slice(m[0].length)]
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith(".") || e.name.startsWith("_")) return []
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : [p]
  })
}

// ---------- leitura das notas ----------
function carregar() {
  const notas = [], temas = new Map(), arquivos = []
  let home = { data: {}, body: "" }, citacoesExtra = ""

  for (const file of walk(SRC)) {
    const rel = path.relative(SRC, file)
    if (!rel.endsWith(".md")) { arquivos.push(rel); continue }
    const [data, body] = parseFrontmatter(fs.readFileSync(file, "utf8"))
    const parts = rel.split(path.sep)
    const nome = path.basename(rel, ".md")
    if (parts.length === 1 && nome === "index") { home = { data, body }; continue }
    if (parts.length === 1 && nome === "Citações") { citacoesExtra = body; continue }
    const pasta = parts.length > 1 ? parts[0] : "Geral"
    if (!temas.has(pasta)) temas.set(pasta, { nome: pasta, slug: slugify(pasta), data: {}, body: "", notas: [] })
    const tema = temas.get(pasta)
    if (nome === "index") { tema.data = data; tema.body = body; continue }
    const stat = fs.statSync(file)
    const vazia = !body.replace(/>\s*\[!note\][^\n]*\n?(>.*\n?)*/g, "").trim()
    notas.push({
      nome, tema, body, vazia, arquivo: rel.split(path.sep).join("/"),
      secao: parts.length > 2 ? parts[1] : "",
      titulo: data.title || nome,
      tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
      origem: data.origem || "",
      data: data.date ? new Date(data.date + "T12:00:00") : stat.mtime,
      slug: `${tema.slug}/${slugify(nome)}`,
      backlinks: new Set(),
    })
  }
  ;[...temas.values()].forEach((t, i) => {
    t.titulo = t.data.title || t.nome
    t.cor = t.data.cor || CORES[i % CORES.length]
    const ordemSecoes = Array.isArray(t.data.secoes) ? t.data.secoes : []
    const posSecao = (s) => { const i = ordemSecoes.indexOf(s); return i < 0 ? 99 : i }
    t.notas = notas.filter((n) => n.tema === t).sort((a, b) =>
      posSecao(a.secao) - posSecao(b.secao) || a.secao.localeCompare(b.secao, "pt") || a.titulo.localeCompare(b.titulo, "pt"))
    t.secoes = [...new Set(t.notas.map((n) => n.secao))]
  })
  const ordenados = [...temas.values()].sort((a, b) =>
    (Number(a.data.ordem) || 99) - (Number(b.data.ordem) || 99) || a.titulo.localeCompare(b.titulo, "pt"))
  return { notas, temas: ordenados, home, arquivos, citacoesExtra, citacoes: [] }
}

// ---------- Markdown ----------
function criarMarkdown(ctx) {
  const porNome = new Map()
  for (const n of ctx.notas) porNome.set(n.nome.toLowerCase(), n)
  for (const t of ctx.temas) porNome.set(`${t.nome}/index`.toLowerCase(), { slug: t.slug, titulo: t.titulo })

  let atual = null, toc = [], assuntoAtual = ""
  const md = new Marked({ gfm: true })

  md.use({
    extensions: [
      {
        name: "wikilink", level: "inline",
        start: (src) => src.indexOf("[["),
        tokenizer(src) {
          const m = src.match(/^\[\[([^\]|#]+)(#[^\]|]*)?(?:\|([^\]]+))?\]\]/)
          if (m) return { type: "wikilink", raw: m[0], alvo: m[1].trim(), ancora: m[2] || "", texto: m[3] }
        },
        renderer(tok) {
          const alvo = porNome.get(tok.alvo.toLowerCase())
          const texto = esc(tok.texto || tok.alvo)
          if (!alvo) return `<span class="link-quebrado" title="Nota ainda não existe">${texto}</span>`
          if (atual && alvo.backlinks) alvo.backlinks.add(atual)
          const ancora = tok.ancora ? "#" + slugify(tok.ancora.slice(1)) : ""
          return `<a class="link-interno" href="${url(alvo.slug)}${ancora}">${texto}</a>`
        },
      },
      {
        name: "math", level: "inline",
        start: (src) => src.indexOf("$"),
        tokenizer(src) {
          const m = src.match(/^\$\$([\s\S]+?)\$\$/) || src.match(/^\$([^$\n]+?)\$/)
          if (m) return { type: "math", raw: m[0], tex: m[1], display: m[0].startsWith("$$") }
        },
        renderer: (tok) => katex.renderToString(tok.tex, { displayMode: tok.display, throwOnError: false, strict: false }),
      },
    ],
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens)
        const id = slugify(plain(html))
        if (depth === 2) assuntoAtual = plain(html)
        if (depth === 2 || depth === 3) toc.push({ id, depth, texto: plain(html) })
        return `<h${depth} id="${id}">${html}</h${depth}>\n`
      },
      blockquote({ tokens }) {
        const inner = this.parser.parse(tokens)
        const m = inner.match(/^<p>\[!(\w+)\]([^\n<]*)(?:\n|<\/p>)?/)
        if (!m) {
          const a = inner.match(/<ul>\s*<li>([^]*?)<\/li>\s*<\/ul>\s*$/)
          const autor = a && !a[1].includes("<li>") ? a[1].trim() : ""
          const texto = autor ? inner.slice(0, a.index).trim() : inner.trim()
          ctx.citacoes.push({ texto, autor, nota: atual, assunto: atual ? "" : assuntoAtual })
          return `<figure class="citacao"><blockquote>${texto}</blockquote>${autor ? `<figcaption>${autor}</figcaption>` : ""}</figure>\n`
        }
        const tipo = m[1].toLowerCase()
        const nomes = { note: "Nota", tip: "Dica", warning: "Atenção", info: "Info", quote: "Citação" }
        const titulo = m[2].trim() || nomes[tipo] || tipo
        let resto = inner.slice(m[0].length)
        if (!m[0].endsWith("</p>") && resto.trim()) resto = "<p>" + resto
        return `<aside class="callout callout-${tipo}"><div class="callout-titulo">${esc(titulo)}</div>${resto}</aside>\n`
      },
      table(token) {
        const cab = token.header.map((c) => `<th>${this.parser.parseInline(c.tokens)}</th>`).join("")
        const linhas = token.rows.map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join("")}</tr>`).join("")
        return `<div class="tabela"><table><thead><tr>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>\n`
      },
    },
  })

  return (texto, nota = null) => {
    atual = nota; toc = []; assuntoAtual = ""
    const html = md.parse(texto)
    return { html, toc }
  }
}

// ---------- templates ----------
const icone = {
  busca: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  tema: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sol" d="M12 4V2m0 20v-2m8-8h2M2 12h2m13.66-5.66 1.41-1.41M4.93 19.07l1.41-1.41m0-11.32L4.93 4.93m14.14 14.14-1.41-1.41"/><circle class="sol" cx="12" cy="12" r="4"/><path class="lua" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>`,
  lapis: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/></svg>`,
  mais: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
}

function layout({ titulo, conteudo, ctx, temaAtivo = null, classe = "" }) {
  const nav = ctx.temas.map((t) =>
    `<a href="${url(t.slug)}" style="--cor:${t.cor}" class="${t === temaAtivo ? "ativo" : ""}"><span class="ponto"></span>${esc(t.titulo)}</a>`).join("")
    + `<a href="${url("citacoes")}" class="aba-citacoes${temaAtivo === "citacoes" ? " ativo" : ""}"><span class="aspas">“</span>Citações</a>`
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(titulo)}${titulo === SITE_NAME ? "" : " · " + SITE_NAME}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap">
<link rel="stylesheet" href="${BASE}assets/katex/katex.min.css">
<link rel="stylesheet" href="${BASE}assets/style.css?v=${versao("style.css")}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><circle cx='16' cy='16' r='14' fill='%232f6f73'/></svg>">
<script>document.documentElement.dataset.tema=localStorage.getItem("tema")||(matchMedia("(prefers-color-scheme: dark)").matches?"escuro":"claro")</script>
</head>
<body class="${classe}">
<header class="topo">
  <div class="topo-interno">
    <a class="marca" href="${BASE}">${SITE_NAME}</a>
    <nav class="temas-nav" id="temas-nav">${nav}</nav>
    <div class="acoes">
      <button class="busca-btn" id="abrir-busca" aria-label="Buscar">${icone.busca}<span>Buscar</span><kbd>/</kbd></button>
      <button class="icone-btn" id="alternar-tema" aria-label="Alternar modo claro/escuro">${icone.tema}</button>
      <button class="icone-btn menu-btn" id="abrir-menu" aria-label="Temas">${icone.menu}</button>
    </div>
  </div>
</header>
${conteudo}
<footer class="rodape"><div>${SITE_NAME} · anotações e estudos · atualizado em ${fmtData(new Date())}</div></footer>
<div class="busca" id="busca" hidden>
  <div class="busca-caixa" role="dialog" aria-label="Buscar notas">
    <div class="busca-campo">${icone.busca}<input id="busca-input" type="search" placeholder="Buscar em todas as notas…" autocomplete="off"><kbd>esc</kbd></div>
    <ul id="busca-resultados"></ul>
  </div>
</div>
<script>window.BASE=${JSON.stringify(BASE)}</script>
<script src="${BASE}assets/app.js?v=${versao("app.js")}" defer></script>
</body>
</html>`
}

const chips = (tags) => tags.map((t) => `<span class="chip">#${esc(t)}</span>`).join("")
const tempoLeitura = (html) => Math.max(1, Math.round(plain(html).split(" ").length / 200))
const resumo = (n) => {
  const t = plain(n.html).replace(/^(Placeholder|Nota|Em construção)\s*/, "")
  return t.length > 150 ? t.slice(0, 150).replace(/\s\S*$/, "") + "…" : t
}

function cartaoNota(n, mostrarTema = false) {
  return `<a class="nota-item${n.vazia ? " vazia" : ""}" href="${url(n.slug)}" style="--cor:${n.tema.cor}">
    <div class="nota-item-topo">${mostrarTema ? `<span class="tema-rotulo"><span class="ponto"></span>${esc(n.tema.titulo)}</span>` : ""}<time>${fmtData(n.data)}</time></div>
    <h3>${esc(n.titulo)}</h3>
    ${n.vazia ? `<p class="em-construcao">Em construção</p>` : `<p>${esc(resumo(n))}</p>`}
  </a>`
}

function paginaHome(ctx, render) {
  const intro = render(ctx.home.body).html
  const recentes = [...ctx.notas].filter((n) => !n.vazia).sort((a, b) => b.data - a.data).slice(0, 6)
  const cards = ctx.temas.map((t) => `
    <a class="tema-card" href="${url(t.slug)}" style="--cor:${t.cor}">
      <div class="tema-card-topo"><span class="ponto"></span><span class="contagem">${t.notas.length} ${t.notas.length === 1 ? "nota" : "notas"}</span></div>
      <h3>${esc(t.titulo)}</h3>
      <p>${esc(t.data.descricao || plain(render(t.body).html) || "")}</p>
      <ul>${t.notas.slice(0, 3).map((n) => `<li>${esc(n.titulo)}</li>`).join("")}</ul>
    </a>`).join("")
  const conteudo = `<main class="home">
    <section class="hero">
      <p class="sobrescrito">biblioteca pessoal</p>
      <h1>${esc(ctx.home.data.title || "Tudo o que estudo, num lugar só.")}</h1>
      <div class="hero-intro">${intro}</div>
      <button class="hero-busca" data-abrir-busca>${icone.busca}<span>Buscar em ${ctx.notas.length} notas…</span><kbd>/</kbd></button>
    </section>
    <section class="secao">
      <h2 class="secao-titulo">Temas</h2>
      <div class="temas-grid">${cards}</div>
    </section>
    <!--CITACAO-->
    <section class="secao">
      <h2 class="secao-titulo">Notas recentes</h2>
      <div class="notas-lista">${recentes.map((n) => cartaoNota(n, true)).join("")}</div>
    </section>
  </main>`
  return layout({ titulo: SITE_NAME, conteudo, ctx, classe: "pagina-home" })
}

function listaPorSecao(t, item) {
  return t.secoes.map((s) => `${s ? `<h2 class="secao-nome">${esc(s)}</h2>` : ""}
    <div class="notas-lista">${t.notas.filter((n) => n.secao === s).map(item).join("")}</div>`).join("")
}

function paginaTema(t, ctx, render) {
  const conteudo = `<main class="pagina-tema" style="--cor:${t.cor}">
    <header class="tema-cabecalho">
      <a class="voltar" href="${BASE}">← Início</a>
      <h1><span class="ponto grande"></span>${esc(t.titulo)}</h1>
      <div class="tema-descricao">${render(t.body).html}</div>
      <p class="meta">${t.notas.length} ${t.notas.length === 1 ? "nota" : "notas"}
        <a class="editar" href="${novaUrl(t.nome)}" target="_blank" rel="noopener">${icone.mais}Nova nota</a></p>
    </header>
    ${listaPorSecao(t, (n) => cartaoNota(n))}
  </main>`
  return layout({ titulo: t.titulo, conteudo, ctx, temaAtivo: t })
}

function paginaNota(n, ctx) {
  const irmas = n.tema.notas
  const i = irmas.indexOf(n)
  const ant = irmas[i - 1], prox = irmas[i + 1]
  const backs = [...n.backlinks].filter((b) => b !== n)
  const toc = n.toc.length > 2 ? `<nav class="sumario" aria-label="Nesta página"><p>Nesta página</p><ul>${n.toc.map((h) =>
    `<li class="n${h.depth}"><a href="#${h.id}">${esc(h.texto)}</a></li>`).join("")}</ul></nav>` : ""
  const conteudo = `<main class="pagina-nota" style="--cor:${n.tema.cor}">
    <div class="nota-grade">
      <aside class="lateral">
        <a class="lateral-tema" href="${url(n.tema.slug)}"><span class="ponto"></span>${esc(n.tema.titulo)}</a>
        ${n.tema.secoes.map((s) => `${s ? `<p class="lateral-secao">${esc(s)}</p>` : ""}<ul>${irmas.filter((x) => x.secao === s).map((x) =>
          `<li><a href="${url(x.slug)}" class="${x === n ? "ativo" : ""}${x.vazia ? " vazia" : ""}">${esc(x.titulo)}</a></li>`).join("")}</ul>`).join("")}
      </aside>
      <article class="nota">
        <header class="nota-cabecalho">
          <a class="tema-rotulo" href="${url(n.tema.slug)}"><span class="ponto"></span>${esc(n.tema.titulo)}${n.secao ? ` <span class="sep">/</span> ${esc(n.secao)}` : ""}</a>
          <h1>${esc(n.titulo)}</h1>
          <div class="meta">
            <time>${fmtData(n.data)}</time><span>·</span><span>${tempoLeitura(n.html)} min de leitura</span>
            ${n.origem ? `<span>·</span><span class="origem">de ${esc(n.origem)}</span>` : ""}
            <a class="editar" href="${editarUrl(n.arquivo)}" target="_blank" rel="noopener">${icone.lapis}Editar</a>
          </div>
          ${n.tags.length ? `<div class="chips">${chips(n.tags)}</div>` : ""}
        </header>
        <div class="conteudo">${n.html}</div>
        ${backs.length ? `<section class="conexoes"><h2>Citada em</h2><div class="conexoes-lista">${backs.map((b) =>
          `<a href="${url(b.slug)}" style="--cor:${b.tema.cor}"><span class="ponto"></span>${esc(b.titulo)}</a>`).join("")}</div></section>` : ""}
        <nav class="anterior-proxima">
          ${ant ? `<a href="${url(ant.slug)}"><small>← Anterior</small>${esc(ant.titulo)}</a>` : "<span></span>"}
          ${prox ? `<a class="prox" href="${url(prox.slug)}"><small>Próxima →</small>${esc(prox.titulo)}</a>` : "<span></span>"}
        </nav>
      </article>
      ${toc}
    </div>
  </main>`
  return layout({ titulo: n.titulo, conteudo, ctx, temaAtivo: n.tema, classe: n.toc.length > 2 ? "com-sumario" : "" })
}

function cartaoCitacao(c) {
  return `<figure class="citacao-card" style="--cor:${c.nota ? c.nota.tema.cor : "#8a7f6c"}">
    <blockquote>${c.texto}</blockquote>
    <figcaption>${c.autor ? `<span class="autor">${c.autor}</span>` : ""}${c.nota ? `<a href="${url(c.nota.slug)}"><span class="ponto"></span>${esc(c.nota.titulo)}</a>` : ""}</figcaption>
  </figure>`
}

function classificar(c) {
  if (c.assunto) return c.assunto
  const alvo = [plain(c.texto), plain(c.autor), c.nota ? c.nota.titulo : ""].join("\n").toLowerCase()
  const achado = ASSUNTOS.find(([, re]) => re.test(alvo))
  return achado ? achado[0] : OUTROS
}

function paginaCitacoes(ctx) {
  const ordem = [...ASSUNTOS.map(([a]) => a)]
  const grupos = new Map()
  for (const c of ctx.citacoes) {
    if (!grupos.has(c.assunto)) grupos.set(c.assunto, [])
    grupos.get(c.assunto).push(c)
  }
  const pos = (a) => a === OUTROS ? 999 : ordem.includes(a) ? ordem.indexOf(a) : 500
  const lista = [...grupos.entries()].sort((a, b) => pos(a[0]) - pos(b[0]) || a[0].localeCompare(b[0], "pt"))
  const conteudo = `<main class="pagina-tema pagina-citacoes" style="--cor:#8a7f6c">
    <header class="tema-cabecalho">
      <a class="voltar" href="${BASE}">← Início</a>
      <h1><span class="aspas-grande">“</span>Citações</h1>
      <div class="tema-descricao"><p>Frases que marcaram, reunidas de todas as notas e agrupadas por assunto. Toda citação (bloco com <code>&gt;</code>) entra aqui sozinha; para incluir uma avulsa, escreva no arquivo <code>Citações.md</code>.</p></div>
      <p class="meta">${ctx.citacoes.length} citações
        <a class="editar" href="${editarUrl("Citações.md")}" target="_blank" rel="noopener">${icone.mais}Adicionar citação</a></p>
    </header>
    <nav class="filtro-assuntos" aria-label="Filtrar por assunto">
      <button type="button" class="ativo" data-assunto="">Todas <span>${ctx.citacoes.length}</span></button>
      ${lista.map(([a, cs]) => `<button type="button" data-assunto="${slugify(a)}">${esc(a)} <span>${cs.length}</span></button>`).join("")}
    </nav>
    ${lista.map(([a, cs]) => `<section class="grupo-citacoes" id="${slugify(a)}" data-assunto="${slugify(a)}">
      <h2 class="secao-nome">${esc(a)}</h2>
      <div class="citacoes-grade">${cs.map(cartaoCitacao).join("")}</div>
    </section>`).join("")}
  </main>`
  return layout({ titulo: "Citações", conteudo, ctx, temaAtivo: "citacoes" })
}

// ---------- build ----------
function escrever(rel, html) {
  const p = path.join(OUT, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, html)
}

export function build() {
  const t0 = Date.now()
  fs.rmSync(OUT, { recursive: true, force: true })
  const ctx = carregar()
  const render = criarMarkdown(ctx)
  // 1ª passada: renderiza notas (coleta links e sumário)
  for (const n of ctx.notas) Object.assign(n, render(n.body, n))
  render(ctx.citacoesExtra)
  for (const c of ctx.citacoes) c.assunto = classificar(c)
  for (const n of ctx.notas) escrever(`${n.slug}/index.html`, paginaNota(n, ctx))
  for (const t of ctx.temas) escrever(`${t.slug}/index.html`, paginaTema(t, ctx, render))
  escrever("citacoes/index.html", paginaCitacoes(ctx))
  const citacoesHome = ctx.citacoes.filter((c) => plain(c.texto).length < 320)
  const homeHtml = paginaHome(ctx, render).replace("<!--CITACAO-->",
    citacoesHome.length ? `<section class="secao citacao-do-dia"><h2 class="secao-titulo">Para meditar</h2><div id="citacao-dia">${citacoesHome.map((c, i) =>
      `<div class="citacao-slot" ${i ? "hidden" : ""}>${cartaoCitacao(c)}</div>`).join("")}</div></section>` : "")
  escrever("index.html", homeHtml)
  escrever("404.html", layout({ titulo: "Não encontrada", ctx, conteudo: `<main class="pagina-tema"><header class="tema-cabecalho"><h1>Página não encontrada</h1><p><a href="${BASE}">Voltar ao início</a></p></header></main>` }))
  escrever("robots.txt", "User-agent: *\nDisallow: /\n")
  escrever("busca.json", JSON.stringify(ctx.notas.map((n) => ({
    t: n.titulo, u: url(n.slug), tema: n.tema.titulo, cor: n.tema.cor, tags: n.tags, x: plain(n.html).slice(0, 4000),
  }))))
  // arquivos não-Markdown (imagens etc.) e assets
  for (const a of ctx.arquivos) { const d = path.join(OUT, a); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(SRC, a), d) }
  fs.cpSync(ASSETS, path.join(OUT, "assets"), { recursive: true })
  const kx = path.join(ROOT, "node_modules/katex/dist")
  fs.mkdirSync(path.join(OUT, "assets/katex"), { recursive: true })
  fs.copyFileSync(path.join(kx, "katex.min.css"), path.join(OUT, "assets/katex/katex.min.css"))
  fs.cpSync(path.join(kx, "fonts"), path.join(OUT, "assets/katex/fonts"), { recursive: true })
  console.log(`✓ ${ctx.notas.length} notas, ${ctx.temas.length} temas → site/ (${Date.now() - t0} ms)`)
}

build()

if (process.argv.includes("--serve")) {
  const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".txt": "text/plain" }
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]).replace(BASE, "/")
    let f = path.join(OUT, p)
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html")
    if (!fs.existsSync(f)) { res.writeHead(404, { "content-type": tipos[".html"] }); return res.end(fs.readFileSync(path.join(OUT, "404.html"))) }
    res.writeHead(200, { "content-type": tipos[path.extname(f)] || "application/octet-stream" })
    res.end(fs.readFileSync(f))
  }).listen(8080, () => console.log("→ http://localhost:8080"))
  let timer
  for (const dir of [SRC, ASSETS]) fs.watch(dir, { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(() => { try { build() } catch (e) { console.error(e) } }, 150)
  })
}
