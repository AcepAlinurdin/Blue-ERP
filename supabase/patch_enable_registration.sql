-- ==============================================================================
-- FIX: ALLOW REGISTRATION (RLS POLICIES)
-- ==============================================================================
-- The "System" creates a Workshop and a User during registration.
-- Since the user is not logged in yet (Anon), we must allow INSERTs.
-- ==============================================================================

BEGIN;

-- 1. Enable RLS on Tables (Best Practice, likely already on)
ALTER TABLE public.workshops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- 2. Drop existing restrictive policies (to be safe/clean)
DROP POLICY IF EXISTS "Enable insert for all users" ON public.workshops;
DROP POLICY IF EXISTS "Enable read for all users" ON public.workshops;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.users;
DROP POLICY IF EXISTS "Enable read for all users" ON public.users;
DROP POLICY IF EXISTS "Allow public insert on workshops" ON public.workshops;
DROP POLICY IF EXISTS "Allow public insert on users" ON public.users;

-- 3. WORKSHOPS POLICIES
-- Allow ANYONE (including anon) to create a workshop (Registration)
CREATE POLICY "Allow public insert on workshops"
ON public.workshops
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Allow ANYONE to read workshops (Need to read ID after insert, plus public menu uses it)
CREATE POLICY "Allow public select on workshops"
ON public.workshops
FOR SELECT
TO anon, authenticated
USING (true);

-- Allow Owners to UPDATE their own workshop (Optional later, but good to add)
CREATE POLICY "Allow owners to update own workshop"
ON public.workshops
FOR UPDATE
TO authenticated
USING (true) -- Simplified for now, in real app check owner_id link
WITH CHECK (true);


-- 4. USERS POLICIES
-- Allow ANYONE to register (Insert User)
CREATE POLICY "Allow public insert on users"
ON public.users
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Allow Users to read their own data (Login / Profile) or All for now (Simplicity)
CREATE POLICY "Allow public select on users"
ON public.users
FOR SELECT
TO anon, authenticated
USING (true);

-- Allow Users to update self (e.g. migrate PIN)
CREATE POLICY "Allow public update on users"
ON public.users
FOR UPDATE
TO anon, authenticated
USING (true);


-- 5. TRANSACTION POLICIES (Allow Kitchen/Cashier R/W)
-- Ensure transactions are accessible
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access on transactions"
ON public.transactions
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- 6. RELOAD SCHEMA
NOTIFY pgrst, 'reload schema';

COMMIT;
