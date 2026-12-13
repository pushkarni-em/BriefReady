const PRIORITY_LABEL = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };

export function priorityLabel(priority) {
  return PRIORITY_LABEL[priority] || 'Medium';
}

function bullets(items) {
  return items.map((item) => `- ${item}`).join('\n');
}

// The full brief as Markdown, ready to paste into a doc, ticket or email.
export function briefToMarkdown(brief) {
  const { projectBrief } = brief;
  const parts = [`# ${projectBrief.title}`];

  if (projectBrief.overview) parts.push(projectBrief.overview);

  parts.push(
    '## Confirmed requirements',
    brief.confirmedRequirements.length
      ? bullets(brief.confirmedRequirements.map((r) => r.text))
      : 'None confirmed yet.'
  );

  parts.push(
    '## Unclear requirements',
    brief.unclearRequirements.length
      ? bullets(
          brief.unclearRequirements.map((r) =>
            r.whyUnclear ? `${r.text} (${r.whyUnclear})` : r.text
          )
        )
      : 'None.'
  );

  parts.push(
    '## Missing information',
    brief.missingInformation.length
      ? bullets(
          brief.missingInformation.map((m) =>
            m.whyItMatters ? `${m.topic}: ${m.whyItMatters}` : m.topic
          )
        )
      : 'None.'
  );

  if (brief.deliverablesChecklist.length) {
    parts.push(
      '## Deliverables checklist',
      brief.deliverablesChecklist
        .map(
          (d) =>
            `- [ ] ${d.item}${d.status === 'CONFIRMED' ? '' : ' (needs clarification)'}`
        )
        .join('\n')
    );
  }

  if (brief.clarificationQuestions.length) {
    parts.push(
      '## Clarification questions',
      brief.clarificationQuestions.map((q, i) => `${i + 1}. ${q.question}`).join('\n')
    );
  }

  return parts.join('\n\n') + '\n';
}

// Only the questions, written as a message the freelancer can send to the client.
export function questionsToMessage(brief) {
  const questions = brief.clarificationQuestions;
  if (!questions.length) return '';
  const lines = questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n');
  return `Hi,\n\nThanks for the details. Before I start, could you help me with a few questions?\n\n${lines}\n\nThanks!\n`;
}
