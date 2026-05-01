export type Role = 'admin' | 'teacher' | 'student';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationId: string;
}

export interface AuthSession {
  accessToken: string;
  user: SessionUser;
}
