import { redirect } from 'next/navigation';
import { apiFetch, getApiErrorMessage, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== 'student') {
    redirect('/login');
  }

  const { attemptId } = await params;
  let attempt:
    | {
        id?: string;
        _id?: string;
        transcripts?: Array<{ question: string; answer: string }>;
        evaluations?: Array<{ score: number; feedback: string }>;
        score: number;
        status: string;
      }
    | undefined;
  let loadError = '';

  try {
    const attempts = await apiFetch<
      Array<{
        id?: string;
        _id?: string;
        transcripts?: Array<{ question: string; answer: string }>;
        evaluations?: Array<{ score: number; feedback: string }>;
        score: number;
        status: string;
      }>
    >('/attempts', session);
    attempt = attempts.find((item) => (item.id ?? item._id) === attemptId);
  } catch (error) {
    if (isApiAuthError(error)) {
      redirect('/logout');
    }

    loadError = getApiErrorMessage(error, 'Unable to load attempt results.');
  }

  return (
    <main className="grid">
      <section className="card stack">
        <span className="kicker">Interview results</span>
        <h1 className="page-title">Interview summary</h1>
        <p className="muted">Status: {attempt?.status ?? 'Unknown'}</p>
        <p className="muted"style={{ fontSize: '30px' }}>Final score: {attempt?.score ?? '--'}</p>
        {loadError ? <p className="muted">{loadError}</p> : null}
      </section>

      <section className="dashboard-grid">
        <div className="card stack">
          <h2>Transcripts</h2>
          {attempt?.transcripts?.length ? (
            attempt.transcripts.map((item, index) => (
              <div key={`${item.question}-${index}`} className="list-row">
                <strong>{item.question}</strong>
                <span className="muted">{item.answer}</span>
              </div>
            ))
          ) : (
            <p className="muted">No transcript data yet.</p>
          )}
        </div>
        <div className="card stack">
          <h2>Evaluations</h2>
          {attempt?.evaluations?.length ? (
            attempt.evaluations.map((item, index) => (
              <div key={`${item.score}-${index}`} className="list-row">
                <strong>Score: {item.score}</strong>
                <span className="muted">{item.feedback}</span>
              </div>
            ))
          ) : (
            <p className="muted">No evaluation data yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
