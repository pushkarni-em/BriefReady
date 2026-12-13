import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <Logo />
          <p>Clear briefs from unclear requests, without guessing.</p>
        </div>
        <nav className="site-footer__nav" aria-label="Footer">
          <Link to="/create">Create a brief</Link>
          <Link to="/#how-it-works">How it works</Link>
          <Link to="/#features">Features</Link>
        </nav>
        <p className="site-footer__legal">
          &copy; {year} BriefReady. Your requests are kept in this browser session only.
        </p>
      </div>
    </footer>
  );
}
