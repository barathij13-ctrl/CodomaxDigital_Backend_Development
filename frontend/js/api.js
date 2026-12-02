/**
 * api.js — Centralized API communication layer
 * All calls to the backend REST API go through this module.
 */

const API_BASE = 'http://localhost:5000/api';

// ─── Token helpers ─────────────────────────────────────────
const getToken = () => localStorage.getItem('blog_token');
const getUser  = () => JSON.parse(localStorage.getItem('blog_user') || 'null');
const setAuth  = (token, user) => {
  localStorage.setItem('blog_token', token);
  localStorage.setItem('blog_user', JSON.stringify(user));
};
const clearAuth = () => {
  localStorage.removeItem('blog_token');
  localStorage.removeItem('blog_user');
};
const isLoggedIn = () => !!getToken();

// ─── Core fetch wrapper ────────────────────────────────────
async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || `HTTP error ${res.status}`);
  }
  return data;
}

// ─── Auth API ──────────────────────────────────────────────
const Auth = {
  async register(username, email, password) {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    setAuth(data.token, data.user);
    return data;
  },

  async login(email, password) {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuth(data.token, data.user);
    return data;
  },

  async me() {
    return request('/auth/me');
  },

  logout() {
    clearAuth();
    window.location.href = 'login.html';
  },
};

// ─── Blogs API ─────────────────────────────────────────────
const Blogs = {
  async getAll(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return request(`/blogs${qs ? '?' + qs : ''}`);
  },

  async getById(id) {
    return request(`/blogs/${id}`);
  },

  async create(payload) {
    return request('/blogs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id, payload) {
    return request(`/blogs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id) {
    return request(`/blogs/${id}`, { method: 'DELETE' });
  },
};

// ─── Toast helper ──────────────────────────────────────────
function showToast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hiding');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ─── UI helper: set button loading state ──────────────────
function setButtonLoading(btn, loading) {
  if (loading) {
    btn.classList.add('loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

// ─── Update nav based on auth state ───────────────────────
function updateNav() {
  const user = getUser();
  const authLinks = document.querySelectorAll('[data-auth="true"]');
  const guestLinks = document.querySelectorAll('[data-auth="false"]');
  const userLabel = document.getElementById('nav-user-label');

  authLinks.forEach(el => el.style.display = user ? '' : 'none');
  guestLinks.forEach(el => el.style.display = user ? 'none' : '');
  if (userLabel && user) userLabel.textContent = `Hi, ${user.username}`;
}

// ─── Date formatting ──────────────────────────────────────
function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

// ─── Gradient cover for cards without an image ────────────
const GRADIENTS = [
  'linear-gradient(135deg, #6C63FF, #FF6584)',
  'linear-gradient(135deg, #f093fb, #f5576c)',
  'linear-gradient(135deg, #4facfe, #00f2fe)',
  'linear-gradient(135deg, #43e97b, #38f9d7)',
  'linear-gradient(135deg, #fa709a, #fee140)',
  'linear-gradient(135deg, #a18cd1, #fbc2eb)',
  'linear-gradient(135deg, #fda085, #f6d365)',
  'linear-gradient(135deg, #667eea, #764ba2)',
];

function pickGradient(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return GRADIENTS[Math.abs(hash) % GRADIENTS.length];
}

// ─── Auto-redirect if not authenticated ───────────────────
function requireAuth() {
  if (!isLoggedIn()) {
    showToast('Please log in to continue.', 'error');
    setTimeout(() => window.location.href = 'login.html', 1200);
    return false;
  }
  return true;
}
