-- ==============================================================================
-- DEBUG: DISABLE RLS ON USERS
-- ==============================================================================
-- This is a temporary measure to confirm if RLS is effectively hiding
-- the new user from the login query.
-- ==============================================================================

ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- If you want to be extra sure, verify it's off:
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';
