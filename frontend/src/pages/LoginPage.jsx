import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';
import PasswordInput from '../components/PasswordInput.jsx';

const DEMO_EMAIL = 'a@gmail.com';
const DEMO_PASSWORD = '123qwe!@#';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      await login({ email, password });
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to log in.');
    } finally {
      setBusy(false);
    }
  }

  async function copyCredential(type, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(type);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setError('Unable to copy. Please copy the credential manually.');
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card surface-card">
        <div className="auth-brand">
          <Logo />
        </div>

        <span className="eyebrow">WELCOME BACK</span>
        <h1>Log in to BriefReady</h1>

        <p className="auth-intro">
          Your project briefs and workspace are waiting for you.
        </p>

        {notice && (
          <p className="auth-success" role="status">
            {notice}
          </p>
        )}

        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="you@example.com"
          />

          <label htmlFor="login-password">Password</label>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            required
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Your password"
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
            {busy ? 'Logging in…' : 'Log in →'}
          </button>
        </form>

        <div className="demo-account">
          <span className="eyebrow">WANT TO EXPLORE?</span>
          <h3>Try the Demo Account</h3>
          <p>Use these credentials to explore BriefReady.</p>

          <div className="demo-credential">
            <div>
              <small>Demo Email</small>
              <strong>{DEMO_EMAIL}</strong>
            </div>
            <button
              type="button"
              onClick={() => copyCredential('email', DEMO_EMAIL)}
            >
              {copied === 'email' ? 'Copied ✓' : 'Copy'}
            </button>
          </div>

          <div className="demo-credential">
            <div>
              <small>Demo Password</small>
              <strong>{DEMO_PASSWORD}</strong>
            </div>
            <button
              type="button"
              onClick={() => copyCredential('password', DEMO_PASSWORD)}
            >
              {copied === 'password' ? 'Copied ✓' : 'Copy'}
            </button>
          </div>

          <p className="demo-note">
            These are public demo credentials. Please don't store personal
            information in the demo account.
          </p>
        </div>

        <p className="auth-switch">
          New to BriefReady? <Link to="/signup">Create an account</Link>
        </p>
      </div>
    </section>
  );
}