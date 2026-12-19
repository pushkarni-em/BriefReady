import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { apiFetch, responseMessage } from '../api/authApi.js';
import '../styles/client-review.css';

const palettes = [
  {
    id: 'ocean',
    name: 'Calm ocean',
    colors: ['#16324f', '#287271', '#e0fbfc', '#ffffff'],
  },
  {
    id: 'earth',
    name: 'Warm & natural',
    colors: ['#514236', '#9c6644', '#e6ccb2', '#fffaf3'],
  },
  {
    id: 'violet',
    name: 'Modern violet',
    colors: ['#302b63', '#6c63ff', '#c8b6ff', '#fbfaff'],
  },
  {
    id: 'mono',
    name: 'Clean monochrome',
    colors: ['#171717', '#525252', '#d4d4d4', '#ffffff'],
  },
  {
    id: 'fresh',
    name: 'Fresh & bright',
    colors: ['#14532d', '#65a30d', '#ecfccb', '#ffffff'],
  },
];

const layouts = [
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'A clear introduction, featured content and simple navigation.',
  },
  {
    id: 'visual',
    name: 'Visual first',
    description: 'Large images and bold sections take the lead.',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'A quiet layout with plenty of space and focused content.',
  },
];

const fonts = [
  'Clean & modern',
  'Friendly & rounded',
  'Classic & elegant',
];

const payments = [
  'UPI',
  'Credit / debit cards',
  'Net banking',
  'Cash on delivery',
  'Wallets',
];

const defaultFeatures = [
  'Contact form',
  'Photo / image gallery',
  'Customer reviews',
  'Live chat support',
  'Wishlist / save for later',
  'Order tracking',
];

const decisions = [
  ['PROCEED', 'Proceed'],
  ['REQUEST_CHANGES', 'Request changes'],
  ['ON_HOLD', 'Put on hold'],
  ['REJECT', 'Reject'],
];

// Safely displays both normal text and structured project items.
function renderListItem(value) {
  if (typeof value === 'string' || typeof value === 'number') {
    return value;
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return (
      <>
        <strong>
          {value.item || value.name || value.title || 'Item'}
        </strong>

        {value.status && (
          <span> — {value.status}</span>
        )}

        {value.evidence && (
          <small style={{ display: 'block', marginTop: '4px' }}>
            Evidence: {value.evidence}
          </small>
        )}
      </>
    );
  }

  return '';
}

function ToggleCard({ title, description, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      className={`client-option ${checked ? 'is-selected' : ''}`}
      disabled={disabled}
      onClick={onChange}
      aria-pressed={checked}
    >
      <span className="client-option__check">
        {checked ? '✓' : '+'}
      </span>

      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
    </button>
  );
}

export default function PublicSharePage() {
  const { token } = useParams();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');

  const [decision, setDecision] = useState('PROCEED');
  const [features, setFeatures] = useState([]);
  const [palette, setPalette] = useState('ocean');
  const [layout, setLayout] = useState('balanced');
  const [font, setFont] = useState(fonts[0]);
  const [loginChoice, setLoginChoice] = useState('not-sure');
  const [logoChoice, setLogoChoice] = useState('need-help');
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [comments, setComments] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [savedVersion, setSavedVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProject() {
      setLoading(true);
      setError('');

      try {
        const response = await apiFetch(
          `/api/share/public/${encodeURIComponent(token)}`
        );

        const data = await responseMessage(
          response,
          'Could not load this project. The link may be invalid or expired.'
        );

        let projectData;

        try {
          projectData = JSON.parse(data.projectData);
        } catch {
          throw new Error(
            'The shared project information could not be read.'
          );
        }

        if (!cancelled) {
          setProject({
            ...data,
            details: projectData,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Could not load this project.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProject();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const details = project?.details || {};
  const projectBrief = details.projectBrief || {};

  const selectedPalette = useMemo(
    () => palettes.find(item => item.id === palette) || palettes[0],
    [palette]
  );

  const featureOptions = useMemo(() => {
    const suppliedFeatures = Array.isArray(details.featureOptions)
      ? details.featureOptions
      : [];

    const names = suppliedFeatures
      .map(item =>
        typeof item === 'string' ? item : item?.name
      )
      .filter(Boolean);

    return [...new Set([...names, ...defaultFeatures])];
  }, [details.featureOptions]);

  function toggleSelection(list, setList, item) {
    setList(previous =>
      previous.includes(item)
        ? previous.filter(value => value !== item)
        : [...previous, item]
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitting(true);
    setSubmitError('');

    try {
      const clientPreferences = {
        features,
        palette,
        layout,
        font,
        loginChoice,
        logoChoice,
      };

      const response = await apiFetch(
        `/api/share/public/${encodeURIComponent(token)}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            decision,
            paymentMethods: paymentMethods.join(','),
            comments: comments.trim(),
            clientPreferences: JSON.stringify(clientPreferences),
          }),
        }
      );

      const result = await responseMessage(
        response,
        'Could not submit your response. Please try again.'
      );

      setSavedVersion(result.version || 0);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err.message || 'Could not submit your response.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="client-review-shell">
        <div className="client-loading">
          Opening your project review...
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="client-review-shell">
        <section className="client-unavailable">
          <div className="client-brand">BriefReady</div>
          <h1>Project unavailable</h1>
          <p>{error}</p>
          <p>
            Ask the developer to send you a fresh link if you think
            this is a mistake.
          </p>
        </section>
      </main>
    );
  }

  if (!project) return null;

  if (submitted) {
    return (
      <main className="client-review-shell">
        <section className="client-unavailable">
          <div className="client-brand">BriefReady</div>
          <h1>Response submitted successfully!</h1>
          <p>
            Thank you for reviewing the project. Your response
            has been sent to the developer.
          </p>
          {savedVersion > 0 && (
            <p>Your response version: {savedVersion}</p>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="client-review-shell">
      <header className="client-topbar">
        <span className="client-brand">
          BriefReady <span>/ CLIENT REVIEW</span>
        </span>
        <span className="client-private-pill">
          Private project link
        </span>
      </header>

      <div className="client-hero">
        <div className="client-eyebrow">
          YOUR PROJECT · REVIEW & PREFERENCES
        </div>

        <h1>{project.projectTitle || 'Your project'}</h1>

        <p>
          {details.summary ||
            'Your developer has prepared this project review so you can share what you have in mind.'}
        </p>

        <div className="client-progress-note">
          Your preferences help the developer understand what matters
          most to you.
        </div>
      </div>

      <form className="client-form" onSubmit={handleSubmit}>
        <section className="client-section">
          <div className="client-section__heading">
            <span>01</span>
            <div>
              <h2>What should your website include?</h2>
              <p>
                Select the features that sound useful. You can choose
                more than one.
              </p>
            </div>
          </div>

          <div className="client-options-grid">
            {featureOptions.map(name => (
              <ToggleCard
                key={name}
                title={name}
                description="Let the developer know if you would like this."
                checked={features.includes(name)}
                onChange={() =>
                  toggleSelection(features, setFeatures, name)
                }
              />
            ))}
          </div>
        </section>

        <section className="client-section">
          <div className="client-section__heading">
            <span>02</span>
            <div>
              <h2>Choose the look and feel</h2>
              <p>
                There is no technical knowledge needed. Pick the
                style closest to what you imagine.
              </p>
            </div>
          </div>

          <h3 className="client-subheading">Colour direction</h3>

          <div className="palette-grid">
            {palettes.map(item => (
              <button
                type="button"
                key={item.id}
                className={`palette-card ${
                  palette === item.id ? 'is-selected' : ''
                }`}
                onClick={() => setPalette(item.id)}
              >
                <span className="palette-swatches">
                  {item.colors.map(color => (
                    <i
                      key={color}
                      style={{ background: color }}
                    />
                  ))}
                </span>

                <strong>{item.name}</strong>

                {palette === item.id && <small>Selected</small>}
              </button>
            ))}
          </div>

          <div className="preview-wrap">
            <div className="preview-label">
              A QUICK COLOUR PREVIEW
            </div>

            <div
              className="mini-site"
              style={{
                '--preview-primary': selectedPalette.colors[0],
                '--preview-accent': selectedPalette.colors[1],
                '--preview-soft': selectedPalette.colors[2],
                '--preview-bg': selectedPalette.colors[3],
              }}
            >
              <div className="mini-site__nav">
                <b>YOUR BRAND</b>
                <span>Home　 About　 Contact</span>
                <i />
              </div>

              <div className={`mini-site__body mini-site__body--${layout}`}>
                <div>
                  <small>WELCOME</small>
                  <h4>
                    Your idea,
                    <br />
                    beautifully brought to life.
                  </h4>
                  <p>
                    A simple preview of your chosen direction.
                  </p>
                  <button type="button" tabIndex={-1}>
                    Explore more
                  </button>
                </div>

                <div className="mini-site__image">
                  <span>✦</span>
                </div>
              </div>
            </div>
          </div>

          <h3 className="client-subheading">Homepage layout</h3>

          <div className="layout-grid">
            {layouts.map(item => (
              <button
                type="button"
                key={item.id}
                className={`layout-card ${
                  layout === item.id ? 'is-selected' : ''
                }`}
                onClick={() => setLayout(item.id)}
              >
                <span className={`layout-sketch layout-sketch--${item.id}`}>
                  <i />
                  <i />
                  <i />
                  <i />
                </span>

                <strong>{item.name}</strong>
                <small>{item.description}</small>
              </button>
            ))}
          </div>

          <h3 className="client-subheading">Font personality</h3>

          <div className="font-choices">
            {fonts.map(item => (
              <button
                type="button"
                key={item}
                className={font === item ? 'is-selected' : ''}
                onClick={() => setFont(item)}
              >
                {item}
                <span>
                  {item === 'Friendly & rounded'
                    ? 'Aa'
                    : item === 'Classic & elegant'
                      ? 'Ag'
                      : 'Ab'}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="client-section">
          <div className="client-section__heading">
            <span>03</span>
            <div>
              <h2>A few project preferences</h2>
              <p>
                These answers help the developer plan the right
                experience.
              </p>
            </div>
          </div>

          <div className="client-question">
            <h3>Should visitors be able to sign in?</h3>
            <p>
              For example, to save their details, view orders or
              access a personal account.
            </p>

            <div className="choice-row">
              {[
                ['yes', 'Yes'],
                ['no', 'No'],
                ['not-sure', "I'm not sure yet"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={
                    loginChoice === value ? 'is-selected' : ''
                  }
                  onClick={() => setLoginChoice(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="client-question">
            <h3>Do you already have a logo?</h3>

            <div className="choice-row">
              {[
                ['have-one', 'Yes, I have one'],
                ['need-help', 'I need help creating one'],
                ['later', "I'll share it later"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={
                    logoChoice === value ? 'is-selected' : ''
                  }
                  onClick={() => setLogoChoice(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="client-question">
            <h3>
              Which payment methods should customers be able to use?
            </h3>
            <p>
              Choose all that apply. You can also leave this undecided.
            </p>

            <div className="payment-grid">
              {payments.map(item => (
                <ToggleCard
                  key={item}
                  title={item}
                  description="Payment preference"
                  checked={paymentMethods.includes(item)}
                  onChange={() =>
                    toggleSelection(
                      paymentMethods,
                      setPaymentMethods,
                      item
                    )
                  }
                />
              ))}
            </div>
          </div>
        </section>

        <section className="client-section">
          <div className="client-section__heading">
            <span>04</span>
            <div>
              <h2>Project details</h2>
              <p>
                Review the information your developer has prepared.
              </p>
            </div>
          </div>

          <div className="client-question">
            <h3>Project overview</h3>

            <h4>
              {projectBrief.title || project.projectTitle}
            </h4>

            <p>
              {projectBrief.overview ||
                details.summary ||
                'No overview provided.'}
            </p>

            {details.websiteContext?.businessType && (
              <p>
                <strong>Business type:</strong>{' '}
                {details.websiteContext.businessType}
              </p>
            )}

            {details.websiteContext?.purpose && (
              <p>
                <strong>Purpose:</strong>{' '}
                {details.websiteContext.purpose}
              </p>
            )}
          </div>

          <div className="client-question">
            <h3>Confirmed project scope</h3>

            {projectBrief.confirmedScope?.length ? (
              <ul className="item-list">
                {projectBrief.confirmedScope.map((item, index) => (
                  <li key={index}>{renderListItem(item)}</li>
                ))}
              </ul>
            ) : (
              <p>No confirmed scope has been provided.</p>
            )}
          </div>

          <div className="client-question">
            <h3>Deliverables</h3>

            {details.deliverablesChecklist?.length ? (
              <ul className="item-list">
                {details.deliverablesChecklist.map((item, index) => (
                  <li key={index}>{renderListItem(item)}</li>
                ))}
              </ul>
            ) : (
              <p>No deliverables have been listed.</p>
            )}
          </div>

          <div className="client-question">
            <h3>Unresolved items</h3>

            {projectBrief.openItems?.length ? (
              <ul className="item-list">
                {projectBrief.openItems.map((item, index) => (
                  <li key={index}>
                    {renderListItem(item)} — To be confirmed
                  </li>
                ))}
              </ul>
            ) : (
              <p>No unresolved items listed.</p>
            )}
          </div>
        </section>

        <section className="client-section">
          <div className="client-section__heading">
            <span>05</span>
            <div>
              <h2>Your decision and feedback</h2>
              <p>
                Tell the developer whether you are happy with the
                proposed project.
              </p>
            </div>
          </div>

          <div className="client-question">
            <h3>Project decision</h3>

            <div className="choice-row">
              {decisions.map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={
                    decision === value ? 'is-selected' : ''
                  }
                  onClick={() => setDecision(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="client-question">
            <h3>Anything else on your mind?</h3>
            <p>
              Share examples, expectations or details you don't want
              the developer to miss.
            </p>

            <textarea
              className="client-notes"
              rows={5}
              maxLength={5000}
              value={comments}
              onChange={event => setComments(event.target.value)}
              placeholder="For example: I like the layout of... I want the website to feel... Please make sure it includes..."
            />

            <div className="client-char-count">
              {comments.length}/5000
            </div>
          </div>
        </section>

        {submitError && (
          <div className="client-error" role="alert">
            {submitError}
          </div>
        )}

        <footer className="client-submit">
          <div>
            <strong>Your choices are not a final contract.</strong>
            <p>
              Your developer will review your preferences and confirm
              what can be included.
            </p>
          </div>

          <button
            className="client-submit-button"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Sending...' : 'Send response to developer'}
            <span>→</span>
          </button>
        </footer>
      </form>

      <footer className="client-footer">
        <span>
          Prepared with <strong>BriefReady</strong>
        </span>
        <span>Only this project is shared with you.</span>
      </footer>
    </main>
  );
}