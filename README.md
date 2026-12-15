# montenegro.

Minhas anotações e estudos num lugar só. Notas em Markdown → site estático no GitHub Pages.

## Como escrever

- Cada pasta em `notas/` é um **tema** (Medicina, Vida espiritual…); subpastas viram **seções**.
- O `index.md` de cada tema define título, descrição, cor, ordem e a ordem das seções.
- Funciona com a sintaxe do Obsidian: `[[links]]`, `> [!note]` (destaques), fórmulas `$...$` e tags no cabeçalho.
- Todo bloco de citação (`> texto` + `> - Autor`) aparece também na aba **Citações**. Citações avulsas vão em `notas/Citações.md`.
- Pastas que começam com `_` (como `_modelos`) não são publicadas.

## Publicar

Basta fazer push para a branch `main`: o GitHub Actions gera o site e publica.

## Ver no computador

```
npm install
npm run dev     # http://localhost:8080, regera ao salvar
```
