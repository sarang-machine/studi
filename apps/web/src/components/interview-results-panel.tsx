'use client';

import { useRouter } from 'next/navigation';

interface InterviewResult {
  id: string;
  title: string;
  className: string;
}

export function InterviewResultsPanel({ results }: { results: InterviewResult[] }) {
  const router = useRouter();

  if (results.length === 0) {
    return <p className="muted">No interviews yet.</p>;
  }

  return (
    <div className="stack">
      {results.map((interview) => (
        <div key={interview.id} className="card stack">
          <div className="list-row">
            <div>
              <strong>{interview.title}</strong>
              <p className="muted" style={{ margin: 0 }}>Class: {interview.className}</p>
            </div>
            <button
              className="pill"
              style={{ cursor: 'pointer', border: 'none' }}
              onClick={() => router.push(`/teacher/interviews/${interview.id}/results`)}
            >
              Results
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}