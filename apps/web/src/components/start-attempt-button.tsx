'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { AuthSession } from '@/lib/types';

export function StartAttemptButton({
  interviewId,
  session,
}: {
  interviewId: string;
  session: AuthSession;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <div className="stack">
      <button
        className="btn"
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setMessage('');

          try {
            const attempt = await apiFetch<{ _id?: string; id?: string }>('/attempts', session, {
              method: 'POST',
              body: JSON.stringify({ interviewId }),
            });
            const nextAttemptId = attempt.id ?? attempt._id;

            if (!nextAttemptId) {
              throw new Error('Interview attempt could not be created.');
            }

            router.push(`/student/interviews/${nextAttemptId}`);
          } catch (error) {
            setMessage(getApiErrorMessage(error, 'Unable to start interview.'));
          } finally {
            setLoading(false);
          }
        }}
      >
        {loading ? 'Preparing...' : 'Start interview'}
      </button>
      {message ? <p className="muted">{message}</p> : null}
    </div>
  );
}
