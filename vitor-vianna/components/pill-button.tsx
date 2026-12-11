"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { whatsapp, whatsappMensagem } from "@/content";
import { WhatsAppIcon } from "./icons";
import { showToast } from "./toast";

/** Órbita do elétron: um pontinho dá uma volta no botão no hover e no foco. */
function Orbit() {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const measure = () => {
      const r = svg.getBoundingClientRect();
      setSize((s) => (Math.abs(s.w - r.width) < 0.5 && Math.abs(s.h - r.height) < 0.5 ? s : { w: r.width, h: r.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    return () => ro.disconnect();
  }, []);

  const pad = 4;
  const w = Math.max(0, size.w - pad * 2);
  const h = Math.max(0, size.h - pad * 2);
  const rx = h / 2;

  return (
    <svg ref={ref} className="orbit" aria-hidden>
      {w > 0 ? (
        <>
          <rect className="orbit-track" x={pad} y={pad} width={w} height={h} rx={rx} ry={rx} pathLength={100} />
          <rect className="orbit-dot" x={pad} y={pad} width={w} height={h} rx={rx} ry={rx} pathLength={100} />
        </>
      ) : null}
    </svg>
  );
}

type Size = "sm" | "md" | "lg";

const sizes: Record<Size, string> = {
  sm: "h-11 gap-2 px-4 text-[15px]",
  md: "h-[52px] gap-2.5 px-6 text-base",
  lg: "h-14 gap-3 px-7 text-[17px] sm:h-[60px] sm:px-8",
};

const iconSizes: Record<Size, string> = {
  sm: "h-[18px] w-[18px]",
  md: "h-5 w-5",
  lg: "h-[22px] w-[22px]",
};

export const pillClass = (size: Size = "md") =>
  `pill group relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-full bg-brand font-semibold text-white shadow-[0_10px_30px_-12px_rgba(36,86,166,0.7)] transition-[background-color,transform,box-shadow] duration-200 hover:bg-brand-deep hover:shadow-[0_14px_34px_-12px_rgba(36,86,166,0.8)] active:scale-[0.98] ${sizes[size]}`;

export function PillInner({ children }: { children: ReactNode }) {
  return (
    <>
      <Orbit />
      {children}
    </>
  );
}

function whatsappUrl() {
  const digits = whatsapp.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(whatsappMensagem)}`;
}

type WhatsAppButtonProps = {
  label: string;
  size?: Size;
  className?: string;
  /** Rótulo curto exibido em telas pequenas */
  shortLabel?: string;
};

/**
 * Botão principal de WhatsApp. Sem número em `content.ts`, o clique não abre
 * conversa e mostra o aviso "WhatsApp em breve".
 */
export function WhatsAppButton({ label, size = "md", className = "", shortLabel }: WhatsAppButtonProps) {
  const href = whatsappUrl();
  const content = (
    <PillInner>
      <WhatsAppIcon className={`${iconSizes[size]} shrink-0`} />
      {shortLabel ? (
        <>
          <span className="sm:hidden">{shortLabel}</span>
          <span className="hidden sm:inline">{label}</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </PillInner>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`${pillClass(size)} ${className}`}
        aria-label={`${label} (abre o WhatsApp em nova aba)`}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={`${pillClass(size)} ${className}`}
      aria-label={label}
      onClick={() => showToast("WhatsApp em breve")}
    >
      {content}
    </button>
  );
}
