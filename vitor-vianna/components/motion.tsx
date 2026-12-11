"use client";

import { MotionConfig, motion, type HTMLMotionProps } from "motion/react";
import { Fragment, type ReactNode } from "react";

const spring = { type: "spring" as const, stiffness: 120, damping: 22, mass: 0.9 };

/** Respeita `prefers-reduced-motion` em toda a página (sem deslocamentos, só opacidade). */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

type RevealProps = HTMLMotionProps<"div"> & {
  delay?: number;
  y?: number;
};

/** Entrada suave quando o elemento chega na tela. */
export function Reveal({ delay = 0, y = 28, children, ...props }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ ...spring, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/** Foto com leve zoom de entrada e no hover. */
export function PhotoReveal({ delay = 0, children, className = "" }: { delay?: number; children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={`group/photo relative overflow-hidden rounded-[28px] bg-mist ${className}`}
      initial={{ opacity: 0, y: 32, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ ...spring, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Título com palavras entrando em sequência. */
export function StaggerTitle({
  text,
  className = "",
  as = "h1",
  highlight = [],
  id,
}: {
  text: string;
  className?: string;
  as?: "h1" | "h2";
  /** Palavras pintadas de azul */
  highlight?: string[];
  id?: string;
}) {
  const Tag = as === "h1" ? motion.h1 : motion.h2;
  const words = text.split(" ");
  return (
    <Tag
      id={id}
      className={className}
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.055, delayChildren: 0.1 } } }}
    >
      <span className="sr-only">{text}</span>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span aria-hidden className="inline-block overflow-hidden pb-[0.1em] align-bottom">
            <motion.span
              className={`inline-block ${highlight.includes(word) ? "text-brand" : ""}`}
              variants={{
                hidden: { y: "105%", opacity: 0 },
                show: { y: "0%", opacity: 1, transition: { type: "spring", stiffness: 140, damping: 20 } },
              }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Ícone que "pula" ao entrar na tela. */
export function IconPop({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.span
      className={`inline-flex ${className}`}
      initial={{ opacity: 0, scale: 0.6, rotate: -14 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      whileHover={{ rotate: [0, -8, 6, 0], transition: { duration: 0.6 } }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ type: "spring", stiffness: 260, damping: 14 }}
    >
      {children}
    </motion.span>
  );
}
