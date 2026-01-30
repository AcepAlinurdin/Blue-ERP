-- Add note column to transactions table for cancellation reasons or general notes
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS note text;
