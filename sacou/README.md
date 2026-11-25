# Sacou? — inglês do jeito que se fala

App de revisão (web + Android) com **36.995 itens**: 25 mil palavras ordenadas por frequência de uso, ~10 mil expressões/locuções, 423 phrasal verbs, 250 gírias, 289 expressões de conversa (*fair enough*, *my bad*…) e 67 abreviações da internet.

- **Flashcards** com repetição espaçada **FSRS** e botões **Não sabia / Chutei / Sabia** (+ “Fácil demais”), swipe (← não sabia, ↑ chutei, → sabia), desfazer.
- Outros modos: **Quiz**, **Escrever**, **Ouvir**, **Combinar** e **Relâmpago** (60 s).
- **Minhas dificuldades**: tudo que você errou ou chutou fica marcado e volta primeiro.
- Explorar/buscar (inglês ou português), favoritas, estatísticas, pronúncia (voz nativa no Android), tema claro/escuro, backup.
- Funciona offline. O progresso fica salvo no aparelho.

## Estrutura
- `web/` — o app (HTML/CSS/JS puro, sem build). `python3 -m http.server -d web`.
- `tools/` — `build_data.py` gera `web/data/deck.json`; `tools/curated/*.tsv` são as listas escritas à mão.
- Android: Capacitor 8 (`capacitor.config.json`). O APK é gerado pelo workflow `.github/workflows/sacou-apk.yml` e publicado em *Releases*.
- `signing/sacou.keystore` assina o APK (senha no workflow) para que as atualizações instalem por cima. É uma chave só para distribuição pessoal; para a Play Store, gere outra e guarde em segredo.

## Créditos
Dicionário: Wikcionário e Wiktionary (CC BY-SA 4.0) via `@langle/en-pt`; frequências: `wordfreq`; fontes Plus Jakarta Sans e Fraunces (OFL).
