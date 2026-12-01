import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Cadeado } from './auth/Cadeado'
import { Layout } from './components/Layout'
import { ProvedorConfirmacao } from './components/Confirmar'
import { Configuracoes } from './pages/Configuracoes'
import { Financas } from './pages/Financas'
import { Inicio } from './pages/Inicio'
import { Metas } from './pages/Metas'
import { PaginaEditor } from './pages/PaginaEditor'
import { Paginas } from './pages/Paginas'
import { RoteiroEditor } from './pages/RoteiroEditor'
import { Roteiros } from './pages/Roteiros'

/*
  ROTAS (telas) DO APP
  Usamos HashRouter (endereços com #, ex.: .../#/metas) porque o GitHub Pages
  só entrega arquivos estáticos e não sabe redirecionar outras URLs.
*/
export default function App() {
  return (
    <Cadeado>
      <ProvedorConfirmacao>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="metas" element={<Metas />} />
            <Route path="paginas" element={<Paginas />} />
            <Route path="paginas/:id" element={<PaginaEditor />} />
            <Route path="roteiros" element={<Roteiros />} />
            <Route path="roteiros/:id" element={<RoteiroEditor />} />
            <Route path="financas" element={<Financas />} />
            <Route path="config" element={<Configuracoes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
      </ProvedorConfirmacao>
    </Cadeado>
  )
}
