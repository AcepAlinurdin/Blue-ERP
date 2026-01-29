-- ==============================================================================
-- CLEANUP: DROP UNUSED TABLES
-- ==============================================================================
-- The user has requested to remove all tables not related to the current
-- Blue POS application logic.
--
-- Tables CONFIRMED IN USE (DO NOT DROP):
-- 1. users
-- 2. workshops
-- 3. products
-- 4. transactions
-- 5. transaction_items
-- 6. topup_transactions (Used for logic)
-- 7. product_recipes
--
-- Tables TO BE DROPPED (Unused/Legacy):
-- 1. ingredients (Merged into products with type='ingredient')
-- 2. profiles (Legacy Supabase auth profile)
-- 3. customers (Not actively used, data in transactions)
-- 4. suppliers
-- 5. purchases
-- 6. shifts
-- 7. expenses
-- 8. topups (We use topup_transactions)
-- 9. inventory_logs
-- 10. system_config
-- 11. store_settings
-- ==============================================================================

BEGIN;

-- Drop tables with CASCADE to remove dependent constraints/indexes
DROP TABLE IF EXISTS public.ingredients CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.customers CASCADE;
DROP TABLE IF EXISTS public.suppliers CASCADE;
DROP TABLE IF EXISTS public.purchases CASCADE;
DROP TABLE IF EXISTS public.shifts CASCADE;
DROP TABLE IF EXISTS public.expenses CASCADE;
DROP TABLE IF EXISTS public.topups CASCADE;
DROP TABLE IF EXISTS public.inventory_logs CASCADE;
DROP TABLE IF EXISTS public.system_config CASCADE;
DROP TABLE IF EXISTS public.store_settings CASCADE;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';

COMMIT;
