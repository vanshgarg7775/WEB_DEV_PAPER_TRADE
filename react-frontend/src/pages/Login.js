import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { LogoMark } from "../components/Logo";
import { KEY_LENGTH, formatKey, isValidKey, login, register } from "../lib/api";

export default function Login({ auth }) {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [newAccount, setNewAccount] = useState(null); // { key, token } from the server
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  if (auth.token) return <Navigate to="/portfolio" replace />;

  async function submit(e) {
    e.preventDefault();
    if (!isValidKey(input)) return setError(`Your key must be exactly ${KEY_LENGTH} digits`);
    setBusy(true);
    try {
      const { token } = await login(input);
      auth.startSession(token);
      navigate("/portfolio");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function createAccount() {
    setBusy(true);
    try {
      setNewAccount(await register());
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  function copyKey() {
    navigator.clipboard?.writeText(newAccount.key);
    setCopied(true);
  }

  function continueWithNewKey() {
    auth.startSession(newAccount.token);
    navigate("/portfolio");
  }

  return (
    <main className="wrap login-page">
      <div className="login-card" data-testid="login-card">
        <LogoMark size={40} />
        <h1>{newAccount ? "Save your access key" : "Log in with your key"}</h1>

        {newAccount ? (
          <>
            <p className="muted">This 15-digit key is your account. There is no email or password, and it cannot be recovered, so store it somewhere safe.</p>
            <div className="key-box mono" data-testid="new-key-display">{formatKey(newAccount.key)}</div>
            <div className="login-actions">
              <button className="btn-ghost" onClick={copyKey} data-testid="copy-key-button">{copied ? "Copied" : "Copy key"}</button>
              <button className="btn-primary" onClick={continueWithNewKey} data-testid="continue-new-key-button">I saved it, continue</button>
            </div>
          </>
        ) : (
          <form onSubmit={submit}>
            <p className="muted">Enter the {KEY_LENGTH}-digit key you received when you created your account.</p>
            <input
              className="key-input mono"
              data-testid="login-key-input"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              placeholder="000 000 000 000 000"
              value={formatKey(input)}
              onChange={(e) => { setInput(e.target.value.replace(/\D/g, "").slice(0, KEY_LENGTH)); setError(""); }}
            />
            {error && <div className="login-error" data-testid="login-error">{error}</div>}
            <button type="submit" className="btn-primary login-submit" data-testid="login-submit-button" disabled={busy}>Log in</button>
            <button type="button" className="login-link" onClick={createAccount} disabled={busy} data-testid="create-account-button">
              New here? Create an account
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
