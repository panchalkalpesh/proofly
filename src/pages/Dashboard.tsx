import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import type { Project } from '../lib/types'

function SignIn() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(''); setInfo('')
    const { data, error } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })
    if (error) setError(error.message)
    else if (mode === 'up' && !data.session) setInfo('Check your email to confirm your account, then sign in.')
  }

  return (
    <main className="container">
      <h1>{mode === 'in' ? 'Sign in' : 'Create account'}</h1>
      <form onSubmit={submit} className="stack">
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn">{mode === 'in' ? 'Sign in' : 'Sign up'}</button>
      </form>
      {error && <p className="error">{error}</p>}
      {info && <p>{info}</p>}
      <p>
        <button className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
        </button>
      </p>
    </main>
  )
}

export default function Dashboard() {
  const { session, loading } = useSession()
  const [projects, setProjects] = useState<Project[]>([])
  const [title, setTitle] = useState('')
  const [clientName, setClientName] = useState('')
  const [error, setError] = useState('')

  async function load() {
    const { data, error } = await supabase.from('projects').select('*').order('created_at', { ascending: false })
    if (error) setError(error.message)
    else setProjects(data as Project[])
  }

  useEffect(() => { if (session) load() }, [session])

  async function create(e: FormEvent) {
    e.preventDefault()
    setError('')
    const { error } = await supabase.from('projects').insert({ title, client_name: clientName || null })
    if (error) return setError(error.message)
    setTitle(''); setClientName('')
    load()
  }

  if (!isSupabaseConfigured) return <main className="container"><p className="error">Supabase env vars are missing.</p></main>
  if (loading) return <main className="container"><p>Loading…</p></main>
  if (!session) return <SignIn />

  return (
    <main className="container">
      <div className="row">
        <h1>Your projects</h1>
        <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      <form onSubmit={create} className="stack card">
        <input required placeholder="Project title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input placeholder="Client name (optional)" value={clientName} onChange={(e) => setClientName(e.target.value)} />
        <button className="btn">Create project</button>
      </form>
      {error && <p className="error">{error}</p>}
      {projects.length === 0 && <p>No projects yet. Create your first one above.</p>}
      {projects.map((p) => (
        <Link key={p.id} to={`/project/${p.id}`} className="card block">
          <strong>{p.title}</strong>
          {p.client_name && <span> · {p.client_name}</span>}
        </Link>
      ))}
    </main>
  )
}
