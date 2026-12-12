const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const db = require("../db");
const { hashKey, generateKey, isValidKey, signToken } = require("../auth");

// Login: max 10 attempts / 15 min per IP so a 15-digit key can't be guessed. Register: 30.
const makeLimiter = (max) => rateLimit({ windowMs: 15 * 60 * 1000, max, standardHeaders: true, message: { error: "Too many attempts, try again in a few minutes" } });
const loginLimiter = makeLimiter(10);
const registerLimiter = makeLimiter(30);

// POST /api/auth/register -> { key, token }   (the key is shown to the user once)
router.post("/register", registerLimiter, async (req, res) => {
  const key = generateKey();
  const [result] = await db.query("INSERT INTO users (key_hash) VALUES (?)", [hashKey(key)]);
  res.status(201).json({ key, token: signToken(result.insertId) });
});

// POST /api/auth/login  { key } -> { token }
router.post("/login", loginLimiter, async (req, res) => {
  const { key } = req.body;
  if (!isValidKey(key)) return res.status(400).json({ error: "Your key must be exactly 15 digits" });
  const [[user]] = await db.query("SELECT id FROM users WHERE key_hash = ?", [hashKey(key)]);
  if (!user) return res.status(401).json({ error: "Key not found" });
  res.json({ token: signToken(user.id) });
});

module.exports = router;
