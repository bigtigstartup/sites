# 🐐 GOAT Productive

App pessoal de produtividade (metas, horas, foguinho, páginas, roteiros e finanças).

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
- `src/lib` – regras e funções (senha, backup…)
- `src/auth` – cadeado / tela de senha
- `src/components` – peças reutilizáveis (layout…)
- `src/pages` – telas
- `src/testes` – testes automáticos
