-- Add is_table_cleared column to track if the table has been physically cleared
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS is_table_cleared boolean DEFAULT true;

-- Update existing 'Active' transactions (not paid/cancelled) to be NOT cleared (Occupied)
-- This assumes anything currently pending is still occupying space/resources
UPDATE transactions 
SET is_table_cleared = false 
WHERE status NOT IN ('paid', 'cancelled');

-- Optional: If you want to force new inserts to be false by default in DB, you can change default.
-- But we can handle this in Application Layer (TransactionService).
