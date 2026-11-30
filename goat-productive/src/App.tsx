import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Cadeado } from './auth/Cadeado'
import { Layout } from './components/Layout'
import { EmBreve } from './components/EmBreve'
import { Configuracoes } from './pages/Configuracoes'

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
            <Route index element={<EmBreve titulo="Início" etapa={4} descricao="Metas em destaque, foguinho, horas de hoje e dinheiro." />} />
            <Route path="metas" element={<EmBreve titulo="Metas" etapa={5} descricao="Metas com submetas, lista e quadro kanban." />} />
            <Route path="paginas" element={<EmBreve titulo="Páginas" etapa={6} descricao="Editor em blocos com comando /." />} />
            <Route path="roteiros" element={<EmBreve titulo="Roteiros" etapa={7} descricao="Roteiros de vídeo e kanban de produção." />} />
            <Route path="financas" element={<EmBreve titulo="Finanças" etapa={8} descricao="Contas, entradas, saídas e metas financeiras." />} />
            <Route path="config" element={<Configuracoes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </Cadeado>
  )
}
