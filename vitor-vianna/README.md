# Site do Professor Vitor Vianna

Landing page do cursinho de Química do professor Vitor Vianna, em Campo Grande (MS).
Next.js (App Router) com export estático, Tailwind e `motion/react`.

## Editar textos e dados

Tudo fica em [`content.ts`](content.ts). Os dados abaixo começam vazios e a seção
correspondente só aparece quando forem preenchidos:

- `whatsapp`: número com DDI e DDD, só dígitos (ex.: `5567999999999`). Vazio, o botão mostra "WhatsApp em breve".
- `formacao`, `turmas`, `local`, `depoimentos` e `resultados`.

## Rodar no computador

```bash
npm install
npm run dev
```

## Publicação

Cada `push` na branch `main` do repositório `sites` compila esta pasta e publica
o site em `https://bigtigstartup.github.io/sites/vitor-vianna/`, pelo workflow
[`.github/workflows/publicar-vitrines.yml`](../.github/workflows/publicar-vitrines.yml).
