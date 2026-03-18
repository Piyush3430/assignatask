const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

export async function api(url, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  };
  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || res.statusText || 'Request failed');
  return data;
}

export const auth = {
  login: (email, password) => api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => api('/auth/me')
};

export const users = {
  list: (role) => api(role ? `/users?role=${role}` : '/users'),
  developers: () => api('/users/developers'),
  testers: () => api('/users/testers'),
  add: (body) => api('/users', { method: 'POST', body: JSON.stringify(body) })
};

export const tasks = {
  list: () => api('/tasks'),
  stats: () => api('/tasks/stats'),
  get: (id) => api(`/tasks/${id}`),
  create: (body) => api('/tasks', { method: 'POST', body: JSON.stringify(body) }),
  update: (id, body) => api(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  recalcProgress: (id) => api(`/tasks/${id}/recalc-progress`, { method: 'POST' })
};

export const subtasks = {
  list: (taskId) => api(`/subtasks?taskId=${taskId}`),
  add: (body) => api('/subtasks', { method: 'POST', body: JSON.stringify(body) }),
  toggle: (id, completed) => api(`/subtasks/${id}`, { method: 'PATCH', body: JSON.stringify({ completed }) })
};

export const bugReports = {
  list: (taskId) => api(taskId ? `/bug-reports?taskId=${taskId}` : '/bug-reports'),
  add: (taskId, message) => api('/bug-reports', { method: 'POST', body: JSON.stringify({ taskId, message }) })
};
