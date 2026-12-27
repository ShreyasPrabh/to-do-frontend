import { useState } from "react";
import { authApi } from "../api";
import { EyeIcon, LogoMark, MoonIcon, SunIcon } from "./Icons";

export default function AuthPage({ onAuthSuccess, theme, onToggleTheme }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorKey, setErrorKey] = useState(0);

  function switchMode(next) {
    setMode(next);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError("Please enter your username and password.");
      setErrorKey((k) => k + 1);
      return;
    }

    if (mode === "register" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      setErrorKey((k) => k + 1);
      return;
    }

    setLoading(true);
    try {
      const payload =
        mode === "register"
          ? { username: trimmedUser, email: email.trim(), password }
          : { username: trimmedUser, password };

      const data =
        mode === "register"
          ? await authApi.register(payload)
          : await authApi.login(payload);

      onAuthSuccess(data.token, data.user, mode === "register");
    } catch (err) {
      setError(err.message || "Authentication failed.");
      setErrorKey((k) => k + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="bg-orb orb-1" aria-hidden="true" />
      <div className="bg-orb orb-2" aria-hidden="true" />
      <div className="bg-orb orb-3" aria-hidden="true" />

      <button
        type="button"
        className="icon-btn theme-float"
        onClick={onToggleTheme}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>

      <div className="auth-card glass-panel">
        <div className="auth-brand">
          <LogoMark />
          <div>
            <h1>TaskFlow</h1>
            <p>Plan smart. Ship faster.</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <span
            className="auth-tab-slider"
            style={{ transform: mode === "register" ? "translateX(100%)" : "translateX(0%)" }}
            aria-hidden="true"
          />
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Create Account
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="auth-username">Username</label>
            <input
              id="auth-username"
              type="text"
              autoComplete="username"
              placeholder="e.g. shreyas"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          {mode === "register" && (
            <div className="field field-reveal">
              <label htmlFor="auth-email">
                Email <span className="optional">(optional)</span>
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-wrap">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                placeholder={mode === "register" ? "At least 6 characters" : "Enter password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
          </div>

          {error && (
            <div key={errorKey} className="alert error shake" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" />
                {mode === "register" ? "Creating account..." : "Signing in..."}
              </>
            ) : mode === "register" ? (
              "Create Free Account"
            ) : (
              "Sign In"
            )}
          </button>
        </form>

        <div className="auth-features">
          <span>Priorities &amp; Due Dates</span>
          <span>Categories</span>
          <span>Dark Mode</span>
          <span>Private Sync</span>
        </div>
      </div>
    </div>
  );
}
