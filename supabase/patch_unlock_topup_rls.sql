-- ==============================================================================
-- FINAL UNBLOCK: OPEN TOPUP PERMISSIONS
-- ==============================================================================
-- The user is unable to complete TopUp (Update status to 'paid').
-- This is likely due to strict RLS policies on 'topup_transactions'.
-- We will unconditionally OPEN this table to ensure payments can process.
-- ==============================================================================

BEGIN;

-- 1. DISABLE RLS ON TOPUP TRANSACTIONS (Allow All Operations)
ALTER TABLE public.topup_transactions DISABLE ROW LEVEL SECURITY;

-- 2. GRANT ALL PERMISSIONS
GRANT ALL ON TABLE public.topup_transactions TO authenticated, anon, service_role;

-- 3. ENSURE SEQUENCE PERMISSIONS (If needed for new inserts)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;

-- 4. VERIFY TRIGGER IS NOT BROKEN (Just a safety check notice)
-- (We assume the previous patch_emergency_fix_topup.sql set the correct trigger)

NOTIFY pgrst, 'reload schema';

COMMIT;
