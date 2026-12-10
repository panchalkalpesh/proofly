import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useSession } from '../lib/useSession'
import { StatusBadge, fmt } from '../components'
import type { Approval, Project as P, Update } from '../lib/types'

export default function Project() {
  const { id } = useParams()
  const { session, loading } = useSession()
  const [project, setProject] = useState<P | null>(null)
  const [updates, setUpdates] = useState<Update[]>([])
  const [approvals, setApprovals] = useState<Approval[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [images, setImages] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    const { data: p } = await supabase.from('projects').select('*').eq('id', id).maybeSingle()
    setProject(p as P | null)
    const { data: u } = await supabase.from('updates').select('*').eq('project_id', id).order('created_at', { ascending: false })
    const list = (u ?? []) as Update[]
    setUpdates(list)
    const paths = list.map((x) => x.evidence_path).filter((x): x is string => !!x)
    if (paths.length) {
      const { data: signed } = await supabase.storage.from('evidence').createSignedUrls(paths, 3600)
      const map: Record<string, string> = {}
      signed?.forEach((x) => { if (x.path && x.signedUrl) map[x.path] = x.signedUrl })
      setImages(map)
    }
    const { data: a } = await supabase.from('approvals').select('*').order('created_at', { ascending: false })
    setApprovals((a ?? []) as Approval[])
  }, [id])

  useEffect(() => { if (session) load() }, [session, load])

  // Refresh periodically so client decisions appear without reloading.
  useEffect(() => {
    if (!session) return
    const t = setInterval(load, 5000)
    return () => clearInterval(t)
  }, [session, load])

  async function post(e: FormEvent) {
    e.preventDefault()
    setError('')
    let evidence_path: string | null = null
    if (file) {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      evidence_path = `${id}/${crypto.randomUUID()}-${safe}`
      const { error: upErr } = await supabase.storage.from('evidence').upload(evidence_path, file, { contentType: file.type })
      if (upErr) return setError(upErr.message)
    }
    const { error } = await supabase.from('updates').insert({ project_id: id, title, body: body || null, evidence_path })
    if (error) return setError(error.message)
    setTitle(''); setBody(''); setFile(null)
    setFormKey((k) => k + 1)
    load()
  }

  async function share() {
    setError('')
    const { data, error } = await supabase.rpc('create_share_link', { p_project_id: id })
    if (error) return setError(error.message)
    setLink(`${window.location.origin}/p/${data}`)
    setCopied(false)
  }

  async function revoke() {
    const { error } = await supabase.rpc('revoke_share_links', { p_project_id: id })
    if (error) setError(error.message)
    else setLink('')
  }

  if (loading) return <main className="container"><p>Loading…</p></main>
  if (!session) return <main className="container"><p>Please <Link to="/dashboard">sign in</Link>.</p></main>
  if (!project) return <main className="container"><p>Project not found.</p><Link to="/dashboard">Back</Link></main>

  return (
    <main className="container">
      <Link to="/dashboard">← Projects</Link>
      <h1>{project.title}</h1>
      {project.client_name && <p>Client: {project.client_name}</p>}

      <section className="card">
        <h2>Client link</h2>
        <p>Generating a new link replaces any previous one. The link is shown only once.</p>
        <button className="btn" onClick={share}>Generate share link</button>{' '}
        <button className="link" onClick={revoke}>Revoke</button>
        {link && (
          <div className="stack">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button className="btn" onClick={() => { navigator.clipboard.writeText(link); setCopied(true) }}>
              {copied ? 'Copied!' : 'Copy link'}
            </button>
          </div>
        )}
      </section>

      <form onSubmit={post} className="stack card">
        <h2>Post an update</h2>
        <input required placeholder="What did you ship?" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea rows={4} placeholder="Details" value={body} onChange={(e) => setBody(e.target.value)} />
        <input key={formKey} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <small>Optional screenshot (max 5 MB)</small>
        <button className="btn">Publish update</button>
      </form>
      {error && <p className="error">{error}</p>}

      <h2>Timeline</h2>
      {updates.length === 0 && <p>No updates yet.</p>}
      {updates.map((u) => (
        <article key={u.id} className="card">
          <div className="row"><strong>{u.title}</strong><StatusBadge status={u.status} /></div>
          <small>{fmt(u.created_at)}</small>
          {u.body && <p>{u.body}</p>}
          {u.evidence_path && images[u.evidence_path] && <img className="evidence" src={images[u.evidence_path]} alt="Evidence" />}
          {approvals.filter((a) => a.update_id === u.id).map((a) => (
            <p key={a.id} className="history">
              {a.decision === 'approved' ? '✅ Approved' : '✏️ Changes requested'} · {fmt(a.created_at)}
              {a.feedback && <><br />“{a.feedback}”</>}
            </p>
          ))}
        </article>
      ))}
    </main>
  )
}
