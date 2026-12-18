// Persisted browser data can be stale or malformed after an earlier deployment.
export function readSession() {
  try {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    return token && user && typeof user === 'object' && !Array.isArray(user) ? { user, role } : { user: null, role: null };
  } catch {
    return { user: null, role: null };
  }
}

export function clearSession() {
  ['token', 'user', 'userRole'].forEach(key => localStorage.removeItem(key));
}
