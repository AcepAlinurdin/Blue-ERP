-- ==============================================================================
-- DANGER: HARD RESET (WIPE ALL DATA)
-- ==============================================================================
-- This will delete ALL users, products, transactions, and workshops.
-- Use this to start fresh with the new Multi-Tenant system.
-- ==============================================================================

BEGIN;

-- 1. Truncate Tables (Cascade to delete related rows in child tables)
TRUNCATE TABLE public.transaction_items CASCADE;
TRUNCATE TABLE public.transactions CASCADE;
TRUNCATE TABLE public.product_recipes CASCADE;
TRUNCATE TABLE public.products CASCADE;
TRUNCATE TABLE public.topup_transactions CASCADE;
TRUNCATE TABLE public.users CASCADE;
TRUNCATE TABLE public.workshops CASCADE;

-- 2. Reset Sequences (Optional, helps visual ID consistency if using integer IDs, 
-- but we are using UUIDs mostly, so this is just for safety/completeness)
-- ALTER SEQUENCE ... RESTART WITH 1; 

-- 3. Reload Schema Cache to prevent ghost errors
NOTIFY pgrst, 'reload schema';

COMMIT;
