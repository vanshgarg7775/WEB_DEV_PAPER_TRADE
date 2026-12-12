import { useState } from "react";
import { clearToken, getToken, saveToken } from "../lib/api";

// Logged-in session = the JWT the server gave us (or null when logged out).
export default function useAuth() {
  const [token, setToken] = useState(getToken);

  function startSession(newToken) {
    saveToken(newToken);
    setToken(newToken);
  }

  function logout() {
    clearToken();
    setToken(null);
  }

  return { token, startSession, logout };
}
