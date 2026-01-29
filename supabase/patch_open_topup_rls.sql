-- ==============================================================================
-- FINAL FIX: OPEN RLS FOR TOPUP TRANSACTIONS
-- ==============================================================================
-- Ensure the Cashier/Owner can actually UPDATE the status to 'paid'.
-- ==============================================================================

BEGIN;

ALTER TABLE public.topup_transactions ENABLE ROW LEVEL SECURITY;

-- Drop any restrictive policies
DROP POLICY IF EXISTS "Users can insert own topup" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can update own topup" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can view own topup" ON public.topup_transactions;
DROP POLICY IF EXISTS "Allow all access on topup_transactions" ON public.topup_transactions;

-- Create a SINGLE PERMISSIVE POLICY for Authenticated Users
-- We rely on the App to only show user's own data, but DB should not block writes.
CREATE POLICY "Allow authenticated full access to topup"
ON public.topup_transactions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- RELOAD SCHEMA
NOTIFY pgrst, 'reload schema';

COMMIT;
