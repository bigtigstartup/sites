type LogoProps = {
  size?: "sm" | "lg";
  className?: string;
};

/** Logo em formato de quadradinho da tabela periódica: "15" no canto, "Vv" grande e o nome embaixo. */
export function Logo({ size = "sm", className = "" }: LogoProps) {
  const lg = size === "lg";
  return (
    <span
      className={`relative inline-flex shrink-0 flex-col items-center justify-between rounded-[10px] border-[2.5px] border-navy bg-white text-navy ${
        lg ? "h-24 w-24 px-1.5 pt-1.5 pb-2" : "h-[52px] w-[52px] px-1 pt-1 pb-[5px] lg:h-14 lg:w-14"
      } ${className}`}
      role="img"
      aria-label="Vitor Vianna"
    >
      <span
        aria-hidden
        className={`self-start font-sans font-semibold leading-none text-brand ${lg ? "text-[13px]" : "text-[9px]"}`}
      >
        15
      </span>
      <span
        aria-hidden
        className={`font-display font-extrabold leading-none tracking-[-0.04em] ${
          lg ? "-mt-1 text-[44px]" : "-mt-1 text-[22px] lg:text-[24px]"
        }`}
      >
        Vv
      </span>
      <span
        aria-hidden
        className={`whitespace-nowrap font-sans font-semibold uppercase leading-none tracking-[0.02em] ${
          lg ? "text-[10.5px]" : "text-[6.4px] lg:text-[6.9px]"
        }`}
      >
        Vitor Vianna
      </span>
    </span>
  );
}
