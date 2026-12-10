import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { StatusBadge, fmt } from '../components'
import type { SharedProject, SharedUpdate } from '../lib/types'

function UpdateCard({ u, token, img, onDone }: { u: SharedUpdate; token: string; img?: string; onDone: () => void }) {
  const [feedback, setFeedback] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function decide(decision: 'approved' | 'changes_requested') {
    setBusy(true); setError('')
    const { error } = await supabase.rpc('submit_decision', {
      p_token: token, p_update_id: u.id, p_decision: decision, p_feedback: feedback || null,
    })
    setBusy(false)
    if (error) return setError('Could not save your decision. The link may have expired.')
    setFeedback('')
    onDone()
  }

  return (
    <article className="card">
      <div className="row"><strong>{u.title}</strong><StatusBadge status={u.status} /></div>
      <small>{fmt(u.created_at)}</small>
      {u.body && <p>{u.body}</p>}
      {img && <img className="evidence" src={img} alt="Evidence" />}
      {u.latest_feedback && <p className="history">Your last note: “{u.latest_feedback}”</p>}
      <textarea rows={2} placeholder="Optional feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      <div className="row">
        <button className="btn" disabled={busy} onClick={() => decide('approved')}>Approve</button>
        <button className="btn secondary" disabled={busy} onClick={() => decide('changes_requested')}>Request changes</button>
      </div>
      {error && <p className="error">{error}</p>}
    </article>
  )
}

export default function ClientPortal() {
  const { token = '' } = useParams()
  const [data, setData] = useState<SharedProject | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [state, setState] = useState<'loading' | 'ok' | 'invalid'>('loading')

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('get_shared_project', { p_token: token })
    if (error || !data) return setState('invalid')
    setData(data as SharedProject)
    setState('ok')
    if ((data as SharedProject).updates.some((u) => u.evidence_path)) {
      try {
        const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/evidence-urls`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
          body: JSON.stringify({ token }),
        })
        if (res.ok) setUrls((await res.json()).urls ?? {})
      } catch { /* evidence is optional; ignore */ }
    }
  }, [token])

  useEffect(() => { load() }, [load])

  if (state === 'loading') return <main className="container"><p>Loading…</p></main>
  if (state === 'invalid' || !data) {
    return <main className="container"><h1>Link unavailable</h1><p>This link is invalid, expired or has been revoked. Ask the sender for a new one.</p></main>
  }
  return (
    <main className="container">
      <h1>{data.title}</h1>
      {data.client_name && <p>Prepared for {data.client_name}</p>}
      {data.updates.length === 0 && <p>No updates have been published yet.</p>}
      {data.updates.map((u) => <UpdateCard key={u.id} u={u} token={token} img={urls[u.id]} onDone={load} />)}
    </main>
  )
}
