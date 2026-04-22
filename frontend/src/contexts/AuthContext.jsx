import { createContext, useContext, useEffect, useMemo, useState } from "react";
import apiClient from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("tessuto_token"));
  const [user, setUser] = useState(() => {
    const cachedUser = localStorage.getItem("tessuto_user");
    return cachedUser ? JSON.parse(cachedUser) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      localStorage.setItem("tessuto_token", token);
    } else {
      localStorage.removeItem("tessuto_token");
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("tessuto_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("tessuto_user");
    }
  }, [user]);

  async function login(email, password) {
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/login", { email, password });
      setToken(data.token);
      setUser(data.user);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.response?.data?.message || "Login failed" };
    } finally {
      setLoading(false);
    }
  }

  async function register(payload) {
    setLoading(true);
    try {
      const { data } = await apiClient.post("/auth/register", payload);
      setToken(data.token);
      setUser(data.user);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.response?.data?.message || "Registration failed" };
    } finally {
      setLoading(false);
    }
  }

  async function refreshMe() {
    if (!token) return;
    try {
      const { data } = await apiClient.get("/auth/me");
      setUser(data.user);
    } catch {
      setToken(null);
      setUser(null);
    }
  }

  async function updateProfile(payload) {
    try {
      const { data } = await apiClient.patch("/auth/me", payload);
      setUser(data.user);
      return { ok: true, user: data.user };
    } catch (error) {
      return { ok: false, message: error.response?.data?.message || "Failed to update profile" };
    }
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({ token, user, loading, login, register, logout, refreshMe, updateProfile }),
    [token, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}