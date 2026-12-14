import { useAuth } from '../context/AuthContext.jsx';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

export default function SignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    if (!/(?=.*[A-Za-z])(?=.*\d).{8,72}/.test(password)) {
      setError('Use 8–72 characters with at least one letter and one number.');
      return;
    }

    setBusy(true);

    try {
      await register({ name, email, password });

      navigate('/login', {
        replace: true,
        state: {
          notice: 'Account created successfully. You can now log in.',
          email
        }
      });
    } catch (err) {
      setError(err.message || 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card surface-card">
        <div className="auth-brand">
          <Logo />
        </div>

        <span className="eyebrow">GET STARTED</span>
        <h1>Create your account</h1>

        <p className="auth-intro">
          Keep your project analysis workspace behind your own login.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="signup-name">Full name</label>
          <input
            id="signup-name"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
          />

          <label htmlFor="signup-email">Email address</label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          <label htmlFor="signup-password">Password</label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />

          <label htmlFor="signup-confirm">Confirm password</label>
          <PasswordInput
            id="signup-confirm"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Enter your password again"
          />

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="button button--primary button--large auth-submit"
            disabled={busy}
          >
            {busy ? 'Creating account…' : 'Create account →'}
          </button>
        </form>

        <p className="auth-note">
          Use a unique password. Passwords are stored as secure BCrypt hashes.
        </p>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </section>
  );
}