import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/logout-button';
import { StartAttemptButton } from '@/components/start-attempt-button';
import { apiFetch, getApiErrorMessage, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';

export default async function StudentPage() {
  const session = await getSession();
  if (!session || session.user.role !== 'student') {
    redirect('/login');
  }
  // Build a lookup map from interviewId -> title

  const [interviewsResult, attemptsResult] = await Promise.allSettled([
    apiFetch<Array<{ id?: string; _id?: string; title: string }>>('/interviews', session),
    apiFetch<Array<{ status: string; score: number; interviewId: string }>>('/attempts', session),
  ]);

  const rejectedResults = [interviewsResult, attemptsResult].filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );

  if (rejectedResults.some((result) => isApiAuthError(result.reason))) {
    redirect('/logout');
  }

  const loadError = [...new Set(rejectedResults.map((result) => getApiErrorMessage(result.reason)))].join(' ');

  const interviews = interviewsResult.status === 'fulfilled' ? interviewsResult.value : [];
  const attempts = attemptsResult.status === 'fulfilled' ? attemptsResult.value : [];

  // ✅ These now come AFTER interviews and attempts are defined
  const completedInterviewIds = new Set(
    attempts.filter((a) => a.status === 'completed').map((a) => a.interviewId)
  );
  const availableInterviews = interviews.filter((interview) => {
    const id = interview.id ?? interview._id;
    return id && !completedInterviewIds.has(id);
  });
  const interviewMap = new Map(
    interviews.map((interview) => [interview.id ?? interview._id, interview.title])
  );
  return (
    <main className="grid">
      <section className="page-header">
        <div>
          <span className="kicker">Student practice flow</span>
          <h1 className="page-title">Student Interviews</h1>
          <p className="muted">Open an assigned interview and answer by voice.</p>
        </div>
        <LogoutButton />
      </section>

      {loadError ? <p className="muted">{loadError}</p> : null}

      <div className="dashboard-grid">
        <div className="card stack" style={{ alignSelf: 'start' }}>
          <h2>Assigned interviews</h2>
          {availableInterviews.length === 0 ? (
            <p className="muted">No pending interviews.</p>
          ) : (
            availableInterviews.map((interview, index) => {  // ✅ use availableInterviews
              const interviewId = interview.id ?? interview._id;
              return (
                <div key={interviewId ?? `${interview.title}-${index}`} className="card stack">
                  <strong>{interview.title}</strong>
                  {interviewId ? (
                    <StartAttemptButton interviewId={interviewId} session={session} />
                  ) : (
                    <p className="muted">This interview is unavailable right now.</p>
                  )}
                </div>
              );
            })
          )}
        </div>
        <div className="card stack">
          <h2>Your recent attempts</h2>
          {attempts.map((attempt, index) => (
            <div key={`${attempt.status}-${index}`} className="list-row">
                    <div>
                      <strong>{interviewMap.get(attempt.interviewId) ?? 'Unknown interview'}</strong>
                      <p className="muted" style={{ margin: 0 }}>{attempt.status}</p>
                    </div>
              <span className="pill">Score {attempt.score}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}