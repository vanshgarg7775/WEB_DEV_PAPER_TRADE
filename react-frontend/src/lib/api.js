// Everything the app needs from the Express + MySQL server lives in this file.
// Server address comes from REACT_APP_API_URL in frontend/.env (e.g. http://localhost:4000/api).

const API = process.env.REACT_APP_API_URL;
const TOKEN_KEY = "papertrade-token";

export const KEY_LENGTH = 15;
export const isValidKey = (k) => new RegExp(`^\\d{${KEY_LENGTH}}$`).test(k);

// "123456789012345" -> "123 456 789 012 345"
export const formatKey = (k) => (k.match(/.{1,3}/g) || []).join(" ");

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const freshPortfolio = () => ({ usdt: 0, locked: 0, holdings: {}, history: [], orders: [], positions: [] });

// Small fetch wrapper. Throws Error(message) with .status set; message comes from the server's { error }.
async function request(path, { method = "GET", body } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw Object.assign(new Error("Can't reach the server. Is it running?"), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong"), { status: res.status });
  return data;
}

export const register = () => request("/auth/register", { method: "POST" });           // -> { key, token }
export const login = (key) => request("/auth/login", { method: "POST", body: { key } }); // -> { token }
export const getPortfolio = () => request("/portfolio");                                // -> { usdt (available), locked, holdings, history, orders }
export const sendTrade = (side, symbol, qty) => request("/portfolio/trade", { method: "POST", body: { side, symbol, qty } }); // -> { price }
export const resetPortfolio = () => request("/portfolio/reset", { method: "POST" });
export const placeOrder = (side, symbol, qty, price) => request("/portfolio/orders", { method: "POST", body: { side, symbol, qty, price } }); // limit order
export const cancelOrder = (id) => request(`/portfolio/orders/${id}/cancel`, { method: "POST" });
export const closePositions = (symbol) => request("/portfolio/close", { method: "POST", body: symbol ? { symbol } : {} }); // no symbol = close everything
export const openPosition = (side, symbol, qty, leverage) => request("/portfolio/positions", { method: "POST", body: { side, symbol, qty, leverage } }); // side: "long" | "short"
export const closePositionById = (id) => request(`/portfolio/positions/${id}/close`, { method: "POST" });
