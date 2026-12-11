import Image from "next/image";
import type { ReactNode } from "react";
import {
  aulas,
  bastidores,
  chamada,
  cursinho,
  depoimentos,
  formacao,
  fotos,
  hero,
  instagram,
  local,
  nav,
  professor,
  resultados,
  resultadosSecao,
  rodape,
  sobre,
  turmas,
  type Foto,
} from "@/content";
import {
  ArrowIcon,
  BenzeneIcon,
  ClockIcon,
  ErlenmeyerIcon,
  InstagramIcon,
  MoleculeIcon,
  PinIcon,
  QuoteIcon,
  TestTubeIcon,
} from "./icons";
import { asset } from "@/lib/asset";
import { Logo } from "./logo";
import { IconPop, PhotoReveal, Reveal, StaggerTitle } from "./motion";
import { WhatsAppButton } from "./pill-button";

/* ------------------------------------------------------------------ */
/* Peças reutilizadas                                                  */
/* ------------------------------------------------------------------ */

function SectionLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <IconPop className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-mist p-1.5 sm:h-12 sm:w-12">
        {icon}
      </IconPop>
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand">{children}</p>
    </div>
  );
}

function Photo({ foto, sizes, priority = false, className = "" }: { foto: Foto; sizes: string; priority?: boolean; className?: string }) {
  return (
    <Image
      src={asset(foto.src)}
      alt={foto.alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover transition-transform duration-700 ease-out group-hover/photo:scale-[1.035] ${className}`}
      style={{
        objectPosition: foto.foco,
        ...(foto.zoom ? { transform: `scale(${foto.zoom})`, transformOrigin: foto.foco } : null),
      }}
    />
  );
}

const h2Class =
  "font-display text-[2.15rem] font-bold leading-[1.04] tracking-[-0.03em] text-navy sm:text-5xl lg:text-[3.35rem]";

/* Margem de rolagem: o scroll-padding do <html> já desconta cabeçalho e átomo;
   ao lado do átomo no computador, a seção já tem respiro próprio */
const atomSideScroll = "lg:-scroll-mt-3";

/* ------------------------------------------------------------------ */
/* 2. Topo                                                             */
/* ------------------------------------------------------------------ */

export function Hero() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="flex flex-col justify-center px-5 pt-8 pb-16 sm:px-10 lg:min-h-screen lg:px-14 lg:pt-[calc(var(--header-h)+28px)] lg:pb-16 xl:px-20"
    >
      <SectionLabel icon={<ErlenmeyerIcon />}>{hero.eyebrow}</SectionLabel>

      <StaggerTitle
        id="hero-titulo"
        text={hero.titulo}
        highlight={["15", "anos"]}
        className="mt-6 max-w-[16ch] font-display text-[2.6rem] font-bold leading-[1.0] tracking-[-0.035em] text-navy sm:text-6xl lg:text-[4rem] xl:text-[4.55rem] 2xl:text-[5rem]"
      />

      <div className="mt-8 grid items-end gap-10 sm:grid-cols-[1fr_auto] lg:mt-10 lg:gap-8 xl:gap-12">
        <Reveal delay={0.35} className="max-w-md">
          <p className="text-lg leading-relaxed text-navy/75 sm:text-xl">{hero.texto}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-5">
            <WhatsAppButton label={hero.botao} size="lg" />
            <a
              href={hero.secundario.href}
              className="group inline-flex items-center gap-2 rounded-full py-2 text-[15px] font-semibold text-navy transition-colors hover:text-brand"
            >
              {hero.secundario.label}
              <ArrowIcon className="h-[18px] w-[18px] transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>
        </Reveal>

        <div className="relative mx-auto w-[min(78vw,300px)] sm:mx-0 sm:w-[220px] lg:w-[210px] xl:w-[250px] 2xl:w-[280px]">
          <PhotoReveal delay={0.45} className="aspect-[4/5] shadow-[0_30px_60px_-30px_rgba(20,38,74,0.45)]">
            <Photo foto={fotos.sorrindoJaleco} sizes="(min-width: 1536px) 280px, (min-width: 1024px) 250px, 300px" priority />
          </PhotoReveal>
          <Reveal
            delay={0.75}
            y={16}
            className="absolute -bottom-5 -left-6 flex items-center gap-3 rounded-2xl border-[2.5px] border-navy bg-white py-2.5 pr-4 pl-3 shadow-[0_14px_30px_-18px_rgba(20,38,74,0.5)]"
          >
            <span className="font-display text-[2.1rem] font-extrabold leading-none tracking-[-0.04em] text-brand">
              {hero.selo.numero}
            </span>
            <span className="text-[12px] font-semibold uppercase leading-[1.25] tracking-[0.06em] text-navy">
              {hero.selo.linha1}
              <br />
              {hero.selo.linha2}
            </span>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. Sobre                                                            */
/* ------------------------------------------------------------------ */

export function About() {
  return (
    <section
      id="sobre"
      aria-labelledby="sobre-titulo"
      className={`${atomSideScroll} px-5 py-16 sm:px-10 lg:px-14 lg:py-28 xl:px-20`}
    >
      <div className="grid grid-cols-[1.6fr_1fr] items-start gap-3 sm:gap-5">
        <PhotoReveal className="aspect-[4/3] sm:aspect-[3/2]">
          <Photo foto={fotos.tabelaPeriodica} sizes="(min-width: 1024px) 440px, 62vw" />
        </PhotoReveal>
        <PhotoReveal delay={0.12} className="mt-10 aspect-[3/4] sm:mt-16">
          <Photo foto={fotos.mural} sizes="(min-width: 1024px) 270px, 38vw" />
        </PhotoReveal>
      </div>

      <div className="mt-12 lg:mt-16">
        <SectionLabel icon={<BenzeneIcon />}>{sobre.eyebrow}</SectionLabel>
        <Reveal>
          <h2 id="sobre-titulo" className={`mt-5 max-w-[15ch] ${h2Class}`}>
            {sobre.titulo}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-navy/75">{sobre.texto}</p>
          {formacao ? (
            <p className="mt-4 max-w-xl text-base leading-relaxed text-navy">
              <span className="font-semibold">Formação:</span> {formacao}
            </p>
          ) : null}
        </Reveal>

        <ul className="mt-10 grid max-w-xl grid-cols-3 gap-3 sm:gap-4">
          {sobre.fatos.map((fato, i) => (
            <li key={fato.nome}>
              <Reveal
                delay={0.1 + i * 0.08}
                y={20}
                className="flex aspect-square flex-col justify-between rounded-2xl border-[2.5px] border-navy bg-white p-3 transition-colors duration-300 hover:bg-mist sm:p-4"
              >
                <span aria-hidden className="text-[11px] font-semibold text-brand">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-[1.9rem] font-extrabold leading-none tracking-[-0.04em] text-navy sm:text-[2.6rem]">
                  {fato.simbolo}
                </span>
                <span className="text-[11px] font-semibold uppercase leading-tight tracking-[0.04em] text-navy/80 sm:text-[12px]">
                  {fato.nome}
                </span>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Como são as aulas                                                */
/* ------------------------------------------------------------------ */

export function Classes() {
  return (
    <section
      id="aulas"
      aria-labelledby="aulas-titulo"
      className={`${atomSideScroll} px-5 pt-8 pb-24 sm:px-10 lg:px-14 lg:pt-16 lg:pb-40 xl:px-20`}
    >
      <SectionLabel icon={<TestTubeIcon />}>{aulas.eyebrow}</SectionLabel>
      <Reveal>
        <h2 id="aulas-titulo" className={`mt-5 ${h2Class}`}>
          {aulas.titulo}
        </h2>
      </Reveal>

      <div className="mt-10 grid gap-10 sm:grid-cols-2 sm:gap-6 lg:mt-14 xl:gap-8">
        {aulas.itens.map((item, i) => (
          <article key={item.rotulo} className={i === 1 ? "sm:mt-16" : ""}>
            <PhotoReveal delay={i * 0.1} className="aspect-[4/5]">
              <Photo foto={item.foto} sizes="(min-width: 1024px) 330px, (min-width: 640px) 45vw, 90vw" />
              <span className="absolute top-4 left-4 rounded-full bg-white/95 px-3 py-1 font-display text-sm font-bold text-navy shadow-sm">
                {String(i + 1).padStart(2, "0")}
              </span>
            </PhotoReveal>
            <Reveal delay={0.1 + i * 0.1} y={18}>
              <h3 className="mt-6 font-display text-[1.75rem] font-bold tracking-[-0.025em] text-navy">{item.rotulo}</h3>
              <p className="mt-2 text-lg leading-relaxed text-navy/75">{item.texto}</p>
            </Reveal>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Bastidores                                                       */
/* ------------------------------------------------------------------ */

export function Backstage() {
  const [principal, segunda] = bastidores.fotos;
  return (
    <section aria-labelledby="bastidores-titulo" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-10 lg:px-14 lg:py-32">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel icon={<MoleculeIcon />}>{bastidores.eyebrow}</SectionLabel>
          <Reveal>
            <h2 id="bastidores-titulo" className={`mt-5 ${h2Class}`}>
              {bastidores.titulo}
            </h2>
          </Reveal>
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:gap-5 lg:mt-14 lg:h-[min(560px,62vh)] lg:min-h-[440px] lg:grid-cols-[1.9fr_1fr]">
        {[principal, segunda].map((item, i) => (
          <figure key={item.foto.src} className="h-full">
            <PhotoReveal
              delay={i * 0.12}
              className={`h-full ${i === 0 ? "aspect-[4/3] sm:aspect-[2/1] lg:aspect-auto" : "aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto"}`}
            >
              <Photo
                foto={item.foto}
                sizes={i === 0 ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 32vw, 100vw"}
              />
              <figcaption className="absolute bottom-4 left-4 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-navy shadow-sm backdrop-blur">
                {item.legenda}
              </figcaption>
            </PhotoReveal>
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. O cursinho (só aparece com dados)                               */
/* ------------------------------------------------------------------ */

export const hasCourse = turmas.length > 0 || local.trim() !== "";

export function Course() {
  if (!hasCourse) return null;
  return (
    <section aria-labelledby="cursinho-titulo" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-10 lg:px-14 lg:py-28">
      <SectionLabel icon={<ErlenmeyerIcon />}>{cursinho.eyebrow}</SectionLabel>
      <Reveal>
        <h2 id="cursinho-titulo" className={`mt-5 ${h2Class}`}>
          {cursinho.titulo}
        </h2>
      </Reveal>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
        {turmas.map((turma, i) => (
          <Reveal
            key={`${turma.nome}-${i}`}
            delay={i * 0.08}
            className="flex flex-col rounded-[28px] border-[2.5px] border-navy bg-white p-7"
          >
            <span aria-hidden className="text-[12px] font-semibold text-brand">
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className="mt-3 font-display text-2xl font-bold tracking-[-0.02em] text-navy">{turma.nome}</h3>
            {turma.detalhe ? <p className="mt-3 leading-relaxed text-navy/75">{turma.detalhe}</p> : null}
            {turma.horario || turma.formato ? (
              <ul className="mt-6 flex flex-col gap-2.5 border-t border-navy/10 pt-5 text-[15px] text-navy">
                {turma.horario ? (
                  <li className="flex items-start gap-2.5">
                    <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                    <span>{turma.horario}</span>
                  </li>
                ) : null}
                {turma.formato ? (
                  <li className="flex items-start gap-2.5">
                    <span aria-hidden className="mt-1.5 ml-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-sky ring-2 ring-navy" />
                    <span className="pl-0.5">{turma.formato}</span>
                  </li>
                ) : null}
              </ul>
            ) : null}
          </Reveal>
        ))}

        {local.trim() ? (
          <Reveal
            delay={turmas.length * 0.08}
            className="flex flex-col justify-between rounded-[28px] bg-mist p-7"
          >
            <PinIcon className="h-8 w-8 text-brand" />
            <div className="mt-8">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand">{cursinho.rotuloLocal}</h3>
              <p className="mt-2 font-display text-2xl font-bold leading-snug tracking-[-0.02em] text-navy">{local}</p>
              <p className="mt-1 text-navy/75">
                {professor.cidade}/{professor.uf}
              </p>
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Resultados e depoimentos (só aparece com dados)                  */
/* ------------------------------------------------------------------ */

export const hasResults = resultados.length > 0 || depoimentos.length > 0;

export function Results() {
  if (!hasResults) return null;
  return (
    <section aria-labelledby="resultados-titulo" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-10 lg:px-14 lg:py-28">
      <SectionLabel icon={<BenzeneIcon />}>{resultadosSecao.eyebrow}</SectionLabel>
      <Reveal>
        <h2 id="resultados-titulo" className={`mt-5 ${h2Class}`}>
          {resultadosSecao.titulo}
        </h2>
      </Reveal>

      {resultados.length ? (
        <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 border-y border-navy/10 py-10 lg:mt-14 lg:grid-cols-4">
          {resultados.map((r, i) => (
            <Reveal key={`${r.valor}-${i}`} delay={i * 0.08} y={18}>
              <dt className="sr-only">{r.descricao}</dt>
              <dd className="font-display text-5xl font-extrabold tracking-[-0.04em] text-brand lg:text-6xl">{r.valor}</dd>
              <dd aria-hidden className="mt-2 max-w-[22ch] text-[15px] leading-snug text-navy/75">
                {r.descricao}
              </dd>
            </Reveal>
          ))}
        </dl>
      ) : null}

      {depoimentos.length ? (
        <div className="mt-10 columns-1 gap-5 md:columns-2 lg:mt-14 lg:columns-3">
          {depoimentos.map((d, i) => (
            <Reveal key={`${d.nome}-${i}`} delay={(i % 3) * 0.08} className="mb-5 break-inside-avoid">
              <figure className="rounded-[28px] border-[2.5px] border-navy bg-white p-7">
                <QuoteIcon className="h-8 w-8 text-sky" />
                <blockquote className="mt-4 text-lg leading-relaxed text-navy">{d.texto}</blockquote>
                <figcaption className="mt-6 border-t border-navy/10 pt-4">
                  <span className="block font-semibold text-navy">{d.nome}</span>
                  {d.contexto ? <span className="text-sm text-navy/70">{d.contexto}</span> : null}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Chamada final                                                    */
/* ------------------------------------------------------------------ */

function OrbitDecoration() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 800"
      className="pointer-events-none absolute top-1/2 left-1/2 h-[760px] w-[760px] -translate-x-1/2 -translate-y-1/2 sm:h-[900px] sm:w-[900px] lg:h-[1000px] lg:w-[1000px]"
      fill="none"
    >
      <g className="spin-slow">
        <ellipse cx={400} cy={400} rx={380} ry={150} stroke="#8FCBE4" strokeWidth={2} transform="rotate(-18 400 400)" />
        <circle cx={41} cy={490} r={9} fill="#8FCBE4" />
      </g>
      <g className="spin-slower">
        <ellipse cx={400} cy={400} rx={380} ry={150} stroke="#8FCBE4" strokeOpacity={0.7} strokeWidth={2} transform="rotate(42 400 400)" />
        <circle cx={680} cy={655} r={7} fill="#2456A6" fillOpacity={0.5} />
      </g>
      <g className="spin-slow">
        <ellipse cx={400} cy={400} rx={380} ry={150} stroke="#8FCBE4" strokeOpacity={0.5} strokeWidth={2} transform="rotate(102 400 400)" />
      </g>
    </svg>
  );
}

export function FinalCta() {
  return (
    <section
      id="contato"
      aria-labelledby="contato-titulo"
      className="relative isolate -scroll-mt-[40svh] overflow-hidden px-5 py-28 sm:px-10 sm:py-36 lg:scroll-mt-0 lg:py-44"
    >
      <OrbitDecoration />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
        <IconPop className="h-16 w-16">
          <MoleculeIcon />
        </IconPop>
        <Reveal>
          <h2
            id="contato-titulo"
            className="mt-8 font-display text-[2.6rem] font-bold leading-[1.0] tracking-[-0.035em] text-navy sm:text-6xl lg:text-[4.6rem]"
          >
            {chamada.titulo}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-navy/75 sm:text-xl">{chamada.texto}</p>
        </Reveal>
        <Reveal delay={0.16} className="mt-10 flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
          <WhatsAppButton label={chamada.botao} size="lg" />
          <a
            href={instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2.5 rounded-full py-2 text-[16px] font-semibold text-navy transition-colors hover:text-brand"
          >
            <InstagramIcon className="h-6 w-6 transition-transform duration-300 group-hover:rotate-[-8deg]" />
            {instagram.usuario}
            <span className="sr-only">(abre em nova aba)</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Rodapé                                                           */
/* ------------------------------------------------------------------ */

export function Footer() {
  return (
    <footer className="border-t border-navy/10 bg-white">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:px-10 lg:grid-cols-[1fr_auto_auto] lg:items-center lg:gap-16 lg:px-14">
        <div className="flex items-center gap-5">
          <Logo size="lg" />
          <div>
            <p className="font-display text-2xl font-bold tracking-[-0.02em] text-navy">{professor.nome}</p>
            <p className="mt-1 text-navy/75">{rodape.papel}</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-navy/75">
              <PinIcon className="h-4 w-4 text-brand" />
              {professor.cidade}/{professor.uf}
            </p>
          </div>
        </div>

        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="rounded py-1 font-medium text-navy/80 transition-colors hover:text-brand">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <a
          href={instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2.5 self-start rounded-full border-2 border-navy/15 px-5 py-3 font-semibold text-navy transition-colors hover:border-brand hover:text-brand lg:self-auto"
        >
          <InstagramIcon className="h-5 w-5" />
          {instagram.usuario}
          <span className="sr-only">(abre em nova aba)</span>
        </a>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 border-t border-navy/10 px-5 py-6 text-sm text-navy/70 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-14">
        <p>
          © {new Date().getFullYear()} {professor.nome}. Todos os direitos reservados.
        </p>
        <a href="#topo" className="inline-flex items-center gap-1.5 rounded font-medium text-navy/80 hover:text-brand">
          Voltar ao topo
          <ArrowIcon className="h-4 w-4 -rotate-90" />
        </a>
      </div>
    </footer>
  );
}
