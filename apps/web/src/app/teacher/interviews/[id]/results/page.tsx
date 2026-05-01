import { redirect } from 'next/navigation';
import Link from 'next/link';
import { apiFetch, getApiErrorMessage, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';

export default async function InterviewResultsPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || session.user.role !== 'teacher') {
    redirect('/login');
  }

  const id = params.id; // ← just use directly, no await needed

  const [interviewsResult, attemptsResult, usersResult, classesResult] = await Promise.allSettled([
    apiFetch<Array<{ _id: string; title: string; classIds: string[] }>>('/interviews', session), // ← fetch all, filter below
    apiFetch<Array<{ _id: string; interviewId: string; studentId: string; score: number; status: string }>>('/attempts', session),
    apiFetch<Array<{ _id: string; name: string; email: string; role: string }>>('/organizations/me/users', session),
    apiFetch<Array<{ _id: string; name: string; studentIds: string[] }>>('/classes', session),
  ]);

  if ([interviewsResult, attemptsResult, usersResult, classesResult].some(
    (r): r is PromiseRejectedResult => r.status === 'rejected' && isApiAuthError(r.reason)
  )) {
    redirect('/logout');
  }

  const allInterviews = interviewsResult.status === 'fulfilled' ? interviewsResult.value : [];
  const interview = allInterviews.find((i) => i._id === id) ?? null; // ← filter here
  const allAttempts = attemptsResult.status === 'fulfilled' ? attemptsResult.value : [];
  const allUsers = usersResult.status === 'fulfilled' ? usersResult.value : [];
  const classes = classesResult.status === 'fulfilled' ? classesResult.value : [];

  // rest of the file stays exactly the same...
  if (!interview) {
    return (
      <main className="grid">
        <p className="muted">Interview not found.</p>
        <Link href="/teacher">← Back</Link>
      </main>
    );
  }

  // Get students assigned via classIds
  const assignedClassIds = interview.classIds ?? [];
  const assignedClasses = classes.filter((c) => assignedClassIds.includes(c._id));
  const assignedStudentIds = new Set(assignedClasses.flatMap((c) => c.studentIds));
  const assignedStudents = allUsers.filter(
    (u) => u.role === 'student' && assignedStudentIds.has(u._id)
  );

  // Filter attempts for this interview
  const interviewAttempts = allAttempts.filter((a) => a.interviewId === id);
  const completedByStudentId = new Map(
    interviewAttempts
      .filter((a) => a.status === 'completed')
      .map((a) => [a.studentId, a])
  );

  const attended = assignedStudents.filter((s) => completedByStudentId.has(s._id));
  const notAttended = assignedStudents.filter((s) => !completedByStudentId.has(s._id));

  return (
    <main className="grid">
      <section className="page-header">
        <div>
          <span className="kicker">Interview results</span>
          <h1 className="page-title">{interview.title}</h1>
          <p className="muted">
            {assignedStudents.length} assigned · {attended.length} attended · {notAttended.length} not attended
          </p>
        </div>
        <Link href="/teacher" className="btn">← Back</Link>
      </section>

      <div className="dashboard-grid">
        {/* Attended */}
        <div className="card stack" style={{ alignSelf: 'start' }}>
          <h2>✅ Attended ({attended.length})</h2>
          {attended.length === 0 ? (
            <p className="muted">No one has completed this interview yet.</p>
          ) : (
            attended.map((student) => {
              const attempt = completedByStudentId.get(student._id);
              return (
                <div key={student._id} className="list-row">
                  <div>
                    <strong>{student.name}</strong>
                    <p className="muted" style={{ margin: 0 }}>{student.email}</p>
                  </div>
                  <span className="pill">Score {attempt?.score ?? '—'}</span>
                </div>
              );
            })
          )}
        </div>

        {/* Not attended */}
        <div className="card stack" style={{ alignSelf: 'start' }}>
          <h2>❌ Not attended ({notAttended.length})</h2>
          {notAttended.length === 0 ? (
            <p className="muted">All students have completed this interview.</p>
          ) : (
            notAttended.map((student) => (
              <div key={student._id} className="list-row">
                <div>
                  <strong>{student.name}</strong>
                  <p className="muted" style={{ margin: 0 }}>{student.email}</p>
                </div>
                <span className="pill" style={{ opacity: 0.5 }}>No attempt</span>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}