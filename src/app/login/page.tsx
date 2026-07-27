'use client';

import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('admin@kymacare.local');
  const [password, setPassword] = useState('ChangeMe123!');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && user) router.replace('/');
  }, [loading, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ email, password });
      router.replace('/');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-brand"><span>K</span><div><strong>Kyma Care</strong><small>Property & Finance Management</small></div></div>
        <div className="login-message">
          <div className="login-icon"><ShieldCheck size={30} /></div>
          <p>Secure financial oversight</p>
          <h1>One clear view of rent, campuses, expenses and approvals.</h1>
          <span>Complete records for Chairman, Admin and Manager—with documents and audit history.</span>
        </div>
        <div className="login-footnote">Kyma Care Finance CRM · Internal use only</div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={handleSubmit}>
          <div className="mobile-login-logo">K</div>
          <p className="section-label">Welcome back</p>
          <h2>Sign in to your account</h2>
          <p className="login-help">Use your assigned Kyma Care credentials.</p>

          {error && <div className="alert error">{error}</div>}

          <label>
            <span>Email address</span>
            <div className="input-with-icon"><Mail size={18} /><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></div>
          </label>

          <label>
            <span>Password</span>
            <div className="input-with-icon"><LockKeyhole size={18} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
          </label>

          <button className="primary-button login-button" disabled={submitting}>{submitting ? 'Signing in...' : 'Sign in securely'}</button>

          <div className="demo-credentials">
            <strong>Local testing account</strong>
            <span>admin@kymacare.local</span>
            <span>Password: ChangeMe123!</span>
          </div>
        </form>
      </section>
    </main>
  );
}
