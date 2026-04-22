import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../contexts/AuthContext";

function AuthPage() {
  const { login, register, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: ""
  });

  const redirectTo = useMemo(() => location.state?.from || "/", [location.state]);

  async function handleSubmit(event) {
    event.preventDefault();

    let result;
    if (mode === "login") {
      result = await login(form.email, form.password);
    } else {
      result = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone
      });
    }

    if (result.ok) {
      navigate(redirectTo, { replace: true });
    } else {
      setMessage(result.message);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="mode-row">
          <button
            type="button"
            className={mode === "login" ? "primary-btn" : "ghost-btn"}
            onClick={() => setMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "primary-btn" : "ghost-btn"}
            onClick={() => setMode("register")}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" ? (
            <input
              className="field"
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              required
            />
          ) : null}

          <input
            className="field"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            required
          />

          <input
            className="field"
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
            required
          />

          {mode === "register" ? (
            <input
              className="field"
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
            />
          ) : null}

          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
          </button>
        </form>

        {message ? <p className="flash-msg">{message}</p> : null}
      </div>
    </div>
  );
}

export default AuthPage;