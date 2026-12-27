const API_BASE = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data.title?.[0]) message = data.title[0];
      else if (data.detail) message = data.detail;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const todoApi = {
  list: () => request("/todos/"),
  create: (title) =>
    request("/todos/", {
      method: "POST",
      body: JSON.stringify({ title }),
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
};

