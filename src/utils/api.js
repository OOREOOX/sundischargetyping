const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  
  if (response.status === 401 || response.status === 403) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new Error('Session expired');
  }

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

export const api = {
  // Auth
  login: (username, password) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }),
  register: (userData) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  }),
  getUsers: () => apiRequest('/auth/users'),
  deleteUser: (id) => apiRequest(`/auth/users/${id}`, { method: 'DELETE' }),
  getDoctors: () => apiRequest('/auth/doctors'),

  // Discharges
  getDischarges: (search = '', status = '') => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    return apiRequest(`/discharges?${params.toString()}`);
  },
  getDischarge: (id) => apiRequest(`/discharges/${id}`),
  createDischarge: (data) => apiRequest('/discharges', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  updateDischarge: (id, data) => apiRequest(`/discharges/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteDischarge: (id) => apiRequest(`/discharges/${id}`, { method: 'DELETE' }),

  // Templates
  getTemplates: () => apiRequest('/templates'),
  createTemplate: (name, data) => apiRequest('/templates', {
    method: 'POST',
    body: JSON.stringify({ name, data }),
  }),
  deleteTemplate: (id) => apiRequest(`/templates/${id}`, { method: 'DELETE' }),

  // Signatures
  getSignatures: () => apiRequest('/signatures'),
  createSignature: (label, role_type, image_data) => apiRequest('/signatures', {
    method: 'POST',
    body: JSON.stringify({ label, role_type, image_data }),
  }),
  deleteSignature: (id) => apiRequest(`/signatures/${id}`, { method: 'DELETE' }),
};
