'use server';

import { redirect } from 'next/navigation';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { clearSession, saveSession } from '@/lib/session';
import { AuthSession } from '@/lib/types';

export interface LoginActionState {
  error: string;
}

export async function loginAction(
  _previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');

  let session: AuthSession;

  try {
    session = await apiFetch<AuthSession>('/auth/login', null, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  } catch (error) {
    return {
      error: extractActionError(error),
    };
  }

  await saveSession(session);

  if (session.user.role === 'admin') {
    redirect('/admin');
  }
  if (session.user.role === 'teacher') {
    redirect('/teacher');
  }
  redirect('/student');
}

export async function logoutAction() {
  await clearSession();
  redirect('/login');
}

function extractActionError(error: unknown) {
  return getApiErrorMessage(error, 'Unable to sign in right now.');
}
