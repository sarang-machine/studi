import { logoutAction } from '@/app/actions';

export function LogoutButton() {
  async function handleLogout() {
    'use server';
    await logoutAction();
  }

  return (
    <form action={handleLogout}>
      <button className="btn secondary" type="submit">
        Logout
      </button>
    </form>
  );
}
