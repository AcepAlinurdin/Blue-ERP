-- ==============================================================================
-- FIX: RESET RLS FOR TOPUP TRANSACTIONS
-- ==============================================================================
-- Consolidate permissions to avoid conflicts.
-- ==============================================================================

BEGIN;

-- 1. Ensure RLS is enabled
ALTER TABLE public.topup_transactions ENABLE ROW LEVEL SECURITY;

-- 2. DROP ALL known policies attempting to govern this table
DROP POLICY IF EXISTS "Users can insert own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can view own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can update own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can see own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Enable all access for authenticated users" ON public.topup_transactions;

-- 3. Create ONE master policy for Owners
-- Allow ALL operations (Select, Insert, Update, Delete) if you own the row.
CREATE POLICY "Owner access policy"
ON public.topup_transactions
FOR ALL
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

-- 4. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
