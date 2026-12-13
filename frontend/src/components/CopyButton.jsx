import { useEffect, useRef, useState } from 'react';

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for non-secure contexts such as plain http on a LAN address.
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(area);
  if (!ok) throw new Error('Copy failed');
}

export default function CopyButton({ getText, children, copiedLabel = 'Copied', className = '' }) {
  const [state, setState] = useState('idle');
  const timer = useRef();

  useEffect(() => () => clearTimeout(timer.current), []);

  async function handleClick() {
    try {
      await copyText(getText());
      setState('copied');
    } catch {
      setState('failed');
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2200);
  }

  const label =
    state === 'copied' ? copiedLabel : state === 'failed' ? 'Copy failed. Select the text instead.' : children;

  return (
    <button type="button" className={`button button--secondary ${className}`} onClick={handleClick}>
      <span aria-live="polite">{label}</span>
    </button>
  );
}
