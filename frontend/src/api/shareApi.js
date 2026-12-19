
import { apiFetch, responseMessage } from './authApi.js';

// Create a new client-sharing link
export async function createShare({
  projectTitle,
  projectHistoryId,
  projectData
}) {
  const response = await apiFetch('/api/share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      projectTitle,
      projectHistoryId,
      projectData
    }),
  });

  return responseMessage(response, 'Could not create the sharing link.');
}

// Get all sharing links created by the logged-in developer
export async function getMyShares() {
  const response = await apiFetch('/api/share');

  return responseMessage(response, 'Could not load your sharing links.');
}

// Get all feedback submissions for a particular sharing link
export async function getSubmissions(shareId) {
  const response = await apiFetch(
    `/api/share/${encodeURIComponent(shareId)}/submissions`
  );

  return responseMessage(response, 'Could not load client submissions.');
}

// Lock or unlock a sharing link
export async function updateShareLock(shareId, locked) {
  const response = await apiFetch(
    `/api/share/${encodeURIComponent(shareId)}/lock`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locked }),
    }
  );

  return responseMessage(response, 'Could not update the sharing link.');
}

// Revoke a sharing link
export async function revokeShare(shareId) {
  const response = await apiFetch(
    `/api/share/${encodeURIComponent(shareId)}`,
    {
      method: 'DELETE',
    }
  );

  return responseMessage(response, 'Could not revoke the sharing link.');
}
