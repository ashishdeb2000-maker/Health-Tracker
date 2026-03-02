const API_BASE = '/api';

const request = async (endpoint, options = {}) => {
    const token = localStorage.getItem('ht_token');
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
    };
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const text = await res.text();
    let data = null;
    if (text) {
        try { data = JSON.parse(text); } catch { /* ignore */ }
    }
    if (!res.ok) throw new Error(data?.error || `Error ${res.status}`);
    return data;
};

export const api = {
    get: (endpoint) => request(endpoint, { method: 'GET' }),
    post: (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
    put: (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
};

export const doctorApi = {
    getPatients: () => api.get('/doctor/patients'),
    getPatientDetail: (id) => api.get(`/doctor/patients/${id}`),
};
