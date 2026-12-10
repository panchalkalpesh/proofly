import { Link } from 'react-router-dom'

const steps = [
  { n: '1', title: 'Publish', text: 'Post a progress update with what you shipped.' },
  { n: '2', title: 'Share', text: 'Send your client one private link. No account needed.' },
  { n: '3', title: 'Approve', text: 'They approve or request changes. You see it instantly.' },
]

export default function Landing() {
  return (
    <>
      <header className="nav">
        <span className="logo">✓ Proofly</span>
        <Link to="/dashboard">Sign in</Link>
      </header>
      <main className="hero">
        <p className="eyebrow">Proof of work, made simple</p>
        <h1>One link. Zero status meetings.</h1>
        <p className="lead">
          Show clients what you’ve shipped and get their approval through a single shareable
          link — no login, no email threads, no waiting for the next call.
        </p>
        <Link className="btn big" to="/dashboard">Get started free</Link>
      </main>
      <section className="steps">
        {steps.map((s) => (
          <div key={s.n} className="card step">
            <span className="num">{s.n}</span>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </div>
        ))}
      </section>
      <section className="feature">
        <h2>Built for freelancers, developers and small agencies</h2>
        <p>Every decision is timestamped and kept as an audit trail, so “did they approve this?” always has an answer.</p>
      </section>
      <footer className="footer">Built with React and Supabase</footer>
    </>
  )
}
