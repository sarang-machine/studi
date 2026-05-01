import { redirect } from 'next/navigation';
import { AdminInviteForm } from '@/components/admin-invite-form';
import { LogoutButton } from '@/components/logout-button';
import { StatCard } from '@/components/stat-card';
import { apiFetch, getApiErrorMessage, isApiAuthError } from '@/lib/api';
import { getSession } from '@/lib/session';

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.user.role !== 'admin') {
    redirect('/login');
  }

  let users: Array<{ role: string }> = [];
  let loadError = '';

  try {
    users = await apiFetch<Array<{ role: string }>>('/organizations/me/users', session);
  } catch (error) {
    if (isApiAuthError(error)) {
      redirect('/logout');
    }

    loadError = getApiErrorMessage(error, 'Unable to load organization users.');
  }

  const teachers = users.filter((user) => user.role === 'teacher').length;
  const students = users.filter((user) => user.role === 'student').length;

  return (
    <main className="grid">
      <section className="page-header">
        <div>
          <span className="kicker">Organization control room</span>
          <h1 className="page-title">Admin Hub</h1>
          <p className="muted">Manage your organization, teachers, and students.</p>
        </div>
        <LogoutButton />
      </section>

      <div className="stats">
        <StatCard label="Teachers" value={teachers} />
        <StatCard label="Students" value={students} />
        <StatCard label="Users" value={users.length} />
      </div>

      {loadError ? <p className="muted">{loadError}</p> : null}

      <div className="dashboard-grid">
        <AdminInviteForm session={session} />
        <div className="card stack">
          <h2>Organization users</h2>
          {users.map((user, index) => (
            <div key={`${user.role}-${index}`} className="list-row">
              <strong>{user.role}</strong>
              <span className="pill">Org member</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
