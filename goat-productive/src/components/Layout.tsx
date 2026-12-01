import { NavLink, Outlet } from 'react-router-dom'
import { Clapperboard, FileText, Home, Lock, Settings, Target, Wallet, type LucideIcon } from 'lucide-react'
import { useCadeado } from '../auth/Cadeado'
import { ArvorePaginas } from './ArvorePaginas'

/*
  LAYOUT
  ------
  - PC: barra lateral fixa à esquerda.
  - Celular: barra de navegação embaixo (fácil de alcançar com o polegar).
  O conteúdo de cada tela aparece no <Outlet />.
*/

interface ItemMenu {
  para: string
  rotulo: string
  Icone: LucideIcon
}

const MENU: ItemMenu[] = [
  { para: '/', rotulo: 'Início', Icone: Home },
  { para: '/metas', rotulo: 'Metas', Icone: Target },
  { para: '/paginas', rotulo: 'Páginas', Icone: FileText },
  { para: '/roteiros', rotulo: 'Roteiros', Icone: Clapperboard },
  { para: '/financas', rotulo: 'Finanças', Icone: Wallet },
]

const CONFIG: ItemMenu = { para: '/config', rotulo: 'Configurações', Icone: Settings }

/** Classe do link: destaca o item da tela atual. */
const estiloLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
    isActive ? 'bg-white/8 text-texto' : 'text-suave hover:bg-white/5 hover:text-texto'
  }`

export function Layout() {
  const { bloquear } = useCadeado()

  return (
    <div className="min-h-dvh md:flex">
      {/* Barra lateral (só aparece do tablet para cima) */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-borda bg-black/30 p-4 md:flex">
        <div className="mb-6 px-3 text-base font-semibold tracking-tight">🐐 GOAT Productive</div>
        <nav className="flex flex-col gap-1" aria-label="Principal">
          {MENU.map(({ para, rotulo, Icone }) => (
            <NavLink key={para} to={para} end={para === '/'} className={estiloLink}>
              <Icone className="size-4" aria-hidden />
              {rotulo}
            </NavLink>
          ))}
        </nav>
        {/* Árvore de páginas (rola se ficar grande) */}
        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          <p className="mb-1 px-3 text-[11px] tracking-wide text-suave/70 uppercase">Minhas páginas</p>
          <ArvorePaginas compacta />
        </div>
        <div className="mt-3 flex flex-col gap-1 border-t border-borda pt-3">
          <NavLink to={CONFIG.para} className={estiloLink}>
            <Settings className="size-4" aria-hidden />
            {CONFIG.rotulo}
          </NavLink>
          <button type="button" onClick={bloquear} className={estiloLink({ isActive: false })}>
            <Lock className="size-4" aria-hidden />
            Bloquear
          </button>
        </div>
      </aside>

      {/* Topo no celular: nome do app + configurações + bloquear */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-borda bg-black/50 px-4 py-3 backdrop-blur md:hidden">
        <span className="font-semibold">🐐 GOAT</span>
        <div className="flex gap-1">
          <NavLink to="/config" aria-label="Configurações" className="rounded-lg p-2 text-suave hover:text-texto">
            <Settings className="size-5" aria-hidden />
          </NavLink>
          <button type="button" onClick={bloquear} aria-label="Bloquear" className="rounded-lg p-2 text-suave hover:text-texto">
            <Lock className="size-5" aria-hidden />
          </button>
        </div>
      </header>

      {/* Conteúdo da tela atual. pb-24 deixa espaço para a barra de baixo no celular */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-10">
        <Outlet />
      </main>

      {/* Navegação de baixo (só celular) */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-borda bg-black/70 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {MENU.map(({ para, rotulo, Icone }) => (
          <NavLink
            key={para}
            to={para}
            end={para === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2 text-[11px] ${isActive ? 'text-texto' : 'text-suave'}`
            }
          >
            <Icone className="size-5" aria-hidden />
            {rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
