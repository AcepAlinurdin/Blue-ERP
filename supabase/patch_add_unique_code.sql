ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS unique_code INTEGER DEFAULT 0;

-- Optional: Add index if we query by unique_code often
CREATE INDEX IF NOT EXISTS idx_transactions_status_month 
ON transactions (status, date);
