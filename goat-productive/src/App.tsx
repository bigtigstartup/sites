import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Cadeado } from './auth/Cadeado'
import { Layout } from './components/Layout'
import { EmBreve } from './components/EmBreve'
import { Configuracoes } from './pages/Configuracoes'
import { Inicio } from './pages/Inicio'

/*
  ROTAS (telas) DO APP
  Usamos HashRouter (endereços com #, ex.: .../#/metas) porque o GitHub Pages
  só entrega arquivos estáticos e não sabe redirecionar outras URLs.
*/
export default function App() {
  return (
    <Cadeado>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Inicio />} />
            <Route path="metas" element={<EmBreve titulo="Metas" etapa={4} descricao="Metas com submetas, lista e quadro kanban." />} />
            <Route path="paginas" element={<EmBreve titulo="Páginas" etapa={5} descricao="Editor em blocos com comando /." />} />
            <Route path="roteiros" element={<EmBreve titulo="Roteiros" etapa={6} descricao="Roteiros de vídeo e kanban de produção." />} />
            <Route path="financas" element={<EmBreve titulo="Finanças" etapa={7} descricao="Saldo atual e metas financeiras." />} />
            <Route path="config" element={<Configuracoes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </Cadeado>
  )
}
