import { Link } from 'react-router-dom';

export function LogoMark({ size = 30 }) {
  return (
    <svg
      className="logo__mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2" width="28" height="28" rx="7" fill="currentColor" />
      <rect x="8" y="9" width="16" height="4.5" rx="1.5" fill="#8FE3A8" />
      <rect x="8" y="16" width="12" height="3" rx="1.5" fill="#F5F7FA" opacity=".85" />
      <rect x="8" y="21" width="14" height="3" rx="1.5" fill="#F5F7FA" opacity=".85" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link to="/" className="logo" aria-label="BriefReady home">
      <LogoMark />
      <span className="logo__name">BriefReady</span>
    </Link>
  );
}
