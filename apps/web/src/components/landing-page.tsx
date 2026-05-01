import Link from 'next/link';

export function LandingPage() {
  return (
    <main className="grid">
      <section className="hero hero-lab">
        <div className="hero-copy">
          <span className="kicker">AI-powered interview platform</span>
          <h1>Build confident speakers with interviews that sound alive.</h1>
          <p>
            Studi brings a creative-lab feel to mock interviews. Teachers shape the
            AI with prompts and reference answers, then students step into a vibrant,
            voice-first experience that listens, evaluates, and follows up instantly.
          </p>
          <div className="hero-actions">
            <Link className="btn" href="/login">
              Enter Studi
            </Link>
            <a className="btn secondary" href="#roles">
              See the flow
            </a>
          </div>
          <div className="signal-row">
            <span className="pill">Admin-managed organizations</span>
            <span className="pill">Teacher-authored interviews</span>
            <span className="pill">Voice-first student practice</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="poster-split">
            <div className="poster-primary">
              <span className="poster-label">studi</span>
              <p>prompt</p>
              <p>listen</p>
              <p>evaluate</p>
            </div>
            <div className="poster-secondary">
              <span>voice</span>
              <span>clarity</span>
              <span>feedback</span>
              <span>momentum</span>
            </div>
          </div>

          <div className="experiment-stack">
            <div className="experiment-card lime">
              <small>Interview setup</small>
              <h3>Backend Node.js Interview</h3>
              <p>Teacher prompt + reference Q&amp;A + skill constraints.</p>
              <span className="card-chip">Launch prompt</span>
            </div>
            <div className="experiment-card coral">
              <small>Live voice loop</small>
              <h3>TTS asks. Student speaks. AI responds.</h3>
              <p>One request carries transcript, evaluation, and next question.</p>
              <span className="card-chip">Run response</span>
            </div>
            <div className="experiment-card lavender">
              <small>Teacher insights</small>
              <h3>See transcripts, scores, and reflective feedback.</h3>
              <p>All neatly scoped to the organization and class assignment.</p>
              <span className="card-chip">Review attempt</span>
            </div>
          </div>
        </div>
      </section>

      <section className="feature-ribbon">
        <span>prompt-aware</span>
        <span>organization-safe</span>
        <span>synchronous API</span>
        <span>browser TTS</span>
        <span>silence detection</span>
        <span>teacher review</span>
      </section>

      <section id="roles" className="dashboard-grid">
        <div className="card feature-card">
          <span className="kicker">For admins</span>
          <h2>Control the studio without extra complexity.</h2>
          <p className="muted">
            Create one organization, invite staff and students, and keep access neatly
            bounded by org membership.
          </p>
        </div>
        <div className="card feature-card">
          <span className="kicker">For teachers</span>
          <h2>Author interviews like curated AI experiments.</h2>
          <p className="muted">
            Seed the model with prompts, reference answers, difficulty, duration, and
            skills so the interview stays on-topic and useful.
          </p>
        </div>
        <div className="card feature-card">
          <span className="kicker">For students</span>
          <h2>Practice speaking in a flow that feels responsive.</h2>
          <p className="muted">
            Questions are read aloud, recording starts automatically, and the next
            question arrives with immediate feedback.
          </p>
        </div>
      </section>

      <section className="showcase-grid">
        <div className="card spotlight-card">
          <span className="kicker">Simple architecture</span>
          <h2>No queues. No sockets. No ceremony.</h2>
          <p className="muted">
            Studi keeps the interview loop inside the request-response cycle, which
            makes the system easier to operate and reason about.
          </p>
        </div>
        <div className="card spotlight-card dark">
          <span className="kicker">Creative energy, grounded UX</span>
          <h2>Colorful panels and strong contrast keep the experience playful.</h2>
          <p className="muted">
            The interface borrows from creative-tool aesthetics while still feeling
            focused enough for real academic workflows.
          </p>
        </div>
      </section>

      <section id="features" className="dashboard-grid">
        <div className="card">
          <h2>Organization-scoped access</h2>
          <p className="muted">
            Admins manage one organization. Teachers and students only see their own
            data.
          </p>
        </div>
        <div className="card">
          <h2>Synchronous interview engine</h2>
          <p className="muted">
            No queues, no websockets. Audio upload, transcription, evaluation, and the
            next question all happen inside the API call.
          </p>
        </div>
        <div className="card">
          <h2>Voice-first student flow</h2>
          <p className="muted">
            Browser TTS reads the question. MediaRecorder captures audio and submits
            automatically after silence.
          </p>
        </div>
      </section>
    </main>
  );
}