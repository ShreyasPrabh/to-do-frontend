import { useState } from "react";
import { CalendarIcon, CheckIcon, EditIcon, TrashIcon } from "./Icons";

const CATEGORIES = ["General", "Work", "Personal", "Study", "Health"];
const PRIORITIES = ["low", "medium", "high"];

function getDueBadge(dateStr, completed) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dateStr}T00:00:00`);
  const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));
  const label = due.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  if (completed) return { text: label, state: "done" };
  if (diffDays < 0) return { text: `Overdue · ${label}`, state: "overdue" };
  if (diffDays === 0) return { text: "Due Today", state: "today" };
  if (diffDays === 1) return { text: "Tomorrow", state: "soon" };
  return { text: label, state: "upcoming" };
}

export default function TodoItem({ todo, index, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState({
    title: todo.title,
    description: todo.description || "",
    priority: todo.priority || "medium",
    category: todo.category || "General",
    due_date: todo.due_date || "",
  });

  const dueBadge = getDueBadge(todo.due_date, todo.completed);

  function startEdit() {
    setDraft({
      title: todo.title,
      description: todo.description || "",
      priority: todo.priority || "medium",
      category: todo.category || "General",
      due_date: todo.due_date || "",
    });
    setEditing(true);
  }

  async function saveEdit(e) {
    e.preventDefault();
    const cleaned = draft.title.trim();
    if (!cleaned) return;
    setSaving(true);
    try {
      await onUpdate(todo.id, {
        title: cleaned,
        description: draft.description.trim(),
        priority: draft.priority,
        category: draft.category,
        due_date: draft.due_date || null,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  function triggerDelete() {
    setExiting(true);
    setTimeout(() => {
      onDelete(todo.id);
    }, 220);
  }

  if (editing) {
    return (
      <li className="todo-card editing priority-border-edit">
        <form className="edit-form" onSubmit={saveEdit}>
          <input
            type="text"
            className="edit-input"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            aria-label="Edit task title"
            autoFocus
          />
          <textarea
            className="edit-textarea"
            rows={2}
            placeholder="Add notes (optional)..."
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            aria-label="Edit task notes"
          />
          <div className="edit-meta">
            <select
              value={draft.priority}
              onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
              aria-label="Priority"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)} priority
                </option>
              ))}
            </select>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              aria-label="Category"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={draft.due_date}
              onChange={(e) => setDraft({ ...draft, due_date: e.target.value })}
              aria-label="Due date"
            />
          </div>
          <div className="edit-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={saving || !draft.title.trim()}
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`todo-card priority-${todo.priority} ${todo.completed ? "completed" : ""} ${
        exiting ? "exiting" : ""
      }`}
      style={{ animationDelay: `${Math.min(index * 35, 240)}ms` }}
    >
      <button
        type="button"
        className={`check-btn ${todo.completed ? "checked" : ""}`}
        onClick={() => onToggle(todo)}
        aria-label={todo.completed ? `Mark "${todo.title}" incomplete` : `Complete "${todo.title}"`}
      >
        <CheckIcon className="check-svg" />
      </button>

      <div
        className="todo-body"
        onClick={() => todo.description && setExpanded((x) => !x)}
        role={todo.description ? "button" : undefined}
        tabIndex={todo.description ? 0 : undefined}
        onKeyDown={(e) => {
          if (todo.description && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setExpanded((x) => !x);
          }
        }}
      >
        <div className="todo-top-row">
          <span className="todo-title">{todo.title}</span>
        </div>

        <div className="todo-badges">
          <span className={`badge badge-priority-${todo.priority}`}>
            {todo.priority[0].toUpperCase() + todo.priority.slice(1)}
          </span>
          <span className="badge badge-category">{todo.category || "General"}</span>
          {dueBadge && (
            <span className={`badge badge-due-${dueBadge.state}`}>
              <CalendarIcon />
              {dueBadge.text}
            </span>
          )}
          {todo.description && (
            <span className="note-hint">{expanded ? "Hide note" : "Has note"}</span>
          )}
        </div>

        {todo.description && expanded && <p className="todo-desc">{todo.description}</p>}
      </div>

      <div className="todo-actions">
        <button
          type="button"
          className="action-btn"
          onClick={startEdit}
          aria-label={`Edit ${todo.title}`}
          title="Edit"
        >
          <EditIcon />
        </button>
        <button
          type="button"
          className="action-btn danger"
          onClick={triggerDelete}
          aria-label={`Delete ${todo.title}`}
          title="Delete"
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  );
}
