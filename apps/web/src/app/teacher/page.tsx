import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/logout-button';
import { StatCard } from '@/components/stat-card';
import { TeacherClassForm } from '@/components/teacher-class-form';
import { TeacherInterviewForm } from '@/components/teacher-interview-form';
import { apiFetch, getApiErrorMessage, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';
import { InterviewResultsPanel } from '@/components/interview-results-panel';

export default async function TeacherPage() {
  const session = await getSession();
  if (!session || session.user.role !== 'teacher') {
    redirect('/login');
  }

const [classesResult, interviewsResult, attemptsResult, studentsResult] = await Promise.allSettled([
    apiFetch<Array<{ name: string }>>('/classes', session),
    apiFetch<Array<{ title: string; shareSlug?: string }>>('/interviews', session),
    apiFetch<Array<{ score: number; status: string }>>('/attempts', session),
    apiFetch<Array<{ _id: string; name: string; email: string }>>('/organizations/me/users', session),
    apiFetch<Array<{ _id?: string; id?: string; title: string; classId?: string; shareSlug?: string }>>('/interviews', session),
    apiFetch<Array<{ interviewId: string; studentId: string; score: number; status: string }>>('/attempts', session),
    apiFetch<Array<{ _id?: string; id?: string; name: string; studentIds?: string[] }>>('/classes', session),

  ]);

  const rejectedResults = [classesResult, interviewsResult, attemptsResult, studentsResult].filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );

  if (rejectedResults.some((result) => isApiAuthError(result.reason))) {
    redirect('/logout');
  }

  const loadError = [...new Set(rejectedResults.map((result) => getApiErrorMessage(result.reason)))].join(
    ' ',
  );

  
  const classes = classesResult.status === 'fulfilled' ? classesResult.value : [];
  const interviews = interviewsResult.status === 'fulfilled' ? interviewsResult.value : [];
  const attempts = attemptsResult.status === 'fulfilled' ? attemptsResult.value : [];
  const allUsers = studentsResult.status === 'fulfilled' ? studentsResult.value : [];
  const students = (allUsers as any[]).filter((u) => u.role === 'student');
  const interviewResults = interviews.map((interview) => {
    const interviewId = (interview as any)._id ?? (interview as any).id ?? '';
    const classId = (interview as any).classIds[0];
    const matchedClass = (classes as any[]).find((c) => (c._id ?? c.id) === classId);
    const classStudentIds: string[] = matchedClass?.studentIds ?? [];
    const assignedStudents = students.filter((s) =>
      classStudentIds.includes((s as any)._id)
    );
    const interviewAttempts = (attempts as any[]).filter(
      (a) => a.interviewId === interviewId
    );

    return {
      id: interviewId,
      title: interview.title,
      className: matchedClass?.name ?? 'Unknown class',
      assignedStudents,
      attempts: interviewAttempts,
    };
  });
  console.log('interviews raw:', JSON.stringify(interviews, null, 2));
  console.log('classes raw:', JSON.stringify(classes, null, 2));
  return (
    <main className="grid">
      <section className="page-header">
        <div>
          <span className="kicker">Teacher authoring studio</span>
          <h1 className="page-title">Teacher Studio</h1>
          <p className="muted">Create interviews, organize classes, and review outcomes.</p>
        </div>
        <LogoutButton />
      </section>

      <div className="stats">
        <StatCard label="Classes" value={classes.length} />
        <StatCard label="Interviews" value={interviews.length} />
        <StatCard label="Attempts" value={attempts.length} />
      </div>

      {loadError ? <p className="muted">{loadError}</p> : null}

      <div className="dashboard-grid">
        <TeacherInterviewForm session={session} classes={(classes as any) ?? []} />
        <div className="stack">
          <TeacherClassForm session={session} students={students} />
          <div className="card stack" style={{ marginTop: '1.5rem' }}>
            <h2>Previous interviews</h2>
            <InterviewResultsPanel results={interviewResults} />
          </div>
        </div>
      </div>
 

      <div className="dashboard-grid">
        <div className="card stack">
          <h2>Interviews</h2>
          {interviews.map((interview, index) => (
            <div key={`${interview.title}-${index}`} className="list-row">
              <strong>{interview.title}</strong>
              <span className="muted">Share slug: {interview.shareSlug ?? 'pending'}</span>
            </div>
          ))}
        </div>

      </div>
    </main>
  );
}