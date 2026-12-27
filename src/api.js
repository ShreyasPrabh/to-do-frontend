const API_BASE = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "todo_auth_token";

let onUnauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function clearToken() {
  setToken(null);
}

function extractError(data, fallback) {
  if (!data || typeof data !== "object") return fallback;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.non_field_errors) && data.non_field_errors[0]) {
    return data.non_field_errors[0];
  }
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val[0]) return `${val[0]}`;
    if (typeof val === "string") return val;
  }
  return fallback;
}

async function request(path, options = {}, { auth = true } = {}) {
  const token = auth ? getToken() : null;
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Token ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && auth && onUnauthorizedHandler) {
    onUnauthorizedHandler();
  }

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      // ignore non-JSON body
    }
    throw new Error(extractError(data, `Request failed (${response.status})`));
  }

  if (response.status === 204) return null;
  return response.json();
}

export const authApi = {
  register: (payload) =>
    request(
      "/auth/register/",
      { method: "POST", body: JSON.stringify(payload) },
      { auth: false }
    ),
  login: (payload) =>
    request(
      "/auth/login/",
      { method: "POST", body: JSON.stringify(payload) },
      { auth: false }
    ),
  logout: () => request("/auth/logout/", { method: "POST" }),
  me: () => request("/auth/me/"),
};

export const todoApi = {
  list: () => request("/todos/"),
  create: (payload) =>
    request("/todos/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    request(`/todos/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    request(`/todos/${id}/`, {
      method: "DELETE",
    }),
  clearCompleted: () =>
    request("/todos/clear_completed/", {
      method: "POST",
    }),
};
