import { Link } from 'react-router-dom'

export default function Landing() {
  return (
    <main className="container">
      <h1>Proofly</h1>
      <p className="tagline">Proof of work, made simple.</p>
      <p>
        Publish a progress update, share one link, and let your client approve it or request
        changes — no account needed. One link. Zero status meetings.
      </p>
      <Link className="btn" to="/dashboard">Developer sign in</Link>
    </main>
  )
}
