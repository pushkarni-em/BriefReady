import { SAMPLE_MISSING, SAMPLE_SEGMENTS } from '../data/sampleRequest.js';

const KIND_LABEL = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
};

// The hero demo: a vague client message with each phrase sorted the way BriefReady sorts it.
// Marks sweep in once on load (CSS only; skipped for reduced motion).
export default function MarkedMessage() {
  let markIndex = 0;

  return (
    <figure className="marked" aria-label="Example of a client message sorted by BriefReady">
      <div className="marked__bar">
        <span className="marked__from">From: the bakery owner</span>
        <span className="marked__subject">Subject: Website for our shop</span>
      </div>

      <p className="marked__body">
        {SAMPLE_SEGMENTS.map((segment, index) => {
          if (!segment.kind) return <span key={index}>{segment.text}</span>;
          const delay = markIndex++ * 140;
          return (
            <mark
              key={index}
              className={`mark mark--${segment.kind}`}
              style={{ '--mark-delay': `${420 + delay}ms` }}
            >
              {segment.text}
              <span className="visually-hidden"> ({KIND_LABEL[segment.kind]})</span>
            </mark>
          );
        })}
      </p>

      <figcaption className="marked__legend">
        <p className="marked__key">
          <span className="swatch swatch--confirmed" aria-hidden="true" />
          Confirmed: the client said it clearly.
        </p>
        <p className="marked__key">
          <span className="swatch swatch--unclear" aria-hidden="true" />
          Unclear: mentioned, but open to more than one reading.
        </p>
        <div className="marked__key marked__key--missing">
          <span className="swatch swatch--missing" aria-hidden="true" />
          <div>
            Missing: never mentioned.
            <ul className="marked__missing">
              {SAMPLE_MISSING.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </figcaption>
    </figure>
  );
}
