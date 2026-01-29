-- ==============================================================================
-- RESTORE SECURITY: ENABLE RLS ON USERS
-- ==============================================================================
-- We temporarily disabled this for debugging. Now we MUST turn it back on.
-- ==============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Verify
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'users';
