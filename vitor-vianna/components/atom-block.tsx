"use client";

import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { asset } from "@/lib/asset";

const TOTAL = 190;
const FRAME_SIZE = 900;
const MOBILE_QUERY = "(max-width: 1023px)";
const frameUrl = (index: number) => asset(`/atomo/frame-${String(index + 1).padStart(3, "0")}.webp`);

/**
 * Bloco com o átomo ao lado das seções 2, 3 e 4.
 * Computador: coluna esquerda (45%) sticky com 100vh. Celular: sticky no topo com 40svh.
 * A rolagem nativa dirige o quadro (1 → 190); nada de sequestro de rolagem.
 */
export function AtomBlock({ children }: { children: ReactNode }) {
  const blockRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  // Ponte entre o efeito (que cria o agendador) e o listener de rolagem
  const scheduleRef = useRef<(() => void) | undefined>(undefined);

  const { scrollYProgress } = useScroll({ target: blockRef, offset: ["start start", "end end"] });

  // Estado mutável do player (fora do React para não re-renderizar a cada quadro)
  const player = useRef({
    frames: new Array<HTMLImageElement | null>(TOTAL).fill(null),
    target: 0,
    current: 0,
    drawn: -1,
    raf: 0,
    dirty: true,
    enabled: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduce === null) return;
    const p = player.current;

    // Movimento reduzido: só o quadro 001, parado (a <img> já mostra ele).
    if (reduce) {
      p.enabled = false;
      canvas.style.opacity = "0";
      return;
    }

    p.enabled = true;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const isMobile = window.matchMedia(MOBILE_QUERY).matches;
    let cancelled = false;

    const nearestLoaded = (wanted: number) => {
      if (p.frames[wanted]) return wanted;
      for (let d = 1; d < TOTAL; d++) {
        const a = wanted - d;
        const b = wanted + d;
        if (a >= 0 && p.frames[a]) return a;
        if (b < TOTAL && p.frames[b]) return b;
      }
      return -1;
    };

    const draw = (index: number) => {
      const img = p.frames[index];
      if (!img) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      p.drawn = index;
      if (canvas.style.opacity !== "1") canvas.style.opacity = "1";
    };

    let lastTime = 0;
    const tick = (now: number) => {
      p.raf = 0;
      // Suavização baseada em tempo: igual em 60 Hz, 120 Hz ou com a aba desacelerada
      const dt = lastTime ? Math.min(now - lastTime, 250) : 16.7;
      lastTime = now;
      const alpha = 1 - Math.pow(1 - 0.28, dt / 16.7);
      const diff = p.target - p.current;
      p.current = Math.abs(diff) < 0.35 ? p.target : p.current + diff * alpha;
      const index = nearestLoaded(Math.round(p.current));
      if (index >= 0 && (index !== p.drawn || p.dirty)) {
        p.dirty = false;
        draw(index);
      }
      if (p.current !== p.target) p.raf = requestAnimationFrame(tick);
      else lastTime = 0;
    };

    const schedule = () => {
      if (!p.raf && p.enabled) p.raf = requestAnimationFrame(tick);
    };
    scheduleRef.current = schedule;

    // Tamanho do canvas acompanha o quadrado na tela; devicePixelRatio limitado a 2
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.min(FRAME_SIZE, Math.max(1, Math.round(rect.width * dpr)));
      if (canvas.width !== px || canvas.height !== px) {
        canvas.width = px;
        canvas.height = px;
        p.dirty = true;
        schedule();
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Ordem de carregamento: do grosso para o fino, para ter um quadro próximo em qualquer ponto
    const wanted: number[] = [];
    const seen = new Set<number>();
    const step = isMobile ? 2 : 1; // celular: só quadros ímpares (001, 003, ...)
    for (const stride of [32, 16, 8, 4, 2, 1]) {
      if (stride < step) continue;
      for (let i = 0; i < TOTAL; i += stride) {
        if (i % step !== 0 || seen.has(i)) continue;
        seen.add(i);
        wanted.push(i);
      }
    }
    if (!isMobile && !seen.has(TOTAL - 1)) wanted.splice(1, 0, TOTAL - 1);

    const load = (index: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          const done = () => {
            if (cancelled) return resolve();
            p.frames[index] = img;
            p.dirty = true;
            schedule();
            resolve();
          };
          if (img.decode) img.decode().then(done, done);
          else done();
        };
        img.onerror = () => resolve(); // quadro faltando: o mais próximo é desenhado
        img.src = frameUrl(index);
      });

    // Quadro 001 primeiro (já está em cache pela <img> e pelo preload)
    const first = wanted.shift() ?? 0;
    const startQueue = () => {
      if (cancelled) return;
      let cursor = 0;
      const concurrency = isMobile ? 4 : 6;
      const next = (): Promise<void> => {
        if (cancelled || cursor >= wanted.length) return Promise.resolve();
        const index = wanted[cursor++];
        return load(index).then(next);
      };
      for (let k = 0; k < concurrency; k++) void next();
    };

    let idleId: number | undefined;
    let timeoutId: number | undefined;
    void load(first).then(() => {
      if (cancelled) return;
      // Os outros quadros esperam a página ficar ociosa
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(startQueue, { timeout: 1200 });
      } else {
        timeoutId = window.setTimeout(startQueue, 300);
      }
    });

    p.target = scrollYProgress.get() * (TOTAL - 1);
    p.current = p.target;
    schedule();

    return () => {
      cancelled = true;
      p.enabled = false;
      ro.disconnect();
      if (p.raf) cancelAnimationFrame(p.raf);
      p.raf = 0;
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      scheduleRef.current = undefined;
    };
  }, [reduce, scrollYProgress]);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    const p = player.current;
    if (!p.enabled) return;
    p.target = Math.min(TOTAL - 1, Math.max(0, value * (TOTAL - 1)));
    scheduleRef.current?.();
  });

  return (
    <div ref={blockRef} id="topo" className="relative pt-[var(--header-h)] lg:grid lg:grid-cols-[45fr_55fr] lg:pt-0">
      <aside
        aria-label="Animação de um átomo que aproxima conforme a rolagem"
        className="sticky top-[var(--header-h)] z-20 h-[40svh] bg-white after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-10 after:bg-gradient-to-b after:from-white after:to-white/0 lg:static lg:z-auto lg:h-auto lg:bg-transparent lg:after:hidden"
      >
        <div className="h-full lg:sticky lg:top-0 lg:h-screen lg:pt-[var(--header-h)]">
          <div className="atom-stage flex h-full w-full items-center justify-center px-4 py-2 lg:px-6 lg:py-6">
            <div className="atom-square atom-frame relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- quadro 001 aparece na hora, antes do JS */}
              <img
                src={frameUrl(0)}
                alt=""
                width={FRAME_SIZE}
                height={FRAME_SIZE}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full select-none"
                draggable={false}
              />
              <canvas
                ref={canvasRef}
                aria-hidden
                className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-300"
              />
            </div>
          </div>
        </div>
      </aside>
      <div className="relative min-w-0">{children}</div>
    </div>
  );
}
