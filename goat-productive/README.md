# 🐐 GOAT Productive

App pessoal de produtividade (metas, horas, foguinho, páginas, roteiros e finanças).

## O que tem
- **Início**: metas ativas, foguinho 🔥, horas de hoje (cronômetro + lançamento rápido), dinheiro, páginas recentes e roteiros.
- **Metas**: número ou checklist, submetas, prazo, status; visão lista e quadro (arraste os cartões).
- **Páginas**: editor em blocos (digite `/`), páginas dentro de páginas, favoritos, busca, salvamento automático.
- **Roteiros**: gancho, cenas, notas de edição (meme, som, zoom), thumbnail; quadro Ideia → Postado.
- **Finanças**: saldo atual e metas de juntar dinheiro, tudo manual.
- **Configurações**: categorias de horas, metas por dia da semana e backup.
- **PWA**: no celular (Chrome) use "Adicionar à tela inicial"; no PC (Chrome/Edge) o ícone de instalar na barra de endereço.

## Como rodar no seu PC
1. Instale o [Node.js](https://nodejs.org) (versão 22 ou mais nova).
2. Nesta pasta, rode:
   ```bash
   npm install     # baixa as dependências (só na primeira vez)
   npm run dev     # abre em http://localhost:5173
   ```
3. `npm test` roda os testes. `npm run build` gera a versão final em `dist/`.

## Onde ficam os dados
Sem servidor por enquanto: tudo fica no **IndexedDB do seu navegador**.
- PC e celular têm dados separados → use **Configurações → Exportar/Importar backup**.
- Limpar os dados do navegador apaga tudo. Faça backup.
- A senha é uma tranca de tela (guardada como hash), não criptografa os dados.

## Pastas
- `src/db` – banco local (tabelas)
- `src/lib` – regras e funções (senha, backup, foguinho, metas, finanças…)
- `src/auth` – cadeado / tela de senha
- `src/components` – peças reutilizáveis (layout…)
- `src/hooks` – funções que as telas usam (dados ao vivo, salvamento automático)
- `src/pages` – telas
- `src/testes` – testes automáticos
