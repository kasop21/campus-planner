import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { formatDate } from './lib/date'
import './index.css'

const menus: [path: string, name: string, stage: number][] = [
  ['/', '홈', 4], ['/assignments', '과제', 5], ['/timetable', '시간표', 6], ['/calendar', '캘린더', 7],
  ['/projects', '팀 프로젝트', 10], ['/focus', '집중', 8], ['/campus', '캠퍼스', 11], ['/expenses', '생활비', 9],
  ['/files', '자료 보관함', 9], ['/analytics', '학업 분석', 8], ['/notifications', '알림', 11], ['/settings', '설정', 3],
]

function App() {
  return (
    <div className="min-h-screen md:flex">
      <nav className="flex gap-1 overflow-x-auto bg-surface p-3 md:w-52 md:flex-col">
        <strong className="hidden px-3 py-2 md:block">CAMPUS FLOW</strong>
        {menus.map(([path, name]) => (
          <NavLink key={path} to={path} end={path === '/'}
            className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 ${isActive ? 'bg-bg font-semibold text-brand' : ''}`}>{name}</NavLink>
        ))}
      </nav>
      <main className="flex-1 p-6">
        <p className="mb-4 text-sm">{formatDate(new Date())}</p>
        {!supabase && <p className="mb-4 rounded-lg bg-surface p-3 text-sm">Supabase가 연결되지 않았습니다. 데이터는 아직 저장되지 않습니다.</p>}
        <Routes>
          {menus.map(([path, name, stage]) => (
            <Route key={path} path={path} element={<><h1 className="text-2xl font-bold">{name}</h1><p className="mt-2">{stage}단계에서 구현합니다.</p></>} />
          ))}
          <Route path="*" element={<p>페이지를 찾을 수 없습니다. 메뉴에서 다시 선택해 주세요.</p>} />
        </Routes>
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>)
