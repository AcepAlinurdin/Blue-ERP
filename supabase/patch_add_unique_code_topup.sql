ALTER TABLE topup_transactions 
ADD COLUMN IF NOT EXISTS unique_code INTEGER DEFAULT 0;

-- Optional index
CREATE INDEX IF NOT EXISTS idx_topup_unique_code 
ON topup_transactions (unique_code, amount);
