CREATE DATABASE IF NOT EXISTS papertrade;
USE papertrade;

-- One row per account. The 15-digit key is never stored, only its hash.
CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  key_hash   CHAR(64) NOT NULL UNIQUE,
  usdt       DECIMAL(24,8) NOT NULL DEFAULT 10000,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS holdings (
  user_id INT NOT NULL,
  symbol  VARCHAR(10) NOT NULL,
  qty     DECIMAL(24,12) NOT NULL,
  cost    DECIMAL(24,8) NOT NULL,   -- total USDT paid incl. fees
  PRIMARY KEY (user_id, symbol),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS trades (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  side       ENUM('buy','sell') NOT NULL,
  symbol     VARCHAR(10) NOT NULL,
  qty        DECIMAL(24,12) NOT NULL,
  price      DECIMAL(24,8) NOT NULL,
  total      DECIMAL(24,8) NOT NULL,
  fee        DECIMAL(24,8) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Limit orders. Nothing is deducted when you place one: open buys "reserve" USDT, open sells "reserve" coins
-- (available balance = real balance - reserved). A filled order writes a normal row into `trades`.
CREATE TABLE IF NOT EXISTS orders (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  side       ENUM('buy','sell') NOT NULL,
  symbol     VARCHAR(10) NOT NULL,
  qty        DECIMAL(24,12) NOT NULL,
  price      DECIMAL(24,8) NOT NULL,      -- the limit price
  status     ENUM('open','filled','cancelled') NOT NULL DEFAULT 'open',
  fill_price DECIMAL(24,8) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  closed_at  TIMESTAMP NULL,
  INDEX (status, symbol),
  INDEX (user_id, status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Leveraged (margin) positions: long or short with 2x-125x leverage.
-- Opening takes `margin` (+ the opening fee) out of users.usdt. Closing pays back margin + profit - closing fee.
-- If the price reaches liq_price the position is liquidated (margin lost) by matcher.js.
CREATE TABLE IF NOT EXISTS positions (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  side        ENUM('long','short') NOT NULL,
  symbol      VARCHAR(10) NOT NULL,
  qty         DECIMAL(24,12) NOT NULL,
  leverage    INT NOT NULL,
  entry_price DECIMAL(24,8) NOT NULL,
  margin      DECIMAL(24,8) NOT NULL,
  fee_open    DECIMAL(24,8) NOT NULL,
  liq_price   DECIMAL(24,8) NOT NULL,
  status      ENUM('open','closed','liquidated') NOT NULL DEFAULT 'open',
  close_price DECIMAL(24,8) NULL,
  pnl         DECIMAL(24,8) NULL,           -- final profit/loss after both fees (-margin - fee if liquidated)
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  closed_at   TIMESTAMP NULL,
  INDEX (status, symbol),
  INDEX (user_id, status),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
