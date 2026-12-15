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

## Editar pelo próprio site

- Em cada nota há um botão **Editar**: abre o arquivo no editor do GitHub (funciona no celular). Ao clicar em **Commit changes**, o site é atualizado em cerca de 1 minuto.
- Na página de cada tema, **Nova nota** cria um arquivo já com o cabeçalho pronto. Para pôr a nota numa seção, escreva no nome do arquivo `Seção/Nome da nota.md` (a barra cria a pasta).
- Na aba Citações, **Adicionar citação** abre o `Citações.md`.

## Assuntos das citações

As citações são agrupadas sozinhas por assunto, por palavras-chave (lista `ASSUNTOS` no `build.mjs`). Para forçar o assunto de uma citação avulsa, ponha-a em `Citações.md` abaixo de um título `## Nome do assunto`.
