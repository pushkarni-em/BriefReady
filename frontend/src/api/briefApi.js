// All AI work happens on the Spring Boot backend. The browser never sees the Gemini key.
// In development Vite proxies /api to http://localhost:8080.
// For production, set VITE_API_BASE_URL (for example https://api.example.com) at build time.
import { apiFetch } from './authApi.js';

const TIMEOUT_MS = 70000;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function analyzeRequest(clientRequest) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response;
  try {
    response = await apiFetch('/api/briefs/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientRequest }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ApiError('The analysis took too long. Try again, or shorten the message.', 0);
    }
    throw new ApiError(
      'Could not reach the BriefReady server. Check that the backend is running, then try again.',
      0
    );
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON body; handled below.
  }

  if (!response.ok) {
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      (data && typeof data.detail === 'string' && data.detail) ||
      'The analysis failed. Try again in a moment.';
    throw new ApiError(message, response.status);
  }

  if (!data || typeof data !== 'object') {
    throw new ApiError('The server sent a response BriefReady could not read. Try again.', response.status);
  }

  return normalizeBrief(data);
}


// Guards the UI against missing fields so a partial response never crashes a page.
function normalizeBrief(data) {
  const list = (value) => (Array.isArray(value) ? value : []);
  const brief = data.projectBrief || {};
  const context = data.websiteContext || {};

  return {
    summary: data.summary || '',

    // Website identification and business context
    websiteContext: {
      domain: context.domain || '',
      businessType: context.businessType || '',
      purpose: context.purpose || '',
      targetAudience: list(context.targetAudience),
    },

    // Contextual recommendations, not confirmed requirements
    suggestedFeatures: list(data.suggestedFeatures),

    confirmedRequirements: list(data.confirmedRequirements),
    unclearRequirements: list(data.unclearRequirements),
    missingInformation: list(data.missingInformation),

    projectBrief: {
      title: brief.title || 'Untitled project',
      overview: brief.overview || '',
      confirmedScope: list(brief.confirmedScope),
      openItems: list(brief.openItems),
    },

    deliverablesChecklist: list(data.deliverablesChecklist),
    clarificationQuestions: list(data.clarificationQuestions),
    extractedItems: list(data.extractedItems),
    vagueTerms: list(data.vagueTerms),
    unresolvedDecisions: list(data.unresolvedDecisions),
    complexity: data.complexity && typeof data.complexity === 'object'
  ? data.complexity
  : null,
  };
}