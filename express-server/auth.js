const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const hashKey = (key) =>
  crypto.createHash("sha256").update(key + process.env.KEY_PEPPER).digest("hex");

// 15 random digits, first digit never 0.
function generateKey() {
  let key = String(crypto.randomInt(1, 10));
  while (key.length < 15) key += crypto.randomInt(0, 10);
  return key;
}

const isValidKey = (key) => /^\d{15}$/.test(key);

const signToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Express middleware: expects "Authorization: Bearer <token>"
function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  try {
    req.userId = jwt.verify(token, process.env.JWT_SECRET).userId;
    next();
  } catch {
    res.status(401).json({ error: "Please log in again" });
  }
}

module.exports = { hashKey, generateKey, isValidKey, signToken, requireAuth };
