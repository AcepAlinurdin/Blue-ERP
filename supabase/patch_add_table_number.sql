
-- Add table_number column to transactions table
ALTER TABLE transactions
ADD COLUMN IF NOT EXISTS table_number text;

-- Add index for performance since we will filter by this column for checking availability
CREATE INDEX IF NOT EXISTS idx_transactions_table_number ON transactions(table_number);
