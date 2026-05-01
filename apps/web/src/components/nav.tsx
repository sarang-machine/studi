import Link from 'next/link';
import { AuthSession } from '@/lib/types';

export function Nav({ session }: { session: AuthSession | null }) {
  return (
    <nav className="nav-bar">
      <div className="nav-inner">
        <Link className="brand-lockup" href="/">
          <span className="brand-badge">AI</span>
          <span>
            <strong>Studi</strong>
            <small>Voice Interview Lab</small>
          </span>
        </Link>
        <div className="nav-links">
          <Link href="/login">Login</Link>
          {session?.user.role === 'admin' && <Link href="/admin">Admin</Link>}
          {session?.user.role === 'teacher' && <Link href="/teacher">Teacher</Link>}
          {session?.user.role === 'student' && <Link href="/student">Student</Link>}
          {session && <span className="pill">{session.user.name}</span>}
        </div>
      </div>
    </nav>
  );
}
