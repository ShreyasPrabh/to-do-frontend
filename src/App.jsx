import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  authApi,
  clearToken,
  getToken,
  setToken,
  setUnauthorizedHandler,
  todoApi,
} from "./api";
import AuthPage from "./components/AuthPage";
import {
  LogoMark,
  LogoutIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SlidersIcon,
  SunIcon,
} from "./components/Icons";
import TodoItem from "./components/TodoItem";
import "./App.css";

const FILTERS = ["all", "active", "completed"];
const CATEGORIES = ["General", "Work", "Personal", "Study", "Health"];
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const THEME_KEY = "todo_theme";

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(getToken()));

  const [todos, setTodos] = useState([]);
  const [loadingTodos, setLoadingTodos] = useState(false);

  // Composer state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("General");
  const [dueDate, setDueDate] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [adding, setAdding] = useState(false);

  // Filter / Search / Sort state
  const [filter, setFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  // Toast feedback
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleSessionExpired = useCallback(() => {
    clearToken();
    setUser(null);
    setTodos([]);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleSessionExpired);
    return () => setUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  const loadTodos = useCallback(async () => {
    setLoadingTodos(true);
    try {
      const data = await todoApi.list();
      setTodos(data);
    } catch (err) {
      showToast(err.message || "Could not load tasks.", "error");
    } finally {
      setLoadingTodos(false);
    }
  }, [showToast]);

  // Restore existing session on page reload
  useEffect(() => {
    if (!getToken()) {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    async function restore() {
      try {
        const me = await authApi.me();
        if (!cancelled) {
          setUser(me);
        }
      } catch {
        if (!cancelled) {
          clearToken();
          setUser(null);
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    }
    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (user) loadTodos();
  }, [user, loadTodos]);

  function handleAuthSuccess(token, authedUser, isNew) {
    setToken(token);
    setUser(authedUser);
    showToast(isNew ? `Welcome, ${authedUser.username}!` : `Welcome back, ${authedUser.username}!`);
  }

  async function handleLogout() {
    try {
      await authApi.logout();
    } catch {
      // still clear client token
    } finally {
      clearToken();
      setUser(null);
      setTodos([]);
      setSearch("");
      setFilter("all");
      setPriorityFilter("all");
      setCategoryFilter("all");
      showToast("Signed out.");
    }
  }

  async function handleAdd(e) {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    setAdding(true);
    try {
      const created = await todoApi.create({
        title: cleaned,
        description: description.trim(),
        priority,
        category,
        due_date: dueDate || null,
      });
      setTodos((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("medium");
      setShowOptions(false);
      showToast("Task added!");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(todo) {
    try {
      const updated = await todoApi.update(todo.id, { completed: !todo.completed });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
      if (updated.completed) showToast("Task completed!");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleUpdate(id, payload) {
    try {
      const updated = await todoApi.update(id, payload);
      setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
      showToast("Task updated!");
    } catch (err) {
      showToast(err.message, "error");
      throw err;
    }
  }

  async function handleDelete(id) {
    try {
      await todoApi.remove(id);
      setTodos((prev) => prev.filter((t) => t.id !== id));
      showToast("Task deleted.");
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  async function handleClearCompleted() {
    try {
      const res = await todoApi.clearCompleted();
      setTodos((prev) => prev.filter((t) => !t.completed));
      showToast(`Cleared ${res.deleted} completed task${res.deleted === 1 ? "" : "s"}.`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const total = todos.length;
    const completed = todos.filter((t) => t.completed).length;
    const active = total - completed;
    const overdue = todos.filter((t) => {
      if (t.completed || !t.due_date) return false;
      return new Date(`${t.due_date}T00:00:00`) < today;
    }).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    return { total, completed, active, overdue, percent };
  }, [todos]);

  const visibleTodos = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = todos.filter((t) => {
      if (filter === "active" && t.completed) return false;
      if (filter === "completed" && !t.completed) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter) return false;
      if (categoryFilter !== "all" && (t.category || "General") !== categoryFilter) return false;
      if (query) {
        const hay = `${t.title} ${t.description || ""} ${t.category || ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === "priority") {
        const diff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
        if (diff !== 0) return diff;
      } else if (sortBy === "due_date") {
        if (!a.due_date && b.due_date) return 1;
        if (a.due_date && !b.due_date) return -1;
        if (a.due_date && b.due_date && a.due_date !== b.due_date) {
          return a.due_date.localeCompare(b.due_date);
        }
      }
      return new Date(b.created_at) - new Date(a.created_at);
    });
    return sorted;
  }, [todos, filter, priorityFilter, categoryFilter, search, sortBy]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - stats.percent / 100);

  if (authChecking) {
    return (
      <div className="boot-screen">
        <div className="bg-orb orb-1" aria-hidden="true" />
        <div className="bg-orb orb-2" aria-hidden="true" />
        <div className="boot-inner">
          <LogoMark />
          <span className="spinner large" aria-hidden="true" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthPage
          onAuthSuccess={handleAuthSuccess}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {toast && (
          <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <div className="bg-orb orb-1" aria-hidden="true" />
      <div className="bg-orb orb-2" aria-hidden="true" />
      <div className="bg-orb orb-3" aria-hidden="true" />

      <main className="workspace">
        {/* Top bar */}
        <header className="topbar glass-panel">
          <div className="brand-group">
            <LogoMark />
            <div>
              <h1>Hi, {user.username}</h1>
              <p className="subtitle">
                {stats.active === 0 && stats.total > 0
                  ? "All caught up! Amazing work."
                  : `You have ${stats.active} active task${stats.active === 1 ? "" : "s"}.`}
              </p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="progress-ring-wrap" title={`${stats.percent}% completed`}>
              <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
                <circle className="ring-track" cx="32" cy="32" r={ringRadius} />
                <circle
                  className="ring-fill"
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="ring-label">{stats.percent}%</span>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>

            <button
              type="button"
              className="icon-btn danger"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </div>
        </header>

        {/* Stats strip */}
        <section className="stats-grid" aria-label="Task summary">
          <div className="stat-card glass-panel">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total</span>
          </div>
          <div className="stat-card glass-panel">
            <span className="stat-value accent-indigo">{stats.active}</span>
            <span className="stat-label">Active</span>
          </div>
          <div className="stat-card glass-panel">
            <span className="stat-value accent-emerald">{stats.completed}</span>
            <span className="stat-label">Completed</span>
          </div>
          <div className="stat-card glass-panel">
            <span className={`stat-value ${stats.overdue > 0 ? "accent-rose" : ""}`}>
              {stats.overdue}
            </span>
            <span className="stat-label">Overdue</span>
          </div>
        </section>

        {/* Composer */}
        <form className="composer glass-panel" onSubmit={handleAdd}>
          <div className="composer-main">
            <input
              type="text"
              className="composer-input"
              placeholder="Add a new task..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onFocus={() => setShowOptions(true)}
              aria-label="New task title"
            />
            <button
              type="button"
              className={`icon-btn ${showOptions ? "active" : ""}`}
              onClick={() => setShowOptions((s) => !s)}
              aria-label="Toggle task options"
              title="Options (priority, date, category, notes)"
            >
              <SlidersIcon />
            </button>
            <button
              type="submit"
              className="btn btn-primary add-submit"
              disabled={adding || !title.trim()}
            >
              <PlusIcon />
              <span>{adding ? "Adding..." : "Add Task"}</span>
            </button>
          </div>

          <div className={`composer-options ${showOptions ? "open" : ""}`}>
            <div className="composer-options-inner">
              <textarea
                rows={2}
                placeholder="Notes or details (optional)..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-label="Task notes"
              />
              <div className="composer-meta">
                <label className="meta-field">
                  <span>Priority</span>
                  <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>

                <label className="meta-field">
                  <span>Category</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="meta-field">
                  <span>Due date</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        </form>

        {/* Controls */}
        <section className="controls glass-panel">
          <div className="controls-top">
            <div className="search-box">
              <SearchIcon />
              <input
                type="text"
                placeholder="Search tasks, notes, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search tasks"
              />
            </div>

            <div className="filter-group" role="tablist" aria-label="Task status filter">
              {FILTERS.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={filter === item}
                  className={`pill-btn ${filter === item ? "active" : ""}`}
                  onClick={() => setFilter(item)}
                >
                  {item[0].toUpperCase() + item.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="controls-bottom">
            <div className="chip-row">
              <select
                className="compact-select"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
              >
                <option value="all">All priorities</option>
                <option value="high">High priority</option>
                <option value="medium">Medium priority</option>
                <option value="low">Low priority</option>
              </select>

              <select
                className="compact-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                className="compact-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort tasks"
              >
                <option value="newest">Sort: Newest</option>
                <option value="priority">Sort: Priority</option>
                <option value="due_date">Sort: Due date</option>
              </select>
            </div>

            {stats.completed > 0 && (
              <button
                type="button"
                className="clear-completed-btn"
                onClick={handleClearCompleted}
              >
                Clear completed ({stats.completed})
              </button>
            )}
          </div>
        </section>

        {/* Task list */}
        <section className="list-section" aria-label="Tasks">
          {loadingTodos ? (
            <div className="empty-state glass-panel">
              <span className="spinner large" aria-hidden="true" />
              <p>Loading your tasks...</p>
            </div>
          ) : visibleTodos.length === 0 ? (
            <div className="empty-state glass-panel">
              <div className="empty-icon" aria-hidden="true">
                {todos.length === 0 ? "✨" : "🔍"}
              </div>
              <h3>{todos.length === 0 ? "Ready when you are" : "No matching tasks"}</h3>
              <p>
                {todos.length === 0
                  ? "Create your first task above with priorities, categories, and due dates."
                  : "Try clearing a filter or searching for a different keyword."}
              </p>
            </div>
          ) : (
            <ul className="todo-list">
              {visibleTodos.map((todo, idx) => (
                <TodoItem
                  key={todo.id}
                  todo={todo}
                  index={idx}
                  onToggle={handleToggle}
                  onUpdate={handleUpdate}
                  onDelete={handleDelete}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
