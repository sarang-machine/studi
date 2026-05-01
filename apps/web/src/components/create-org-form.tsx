'use client';

import { useState } from 'react';
import { apiFetch, getApiErrorMessage } from '@/lib/api';

export function CreateOrgForm() {
  const [message, setMessage] = useState('');

  async function handleSubmit(formData: FormData) {
    const payload = {
      name: formData.get('name'),
      adminName: formData.get('adminName'),
      adminEmail: formData.get('adminEmail'),
      adminPassword: formData.get('adminPassword'),
    };

    try {
      await apiFetch('/organizations', null, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setMessage('Organization created. You can log in with the admin email now.');
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Unable to create organization.'));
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
      <h2>Create organization</h2>
      <div className="field">
        <label htmlFor="name">Organization name</label>
        <input id="name" name="name" required />
      </div>
      <div className="field">
        <label htmlFor="adminName">Admin name</label>
        <input id="adminName" name="adminName" required />
      </div>
      <div className="field">
        <label htmlFor="adminEmail">Admin email</label>
        <input id="adminEmail" name="adminEmail" type="email" required />
      </div>
      <div className="field">
        <label htmlFor="adminPassword">Admin password</label>
        <input id="adminPassword" name="adminPassword" type="password" required />
      </div>
      <button className="btn" type="submit">
        Create
      </button>
      {message ? <p className="muted">{message}</p> : null}
    </form>
  );
}
