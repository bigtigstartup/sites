/**
 * Prefixo do endereço do site. Vazio no computador; no GitHub Pages o site
 * fica em uma subpasta (ex.: /site-vitor-vianna), definida no build.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Caminho de um arquivo da pasta `public/` com o prefixo certo. */
export const asset = (path: string) => `${BASE_PATH}${path}`;
