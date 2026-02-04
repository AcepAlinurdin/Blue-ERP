-- Add is_active column to workshops, default true
ALTER TABLE workshops ADD COLUMN is_active BOOLEAN DEFAULT TRUE;

-- Update existing records
UPDATE workshops SET is_active = TRUE WHERE is_active IS NULL;
