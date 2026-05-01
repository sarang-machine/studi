import { AuthSession } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractApiMessage(body: unknown, fallback: string) {
  if (typeof body === 'string' && body.trim()) {
    return body;
  }

  if (Array.isArray(body)) {
    const messages = body.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );

    if (messages.length > 0) {
      return messages.join(', ');
    }
  }

  if (isRecord(body)) {
    const message = body.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }

    if (Array.isArray(message)) {
      const messages = message.filter(
        (item): item is string => typeof item === 'string' && item.trim().length > 0,
      );

      if (messages.length > 0) {
        return messages.join(', ');
      }
    }

    if (typeof body.error === 'string' && body.error.trim()) {
      return body.error;
    }
  }

  return fallback;
}

async function readResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return null;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  try {
    return await response.text();
  } catch {
    return null;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const body = await readResponseBody(response);

  if (!response.ok) {
    throw new ApiError(
      extractApiMessage(body, response.statusText || 'API request failed'),
      response.status,
      body,
    );
  }

  return body as T;
}

function buildHeaders(init?: RequestInit) {
  const headers = new Headers(init?.headers);
  const hasBody = init?.body !== undefined && init?.body !== null;
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;

  if (hasBody && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  return headers;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isApiAuthError(error: unknown): error is ApiError {
  return isApiError(error) && (error.status === 401 || error.status === 403);
}

export function getApiErrorMessage(error: unknown, fallback = 'API request failed') {
  if (isApiError(error)) {
    return error.message;
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export async function apiFetch<T>(
  path: string,
  session?: AuthSession | null,
  init?: RequestInit,
) {
  const headers = buildHeaders(init);
  if (session?.accessToken) {
    headers.set('Authorization', `Bearer ${session.accessToken}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  return parseResponse<T>(response);
}

export async function apiFormFetch<T>(
  path: string,
  session: AuthSession,
  formData: FormData,
) {
  const headers = buildHeaders({ body: formData });
  headers.delete('Content-Type');
  headers.set('Authorization', `Bearer ${session.accessToken}`);

  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    body: formData,
    headers,
    cache: 'no-store',
  });

  return parseResponse<T>(response);
}
