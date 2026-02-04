-- Add column to identify the Main Store
ALTER TABLE workshops ADD COLUMN is_main_branch BOOLEAN DEFAULT FALSE;

-- Helper logic: Only ONE main branch per owner usually, but for now just the flag.
-- Backfill: If an owner has workshops, mark the one created earliest as Main Branch
UPDATE workshops w
SET is_main_branch = true
WHERE id = (
    SELECT id FROM workshops w2
    WHERE w2.owner_id = w.owner_id
    ORDER BY created_at ASC
    LIMIT 1
)
AND owner_id IS NOT NULL;
