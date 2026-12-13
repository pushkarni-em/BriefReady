import { useState } from 'react';
import { useBrief } from '../context/BriefContext.jsx';
export default function SettingsPage() {
  const { reset } = useBrief();
  const [remember, setRemember] = useState(() => localStorage.getItem('briefready.remember') !== 'false');
  const [resolved, setResolved] = useState(() => localStorage.getItem('briefready.resolved') === 'true');
  function updateRemember(value) { setRemember(value); localStorage.setItem('briefready.remember', String(value)); if (!value) sessionStorage.removeItem('briefready.session.v1'); }
  function updateResolved(value) { setResolved(value); localStorage.setItem('briefready.resolved', String(value)); }
  return <section className="workspace-page settings-page"><div className="eyebrow">⌘ YOUR WORKSPACE</div><h1 className="page-title">Settings &amp; privacy</h1><p className="lede">Control session memory and exports. Your recent analyses are saved only in this browser so you can reopen them from the sidebar.</p>
    <section className="surface-card settings-card"><div className="settings-card-heading"><span className="settings-icon">☷</span><div><h2>Workspace preferences</h2><p>These choices apply to this browser.</p></div></div>
      <label className="setting-row"><span><strong>Remember work in this tab</strong><small>Keep your draft, analysis, and edits when you refresh. Everything is removed when the tab session ends.</small></span><input type="checkbox" checked={remember} onChange={e=>updateRemember(e.target.checked)}/></label>
      <label className="setting-row"><span><strong>Include resolved questions when copying all</strong><small>Resolved questions are labelled in the copied text. Turn off to copy only open questions.</small></span><input type="checkbox" checked={resolved} onChange={e=>updateResolved(e.target.checked)}/></label>
    </section>
    <section className="surface-card settings-card privacy-card"><div className="settings-card-heading"><span className="settings-icon settings-icon--green">♢</span><div><h2>Privacy &amp; AI processing</h2><p>What happens when you analyse a request.</p></div></div>
      <div className="privacy-grid"><article><span>⚿</span><strong>Server-side AI</strong><p>Gemini runs through the BriefReady server. Credentials never enter browser code.</p></article><article><span>▤</span><strong>No permanent brief storage</strong><p>Your analysis history is stored locally in this browser, not in the BriefReady database.</p></article><article><span>♙</span><strong>Evidence validation</strong><p>Exact quotations are checked against your input. Invalid AI output is rejected for retry.</p></article><article><span>◇</span><strong>Request limit</strong><p>Requests are limited to 8,000 characters, with best-effort per-instance rate limiting.</p></article></div>
      <p className="fine-print">Rate limiting reduces repeated requests but is not a guaranteed global limit across server instances. Avoid passwords and unnecessary sensitive information.</p>
    </section>
    <section className="clear-workspace"><div><strong>▤ &nbsp; Clear current tab workspace</strong><p>Remove the current analysis, edits, and request draft.</p></div><button className="button button--danger" onClick={reset}>Clear workspace</button></section>
  </section>;
}
