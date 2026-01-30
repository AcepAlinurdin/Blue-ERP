-- ==============================================================================
-- PATCH: ADD 'UNIT' COLUMN TO PRODUCTS
-- ==============================================================================
-- The `products` table is missing the `unit` column required for ingredients.
-- This script adds the column safely.
-- ==============================================================================

BEGIN;

-- 1. Add column if it doesn't exist
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS "unit" text DEFAULT 'pcs';

-- 2. Notify to reload schema cache
NOTIFY pgrst, 'reload schema';

COMMIT;

-- Verify
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'products' AND column_name = 'unit';
