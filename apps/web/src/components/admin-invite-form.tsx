'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { AuthSession } from '@/lib/types';

export function AdminInviteForm({ session }: { session: AuthSession }) {
  const router = useRouter();
  const [message, setMessage] = useState('');

  async function handleSubmit(formData: FormData) {
    const payload = {
      name: formData.get('name'),
      email: formData.get('email'),
      role: formData.get('role'),
      password: formData.get('password'),
    };

    try {
      await apiFetch('/organizations/invite', session, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage('User invited.');
      router.refresh();
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Invitation failed.'));
    }
  }

  return (
    <form
      className="card stack"
      onSubmit={async (event) => {
        event.preventDefault();
        await handleSubmit(new FormData(event.currentTarget));
      }}
    >
      <h2>Invite teacher or student</h2>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" name="name" required />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
      </div>
      <div className="field">
        <label htmlFor="role">Role</label>
        <select id="role" name="role" defaultValue="teacher">
          <option value="teacher">Teacher</option>
          <option value="student">Student</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="password">Temporary password</label>
        <input id="password" name="password" defaultValue="ChangeMe123!" />
      </div>
      <button className="btn" type="submit">
        Invite
      </button>
      {message ? <p className="muted">{message}</p> : null}
    </form>
  );
}
