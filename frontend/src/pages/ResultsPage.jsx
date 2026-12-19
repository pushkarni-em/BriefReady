
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import CopyButton from '../components/CopyButton.jsx';
import ProjectCommandCenter from '../components/ProjectCommandCenter.jsx';
import { useBrief } from '../context/BriefContext.jsx';
import { priorityLabel, questionsToMessage } from '../utils/briefText.js';
import {
  createShare,
  getMyShares,
  getSubmissions,
  updateShareLock,
  revokeShare
} from '../api/shareApi.js';

function Quote({ children }) {
  return children ? <blockquote className="quote">{children}</blockquote> : null;
}

function confirmedChecklistItems(brief) {
  const candidates = [
    ...(brief?.deliverablesChecklist || [])
      .filter(x => String(x?.status || '').toUpperCase() === 'CONFIRMED')
      .map(x => x?.item),
    ...(brief?.extractedItems || [])
      .filter(x =>
        String(x?.status || '').toUpperCase() === 'CONFIRMED' &&
        ['DELIVERABLE', 'FEATURE'].includes(String(x?.category || '').toUpperCase())
      )
      .map(x => x?.text),
    ...(brief?.confirmedRequirements || []).map(x => x?.text),
    ...(brief?.projectBrief?.confirmedScope || [])
  ];

  const seen = new Set();

  return candidates
    .map(x => typeof x === 'string' ? x.trim() : '')
    .filter(x => {
      const key = x.toLocaleLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export default function ResultsPage() {
  const { brief, request, reset, activeHistoryId } = useBrief();
  const navigate = useNavigate();

  const [checked, setChecked] = useState({});
  const [briefTitle, setBriefTitle] = useState(brief?.projectBrief?.title || 'Project brief');
  const [briefOverview, setBriefOverview] = useState(brief?.projectBrief?.overview || '');
  const [scopeText, setScopeText] = useState((brief?.projectBrief?.confirmedScope || []).join('\n'));
  const [editableChecklist] = useState(() => confirmedChecklistItems(brief));

  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState('');
  const [shareUrl, setShareUrl] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  const [shareRows, setShareRows] = useState([]);
  const [submissionsByShare, setSubmissionsByShare] = useState({});
  const [shareActionError, setShareActionError] = useState('');

  // LOAD ONLY THE SHARES BELONGING TO THE CURRENT PROJECT
  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      if (!activeHistoryId) {
        setShareRows([]);
        setSubmissionsByShare({});
        return;
      }

      try {
        const allRows = await getMyShares();

        // Keep only sharing links belonging to this project.
        const currentProjectRows = (
          Array.isArray(allRows) ? allRows : []
        ).filter(row => row.projectHistoryId === activeHistoryId);

        // Fetch client responses only for this project's sharing links.
        const pairs = await Promise.all(
          currentProjectRows.map(async row => [
            row.id,
            await getSubmissions(row.id).catch(() => [])
          ])
        );

        if (!cancelled) {
          setShareRows(currentProjectRows);
          setSubmissionsByShare(Object.fromEntries(pairs));
        }
      } catch (error) {
        if (!cancelled) {
          setShareActionError(
            error.message || 'Could not load client feedback.'
          );
        }
      }
    }

    refresh();

    const timer = window.setInterval(refresh, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeHistoryId]);

  if (!brief) return <Navigate to="/create" replace />;

  const {
    summary = '',
    websiteContext = {},
    suggestedFeatures = [],
    confirmedRequirements = [],
    unclearRequirements = [],
    missingInformation = [],
    projectBrief = {},
    deliverablesChecklist = [],
    clarificationQuestions = [],
    extractedItems = [],
    vagueTerms = [],
    unresolvedDecisions = [],
    complexity
  } = brief;

  const websiteAudience = websiteContext?.targetAudience || [];
  const openItems = projectBrief?.openItems || [];
  const questionMessage = questionsToMessage(brief);

  // CREATE A SHARE LINK FOR THE CURRENT PROJECT
  async function shareWithClient() {
    setShareBusy(true);
    setShareError('');
    setShareUrl('');
    setCopiedShare(false);

    try {
      if (!activeHistoryId) {
        throw new Error(
          'This analysis does not have a saved history ID. Please save or reopen the project from History before sharing it.'
        );
      }

      const projectData = {
        ...brief,
        projectBrief: {
          ...brief.projectBrief,
          title: briefTitle,
          overview: briefOverview,
          confirmedScope: scopeText
            .split('\n')
            .map(x => x.trim())
            .filter(Boolean)
        }
      };

      const result = await createShare({
        projectTitle: briefTitle,
        projectHistoryId: activeHistoryId,
        projectData: JSON.stringify(projectData)
      });

      setShareUrl(
        `${window.location.origin}/review/${encodeURIComponent(result.token)}`
      );

      // Refresh only the shares belonging to this project.
      const allRows = await getMyShares();

      const currentProjectRows = (
        Array.isArray(allRows) ? allRows : []
      ).filter(row => row.projectHistoryId === activeHistoryId);

      const pairs = await Promise.all(
        currentProjectRows.map(async row => [
          row.id,
          await getSubmissions(row.id).catch(() => [])
        ])
      );

      setShareRows(currentProjectRows);
      setSubmissionsByShare(Object.fromEntries(pairs));

    } catch (error) {
      setShareError(error.message || 'Could not create the sharing link.');
    } finally {
      setShareBusy(false);
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
    } catch {
      setShareError(
        'Copy was blocked by your browser. Select and copy the link manually.'
      );
    }
  }

  async function toggleReviewLock(row) {
    setShareActionError('');

    try {
      await updateShareLock(row.id, !row.locked);

      setShareRows(rows =>
        rows.map(item =>
          item.id === row.id
            ? { ...item, locked: !row.locked }
            : item
        )
      );
    } catch (error) {
      setShareActionError(error.message);
    }
  }

  async function turnOffReviewLink(row) {
    if (!window.confirm('Turn off this client link? Anyone using it will lose access.')) {
      return;
    }

    setShareActionError('');

    try {
      await revokeShare(row.id);

      setShareRows(rows =>
        rows.map(item =>
          item.id === row.id
            ? { ...item, revoked: true }
            : item
        )
      );
    } catch (error) {
      setShareActionError(error.message);
    }
  }

  function startOver() {
    reset();
    navigate('/create');
  }

  function toggle(index) {
    setChecked(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  }

  function editableBriefMarkdown() {
    return `# ${briefTitle}

${briefOverview}

## Original client request
${request}

## Confirmed scope
${scopeText.split('\n').filter(Boolean).map(x => `- ${x}`).join('\n') || '- To be confirmed'}

## Deliverables checklist
${editableChecklist.map(x => `- [ ] ${x}`).join('\n') || '- To be confirmed'}`;
  }

  return (
    <article className="container results">
      <header className="results__header">
        <h1 className="page-title">{projectBrief.title || briefTitle}</h1>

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

      {/* 1. Website context */}
      <section className="result-section" id="website-context">
        <h2>Website context</h2>

        <div className="brief-doc">
          {websiteContext.businessType && (
            <p><strong>Business type:</strong> {websiteContext.businessType}</p>
          )}

          {websiteContext.domain && (
            <p><strong>Domain:</strong> {websiteContext.domain}</p>
          )}

          {websiteContext.purpose && (
            <p><strong>Purpose:</strong> {websiteContext.purpose}</p>
          )}

          {websiteAudience.length > 0 && (
            <>
              <h4>Target audience</h4>
              <ul>
                {websiteAudience.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </>
          )}

          {!websiteContext.businessType &&
            !websiteContext.domain &&
            !websiteContext.purpose &&
            websiteAudience.length === 0 && (
              <p className="empty">No website context was identified.</p>
            )}
        </div>
      </section>

      {/* 2. Client's request */}
      <section className="result-section" id="client-request">
        <h2>Client’s request</h2>
        <pre className="original__text">{request}</pre>
      </section>

      {/* 3. At a glance */}
      <section className="result-section" id="at-a-glance">
        <h2>At a glance</h2>

        <div className="review-counts">
          <span className="review-count review-count--confirmed">
            {confirmedRequirements.length} Confirmed
          </span>
          <span className="review-count review-count--unclear">
            {unclearRequirements.length} Unclear
          </span>
          <span className="review-count review-count--missing">
            {missingInformation.length} Missing
          </span>
        </div>

        <p>{summary || 'A summary was not returned by the analysis.'}</p>

        <p className="review-note">
          Confirmed requirements are distinguished from unclear points and missing information.
        </p>
      </section>

      {/* 4. Project complexity */}
      <section className="result-section" id="complexity">
        <h2>Project complexity</h2>

        {complexity ? (
          <div className={`complexity-card complexity-card--${complexity.level?.toLowerCase()}`}>
            <div className="complexity-card__header">
              <div>
                <span className="panel-kicker">COMPLEXITY LEVEL</span>
                <h3>{complexity.level}</h3>
              </div>

              <div className="complexity-card__score">
                <strong>{complexity.totalScore}</strong>
                <span>Total score</span>
              </div>
            </div>

            <p>{complexity.explanation}</p>

            <h4>Score breakdown</h4>

            <ul className="complexity-breakdown">
              <li><span>Deliverables</span><strong>{complexity.deliverablePoints} points</strong></li>
              <li><span>Technical requirements</span><strong>{complexity.technicalPoints} points</strong></li>
              <li><span>Integrations</span><strong>{complexity.integrationPoints} points</strong></li>
              <li><span>Unclear requirements</span><strong>{complexity.unclearPoints} points</strong></li>
            </ul>
          </div>
        ) : (
          <p className="empty">Project complexity was not calculated.</p>
        )}
      </section>

      {/* 5. Extracted project details */}
      <section className="result-section" id="extracted-details">
        <h2>Extracted project details</h2>

        {extractedItems.length ? (
          <div className="extracted-list">
            {extractedItems.map((item, i) => (
              <div className="extracted-item" key={`${item.category}-${i}`}>
                <div className="extracted-item__meta">
                  <strong>{(item.category || 'DETAIL').replaceAll('_', ' ')}</strong>
                  <span className={`tag tag--${(item.status || 'UNCLEAR').toLowerCase()}`}>
                    {item.status || 'UNCLEAR'}
                  </span>
                </div>

                <p>{item.text}</p>
                <Quote>{item.evidence}</Quote>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty">No structured project details were extracted.</p>
        )}
      </section>

      {/* 6. Confirmed requirements */}
      <section className="result-section result-section--confirmed" id="confirmed">
        <h2>Confirmed requirements</h2>

        {confirmedRequirements.length ? (
          <ul className="item-list">
            {confirmedRequirements.map((item, i) => (
              <li className="item" key={i}>
                <span className="tag tag--confirmed">Confirmed</span>
                <p className="item__text">{item.text}</p>
                <Quote>{item.evidence}</Quote>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No requirements could be confirmed from the request.</p>
        )}
      </section>

      {/* 7. Unclear requirements */}
      <section className="result-section result-section--unclear" id="unclear">
        <h2>Unclear requirements</h2>

        {unclearRequirements.length ? (
          <ul className="item-list">
            {unclearRequirements.map((item, i) => (
              <li className="item" key={i}>
                <span className="tag tag--unclear">Unclear</span>
                <p className="item__text">{item.text}</p>
                <Quote>{item.evidence}</Quote>
                <p className="item__note">{item.whyUnclear}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No unclear requirements found.</p>
        )}
      </section>

      {/* 8. Missing information */}
      <section className="result-section result-section--missing" id="missing">
        <h2>Missing information</h2>

        {missingInformation.length ? (
          <ul className="item-list">
            {missingInformation.map((item, i) => (
              <li className="item" key={i}>
                <span className="tag tag--missing">Missing</span>
                <p className="item__text">{item.topic}</p>
                <p className="item__note">{item.whyItMatters}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No missing information identified.</p>
        )}
      </section>

      {/* 9. Vague wording to clarify */}
      <section className="result-section result-section--unclear" id="vague-terms">
        <h2>Vague wording to clarify</h2>

        {vagueTerms.length ? (
          <ul className="item-list">
            {vagueTerms.map((item, i) => (
              <li className="item" key={i}>
                <p className="item__text">“{item.term}”</p>
                <Quote>{item.evidence}</Quote>
                <p className="item__note">{item.whyVague}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No vague wording was identified.</p>
        )}
      </section>

      {/* 10. Important decisions not settled */}
      <section className="result-section result-section--missing" id="unresolved-decisions">
        <h2>Important decisions not settled</h2>

        {unresolvedDecisions.length ? (
          <ul className="item-list">
            {unresolvedDecisions.map((item, i) => (
              <li className="item" key={i}>
                <p className="item__text">
                  {typeof item === 'string' ? item : item.text}
                </p>
                <span className="tag tag--missing">To be confirmed</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No unsettled decisions were identified.</p>
        )}
      </section>

      {/* 11. Project brief */}
      <section className="result-section result-section--brief" id="brief">
        <h2>Project brief</h2>

        <div className="brief-doc brief-doc--editable">
          <label>
            Brief title
            <input
              className="brief-edit-field"
              value={briefTitle}
              onChange={e => setBriefTitle(e.target.value)}
            />
          </label>

          <label>
            Overview
            <textarea
              className="brief-edit-field"
              rows={3}
              value={briefOverview}
              onChange={e => setBriefOverview(e.target.value)}
              placeholder="To be confirmed"
            />
          </label>

          <label>
            Confirmed scope
            <textarea
              className="brief-edit-field"
              rows={5}
              value={scopeText}
              onChange={e => setScopeText(e.target.value)}
              placeholder="To be confirmed"
            />
          </label>

          <h4>Unresolved fields</h4>

          {openItems.length ? (
            <ul>
              {openItems.map((x, i) => (
                <li key={i}>{x} — <strong>To be confirmed</strong></li>
              ))}
            </ul>
          ) : (
            <p className="empty">No unresolved fields were returned.</p>
          )}

          <p className="editable-hint">
            This brief is editable. It starts with confirmed details only; unresolved fields remain marked “To be confirmed”.
          </p>

          <CopyButton getText={() => editableBriefMarkdown()}>
            Copy editable brief
          </CopyButton>
        </div>
      </section>

      {/* 12. Suggested features */}
      <section className="result-section" id="suggested-features">
        <h2>Suggested features</h2>

        {suggestedFeatures.length ? (
          <ul className="item-list">
            {suggestedFeatures.map((item, i) => (
              <li className="item" key={i}>
                <p className="item__text">{item.feature}</p>
                <p className="item__note">{item.reason}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No additional features suggested.</p>
        )}
      </section>

      {/* 13. Deliverables checklist */}
      <section className="result-section" id="deliverables">
        <h2>Deliverables checklist</h2>

        {editableChecklist.length ? (
          <ul className="checklist">
            {editableChecklist.map((item, i) => (
              <li className="checklist__item" key={`${i}-${item}`}>
                <input
                  id={`deliverable-${i}`}
                  type="checkbox"
                  checked={Boolean(checked[i])}
                  onChange={() => toggle(i)}
                  aria-label={`Mark task complete: ${item}`}
                />
                <label htmlFor={`deliverable-${i}`}>
                  <span className="checklist__text">{item}</span>
                </label>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            No confirmed deliverables could be derived from this request yet.
          </p>
        )}
      </section>

      {/* 14. Questions to ask the client */}
      <section className="result-section" id="questions">
        <h2>Questions to ask the client</h2>

        {clarificationQuestions.length ? (
          <>
            <ol className="questions">
              {clarificationQuestions.map((item, i) => (
                <li className="questions__item" key={i}>
                  <p className="item__text">{item.question}</p>
                  <p className="item__note">
                    <span className={`tag tag--${(item.priority || 'MEDIUM').toLowerCase()}`}>
                      {priorityLabel(item.priority)} priority
                    </span>
                    {item.relatesTo && <span> About: {item.relatesTo}</span>}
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
        ) : (
          <p className="empty">No follow-up questions needed.</p>
        )}
      </section>

      {/* 15. Ready to share with your client */}
      <section className="result-section" id="ready-to-share">
        <h2>Ready to share with your client</h2>

        <p>
          Generate a secure review link so your client can review the project details and submit their preferences.
        </p>

        {shareError && (
          <div className="share-feedback share-feedback--error" role="alert">
            {shareError}
          </div>
        )}

        <div className="results__actions">
          <button
            type="button"
            className="button button--primary"
            onClick={shareWithClient}
            disabled={shareBusy}
          >
            {shareBusy ? 'Creating link…' : 'Create client review link'}
          </button>
        </div>

        {shareUrl && (
          <div className="share-panel" aria-live="polite">
            <p>
              The link opens this project’s client review page. Anyone who has the link can access it, so share it only with the intended client.
            </p>

            <div className="share-panel__link">
              <input
                aria-label="Client review link"
                readOnly
                value={shareUrl}
                onFocus={e => e.target.select()}
              />

              <button
                type="button"
                className="button button--primary"
                onClick={copyShareLink}
              >
                {copiedShare ? 'Copied!' : 'Copy link'}
              </button>
            </div>

            <small>
              The link expires in 30 days. You can generate a replacement link if needed.
            </small>
          </div>
        )}
      </section>

      {/* 16. Client feedback & decisions */}
      <section className="result-section" id="client-feedback">
        <h2>Client feedback &amp; decisions</h2>

        <p className="client-feedback-intro">
          Responses submitted through shared review links appear here. Each submission is saved as a new version and does not silently change the confirmed project scope.
        </p>

        {shareActionError && (
          <p className="share-feedback share-feedback--error">
            {shareActionError}
          </p>
        )}

        {shareRows.length ? (
          shareRows.map(row => (
            <article className="client-feedback-card" key={row.id}>
              <header>
                <div>
                  <strong>{row.projectTitle}</strong>
                  <small>
                    {(submissionsByShare[row.id] || []).length
                      ? `${submissionsByShare[row.id].length} response version(s)`
                      : 'Waiting for client response'}
                  </small>
                </div>

                <span
                  className={`client-feedback-status ${
                    row.revoked
                      ? 'is-off'
                      : row.locked
                        ? 'is-locked'
                        : 'is-open'
                  }`}
                >
                  {row.revoked
                    ? 'Link off'
                    : row.locked
                      ? 'Review locked'
                      : 'Open for feedback'}
                </span>
              </header>

              {(submissionsByShare[row.id] || []).length > 0 && (
                <div className="client-feedback-details">
                  {(submissionsByShare[row.id] || []).map(submission => {
                    let preferences = {};

                    try {
                      preferences = JSON.parse(
                        submission.clientPreferences || '{}'
                      );
                    } catch {
                      preferences = {};
                    }

                    return (
                      <div className="client-history-item" key={submission.id}>
                        <strong>
                          Client response · Version {submission.version}
                        </strong>

                        <small>
                          {submission.submittedAt
                            ? new Date(submission.submittedAt).toLocaleString()
                            : ''}
                        </small>

                        <p>
                          <b>Decision:</b> {submission.decision || 'Not provided'}
                        </p>

                        <p>
                          <b>Selected features:</b>{' '}
                          {(preferences.features || []).join(', ') || 'Not selected'}
                        </p>

                        <p>
                          <b>Visual direction:</b>{' '}
                          {preferences.palette || 'Not selected'} palette ·{' '}
                          {preferences.layout || 'Not selected'} layout ·{' '}
                          {preferences.font || 'Not selected'} font
                        </p>

                        <p>
                          <b>Sign-in:</b> {preferences.loginChoice || 'Not answered'} ·{' '}
                          <b>Logo:</b> {preferences.logoChoice || 'Not answered'}
                        </p>

                        <p>
                          <b>Payment methods:</b>{' '}
                          {submission.paymentMethods || 'Not selected'}
                        </p>

                        {submission.comments && (
                          <blockquote>{submission.comments}</blockquote>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="client-feedback-actions">
                <button
                  type="button"
                  onClick={() => toggleReviewLock(row)}
                  disabled={row.revoked}
                >
                  {row.locked ? 'Reopen review' : 'Lock final preferences'}
                </button>

                {!row.revoked && (
                  <button
                    type="button"
                    onClick={() => turnOffReviewLink(row)}
                  >
                    Turn link off
                  </button>
                )}
              </div>
            </article>
          ))
        ) : (
          <p className="empty">
            No client feedback has been received for this project yet. Share the review link to collect decisions here.
          </p>
        )}
      </section>

      {/* 17–18. Risk radar and acceptance criteria */}
      <ProjectCommandCenter
        brief={brief}
        request={request}
        title={briefTitle}
      />
    </article>
  );
}
