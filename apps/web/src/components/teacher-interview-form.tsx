'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, getApiErrorMessage } from '@/lib/api';
import { AuthSession } from '@/lib/types';

export function TeacherInterviewForm({ session, classes =[]}: { session: AuthSession; classes?: Array<{ _id: string; name: string }> }) {
  const router = useRouter();
  const [message, setMessage] = useState('');

  async function handleSubmit(formData: FormData) {
    const selectedClassId = formData.get('classId');
    const payload = {
      title: formData.get('title'),
      questionCount: Number(formData.get('questionCount') ?? 5),
      prompt: formData.get('prompt'),
      referenceQuestions: [
        { question: formData.get('question1'), answer: formData.get('answer1') },
        { question: formData.get('question2'), answer: formData.get('answer2') },
      ].filter((item) => item.question && item.answer),
      constraints: {
        difficulty: formData.get('difficulty'),
        duration: Number(formData.get('duration') ?? 0),
        skills: String(formData.get('skills') ?? '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      },
      classIds: selectedClassId ? [selectedClassId] : [],
    };

    try {
      await apiFetch('/interviews', session, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage('Interview created.');
      router.refresh();
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Could not create interview.'));
    }
  }

  return (
    <form
      className="card stack"
      style={{ width: '100%', alignSelf: 'start'}}
      onSubmit={async (event) => {
        event.preventDefault();
        await handleSubmit(new FormData(event.currentTarget));
      }}
    >
      <h2>Create AI interview</h2>
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" required />
      </div>
      <div className="field">
        <label htmlFor="classId">Class</label>
<select id="classId" name="classId" required style={{ backgroundColor: '#1d212e', color: 'white' }}>
  <option value="">Select a class</option>
  {classes.map((cls) => (
    <option key={cls._id} value={cls._id}>
      {cls.name}
    </option>
  ))}
</select>
      </div>
      <div className="field">
        <label htmlFor="prompt">Prompt</label>
        <textarea id="prompt" name="prompt" required  placeholder="Create a test styled interview on Human anatomy" />
      </div>
      <div className="field">
        <label htmlFor="question1">Reference question 1</label>
        <input id="question1" name="question1" required />
      </div>
      <div className="field">
        <label htmlFor="answer1">Reference answer 1</label>
        <textarea id="answer1" name="answer1" required />
      </div>
      <div className="field">
        <label htmlFor="question2">Reference question 2</label>
        <input id="question2" name="question2" />
      </div>
      <div className="field">
        <label htmlFor="answer2">Reference answer 2</label>
        <textarea id="answer2" name="answer2" />
      </div>
      <div className="field">
        <label htmlFor="difficulty">Difficulty</label>
        <input id="difficulty" name="difficulty" placeholder="junior, mid, senior" />
      </div>
      <div className="field">
        <label htmlFor="duration">Total Duration (minutes)</label>
        <input id="duration" name="duration" type="number" min="3" defaultValue={10} />
      </div>
      <div className="field">
        <label htmlFor="skills">Skills (comma separated)</label>
        <input id="skills" name="skills" placeholder="Calculus, Thermodynamics, Javascript" />
      </div>
      <div className="field">
        <label htmlFor="questionCount">Number of questions</label>
        <input id="questionCount" name="questionCount" type="number" min="2" max="20" defaultValue={5} />
      </div>

      <button className="btn" type="submit">
        Create interview
      </button>
      {message ? <p className="muted">{message}</p> : null}
    </form>
  );
}