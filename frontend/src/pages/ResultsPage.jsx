
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import CopyButton from '../components/CopyButton.jsx';
import { useBrief } from '../context/BriefContext.jsx';
import { priorityLabel, questionsToMessage } from '../utils/briefText.js';

function CountLink({ href, kind, count, label }) {
  return (
    <a className={`count count--${kind}`} href={href}>
      <span className={`swatch swatch--${kind}`} aria-hidden="true" />
      <strong>{count}</strong> {label}
    </a>
  );
}

function Quote({ children }) {
  if (!children) return null;
  return <blockquote className="quote">{children}</blockquote>;
}

function confirmedChecklistItems(brief) {
  // Start with explicitly confirmed deliverables, then fall back to other
  // source-verified confirmed requirements when no deliverable was named.
  const deliverables = (brief?.deliverablesChecklist || [])
    .filter(item => String(item?.status || '').toUpperCase() === 'CONFIRMED')
    .map(item => item?.item);
  const extractedDeliverables = (brief?.extractedItems || [])
    .filter(item => String(item?.status || '').toUpperCase() === 'CONFIRMED'
      && ['DELIVERABLE', 'FEATURE'].includes(String(item?.category || '').toUpperCase()))
    .map(item => item?.text);
  const confirmedRequirements = (brief?.confirmedRequirements || []).map(item => item?.text);
  const confirmedScope = brief?.projectBrief?.confirmedScope || [];

  const candidates = [...deliverables, ...extractedDeliverables,
    ...confirmedRequirements, ...confirmedScope];
  const seen = new Set();
  return candidates
    .map(item => typeof item === 'string' ? item.trim() : '')
    .filter(item => {
      const key = item.toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export default function ResultsPage() {
  const { brief, request, reset } = useBrief();
  const navigate = useNavigate();
  const [checked, setChecked] = useState({});
  const [briefTitle, setBriefTitle] = useState(brief?.projectBrief?.title || 'Project brief');
  const [briefOverview, setBriefOverview] = useState(brief?.projectBrief?.overview || '');
  const [scopeText, setScopeText] = useState((brief?.projectBrief?.confirmedScope || []).join('\n'));
  const [editableChecklist, setEditableChecklist] = useState(() => confirmedChecklistItems(brief));

  if (!brief) {
    return <Navigate to="/create" replace />;
  }

  const {
    summary,
    websiteContext,
    suggestedFeatures,
    confirmedRequirements,
    unclearRequirements,
    missingInformation,
    projectBrief,
    deliverablesChecklist,
    clarificationQuestions,
    extractedItems = [],
    vagueTerms = [],
    unresolvedDecisions = [],
  } = brief;

  const questionMessage = questionsToMessage(brief);

  function startOver() {
    reset();
    navigate('/create');
  }

  function toggle(index) {
    setChecked((prev) => ({ ...prev, [index]: !prev[index] }));
  }
  function editableBriefMarkdown() {
    return `# ${briefTitle}\n\n${briefOverview}\n\n## Original client request\n${request}\n\n## Confirmed scope\n${scopeText.split('\n').filter(Boolean).map(item => `- ${item}`).join('\n') || '- To be confirmed'}\n\n## Deliverables checklist\n${editableChecklist.filter(Boolean).map(item => `- [ ] ${item}`).join('\n') || '- To be confirmed'}\n\n## Unresolved fields\n${(projectBrief.openItems.length ? projectBrief.openItems : ['Additional scope and decisions']).map(item => `- ${item}: To be confirmed`).join('\n')}`;
  }

  return (
    <article className="container results">
      <header className="results__header">
        <h1 className="page-title">{projectBrief.title}</h1>
        {summary && <p className="lede">{summary}</p>}

        <nav className="results__counts" aria-label="Jump to a section">
          <CountLink
            href="#confirmed"
            kind="confirmed"
            count={confirmedRequirements.length}
            label="confirmed"
          />
          <CountLink
            href="#unclear"
            kind="unclear"
            count={unclearRequirements.length}
            label="unclear"
          />
          <CountLink
            href="#missing"
            kind="missing"
            count={missingInformation.length}
            label="missing"
          />
        </nav>

        <div className="results__actions">
          <CopyButton getText={editableBriefMarkdown}>
            Copy brief as Markdown
          </CopyButton>

          <button
            type="button"
            className="button button--secondary"
            onClick={() => window.print()}
          >
            Print
          </button>

          <Link className="button button--secondary" to="/create">
            Edit request
          </Link>

          <button
            type="button"
            className="button button--secondary"
            onClick={startOver}
          >
            Start a new brief
          </button>
        </div>
      </header>

      <section className="request-review-grid" aria-label="Original request alongside review">
        <div className="request-original-panel">
          <div className="panel-kicker">SOURCE · ORIGINAL WORDING</div>
          <h2>Client’s request</h2>
          <pre>{request}</pre>
        </div>
        <div className="request-review-panel">
          <div className="panel-kicker">BRIEFREADY REVIEW</div>
          <h2>At a glance</h2>
          <div className="review-counts">
            <span className="review-count review-count--confirmed">{confirmedRequirements.length} Confirmed</span>
            <span className="review-count review-count--unclear">{unclearRequirements.length} Unclear</span>
            <span className="review-count review-count--missing">{missingInformation.length} Missing</span>
          </div>
          <p>Each confirmed or unclear point below includes the wording that supports it. Missing points identify information the request does not provide.</p>
          <p className="review-note">Only confirmed facts are carried into the editable brief and deliverables checklist.</p>
        </div>
      </section>

      {/* Structured extraction */}
      <section className="result-section" id="extracted-details">
        <h2>Extracted project details</h2>
        <p className="result-section__hint">Deliverables, features, constraints, dates and responsibilities stated or left unresolved in the request.</p>
        {extractedItems.length === 0 ? <p className="empty">No structured items were returned. Review the confirmed, unclear and missing sections below.</p> : (
          <div className="extracted-list">
            {extractedItems.map((item, index) => <div className="extracted-item" key={`${item.category}-${index}`}>
              <div className="extracted-item__meta"><strong>{(item.category || 'DETAIL').replaceAll('_', ' ')}</strong><span className={`tag tag--${(item.status || 'UNCLEAR').toLowerCase()}`}>{item.status || 'UNCLEAR'}</span></div>
              <p>{item.text}</p>
              {item.evidence && <Quote>{item.evidence}</Quote>}
            </div>)}
          </div>
        )}
      </section>

      {vagueTerms.length > 0 && <section className="result-section result-section--unclear" id="vague-terms">
        <h2>Vague wording to clarify</h2>
        <p className="result-section__hint">These phrases appear in the client’s message but do not define an actionable standard.</p>
        <ul className="item-list">{vagueTerms.map((item, index) => <li className="item" key={index}><p className="item__text">“{item.term}”</p><Quote>{item.evidence}</Quote><p className="item__note">{item.whyVague}</p></li>)}</ul>
      </section>}

      {unresolvedDecisions.length > 0 && <section className="result-section result-section--missing" id="unresolved-decisions">
        <h2>Important decisions not settled</h2>
        <ul className="item-list">{unresolvedDecisions.map((item, index) => <li className="item" key={index}><p className="item__text">{item}</p><span className="tag tag--missing">To be confirmed</span></li>)}</ul>
      </section>}

      {/* Website Context */}
      <section className="result-section" id="website-context">
        <h2>Website context</h2>

        <p className="result-section__hint">
          Understanding the business behind the client's request.
        </p>

        <div className="brief-doc">
          {websiteContext.businessType && (
            <p>
              <strong>Business type:</strong> {websiteContext.businessType}
            </p>
          )}

          {websiteContext.domain && (
            <p>
              <strong>Domain:</strong> {websiteContext.domain}
            </p>
          )}

          {websiteContext.purpose && (
            <p>
              <strong>Purpose:</strong> {websiteContext.purpose}
            </p>
          )}

          {websiteContext.targetAudience.length > 0 && (
            <>
              <h4>Target audience</h4>
              <ul>
                {websiteContext.targetAudience.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      {/* Confirmed Requirements */}
      <section
        className="result-section result-section--confirmed"
        id="confirmed"
        aria-labelledby="confirmed-title"
      >
        <h2 id="confirmed-title">Confirmed requirements</h2>

        <p className="result-section__hint">
          The client said these clearly. Each one is backed by a quote.
        </p>

        {confirmedRequirements.length === 0 ? (
          <p className="empty">
            Nothing in the message was specific enough to confirm. Start with the questions below.
          </p>
        ) : (
          <ul className="item-list">
            {confirmedRequirements.map((item, index) => (
              <li key={index} className="item">
                <span className="tag tag--confirmed">Confirmed</span>
                <p className="item__text">{item.text}</p>
                <Quote>{item.evidence}</Quote>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Suggested Features */}
      <section className="result-section" id="suggested-features">
        <h2>Suggested features</h2>

        <p className="result-section__hint">
          Recommendations based on the business context.
          These are suggestions, not confirmed client requirements.
        </p>

        {suggestedFeatures.length === 0 ? (
          <p className="empty">No additional features suggested.</p>
        ) : (
          <ul className="item-list">
            {suggestedFeatures.map((item, index) => (
              <li key={index} className="item">
                <p className="item__text">{item.feature}</p>
                <p className="item__note">{item.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Unclear Requirements */}
      <section
        className="result-section result-section--unclear"
        id="unclear"
        aria-labelledby="unclear-title"
      >
        <h2 id="unclear-title">Unclear requirements</h2>

        <p className="result-section__hint">
          The client mentioned these, but they can be read more than one way.
        </p>

        {unclearRequirements.length === 0 ? (
          <p className="empty">No unclear points found.</p>
        ) : (
          <ul className="item-list">
            {unclearRequirements.map((item, index) => (
              <li key={index} className="item">
                <span className="tag tag--unclear">Unclear</span>
                <p className="item__text">{item.text}</p>
                <Quote>{item.evidence}</Quote>
                <p className="item__note">{item.whyUnclear}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Missing Information */}
      <section
        className="result-section result-section--missing"
        id="missing"
        aria-labelledby="missing-title"
      >
        <h2 id="missing-title">Missing information</h2>

        <p className="result-section__hint">
          The client did not mention these, and they affect the work.
        </p>

        {missingInformation.length === 0 ? (
          <p className="empty">No missing information found.</p>
        ) : (
          <ul className="item-list">
            {missingInformation.map((item, index) => (
              <li key={index} className="item">
                <span className="tag tag--missing">Missing</span>
                <p className="item__text">{item.topic}</p>
                <p className="item__note">{item.whyItMatters}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Project Brief */}
      <section
        className="result-section result-section--brief"
        id="brief"
        aria-labelledby="brief-title"
      >
        <h2 id="brief-title">Project brief</h2>

        <div className="brief-doc brief-doc--editable">
          <label>Brief title<input className="brief-edit-field" value={briefTitle} onChange={event => setBriefTitle(event.target.value)} /></label>
          <label>Overview<textarea className="brief-edit-field" rows={3} value={briefOverview} onChange={event => setBriefOverview(event.target.value)} placeholder="To be confirmed" /></label>
          <label>Confirmed scope<textarea className="brief-edit-field" rows={5} value={scopeText} onChange={event => setScopeText(event.target.value)} placeholder="To be confirmed" /></label>
          <h4>Unresolved fields</h4>
          <ul>{(projectBrief.openItems.length ? projectBrief.openItems : ['Additional scope and decisions']).map((item, index) => <li key={index}>{item} — <strong>To be confirmed</strong></li>)}</ul>
          <p className="editable-hint">This brief is editable in this view. It starts with confirmed details only; unresolved fields remain marked “To be confirmed”.</p>
          <CopyButton getText={() => `# ${briefTitle}\n\n${briefOverview}\n\n## Confirmed scope\n${scopeText.split('\n').filter(Boolean).map(item => `- ${item}`).join('\n')}\n\n## Unresolved fields\n${(projectBrief.openItems.length ? projectBrief.openItems : ['Additional scope and decisions']).map(item => `- ${item}: To be confirmed`).join('\n')}`}>Copy editable brief</CopyButton>
        </div>
      </section>

      {/* Deliverables Checklist */}
      <section
        className="result-section"
        id="deliverables"
        aria-labelledby="deliverables-title"
      >
        <h2 id="deliverables-title">Deliverables checklist</h2>

        {editableChecklist.length === 0 ? (
          <p className="empty">No confirmed tasks could be derived from this request yet.</p>
        ) : (
          <ul className="checklist">
            {editableChecklist.map((item, index) => (
              <li key={`${index}-${item}`} className="checklist__item">
                <input
                  id={`deliverable-${index}`}
                  type="checkbox"
                  checked={Boolean(checked[index])}
                  onChange={() => toggle(index)}
                  aria-label={`Mark task complete: ${item}`}
                />
                <label htmlFor={`deliverable-${index}`}>
                  <span className="checklist__text">{item}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Clarification Questions */}
      <section
        className="result-section"
        id="questions"
        aria-labelledby="questions-title"
      >
        <h2 id="questions-title">Questions to ask the client</h2>

        <p className="result-section__hint">Most important first.</p>

        {clarificationQuestions.length === 0 ? (
          <p className="empty">No follow-up questions needed.</p>
        ) : (
          <>
            <ol className="questions">
              {clarificationQuestions.map((item, index) => (
                <li key={index} className="questions__item">
                  <p className="item__text">{item.question}</p>

                  <p className="item__note">
                    <span className={`tag tag--${(item.priority || 'MEDIUM').toLowerCase()}`}>
                      {priorityLabel(item.priority)} priority
                    </span>

                    {item.relatesTo && (
                      <span> About: {item.relatesTo}</span>
                    )}
                  </p>
                </li>
              ))}
            </ol>

            <div className="results__actions">
              <CopyButton getText={() => questionMessage}>
                Copy questions as a message
              </CopyButton>
            </div>
          </>
        )}
      </section>

      {/* Dedicated document layout used only when printing or saving as PDF. */}
      <div className="print-report" aria-hidden="true">
        <header className="print-report__cover">
          <div className="print-report__brand">BRIEFREADY <span>PROJECT REVIEW</span></div>
          <p className="print-report__eyebrow">CLIENT REQUEST ANALYSIS</p>
          <h1>{briefTitle || projectBrief.title || 'Project brief'}</h1>
          <p className="print-report__deck">A concise review of the client request, confirmed scope, open questions and proposed next steps.</p>
          <div className="print-report__meta"><span>Prepared {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span><span>BriefReady</span></div>
        </header>

        <section className="print-report__section">
          <h2>1. Executive summary</h2>
          <p>{briefOverview || summary || 'A summary has not been confirmed.'}</p>
          <div className="print-report__stats">
            <div><strong>{confirmedRequirements.length}</strong><span>Confirmed</span></div>
            <div><strong>{unclearRequirements.length}</strong><span>Unclear</span></div>
            <div><strong>{missingInformation.length}</strong><span>Missing</span></div>
          </div>
        </section>

        <section className="print-report__section">
          <h2>2. Original client request</h2>
          <blockquote className="print-report__source">{request}</blockquote>
        </section>

        <section className="print-report__section">
          <h2>3. Extracted project details</h2>
          {extractedItems.length ? <div className="print-report__table">{extractedItems.map((item, index) => <div className="print-report__row" key={`print-extract-${index}`}><div><strong>{(item.category || 'DETAIL').replaceAll('_', ' ')}</strong><p>{item.text}</p>{item.evidence && <small>Evidence: “{item.evidence}”</small>}</div><span className={`print-report__status print-report__status--${(item.status || 'UNCLEAR').toLowerCase()}`}>{item.status || 'Unclear'}</span></div>)}</div> : <p>To be confirmed.</p>}
        </section>

        {vagueTerms.length > 0 && <section className="print-report__section">
          <h2>4. Vague wording to clarify</h2>
          {vagueTerms.map((item, index) => <div className="print-report__item" key={`print-vague-${index}`}><strong>“{item.term}”</strong>{item.evidence && <small>Source: “{item.evidence}”</small>}<p>{item.whyVague}</p></div>)}
        </section>}

        {unresolvedDecisions.length > 0 && <section className="print-report__section">
          <h2>5. Important decisions not settled</h2>
          <ul>{unresolvedDecisions.map((item, index) => <li key={`print-decision-${index}`}>{item} — <strong>To be confirmed</strong></li>)}</ul>
        </section>}

        <section className="print-report__section">
          <h2>6. Project context</h2>
          <dl className="print-report__details">
            {websiteContext.businessType && <><dt>Business type</dt><dd>{websiteContext.businessType}</dd></>}
            {websiteContext.domain && <><dt>Domain</dt><dd>{websiteContext.domain}</dd></>}
            {websiteContext.purpose && <><dt>Purpose</dt><dd>{websiteContext.purpose}</dd></>}
            {websiteContext.targetAudience.length > 0 && <><dt>Target audience</dt><dd>{websiteContext.targetAudience.join(', ')}</dd></>}
          </dl>
          {suggestedFeatures.length > 0 && <><h3>Suggested features (not confirmed)</h3><ul>{suggestedFeatures.map((item, index) => <li key={`print-feature-${index}`}>{item.feature}{item.reason ? ` — ${item.reason}` : ''}</li>)}</ul></>}
        </section>

        <section className="print-report__section">
          <h2>7. Requirement assessment</h2>
          <h3>Confirmed requirements</h3>
          {confirmedRequirements.length ? <ul>{confirmedRequirements.map((item, index) => <li key={`print-confirmed-${index}`}>{item.text}{item.evidence ? <small>Evidence: “{item.evidence}”</small> : null}</li>)}</ul> : <p>None confirmed.</p>}
          <h3>Unclear requirements</h3>
          {unclearRequirements.length ? <ul>{unclearRequirements.map((item, index) => <li key={`print-unclear-${index}`}>{item.text}{item.evidence ? <small>Evidence: “{item.evidence}”</small> : null}{item.whyUnclear ? <small>Why unclear: {item.whyUnclear}</small> : null}</li>)}</ul> : <p>None identified.</p>}
          <h3>Missing information</h3>
          {missingInformation.length ? <ul>{missingInformation.map((item, index) => <li key={`print-missing-${index}`}>{item.topic} — {item.whyItMatters}</li>)}</ul> : <p>None identified.</p>}
        </section>

        <section className="print-report__section">
          <h2>8. Editable project brief</h2>
          <h3>{briefTitle || 'Project brief'}</h3>
          <p>{briefOverview || 'Overview: To be confirmed.'}</p>
          <h3>Confirmed scope</h3>
          {scopeText.split('\n').filter(Boolean).length ? <ul>{scopeText.split('\n').filter(Boolean).map((item, index) => <li key={`print-scope-${index}`}>{item}</li>)}</ul> : <p>To be confirmed.</p>}
          <h3>Unresolved fields</h3>
          <ul>{(projectBrief.openItems.length ? projectBrief.openItems : ['Additional scope and decisions']).map((item, index) => <li key={`print-open-${index}`}>{item} — <strong>To be confirmed</strong></li>)}</ul>
        </section>

        <section className="print-report__section">
          <h2>9. Deliverables checklist</h2>
          {editableChecklist.filter(Boolean).length ? <ul className="print-report__checklist">{editableChecklist.filter(Boolean).map((item, index) => <li key={`print-check-${index}`}><span className="print-report__checkbox" />{item}</li>)}</ul> : <p>No confirmed deliverables yet. To be confirmed.</p>}
        </section>

        <section className="print-report__section">
          <h2>10. Questions for the client</h2>
          {clarificationQuestions.length ? <ol>{clarificationQuestions.map((item, index) => <li key={`print-question-${index}`}><strong>{item.question}</strong><small>{priorityLabel(item.priority)} priority{item.relatesTo ? ` · ${item.relatesTo}` : ''}</small></li>)}</ol> : <p>No follow-up questions needed.</p>}
        </section>

        <footer className="print-report__footer">BriefReady · Project request review · Generated from the request provided</footer>
      </div>

    </article>
  );
}
