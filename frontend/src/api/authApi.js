const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function getCsrfToken() {
  const response = await fetch(`${API_BASE}/api/auth/csrf`, { credentials: 'include' });
  if (!response.ok) throw new Error('Could not initialise a secure session. Refresh and try again.');
  const data = await response.json();
  return data.token;
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers || {});
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const token = await getCsrfToken();
    headers.set('X-XSRF-TOKEN', token);
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });
  return response;
}

export async function responseMessage(response, fallback) {
  let data = null;
  try { data = await response.json(); } catch { /* response may be empty */ }
  if (!response.ok) {
    const message = data?.detail || data?.message || fallback;
    throw new Error(message);
  }
  return data;
}

export async function registerAccount({ name, email, password }) {
  const response = await apiFetch('/api/auth/register', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  return responseMessage(response, 'Could not create your account.');
}

export async function loginAccount({ email, password }) {
  const response = await apiFetch('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return responseMessage(response, 'Email or password is incorrect.');
}

export async function getCurrentUser() {
  const response = await apiFetch('/api/auth/me');
  if (response.status === 401) return null;
  return responseMessage(response, 'Could not verify your login.');
}

export async function logoutAccount() {
  const response = await apiFetch('/api/auth/logout', { method: 'POST' });
  return responseMessage(response, 'Could not log out.');
}

export async function resendVerification(email) {
  const r = await apiFetch('/api/auth/resend-verification', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
  return responseMessage(r,'Could not resend the verification email.');
}
export async function verifyEmail(token) {
  const r = await apiFetch('/api/auth/verify-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
  return responseMessage(r,'This verification link is invalid or has expired.');
}
export async function forgotPassword(email) {
  const r = await apiFetch('/api/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
  return responseMessage(r,'Could not process your request.');
}
export async function resetPassword(token,password) {
  const r = await apiFetch('/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,password})});
  return responseMessage(r,'Could not reset your password.');
}
