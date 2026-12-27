import { useEffect, useState } from "react";
import { todoApi } from "./api";
import "./App.css";

const FILTERS = ["all", "active", "completed"];

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setError("");
        const data = await todoApi.list();
        if (!cancelled) setTodos(data);
      } catch (err) {
        if (!cancelled) setError(err.message || "Could not load todos.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    try {
      setError("");
      const created = await todoApi.create(trimmed);
      setTodos((prev) => [created, ...prev]);
      setTitle("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(todo) {
    try {
      setError("");
      const updated = await todoApi.update(todo.id, {
        completed: !todo.completed,
      });
      setTodos((prev) => prev.map((t) => (t.id === todo.id ? updated : t)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      setError("");
      await todoApi.remove(id);
      setTodos((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClearCompleted() {
    const completed = todos.filter((t) => t.completed);
    try {
      setError("");
      await Promise.all(completed.map((t) => todoApi.remove(t.id)));
      setTodos((prev) => prev.filter((t) => !t.completed));
    } catch (err) {
      setError(err.message);
    }
  }

  const visibleTodos = todos.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const hasCompleted = todos.some((t) => t.completed);

  return (
    <div className="page">
      <main className="card">
        <header className="header">
          <h1>To-Do List</h1>
          <p className="subtitle">Django REST API + React + Docker + CI/CD</p>
        </header>

        <form className="add-form" onSubmit={handleAdd}>
          <input
            type="text"
            className="todo-input"
            placeholder="What needs to be done?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="New todo title"
          />
          <button type="submit" className="add-btn" disabled={!title.trim()}>
            Add
          </button>
        </form>

        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}

        <div className="toolbar">
          <div className="filters" role="tablist" aria-label="Filter todos">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                className={`filter-btn ${filter === item ? "active" : ""}`}
                onClick={() => setFilter(item)}
              >
                {item[0].toUpperCase() + item.slice(1)}
              </button>
            ))}
          </div>
          <span className="count">
            {activeCount} {activeCount === 1 ? "item" : "items"} left
          </span>
        </div>

        {loading ? (
          <p className="empty">Loading tasks...</p>
        ) : visibleTodos.length === 0 ? (
          <p className="empty">
            {todos.length === 0
              ? "No tasks yet. Add your first one above!"
              : "No tasks match this filter."}
          </p>
        ) : (
          <ul className="todo-list">
            {visibleTodos.map((todo) => (
              <li
                key={todo.id}
                className={`todo-item ${todo.completed ? "completed" : ""}`}
              >
                <label className="todo-label">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => handleToggle(todo)}
                  />
                  <span className="todo-title">{todo.title}</span>
                </label>
                <button
                  type="button"
                  className="delete-btn"
                  aria-label={`Delete ${todo.title}`}
                  onClick={() => handleDelete(todo.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {hasCompleted && (
          <footer className="footer">
            <button
              type="button"
              className="clear-btn"
              onClick={handleClearCompleted}
            >
              Clear completed
            </button>
          </footer>
        )}
      </main>
    </div>
  );
}

