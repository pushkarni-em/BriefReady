import { Link } from 'react-router-dom';
const steps = [
  ['Paste the original request', 'Use the client’s exact wording from an email, chat, or project message. Requests can be up to 8,000 characters.'],
  ['Review evidence, not guesses', 'BriefReady sorts the request, then verifies supporting quotations before showing any results.'],
  ['Resolve what’s still open', 'Use prioritised clarification questions, edit the brief, and track only confirmed deliverables as scope.'],
];
export default function HowItWorksPage() {
  return <section className="workspace-page how-page">
    <div className="eyebrow">A CLEARER WAY TO START</div>
    <div className="page-heading-row"><div><h1 className="page-title">From vague request to shared understanding</h1><p className="lede">BriefReady helps you slow down assumptions without slowing down the project.</p></div><Link className="button button--primary" to="/create">Try an analysis →</Link></div>
    <div className="how-steps">{steps.map(([title, body], i) => <article className="surface-card how-step" key={title}><div className="step-icon">{['↳','▤','☷'][i]}</div><span className="step-index">0{i+1}</span><h2>{title}</h2><p>{body}</p></article>)}</div>
    <section className="surface-card evidence-panel"><div className="evidence-copy"><span className="pill pill--blue">The classification rule</span><h2>Evidence comes before confidence.</h2><p>A requirement is confirmed only when the client explicitly stated it and BriefReady can find an exact supporting quote. Vague language stays unclear. Absent information stays missing.</p><div className="evidence-row"><span className="dot dot--green"/><div><strong>Confirmed</strong><small>“It should have product listings.”</small></div></div><div className="evidence-row"><span className="dot dot--yellow"/><div><strong>Unclear</strong><small>“Build a modern website.”</small></div></div><div className="evidence-row"><span className="dot dot--red"/><div><strong>Missing</strong><small>No deadline supplied → To be confirmed.</small></div></div></div><div className="example-panel"><span>EXAMPLE TRANSFORMATION</span><blockquote>“Build a modern e-commerce website quickly. It should have product listings and payment options.”</blockquote><div className="example-line"><b>Confirmed</b> E-commerce website, product listings, payment options</div><div className="example-line"><b>Unclear</b> What “modern” and “quickly” mean</div><div className="example-line"><b>Missing</b> Deadline, page count, payment gateway, content ownership</div></div></section>
    <div className="privacy-banner"><div className="privacy-shield">◇</div><div><strong>Your request is not a permanent record</strong><p>Analysis runs through a secure server-side AI service. BriefReady stores work only in this browser tab when session memory is enabled.</p></div><Link className="button button--secondary" to="/settings">Privacy settings</Link></div>
  </section>;
}
