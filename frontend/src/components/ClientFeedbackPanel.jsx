
import { useEffect, useState } from 'react';
import {
  getMyShares,
  getSubmissions,
  updateShareLock,
  revokeShare,
} from '../api/shareApi.js';

function parsePreferences(value) {
  if (!value) return {};

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function formatDate(value) {
  if (!value) return 'Date unavailable';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleString();
}

function paymentList(value) {
  if (!value) return [];

  if (Array.isArray(value)) return value;

  return String(value)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function ResponseDetails({ submission }) {
  const preferences = parsePreferences(
    submission.clientPreferences
  );

  const methods = paymentList(submission.paymentMethods);

  return (
    <div className="client-feedback-details">
      <div className="client-feedback-decision">
        <span>Client decision</span>
        <strong>
          {(submission.decision || 'Not provided')
            .replaceAll('_', ' ')}
        </strong>
      </div>

      {preferences.features?.length > 0 && (
        <p>
          <strong>Selected features:</strong>{' '}
          {preferences.features.join(', ')}
        </p>
      )}

      <p>
        <strong>Colour palette:</strong>{' '}
        {preferences.palette || 'Not selected'}
      </p>

      <p>
        <strong>Homepage layout:</strong>{' '}
        {preferences.layout || 'Not selected'}
      </p>

      <p>
        <strong>Font preference:</strong>{' '}
        {preferences.font || 'Not selected'}
      </p>

      <p>
        <strong>Sign-in preference:</strong>{' '}
        {preferences.loginChoice || 'Not answered'}
      </p>

      <p>
        <strong>Logo preference:</strong>{' '}
        {preferences.logoChoice || 'Not answered'}
      </p>

      {methods.length > 0 && (
        <p>
          <strong>Payment methods:</strong>{' '}
          {methods.join(', ')}
        </p>
      )}

      {submission.comments && (
        <div className="client-feedback-comment">
          <strong>Additional comments</strong>
          <blockquote>{submission.comments}</blockquote>
        </div>
      )}

      <small>
        Submitted: {formatDate(submission.submittedAt)}
      </small>
    </div>
  );
}

export default function ClientFeedbackPanel() {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [expandedHistory, setExpandedHistory] = useState({});
  const [processingId, setProcessingId] = useState(null);

  async function loadFeedback() {
    setLoading(true);
    setError('');

    try {
      const shareList = await getMyShares();

      const rows = await Promise.all(
        (shareList || []).map(async share => {
          try {
            const submissions = await getSubmissions(share.id);

            return {
              ...share,
              submissions: submissions || [],
            };
          } catch (err) {
            return {
              ...share,
              submissions: [],
              submissionError:
                err.message || 'Could not load responses.',
            };
          }
        })
      );

      setShares(rows);
    } catch (err) {
      setError(
        err.message || 'Could not load client feedback.'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeedback();
  }, []);

  async function handleLockToggle(share) {
    setActionError('');
    setProcessingId(share.id);

    try {
      await updateShareLock(share.id, !share.locked);

      setShares(current =>
        current.map(item =>
          item.id === share.id
            ? { ...item, locked: !share.locked }
            : item
        )
      );
    } catch (err) {
      setActionError(
        err.message || 'Could not update the review link.'
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRevoke(share) {
    const confirmed = window.confirm(
      `Are you sure you want to turn off the review link for "${share.projectTitle}"? The client will no longer be able to access it.`
    );

    if (!confirmed) return;

    setActionError('');
    setProcessingId(share.id);

    try {
      await revokeShare(share.id);

      setShares(current =>
        current.map(item =>
          item.id === share.id
            ? { ...item, revoked: true }
            : item
        )
      );
    } catch (err) {
      setActionError(
        err.message || 'Could not turn off the review link.'
      );
    } finally {
      setProcessingId(null);
    }
  }

  function toggleHistory(shareId) {
    setExpandedHistory(current => ({
      ...current,
      [shareId]: !current[shareId],
    }));
  }

  if (loading) {
    return (
      <section className="result-section" id="client-feedback">
        <h2>Client feedback &amp; decisions</h2>
        <p className="empty">Loading client responses...</p>
      </section>
    );
  }

  return (
    <section className="result-section" id="client-feedback">
      <div className="client-feedback-heading">
        <div>
          <h2>Client feedback &amp; decisions</h2>
          <p className="result-section__hint">
            Review the decisions and preferences submitted by
            clients through your sharing links.
          </p>
        </div>

        <button
          type="button"
          className="button button--secondary"
          onClick={loadFeedback}
          disabled={loading}
        >
          Refresh responses
        </button>
      </div>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      {actionError && (
        <p className="error-message" role="alert">
          {actionError}
        </p>
      )}

      {!error && shares.length === 0 && (
        <p className="empty">
          You haven't created any client sharing links yet.
        </p>
      )}

      {shares.map(share => {
        const submissions = share.submissions || [];
        const latestResponse = submissions[0];

        const expired =
          share.expiresAt &&
          new Date(share.expiresAt).getTime() < Date.now();

        const status = share.revoked
          ? 'Link turned off'
          : expired
            ? 'Expired'
            : share.locked
              ? 'Review locked'
              : 'Open for feedback';

        return (
          <article
            className="client-feedback-card"
            key={share.id}
          >
            <header className="client-feedback-card__header">
              <div>
                <h3>{share.projectTitle}</h3>

                <p>
                  {submissions.length}{' '}
                  {submissions.length === 1
                    ? 'response'
                    : 'responses'}
                </p>
              </div>

              <span
                className={`client-feedback-status ${
                  share.revoked || expired
                    ? 'is-off'
                    : share.locked
                      ? 'is-locked'
                      : 'is-open'
                }`}
              >
                {status}
              </span>
            </header>

            {share.submissionError && (
              <p className="error-message">
                {share.submissionError}
              </p>
            )}

            {latestResponse ? (
              <>
                <div className="client-feedback-version">
                  Latest response · Version{' '}
                  {latestResponse.version}
                </div>

                <ResponseDetails
                  submission={latestResponse}
                />
              </>
            ) : (
              <p className="empty">
                Waiting for the client to submit their response.
              </p>
            )}

            {submissions.length > 1 && (
              <button
                type="button"
                className="client-history-toggle"
                onClick={() => toggleHistory(share.id)}
              >
                {expandedHistory[share.id]
                  ? 'Hide previous responses'
                  : `View previous responses (${submissions.length - 1})`}
              </button>
            )}

            {expandedHistory[share.id] &&
              submissions.slice(1).map(submission => (
                <div
                  className="client-history-item"
                  key={submission.id}
                >
                  <h4>Version {submission.version}</h4>

                  <ResponseDetails
                    submission={submission}
                  />
                </div>
              ))}

            <div className="client-feedback-actions">
              {!share.revoked && !expired && (
                <button
                  type="button"
                  onClick={() => handleLockToggle(share)}
                  disabled={processingId === share.id}
                >
                  {share.locked
                    ? 'Reopen review'
                    : 'Lock review'}
                </button>
              )}

              {!share.revoked && (
                <button
                  type="button"
                  className="client-feedback-actions__danger"
                  onClick={() => handleRevoke(share)}
                  disabled={processingId === share.id}
                >
                  Turn off link
                </button>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
