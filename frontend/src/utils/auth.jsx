import React from 'react';
import { Navigate } from 'react-router-dom';

const API_BASE = '/api';

// ─── JWT TOKEN HELPERS ────────────────────────────────────────────────────────

export const getToken = () => localStorage.getItem('ht_token');
export const setToken = (token) => localStorage.setItem('ht_token', token);
export const clearToken = () => localStorage.removeItem('ht_token');

export const setUser = (user) => localStorage.setItem('ht_user', JSON.stringify(user));
export const clearUser = () => localStorage.removeItem('ht_user');

export const getCurrentUser = () => {
    try {
        const u = localStorage.getItem('ht_user');
        return u ? JSON.parse(u) : null;
    } catch { return null; }
};

export const isAuthenticated = () => !!(getToken() && getCurrentUser());

// ─── GMAIL VALIDATION ─────────────────────────────────────────────────────────

export const isValidGmail = (email) => /^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(email);

// ─── AUTH API CALLS ───────────────────────────────────────────────────────────

const request = async (endpoint, options = {}) => {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const text = await res.text();
    let data = null;
    if (text) {
        try { data = JSON.parse(text); } catch { /* ignore */ }
    }
    if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
    return data;
};

export const loginUser = async (email, password) => {
    try {
        if (!isValidGmail(email)) return { success: false, message: 'Only Gmail accounts (@gmail.com) are supported.' };
        const data = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        setToken(data.token);
        setUser(data.user);
        return { success: true, user: data.user };
    } catch (err) {
        return { success: false, message: err.message };
    }
};

export const signupUser = async (email, password, name) => {
    try {
        if (!isValidGmail(email)) return { success: false, message: 'Only Gmail accounts (@gmail.com) are allowed to register.' };
        const data = await request('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, name }) });
        setToken(data.token);
        setUser(data.user);
        return { success: true, user: data.user };
    } catch (err) {
        return { success: false, message: err.message };
    }
};

export const logoutUser = () => {
    clearToken();
    clearUser();
    window.location.href = '/login';
};

export const verifyToken = async () => {
    try {
        const data = await request('/auth/verify', { method: 'POST' });
        if (data?.user) setUser(data.user);
        return data?.valid === true;
    } catch {
        clearToken();
        clearUser();
        return false;
    }
};

// ─── PROFILE API ──────────────────────────────────────────────────────────────

export const getProfile = async () => {
    try { return await request('/profile', { method: 'GET' }); }
    catch { return null; }
};

export const updateProfile = async (profileData) => {
    return request('/profile', { method: 'PUT', body: JSON.stringify(profileData) });
};

// ─── ROUTE PROTECTION ─────────────────────────────────────────────────────────

export const ProtectedRoute = ({ children, allowedRole }) => {
    const user = getCurrentUser();
    const token = getToken();
    if (!token || !user) return <Navigate to="/login" replace />;
    if (allowedRole && user.role !== allowedRole) return <Navigate to={`/${user.role}`} replace />;
    return children;
};
