import { redirect } from 'next/navigation';
import { CreateOrgForm } from '@/components/create-org-form';
import { LoginForm } from '@/components/login-form';
import { getSession } from '@/lib/session';

export default async function LoginPage() {
  const session = await getSession();
  if (session) {
    redirect(`/${session.user.role}`);
  }

  return (
    <main className="dashboard-grid">
      <section className="card spotlight-card dark stack">
        <span className="kicker">Welcome back</span>
        <h1 className="page-title">Enter the interview lab.</h1>
        <p className="muted">
          Sign in to manage your organization, build interviews, or start a live voice
          attempt. The whole experience is tuned for a more energetic creative-tool
          feel.
        </p>
        <div className="feature-ribbon compact">
          <span>admin</span>
          <span>teacher</span>
          <span>student</span>
          <span>voice</span>
          <span>AI</span>
        </div>
      </section>

      <LoginForm />
      <CreateOrgForm />
    </main>
  );
}
