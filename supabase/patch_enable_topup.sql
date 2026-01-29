-- ==============================================================================
-- FIX: ENABLE TOPUP TRANSACTIONS (RLS)
-- ==============================================================================
-- The 'topup_transactions' table needs RLS policies so logged-in users 
-- can create (Request TopUp) and update (Complete TopUp) their transactions.
-- ==============================================================================

BEGIN;

-- 1. Enable RLS
ALTER TABLE public.topup_transactions ENABLE ROW LEVEL SECURITY;

-- 2. Drop old policies to be clean
DROP POLICY IF EXISTS "Users can insert own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can view own topups" ON public.topup_transactions;
DROP POLICY IF EXISTS "Users can update own topups" ON public.topup_transactions;

-- 3. Create Policies

-- INSERT: Authenticated users can create topups for THEMSELVES
CREATE POLICY "Users can insert own topups"
ON public.topup_transactions
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

-- SELECT: Users can see only their own topups
CREATE POLICY "Users can view own topups"
ON public.topup_transactions
FOR SELECT
TO authenticated
USING (auth.uid() = owner_id);

-- UPDATE: Users can update their own topups (e.g. marking as paid via client success)
CREATE POLICY "Users can update own topups"
ON public.topup_transactions
FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

-- 4. Reload Schema
NOTIFY pgrst, 'reload schema';

COMMIT;
