// Modo claro/escuro, menu no celular, sumário ativo e busca.
const $ = (s) => document.querySelector(s)

// ----- tema -----
$("#alternar-tema").addEventListener("click", () => {
  const novo = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro"
  document.documentElement.dataset.tema = novo
  localStorage.setItem("tema", novo)
})

// ----- menu (celular) -----
$("#abrir-menu").addEventListener("click", () => $("#temas-nav").classList.toggle("aberto"))

// ----- sumário: destaca a seção visível -----
const links = [...document.querySelectorAll(".sumario a")]
if (links.length) {
  const alvos = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean)
  const marcar = () => {
    let atual = alvos[0]
    for (const h of alvos) if (h.getBoundingClientRect().top < 140) atual = h
    links.forEach((a) => a.classList.toggle("atual", a.hash === "#" + atual?.id))
  }
  addEventListener("scroll", marcar, { passive: true })
  marcar()
}

// ----- busca -----
const caixa = $("#busca"), input = $("#busca-input"), lista = $("#busca-resultados")
let indice = null, sel = 0
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

async function abrir() {
  caixa.hidden = false
  input.focus()
  input.select()
  if (!indice) {
    indice = await fetch(window.BASE + "busca.json").then((r) => r.json())
    indice.forEach((n) => { n.nt = norm(n.t); n.nx = norm(n.x); n.ntags = norm(n.tags.join(" ")) })
    buscar()
  }
}
const fechar = () => { caixa.hidden = true }

function trecho(n, termos) {
  const pos = termos.map((t) => n.nx.indexOf(t)).filter((p) => p >= 0)
  const ini = pos.length ? Math.max(0, Math.min(...pos) - 50) : 0
  let txt = esc(n.x.slice(ini, ini + 180))
  for (const t of termos) {
    // destaca ignorando acentos: procura no texto normalizado e marca a mesma posição
    const ntxt = norm(n.x.slice(ini, ini + 180))
    let i = ntxt.indexOf(t)
    if (i >= 0) {
      const orig = n.x.slice(ini, ini + 180)
      txt = esc(orig.slice(0, i)) + "<mark>" + esc(orig.slice(i, i + t.length)) + "</mark>" + esc(orig.slice(i + t.length))
      break
    }
  }
  return (ini > 0 ? "…" : "") + txt + "…"
}

function buscar() {
  if (!indice) return
  const termos = norm(input.value).split(/\s+/).filter(Boolean)
  let res
  if (!termos.length) res = indice.slice(0, 8).map((n) => ({ n, s: 0 }))
  else res = indice.map((n) => {
    let s = 0
    for (const t of termos) {
      const st = n.nt.includes(t) ? 10 : 0, sg = n.ntags.includes(t) ? 4 : 0, sx = n.nx.includes(t) ? 1 : 0
      if (!st && !sg && !sx) return null
      s += st + sg + sx
    }
    return { n, s }
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 12)
  sel = 0
  lista.innerHTML = res.length ? res.map(({ n }, i) => `<li class="${i === 0 ? "sel" : ""}"><a href="${n.u}">
      <div class="r-topo" style="--cor:${n.cor}"><span class="ponto"></span>${esc(n.tema)}</div>
      <div class="r-titulo">${esc(n.t)}</div>
      ${termos.length ? `<div class="r-trecho">${trecho(n, termos)}</div>` : ""}
    </a></li>`).join("") : `<li class="busca-vazia">Nada encontrado para “${esc(input.value)}”.</li>`
}

function mover(d) {
  const itens = [...lista.querySelectorAll("li:not(.busca-vazia)")]
  if (!itens.length) return
  itens[sel]?.classList.remove("sel")
  sel = (sel + d + itens.length) % itens.length
  itens[sel].classList.add("sel")
  itens[sel].scrollIntoView({ block: "nearest" })
}

input.addEventListener("input", buscar)
input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") { e.preventDefault(); mover(1) }
  if (e.key === "ArrowUp") { e.preventDefault(); mover(-1) }
  if (e.key === "Enter") { const a = lista.querySelector("li.sel a"); if (a) location.href = a.href }
})
caixa.addEventListener("click", (e) => { if (e.target === caixa) fechar() })
document.querySelectorAll("#abrir-busca, [data-abrir-busca]").forEach((b) => b.addEventListener("click", abrir))
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !caixa.hidden) fechar()
  const digitando = /INPUT|TEXTAREA/.test(document.activeElement.tagName)
  if (!digitando && (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key === "k"))) { e.preventDefault(); abrir() }
})

// ----- citação do dia (muda a cada dia) -----
const slots = document.querySelectorAll("#citacao-dia .citacao-slot")
if (slots.length) {
  const dia = Math.floor(Date.now() / 86400000)
  slots.forEach((s, i) => (s.hidden = i !== dia % slots.length))
}

// ----- filtro de assuntos na aba Citações -----
const filtros = document.querySelectorAll(".filtro-assuntos button")
if (filtros.length) {
  const grupos = document.querySelectorAll(".grupo-citacoes")
  const aplicar = (a) => {
    filtros.forEach((b) => b.classList.toggle("ativo", b.dataset.assunto === a))
    grupos.forEach((g) => (g.hidden = !!a && g.dataset.assunto !== a))
  }
  filtros.forEach((b) => b.addEventListener("click", () => {
    aplicar(b.dataset.assunto)
    history.replaceState(null, "", b.dataset.assunto ? "#" + b.dataset.assunto : location.pathname)
  }))
  const inicial = location.hash.slice(1)
  if (inicial && document.querySelector(`.grupo-citacoes[data-assunto="${CSS.escape(inicial)}"]`)) aplicar(inicial)
}
