'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { AuthSession } from '@/lib/types';

export function TeacherClassForm({ session, students = [] }: { session: AuthSession; students?: Array<{ _id: string; name: string; email: string }> }) {
  const router = useRouter();
  const [message, setMessage] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  function toggleStudent(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  }

  async function handleSubmit(formData: FormData) {
    const payload = {
      name: formData.get('name'),
      studentIds: selectedIds,
    };

    try {
      await apiFetch('/classes', session, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage('Class created.');
      setSelectedIds([]);
      router.refresh();
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Could not create class.'));
    }
  }

  return (
    <form
      className="card stack"
      style={{ width: '100%' }}
      onSubmit={async (event) => {
        event.preventDefault();
        await handleSubmit(new FormData(event.currentTarget));
      }}
    >
      <h2>Create class</h2>
      <div className="field">
        <label htmlFor="name">Class name</label>
        <input id="name" name="name" required />
      </div>
      <div className="field">
        <label>Select students</label>
        {students.length === 0 ? (
          <p className="muted">No students found in your organization.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '120px', overflowY: 'auto', backgroundColor: '#1d212e', padding: '8px', borderRadius: '8px' }}>
            {students.map((student) => (
              <label key={student._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                <input
                  type="checkbox"
                  style={{ flexShrink: 0, width: '14px', height: '14px' }}
                  checked={selectedIds.includes(student._id)}
                  onChange={() => toggleStudent(student._id)}
                />
                <span>{student.name}</span>
                <span className="muted" style={{ fontSize: '0.85em' }}>({student.email})</span>
              </label>
            ))}
          </div>
        )}
      </div>
      <button className="btn" type="submit">
        Create class
      </button>
      {message ? <p className="muted">{message}</p> : null}
    </form>
  );
}