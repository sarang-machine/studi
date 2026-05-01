import { redirect } from 'next/navigation';
import { InterviewRunner } from '@/components/interview-runner';
import { apiFetch, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== 'student') {
    redirect('/login');
  }

  const { attemptId } = await params;

  // Fetch attempt to get interviewId, then fetch interview for duration
  let duration = 20; // fallback default
  try {
    const attempt = await apiFetch<{ interviewId: string }>(
      `/attempts/${attemptId}`,
      session,
    );
    const interview = await apiFetch<{ constraints: { duration: number } }>(
      `/interviews/${attempt.interviewId}`,
      session,
    );
    duration = interview.constraints?.duration ?? 20;
  } catch {
    // use default duration if fetch fails
  }

  return (
    <main className="grid">
      <section className="page-header">
        <div>
          <span className="kicker">Live interview session</span>
          <h1 className="page-title">Voice attempt</h1>
          <p className="muted">
            Listen, answer naturally, and let Studi advance the interview in real time.
          </p>
        </div>
      </section>
      <InterviewRunner attemptId={attemptId} session={session} duration={duration} />
    </main>
  );
}