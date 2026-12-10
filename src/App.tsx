import { Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Project from './pages/Project'
import ClientPortal from './pages/ClientPortal'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/project/:id" element={<Project />} />
      <Route path="/p/:token" element={<ClientPortal />} />
    </Routes>
  )
}
