import type { SVGProps } from "react";

/*
 * Ícones de química próprios: estilo cartoon, traço grosso e arredondado.
 * Navy no contorno, azul-claro só como preenchimento decorativo.
 */

type IconProps = SVGProps<SVGSVGElement> & { title?: string };

const NAVY = "#14264A";
const BLUE = "#2456A6";
const SKY = "#8FCBE4";

function Base({ children, title, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

export function ErlenmeyerIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path
        d="M19.4 38q3.2-2.6 6.3 0t6.3 0 6.3 0 6.3 0L50 48a5 5 0 0 1-4.5 7.5h-27A5 5 0 0 1 14 48z"
        fill={SKY}
      />
      <path
        d="M27 8v16L14 48a5 5 0 0 0 4.5 7.5h27A5 5 0 0 0 50 48L37 24V8"
        stroke={NAVY}
        strokeWidth={3.5}
      />
      <path d="M24 8h16" stroke={NAVY} strokeWidth={3.5} />
      <circle className="bubble" cx={29} cy={46} r={2.4} stroke={NAVY} strokeWidth={2.2} fill="#fff" />
      <circle className="bubble bubble-2" cx={36} cy={49} r={1.7} stroke={NAVY} strokeWidth={2} fill="#fff" />
      <path d="M31 16h4" stroke={BLUE} strokeWidth={2.5} />
    </Base>
  );
}

export function BenzeneIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M32 9 51.5 20.5v23L32 55 12.5 43.5v-23z" fill="#fff" stroke={NAVY} strokeWidth={3.5} />
      <circle cx={32} cy={32} r={10.5} stroke={BLUE} strokeWidth={3.5} />
      {[
        [32, 9],
        [51.5, 20.5],
        [51.5, 43.5],
        [32, 55],
        [12.5, 43.5],
        [12.5, 20.5],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={4} fill={SKY} stroke={NAVY} strokeWidth={2.5} />
      ))}
    </Base>
  );
}

export function MoleculeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M28 34 49 15M28 34 50 47M28 34 11 49" stroke={NAVY} strokeWidth={3.5} />
      <circle cx={28} cy={34} r={11} fill={SKY} stroke={NAVY} strokeWidth={3.5} />
      <path d="M22.5 29.5a6.5 6.5 0 0 1 5-3" stroke="#fff" strokeWidth={2.6} />
      <circle cx={49} cy={15} r={6.5} fill="#fff" stroke={NAVY} strokeWidth={3.2} />
      <circle cx={50} cy={47} r={7.5} fill={BLUE} stroke={NAVY} strokeWidth={3.2} />
      <circle cx={11} cy={49} r={5.5} fill="#fff" stroke={NAVY} strokeWidth={3.2} />
    </Base>
  );
}

export function TestTubeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <g transform="rotate(22 32 32)">
        <path d="M26 31h12v15a6 6 0 0 1-12 0z" fill={SKY} />
        <path d="M26 8v38a6 6 0 0 0 12 0V8" stroke={NAVY} strokeWidth={3.5} />
        <path d="M23 8h18" stroke={NAVY} strokeWidth={3.5} />
        <circle className="bubble" cx={31} cy={42} r={2} stroke={NAVY} strokeWidth={2} fill="#fff" />
        <circle className="bubble bubble-2" cx={34.5} cy={37} r={1.5} stroke={NAVY} strokeWidth={1.8} fill="#fff" />
        <path d="M30 15v8" stroke={BLUE} strokeWidth={2.5} />
      </g>
    </Base>
  );
}

/* Ícones utilitários (traço simples, herdam a cor do texto) */

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M12 3.2a8.8 8.8 0 0 0-7.6 13.3L3.3 20.7l4.3-1.1A8.8 8.8 0 1 0 12 3.2Z"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      <path
        d="M9.1 8.1c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.3.6.8 1.2 1.3 1.7.6.5 1.2.9 1.9 1.2.2.1.4 0 .5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.3.6-.1.6-.5 1.3-1.2 1.6-.6.3-1.4.3-2.4 0-1.2-.4-2.3-1.1-3.3-2-1-1-1.8-2.1-2.2-3.3-.3-1-.1-2.1.5-3.1Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <rect x={3.5} y={3.5} width={17} height={17} rx={5} stroke="currentColor" strokeWidth={1.9} />
      <circle cx={12} cy={12} r={4} stroke="currentColor" strokeWidth={1.9} />
      <circle cx={17.1} cy={6.9} r={1.2} fill="currentColor" />
    </svg>
  );
}

export function ArrowIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M5 12h13m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PinIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <path
        d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
      <circle cx={12} cy={10} r={2.4} stroke="currentColor" strokeWidth={1.9} />
    </svg>
  );
}

export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...props}>
      <circle cx={12} cy={12} r={8.5} stroke="currentColor" strokeWidth={1.9} />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" />
    </svg>
  );
}

export function QuoteIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden {...props}>
      <path
        d="M13 9c-4.4 1.2-7 4.6-7 9.2V23h7v-7H9.6c.3-2.6 1.8-4.4 4.4-5.3zm13 0c-4.4 1.2-7 4.6-7 9.2V23h7v-7h-3.4c.3-2.6 1.8-4.4 4.4-5.3z"
        fill="currentColor"
      />
    </svg>
  );
}
