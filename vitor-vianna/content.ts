/**
 * Todos os textos e dados do site ficam aqui.
 *
 * DADOS PENDENTES (começam vazios): whatsapp, formacao, turmas, local,
 * depoimentos e resultados. Enquanto um deles estiver vazio, a seção ou o item
 * correspondente simplesmente não aparece no site.
 *
 * Regras: não inventar números, aprovações, depoimentos, universidade ou
 * horários, e não prometer aprovação.
 */

export type Turma = {
  /** Ex.: "Turma de vestibular" */
  nome: string;
  /** Ex.: "Segundas e quartas, 19h às 21h" */
  horario?: string;
  /** Ex.: "Presencial" ou "Online ao vivo" */
  formato?: string;
  /** Uma frase curta sobre a turma */
  detalhe?: string;
};

export type Depoimento = {
  texto: string;
  nome: string;
  /** Ex.: "Aluno em 2025" ou "Mãe de aluna" */
  contexto?: string;
};

export type Resultado = {
  /** Ex.: "120" (apenas números reais e confirmados) */
  valor: string;
  descricao: string;
};

export type Foto = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** object-position usado nos recortes para não cortar o rosto */
  foco: string;
  /** Aproximação opcional, centrada no `foco` (ex.: 1.2) */
  zoom?: number;
};

// ---------------------------------------------------------------------------
// Dados pendentes — preencher quando o professor confirmar
// ---------------------------------------------------------------------------

/** Número com DDI e DDD, só dígitos. Ex.: "5567999999999". Vazio = botão mostra "WhatsApp em breve". */
export const whatsapp: string = "";

/** Ex.: "Licenciado em Química pela ..." (aparece na seção Sobre) */
export const formacao: string = "";

export const turmas: Turma[] = [];

/** Endereço ou bairro das aulas. Ex.: "Rua ..., Centro" */
export const local: string = "";

export const depoimentos: Depoimento[] = [];

export const resultados: Resultado[] = [];

// ---------------------------------------------------------------------------
// Dados confirmados
// ---------------------------------------------------------------------------

export const professor = {
  nome: "Vitor Vianna",
  cidade: "Campo Grande",
  uf: "MS",
  anosDeSala: 15,
};

export const instagram = {
  url: "https://www.instagram.com/profvitorvianna/",
  usuario: "@profvitorvianna",
};

export const whatsappMensagem =
  "Olá, professor Vitor! Quero saber mais sobre as aulas de Química para o vestibular.";

export const site = {
  titulo: "Vitor Vianna · Química para o vestibular em Campo Grande",
  descricao:
    "Aulas de Química para o vestibular com o professor Vitor Vianna, formado em Química e com 15 anos de sala de aula, em Campo Grande (MS).",
};

export const nav = [
  { href: "#sobre", label: "Sobre" },
  { href: "#aulas", label: "Aulas" },
  { href: "#contato", label: "Contato" },
];

export const fotos = {
  sorrindoJaleco: {
    src: "/fotos/sorrindo-jaleco.webp",
    alt: "Professor Vitor Vianna sorrindo, de jaleco branco, em frente à lousa verde da sala de aula",
    width: 1078,
    height: 1460,
    foco: "58% 50%",
    zoom: 1.3,
  },
  tabelaPeriodica: {
    src: "/fotos/tabela-periodica.webp",
    alt: "Vitor Vianna de jaleco e braços cruzados diante de uma tabela periódica desenhada a giz na lousa",
    width: 1280,
    height: 838,
    foco: "46% 40%",
  },
  mural: {
    src: "/fotos/mural.webp",
    alt: "Vitor Vianna fazendo sinal de positivo em frente a um mural grafitado colorido",
    width: 1096,
    height: 1436,
    foco: "48% 30%",
  },
  explicando: {
    src: "/fotos/explicando.webp",
    alt: "Vitor Vianna explicando cálculos de mol e número de moléculas na lousa durante a aula",
    width: 1079,
    height: 703,
    foco: "38% 30%",
  },
  experimento: {
    src: "/fotos/experimento.webp",
    alt: "Vitor Vianna de jaleco e máscara pipetando uma solução na bancada, ao lado de tubos de ensaio",
    width: 1015,
    height: 985,
    foco: "50% 22%",
  },
  lousaPh: {
    src: "/fotos/lousa-ph.webp",
    alt: "Vitor Vianna sorrindo ao lado da lousa com a ionização do HCl e a fórmula do pH",
    width: 1141,
    height: 573,
    foco: "28% 40%",
  },
} satisfies Record<string, Foto>;

export const hero = {
  eyebrow: "Professor de Química · Campo Grande, MS",
  titulo: "Química para o vestibular com quem tem 15 anos de sala de aula.",
  texto: "Professor Vitor Vianna, formado em Química. Aulas em Campo Grande.",
  botao: "Quero estudar com o Vitor",
  secundario: { href: "#aulas", label: "Ver como são as aulas" },
  selo: { numero: "15", linha1: "anos de", linha2: "sala de aula" },
};

export const sobre = {
  eyebrow: "Sobre o professor",
  titulo: "15 anos de lousa, bancada e vestibular",
  texto:
    "Formado em Química, o professor Vitor Vianna soma 15 anos de sala de aula. Da tabela periódica desenhada na lousa aos experimentos na bancada, ele ensina em Campo Grande quem quer chegar ao vestibular dominando a matéria.",
  /** Quadradinhos de "tabela periódica" com os fatos confirmados */
  fatos: [
    { simbolo: "15", nome: "anos de sala de aula" },
    { simbolo: "Q", nome: "formado em Química" },
    { simbolo: "MS", nome: "aulas em Campo Grande" },
  ],
};

export const aulas = {
  eyebrow: "Como são as aulas",
  titulo: "Da lousa à bancada",
  itens: [
    {
      rotulo: "Na lousa",
      texto: "Teoria explicada passo a passo.",
      foto: fotos.explicando,
    },
    {
      rotulo: "Na bancada",
      texto: "Experimentos para ver a reação acontecer.",
      foto: fotos.experimento,
    },
  ],
};

export const bastidores = {
  eyebrow: "Bastidores",
  titulo: "Dentro e fora da sala",
  fotos: [
    { foto: fotos.lousaPh, legenda: "HCl, íons e pH na lousa" },
    { foto: fotos.mural, legenda: "Fora da sala de aula" },
  ],
};

export const cursinho = {
  eyebrow: "O cursinho",
  titulo: "Turmas, horários e local",
  rotuloLocal: "Onde são as aulas",
};

export const resultadosSecao = {
  eyebrow: "Resultados e depoimentos",
  titulo: "Quem estudou com o Vitor",
};

export const chamada = {
  titulo: "Vamos preparar sua Química para o vestibular?",
  texto: "Chame o professor Vitor no WhatsApp e tire suas dúvidas sobre as aulas.",
  botao: "Chamar no WhatsApp",
};

export const rodape = {
  papel: "Professor de Química",
};
