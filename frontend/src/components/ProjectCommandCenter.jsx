import { useMemo, useState } from 'react';
import '../styles/command-center.css';

const safe = value => String(value || '').trim();

export default function ProjectCommandCenter({ brief }) {
  const scope = useMemo(() => {
    const values = [
      ...(brief?.projectBrief?.confirmedScope || []),
      ...(brief?.confirmedRequirements || []).map(item => item?.text),
      ...(brief?.deliverablesChecklist || [])
        .filter(item => String(item?.status || '').toUpperCase() === 'CONFIRMED')
        .map(item => item?.item)
    ].map(safe).filter(Boolean);
    return [...new Map(values.map(item => [item.toLowerCase(), item])).values()];
  }, [brief]);

  const [criteria, setCriteria] = useState({});
  const risks = [
    ...(brief?.missingInformation || []).map(item => ({
      label: safe(item?.topic) || 'Missing information',
      why: safe(item?.whyItMatters), level: 'High'
    })),
    ...(brief?.unclearRequirements || []).map(item => ({
      label: safe(item?.text) || 'Unclear requirement',
      why: safe(item?.whyUnclear), level: 'Medium'
    })),
    ...(brief?.projectBrief?.openItems || []).map(item => ({
      label: safe(item), why: 'This decision is still open.', level: 'Medium'
    }))
  ].filter(item => item.label);

  function toggleCriterion(index) {
    setCriteria(current => ({ ...current, [index]: !current[index] }));
  }

  return (
    <section className="command-center" aria-label="Risk radar and acceptance criteria">
      <div className="cc-grid">
        <section className="cc-card">
          <span className="panel-kicker">RISK RADAR</span>
          <h2>RISK RADAR</h2>
          <p className="cc-subtext">Items that should be clarified or resolved before development.</p>
          {risks.length ? (
            <ul className="cc-risk-list">
              {risks.map((risk, index) => (
                <li key={`${risk.label}-${index}`}>
                  <span className={`cc-risk-dot cc-risk-${risk.level.toLowerCase()}`} />
                  <div><strong>{risk.label}</strong><small>{risk.why || 'Clarify this item with the client.'}</small><em>{risk.level} attention</em></div>
                </li>
              ))}
            </ul>
          ) : <p className="cc-empty">No open risk signals were identified. Validate the scope with the client before starting.</p>}
        </section>

        <section className="cc-card">
          <span className="panel-kicker">DEFINITION OF DONE</span>
          <h2>Acceptance criteria</h2>
          <p className="cc-subtext">Use these checks to confirm that the agreed scope has been delivered.</p>
          {scope.length ? (
            <ul className="cc-criteria">
              {scope.map((item, index) => (
                <li key={`${index}-${item}`}>
                  <label>
                    <input type="checkbox" checked={Boolean(criteria[index])} onChange={() => toggleCriterion(index)} />
                    <span><strong>{item}</strong><small>Feature is implemented, reviewed and behaves as agreed.</small></span>
                  </label>
                </li>
              ))}
            </ul>
          ) : <p className="cc-empty">Acceptance checks appear when confirmed scope is available.</p>}
        </section>
      </div>
    </section>
  );
}
