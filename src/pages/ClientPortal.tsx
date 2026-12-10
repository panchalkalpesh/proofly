import { useParams } from 'react-router-dom'

export default function ClientPortal() {
  const { token } = useParams()
  return <main className="container"><h1>Client review</h1><p>Link: {token?.slice(0, 6)}…</p></main>
}
